import AppKit
import SwiftUI

struct MessageBanner: View {
    @ObservedObject var model: LauncherModel
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    var body: some View {
      Group {
        if let message = model.message {
            let shape = RoundedRectangle(cornerRadius: 10, style: .continuous)
            HStack(alignment: .center, spacing: 8) {
                if model.importInProgress {
                    ProgressView().controlSize(.small)
                } else {
                    Image(systemName: message.presentation == .notice ? "checkmark.circle.fill" : "info.circle.fill")
                        .font(.system(size: 13, weight: .semibold))
                        .foregroundStyle(model.accentColor)
                }
                Text(message.localized(language: model.preferences.language))
                    .lineLimit(2)
                Spacer(minLength: 4)
                if model.importInProgress {
                    Button(model.text("取消导入")) { model.onCancelImport?() }
                        .settingsButton(.secondary, compact: true)
                } else {
                    Button { model.message = nil } label: {
                        Image(systemName: "xmark")
                            .font(.system(size: 10, weight: .bold))
                            .foregroundStyle(.secondary)
                            .frame(width: 20, height: 20)
                            .background(.primary.opacity(0.06), in: Circle())
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel(model.text("关闭提示"))
                }
            }
            .font(.system(size: model.preferences.textPoints(12), weight: .medium))
            .foregroundStyle(.primary)
            .padding(.horizontal, 12)
            .padding(.vertical, 9)
            .background(model.accentColor.opacity(0.11), in: shape)
            .overlay(shape.strokeBorder(model.accentColor.opacity(0.28), lineWidth: 1))
            .padding(.bottom, 4)
            .transition(reduceMotion ? .opacity : .move(edge: .top).combined(with: .opacity))
        }
      }.animation(model.preferences.animationsEnabled && !reduceMotion ? .easeInOut(duration: LauncherGeometry.messageTransitionDuration) : nil, value: model.message)

    }
}

struct LauncherBackdrop: View {
    let style: LauncherBackground
    let transparency: Double
    @Environment(\.colorScheme) private var scheme
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency

