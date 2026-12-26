import AppKit

/// Mouse-only monitors require no Accessibility permission. No timer runs while disabled.
@MainActor final class HotCornerController {
    private var globalMonitor: Any?
    private var localMonitor: Any?
    private var screenObserver: NSObjectProtocol?
    private var cachedFrames: [NSRect] = []
    private var pending: DispatchWorkItem?
    private var entered = false
    private var corner = "off"
    private var action: (() -> Void)?

    func configure(corner: String, action: @escaping () -> Void) {
        stop(); self.corner = corner; self.action = action
        guard corner != "off" else { return }
        refreshScreenFrames()
        screenObserver = NotificationCenter.default.addObserver(
            forName: NSApplication.didChangeScreenParametersNotification,
            object: nil, queue: .main
        ) { [weak self] _ in
            MainActor.assumeIsolated { self?.refreshScreenFrames() }
        }
        globalMonitor = NSEvent.addGlobalMonitorForEvents(matching: .mouseMoved) { [weak self] _ in
            MainActor.assumeIsolated { self?.sample() }
        }
        localMonitor = NSEvent.addLocalMonitorForEvents(matching: .mouseMoved) { [weak self] event in
            MainActor.assumeIsolated { self?.sample() }; return event
        }
    }

    private func refreshScreenFrames() {
        cachedFrames = NSScreen.screens.map(\.frame)
    }

    static func contains(_ point: NSPoint, screen: NSRect, corner: String) -> Bool {
        guard ["topLeft", "topRight", "bottomLeft", "bottomRight"].contains(corner) else { return false }
        let left = corner.hasSuffix("Left")
        let top = corner.hasPrefix("top")
        let hitX = left ? (point.x >= screen.minX && point.x <= screen.minX + 4)
                        : (point.x >= screen.maxX - 4 && point.x <= screen.maxX)
        let hitY = top ? (point.y >= screen.maxY - 4 && point.y <= screen.maxY)
                       : (point.y >= screen.minY && point.y <= screen.minY + 4)
        return hitX && hitY
    }

    private func inside() -> Bool {
        let frames = cachedFrames.isEmpty ? NSScreen.screens.map(\.frame) : cachedFrames
        let point = NSEvent.mouseLocation
        return frames.contains { Self.contains(point, screen: $0, corner: corner) }
    }

    private func sample() {
        // Never interrupt an active file/window drag when the pointer touches a screen corner.
        guard NSEvent.pressedMouseButtons == 0, inside() else {
            entered = false; pending?.cancel(); pending = nil; return
        }
        guard !entered else { return }
        entered = true
        let work = DispatchWorkItem { [weak self] in
            guard let self, self.entered, NSEvent.pressedMouseButtons == 0, self.inside() else { return }
            self.action?()
        }
        pending = work; DispatchQueue.main.asyncAfter(deadline: .now() + 0.35, execute: work)
    }

    func stop() {
        pending?.cancel(); pending = nil; entered = false
        if let screenObserver { NotificationCenter.default.removeObserver(screenObserver) }
        if let globalMonitor { NSEvent.removeMonitor(globalMonitor) }
        if let localMonitor { NSEvent.removeMonitor(localMonitor) }
        screenObserver = nil; globalMonitor = nil; localMonitor = nil; action = nil
        cachedFrames.removeAll()
    }
}
