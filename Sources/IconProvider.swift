import AppKit
import Foundation

// A worker owns and copies the native image before handing it to MainActor.
// No view or layer is accessed by the worker, and the delivered image is read-only.
private struct IconDelivery: @unchecked Sendable { let image: NSImage }
@MainActor private final class WeakTileFeedback {
    weak var value: TileDragFeedback?
    init(_ value: TileDragFeedback) { self.value = value }
}

/// Owns application icon bitmaps: the memory cache, background rasterization, and the
/// tiles waiting for a pending raster. The model supplies only the desired pixel size.
@MainActor final class IconProvider {
    static let pendingIcon = NSImage(systemSymbolName: "app.dashed", accessibilityDescription: nil) ?? NSImage(size: NSSize(width: 64, height: 64))
    private let cache: NSCache<NSString, CachedApplicationIcon> = {
        let cache = NSCache<NSString, CachedApplicationIcon>()
        let limits = IconProvider.cacheLimits(applicationCount: 0)
        cache.countLimit = limits.count; cache.totalCostLimit = limits.bytes
        return cache
    }()
    private let queue: OperationQueue = {
        let queue = OperationQueue(); queue.name = "Aplo.IconPrefetch"
        // Each operation owns its own bitmap context; a few workers shorten cold-start placeholders.
        queue.maxConcurrentOperationCount = 3; queue.qualityOfService = .utility
        return queue
    }()
    private var jobs: [String: BlockOperation] = [:]
    private var tokens: [String: UUID] = [:]
    private var waiters: [String: [ObjectIdentifier: WeakTileFeedback]] = [:]
    private var versions: [String: [Date]] = [:]
    private var cachedBackingScale: CGFloat?

    /// Size the cache to the inventory so continuous scrolling does not evict and
    /// re-rasterize icons that were just on screen. Costs are bitmap bytes.
    nonisolated static func cacheLimits(applicationCount: Int) -> (count: Int, bytes: Int) {
        let count = max(160, applicationCount + 64)
        let bytes = min(256 * 1024 * 1024, max(48 * 1024 * 1024, count * 256 * 256 * 4))
        return (count, bytes)
    }
    func resize(forApplicationCount count: Int) {
        let limits = Self.cacheLimits(applicationCount: count)
        if cache.countLimit != limits.count { cache.countLimit = limits.count }
        if cache.totalCostLimit != limits.bytes { cache.totalCostLimit = limits.bytes }
    }

    /// Cached backing scale: `NSScreen.main` is an AppKit query and this runs per tile.
    var backingScale: CGFloat {
        if let cached = cachedBackingScale { return cached }
        let value = max(2, NSScreen.main?.backingScaleFactor ?? 2)
        cachedBackingScale = value
        return value
    }

    /// Refreshes the cached backing scale when a window moves across displays or display DPI changes.
    func updateBackingScale(_ scale: CGFloat) -> Bool {
        guard scale.isFinite, scale > 0 else { return false }
        let normalized = max(2, scale)
        guard cachedBackingScale != normalized else { return false }
        let increased = normalized > (cachedBackingScale ?? 2)
        cachedBackingScale = normalized
        return increased
    }

    /// A cheap, allocation-free identity for the icon's current cached bitmap. Uses the
    /// cache-hit path only: it never schedules raster jobs or registers waiters.
    func cachedIdentity(path: String) -> ObjectIdentifier {
        ObjectIdentifier(cache.object(forKey: path as NSString)?.image ?? Self.pendingIcon)
    }

    func icon(path: String, pixelSize: Int, notifying feedback: TileDragFeedback?, prewarm: Bool) -> NSImage {
        let cached = cache.object(forKey: path as NSString)
        if let cached, cached.pixels >= pixelSize { return cached.image }
        let placeholder = cached?.image ?? Self.pendingIcon
        if let job = jobs[path] {
            // Only a pending raster needs a wake-up callback. Registering one for an
            // already-cached icon allocated a waiter and mutated a nested dictionary
            // on every SwiftUI pass, which dominated frame time while scrolling.
            if let feedback { registerWaiter(path: path, feedback: feedback) }
            if !prewarm { job.queuePriority = .veryHigh }
            return placeholder
        }
        if let feedback { registerWaiter(path: path, feedback: feedback) }
        schedule(path: path, pixelSize: pixelSize, prewarm: prewarm)
        return placeholder
    }

    /// Reads an icon for rendering only: it schedules the raster when the bitmap is
    /// missing but never allocates a new waiter for an icon that is already tracked.
    /// Folder previews call it for every child on every frame.
    func previewIcon(path: String, pixelSize: Int, notifying feedback: TileDragFeedback?) -> NSImage {
        if let cached = cache.object(forKey: path as NSString) { return cached.image }
        if let feedback { registerWaiter(path: path, feedback: feedback) }
        if jobs[path] == nil { schedule(path: path, pixelSize: pixelSize, prewarm: false) }
        return Self.pendingIcon
    }

    /// Applies a catalog's icon modification dates. Returns true when any bitmap identity
    /// may have changed, so visible tiles must redraw.
    func apply(versions next: [String: [Date]]) -> Bool {
        guard versions != next else { return false }
        queue.cancelAllOperations(); jobs.removeAll(); tokens.removeAll()
        waiters = waiters.filter { next[$0.key] != nil }
        for path in versions.keys where next[path] != versions[path] { cache.removeObject(forKey: path as NSString) }
        versions = next
        return true
    }

    func pruneWaiters() { waiters = waiters.mapValues { $0.filter { $0.value.value != nil } } }

    /// Releases reconstructible bitmaps when the launcher has been hidden in the background,
    /// keeping idle resident memory low without altering foreground cache limits.
    func trimForBackground() {
        queue.cancelAllOperations()
        jobs.removeAll(keepingCapacity: false)
        tokens.removeAll(keepingCapacity: false)
        pruneWaiters()
        cache.removeAllObjects()
    }

    /// Queue a background raster for an application icon.
    private func schedule(path: String, pixelSize size: Int, prewarm: Bool) {
        guard jobs[path] == nil else { return }
        let token = UUID(); tokens[path] = token
        let job = BlockOperation { [weak self] in
            let delivery = autoreleasepool {
                let image = IconRaster.load(path: path, pixels: size)
                return IconDelivery(image: image)
            }
            Task { @MainActor [weak self] in
                guard let self, self.tokens[path] == token else { return }
                self.cache.setObject(CachedApplicationIcon(image: delivery.image, pixels: size), forKey: path as NSString, cost: size * size * 4)
                self.jobs.removeValue(forKey: path); self.tokens.removeValue(forKey: path)
                let waiting = self.waiters.removeValue(forKey: path)?.values ?? Dictionary<ObjectIdentifier, WeakTileFeedback>().values
                for waiter in waiting { waiter.value?.objectWillChange.send() }
            }
        }
        job.queuePriority = prewarm ? .low : .veryHigh
        jobs[path] = job; queue.addOperation(job)
    }
    /// Reuse the existing waiter box for a feedback object instead of allocating a new one
    /// on every lookup. The dictionary stores weak references, so a stale entry is harmless.
    private func registerWaiter(path: String, feedback: TileDragFeedback) {
        let key = ObjectIdentifier(feedback)
        var boxes = waiters[path] ?? [:]
        if boxes[key] == nil { boxes[key] = WeakTileFeedback(feedback) }
        waiters[path] = boxes
    }
}