    var body: some View {
        ZStack {
            if style == .glass && !reduceTransparency {
                VisualEffectBackground()
                if scheme == .dark {
                    // Smoked obsidian tint so glass feels machined rather than washed grey.
                    LinearGradient(
                        colors: [
                            Color(red: 0.075, green: 0.080, blue: 0.094).opacity(0.54),
                            Color(red: 0.043, green: 0.046, blue: 0.056).opacity(0.64)
                        ],
                        startPoint: .top,
                        endPoint: .bottom
                    )
                } else {
                    Color(nsColor: .windowBackgroundColor).opacity(0.18)
                }
            } else if scheme == .dark {
                // Textured matte obsidian black surface with subtle overhead studio sheen.
                LinearGradient(
                    colors: [
                        Color(red: 0.078, green: 0.082, blue: 0.096),
                        Color(red: 0.052, green: 0.055, blue: 0.066),
                        Color(red: 0.040, green: 0.042, blue: 0.051)
                    ],
                    startPoint: .top,
                    endPoint: .bottom
                )
                RadialGradient(
                    colors: [Color.white.opacity(0.05), .clear],
                    center: .top,
                    startRadius: 10,
                    endRadius: 520
                )
            } else {
                Color(nsColor: .windowBackgroundColor)
            }
        }
        .opacity(reduceTransparency ? 1 : 1 - transparency)
        .allowsHitTesting(false)
    }
}

struct VisualEffectBackground: NSViewRepresentable {
    func makeNSView(context: Context) -> NSVisualEffectView {
        let view = NSVisualEffectView()
        view.material = .popover
        view.blendingMode = .behindWindow
        view.state = .active
        return view
    }
    func updateNSView(_ view: NSVisualEffectView, context: Context) {}
}

final class LauncherTextField: NSTextField {
    var pendingFocus: (@MainActor @Sendable () -> Void)?
    override func viewDidMoveToWindow() {
        super.viewDidMoveToWindow()
        DispatchQueue.main.async { [weak self] in self?.pendingFocus?() }
    }
}

struct NativeInput: NSViewRepresentable {
    @Binding var text: String
    let placeholder: String
    let focusGeneration: Int
    let identifier: String
    var onEditingBegan: (() -> Void)? = nil
    var requestsFocus = true
    var language: LauncherLanguage = .system
    var textScale = 1.0
    func makeCoordinator() -> Coordinator { Coordinator(text: $text) }
    func makeNSView(context: Context) -> NSTextField {
        let field = LauncherTextField(string: text)
        field.placeholderString = AppStrings.text(placeholder, language: language)
        field.font = NSFont.systemFont(ofSize: (identifier == "folder-title" ? 16 : 15) * textScale, weight: identifier == "folder-title" ? .semibold : .regular)
        field.alignment = identifier == "folder-title" ? .center : .natural
        field.isBezeled = false
        field.drawsBackground = false
        field.focusRingType = .none
        field.delegate = context.coordinator
        field.identifier = NSUserInterfaceItemIdentifier(identifier)
        field.setAccessibilityLabel(AppStrings.text(identifier == "folder-title" ? "文件夹名称" : "搜索应用", language: language))
        return field
    }
    func updateNSView(_ field: NSTextField, context: Context) {
        field.font = NSFont.systemFont(ofSize: (identifier == "folder-title" ? 16 : 15) * textScale, weight: identifier == "folder-title" ? .semibold : .regular)
        field.alignment = identifier == "folder-title" ? .center : .natural
        field.placeholderString = AppStrings.text(placeholder, language: language)
        field.setAccessibilityLabel(AppStrings.text(identifier == "folder-title" ? "文件夹名称" : "搜索应用", language: language))
        context.coordinator.onEditingBegan = onEditingBegan
        context.coordinator.text = $text
        if field.stringValue != text { field.stringValue = text }
        if requestsFocus && context.coordinator.generation != focusGeneration {
            let coordinator = context.coordinator
            let expectedGeneration = focusGeneration
            let selectAll = identifier == "folder-title"
            let focus: @MainActor @Sendable () -> Void = { [weak field, weak coordinator] in
                guard let field, let coordinator, coordinator.generation != expectedGeneration,
                      let window = field.window, window.isVisible else { return }
                guard window.makeFirstResponder(field) else { return }
                coordinator.generation = expectedGeneration
                (field as? LauncherTextField)?.pendingFocus = nil
                if let editor = field.currentEditor() {
                    (editor as? NSTextView)?.allowsUndo = true
                    editor.selectedRange = selectAll ? NSRange(location: 0, length: field.stringValue.utf16.count)
                        : NSRange(location: field.stringValue.utf16.count, length: 0)
                }
            }
            (field as? LauncherTextField)?.pendingFocus = focus
            DispatchQueue.main.async(execute: focus)
        } else if !requestsFocus {
            (field as? LauncherTextField)?.pendingFocus = nil
        }
    }
    @MainActor final class Coordinator: NSObject, NSTextFieldDelegate {
        var text: Binding<String>
        var generation: Int?
        var onEditingBegan: (() -> Void)?
        func controlTextDidBeginEditing(_ notification: Notification) {
            onEditingBegan?()
        }
        init(text: Binding<String>) { self.text = text }
        func controlTextDidChange(_ notification: Notification) {
            if let field = notification.object as? NSTextField { text.wrappedValue = field.stringValue }
        }
    }
}


struct PageStrip<Content: View>: View {
    @ObservedObject var motion: PagePresentation
    let size: CGSize
    let content: Content
    init(motion: PagePresentation, size: CGSize, @ViewBuilder content: () -> Content) {
        self.motion = motion; self.size = size; self.content = content()
    }
    var body: some View {
        // Rasterize the page strip once, then translate the finished layer. Applying the
        // group before the offset keeps the drag a GPU transform instead of re-rendering
        // every tile's shadows and materials on each frame of the gesture.
        content.compositingGroup()
            .offset(x: motion.axis == .horizontal ? motion.offset : 0,
                    y: motion.axis == .vertical ? motion.offset : 0)
            .allowsHitTesting(!motion.active)
    }
}

struct PageInteractionLock<Content: View>: View {
    @ObservedObject var motion: PagePresentation
    let content: Content
    init(motion: PagePresentation, @ViewBuilder content: () -> Content) {
        self.motion = motion; self.content = content()
    }
    var body: some View { content.disabled(motion.active).allowsHitTesting(!motion.active) }
}
