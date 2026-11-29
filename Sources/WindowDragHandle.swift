import AppKit
import SwiftUI

/// Only header space moves the window; grid and control gestures remain independent.
struct WindowDragHandle: NSViewRepresentable {
    let enabled: Bool
    func makeNSView(context: Context) -> HeaderDragView { HeaderDragView() }
    func updateNSView(_ view: HeaderDragView, context: Context) { view.enabled = enabled }
}

final class HeaderDragView: NSView {
    var enabled = true
    override var mouseDownCanMoveWindow: Bool { enabled }
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }
    override func hitTest(_ point: NSPoint) -> NSView? { enabled ? super.hitTest(point) : nil }
    override func mouseDown(with event: NSEvent) {
        guard enabled, let window else { return }
        window.performDrag(with: event)
    }
}

struct WindowResizeHandle: NSViewRepresentable {
    var onHoverChanged: ((Bool) -> Void)? = nil
    func makeNSView(context: Context) -> CornerResizeView {
        let view = CornerResizeView()
        view.onHoverChanged = onHoverChanged
        return view
    }
    func updateNSView(_ view: CornerResizeView, context: Context) {
        view.onHoverChanged = onHoverChanged
    }
}
final class CornerResizeView: NSView {
    var onHoverChanged: ((Bool) -> Void)?
    private var startPoint = NSPoint.zero
    private var startFrame = NSRect.zero
    private var tracking: NSTrackingArea?
    private static let diagonalCursor: NSCursor = {
        let size = NSSize(width: 18, height: 18)
        let image = NSImage(size: size, flipped: false) { rect in
            NSColor.white.setStroke()
            let bgPath = NSBezierPath()
            bgPath.lineWidth = 3.2; bgPath.lineCapStyle = .round
            bgPath.move(to: NSPoint(x: 4, y: 14)); bgPath.line(to: NSPoint(x: 14, y: 4))
            bgPath.stroke()
            NSColor.black.setStroke()
            let fgPath = NSBezierPath()
            fgPath.lineWidth = 1.6; fgPath.lineCapStyle = .round
            fgPath.move(to: NSPoint(x: 4, y: 14)); fgPath.line(to: NSPoint(x: 14, y: 4))
            fgPath.move(to: NSPoint(x: 4, y: 9.5)); fgPath.line(to: NSPoint(x: 4, y: 14)); fgPath.line(to: NSPoint(x: 8.5, y: 14))
            fgPath.move(to: NSPoint(x: 9.5, y: 4)); fgPath.line(to: NSPoint(x: 14, y: 4)); fgPath.line(to: NSPoint(x: 14, y: 8.5))
            fgPath.stroke()
            return true
        }
        return NSCursor(image: image, hotSpot: NSPoint(x: 9, y: 9))
    }()
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }
    override func updateTrackingAreas() {
        super.updateTrackingAreas()
        if let tracking { removeTrackingArea(tracking) }
        let area = NSTrackingArea(rect: .zero, options: [.inVisibleRect, .activeAlways, .mouseEnteredAndExited], owner: self, userInfo: nil)
        addTrackingArea(area); tracking = area
    }
    override func mouseEntered(with event: NSEvent) { onHoverChanged?(true) }
    override func mouseExited(with event: NSEvent) { onHoverChanged?(false) }
    override func resetCursorRects() { addCursorRect(bounds, cursor: Self.diagonalCursor) }
    override func mouseDown(with event: NSEvent) {
        guard let window else { return }
        startPoint = window.convertPoint(toScreen: event.locationInWindow)
        startFrame = window.frame
        if CommandLine.arguments.contains("--diagnostics") { FileHandle.standardError.write(Data("[Aplo] resize start \(startFrame)\n".utf8)) }
    }
    override func mouseDragged(with event: NSEvent) {
        guard let window else { return }
        let point = window.convertPoint(toScreen: event.locationInWindow)
        let visible = (window.screen ?? NSScreen.main)?.visibleFrame ?? startFrame
        let width = min(max(window.minSize.width, startFrame.width + point.x - startPoint.x), max(1, visible.maxX - startFrame.minX - 16))
        let height = min(max(window.minSize.height, startFrame.height - point.y + startPoint.y), max(1, startFrame.maxY - visible.minY - 16))
        window.setFrame(NSRect(x: startFrame.minX, y: startFrame.maxY - height, width: width, height: height), display: true)
    }
}
