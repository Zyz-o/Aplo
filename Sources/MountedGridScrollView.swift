import AppKit
import SwiftUI

/// Precision events already include the trackpad's momentum. Apply each delta
/// once, synchronously, so a reversal never has to catch up with queued motion.
final class GridScrollView: NSScrollView {
    override func scrollWheel(with event: NSEvent) {
        let clip = contentView
        guard event.hasPreciseScrollingDeltas, clip.isFlipped,
              let documentView, documentView.bounds.height > clip.bounds.height else {
            super.scrollWheel(with: event)
            return
        }
        let delta = event.scrollingDeltaY
        guard delta.isFinite, delta != 0 else { return }
        let limit = documentView.bounds.height - clip.bounds.height
        let y = min(limit, max(0, clip.bounds.minY - delta))
        guard y != clip.bounds.minY else { return }
        clip.scroll(to: CGPoint(x: 0, y: y))
        reflectScrolledClipView(clip)
    }
}

/// The whole grid already fits in memory. AppKit can move its clip view without
/// publishing every pixel of trackpad movement back to the SwiftUI view graph.
struct MountedGridScrollView<Content: View>: NSViewRepresentable {
    let viewport: CGSize
    let rowCount: Int
    let tileHeight: CGFloat
    let query: String
    let selectedRow: Int
    let navigationGeneration: Int
    let content: Content

    final class Coordinator {
        var query: String?
        var navigationGeneration: Int?
    }

    func makeCoordinator() -> Coordinator { Coordinator() }

    // GeometryReader already measured the viewport. Asking Auto Layout for the
    // scroll view's fitting size would traverse every mounted tile on each move.
    func sizeThatFits(_ proposal: ProposedViewSize, nsView: NSScrollView, context: Context) -> CGSize? {
        viewport
    }

    func makeNSView(context: Context) -> NSScrollView {
        let scroll = GridScrollView(frame: CGRect(origin: .zero, size: viewport))
        scroll.drawsBackground = false
        scroll.hasVerticalScroller = true
        scroll.autohidesScrollers = true
        scroll.scrollerStyle = .overlay
        scroll.horizontalScrollElasticity = .none
        return scroll
    }

    func updateNSView(_ scroll: NSScrollView, context: Context) {
        // The two half-spacing insets together account for the final row gap.
        let stride = tileHeight + LauncherGeometry.gridSpacing
        let size = CGSize(width: viewport.width, height: max(viewport.height, CGFloat(rowCount) * stride))
        let document: NSHostingView<Content>
        if let existing = scroll.documentView as? NSHostingView<Content> {
            document = existing
            document.rootView = content
            if document.frame.size != size { document.setFrameSize(size) }
        } else {
            document = NSHostingView(rootView: content)
            document.sizingOptions = []
            document.setFrameSize(size)
            scroll.documentView = document
        }

        let previous = context.coordinator
        if previous.query != query {
            document.scroll(.zero)
        } else if previous.navigationGeneration != navigationGeneration, (0..<rowCount).contains(selectedRow) {
            let y = CGFloat(selectedRow) * stride + LauncherGeometry.gridSpacing / 2
            document.scrollToVisible(CGRect(x: 0, y: y, width: 1, height: tileHeight))
        }
        previous.query = query
        previous.navigationGeneration = navigationGeneration
    }
}
