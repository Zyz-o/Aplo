import AppKit
import SwiftUI

/// No expression evaluator, shell expansion or side effects while the user types.
enum InlineResult: Equatable {
    case calculation(String)
    case command(SystemCommand)
    static func parse(_ text: String) -> InlineResult? {
        let input = text.trimmingCharacters(in: .whitespacesAndNewlines)
        if let command = SystemCommand.resolve(input) { return .command(command) }
        let normalized = Arithmetic.normalize(input)
        let explicit = normalized.hasPrefix("=")
        let expression = explicit ? String(normalized.dropFirst()) : normalized
        guard explicit || (expression.contains(where: { "+-*/^%".contains($0) }) && expression.contains(where: \.isNumber)),
              let value = Arithmetic.evaluate(expression) else { return nil }
        return .calculation(value.formatted(.number.locale(Locale(identifier: "en_US_POSIX")).grouping(.never).precision(.significantDigits(1...14))))
    }
}
enum SystemCommand: String, CaseIterable, Sendable {
    case lock, sleep, trash
    var title: String {
        switch self { case .lock: "锁屏"; case .sleep: "休眠"; case .trash: "清空本机废纸篓" }
    }
    var aliases: [String] {
        switch self {
        case .lock: ["lock", "锁屏"]
        case .sleep: ["sleep", "休眠", "睡眠"]
        case .trash: ["trash", "废纸篓", "清空废纸篓", "清空本机废纸篓"]
        }
    }
    var explanation: String {
        switch self {
        case .lock: "锁定当前登录会话。若系统没有受支持的锁屏工具，请按 Control＋Command＋Q。"
        case .sleep: "让这台 Mac 进入休眠；正在进行的任务可能暂停。"
        case .trash: "永久删除当前用户 ~/.Trash 内的全部项目，无法撤销。不处理外置磁盘废纸篓。"
        }
    }
    static let lockTool = "/System/Library/CoreServices/Menu Extras/User.menu/Contents/Resources/CGSession"
    var available: Bool { self != .lock || FileManager.default.isExecutableFile(atPath: Self.lockTool) }

    static func resolve(_ rawInput: String) -> SystemCommand? {
        let trimmed = rawInput.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else { return nil }
        let hasSlash = trimmed.hasPrefix("/") || trimmed.hasPrefix("／")
        let token = trimmed.trimmingCharacters(in: CharacterSet(charactersIn: "/／")).trimmingCharacters(in: .whitespaces).lowercased()
        if let exactEnglish = SystemCommand(rawValue: token) { return exactEnglish }
        guard hasSlash, !token.isEmpty else { return nil }
        return Self.allCases.first { $0.aliases.contains(token) }
    }

    static func suggestions(for rawInput: String) -> [SystemCommand] {
        let trimmed = rawInput.trimmingCharacters(in: .whitespacesAndNewlines)
        guard trimmed.hasPrefix("/") || trimmed.hasPrefix("／"), resolve(trimmed) == nil else { return [] }
        let prefix = trimmed.dropFirst().trimmingCharacters(in: .whitespaces).lowercased()
        guard !prefix.isEmpty else { return Self.allCases }
        return Self.allCases.filter { cmd in
            cmd.aliases.contains { $0.lowercased().hasPrefix(prefix) || $0.lowercased().contains(prefix) }
        }
    }
}

enum Arithmetic {
    /// Normalizes full-width digits, decimal points, brackets and math operators from CJK IMEs.
    static func normalize(_ source: String) -> String {
        var output = ""
        output.reserveCapacity(source.count)
        for scalar in source.unicodeScalars {
            switch scalar.value {
            case 0xFF10...0xFF19: // ０-９
                output.unicodeScalars.append(UnicodeScalar(scalar.value - 0xFEE0)!)
            case 0xFF0E, 0x3002: output.append(".") // ． 。
            case 0xFF1D: output.append("=") // ＝
            case 0xFF0B: output.append("+") // ＋
            case 0xFF0D, 0x2212: output.append("-") // － −
            case 0xFF0A, 0x00D7: output.append("*") // ＊ ×
            case 0xFF0F, 0x00F7: output.append("/") // ／ ÷
            case 0xFF3E: output.append("^") // ＾
            case 0xFF05: output.append("%") // ％
            case 0xFF08: output.append("(") // （
            case 0xFF09: output.append(")") // ）
            default:
                output.unicodeScalars.append(scalar)
            }
        }
        return output
    }
    static func evaluate(_ source: String) -> Double? {
        guard source.count <= 256 else { return nil }
        var parser = Parser(characters: Array(normalize(source).filter { !$0.isWhitespace }))
        guard let result = parser.expression(), parser.index == parser.characters.count, result.isFinite else { return nil }
        return result == 0 ? 0 : result
    }
    private struct Parser {
        let characters: [Character]
        var index = 0
        var depth = 0
        mutating func take(_ character: Character) -> Bool {
            guard index < characters.count, characters[index] == character else { return false }
            index += 1; return true
        }
        mutating func expression() -> Double? {
            guard var value = term() else { return nil }
            while index < characters.count {
                if take("+") { guard let right = term() else { return nil }; value += right }
                else if take("-") { guard let right = term() else { return nil }; value -= right }
                else { break }
            }
            return value.isFinite ? value : nil
        }
        mutating func term() -> Double? {
            guard var value = unary() else { return nil }
            while index < characters.count {
                if take("*") { guard let right = unary() else { return nil }; value *= right }
                else if take("/") { guard let right = unary(), right != 0 else { return nil }; value /= right }
                else if take("%") { guard let right = unary(), right != 0 else { return nil }; value = value.truncatingRemainder(dividingBy: right) }
                else { break }
            }
            return value.isFinite ? value : nil
        }
        mutating func unary() -> Double? {
            depth += 1; defer { depth -= 1 }
            guard depth <= 32 else { return nil }
            if take("+") { return unary() }
            if take("-") { return unary().map { -$0 } }
            guard var value = primary() else { return nil }
            if take("^") { guard let exponent = unary() else { return nil }; value = pow(value, exponent) }
            return value.isFinite ? value : nil
        }
        mutating func primary() -> Double? {
            if take("(") { guard let value = expression(), take(")") else { return nil }; return value }
            let start = index
            while index < characters.count, characters[index].isNumber || characters[index] == "." { index += 1 }
            guard index > start else { return nil }
            return Double(String(characters[start..<index]))
        }
    }
}

struct ApplicationDetails: Sendable {
    var version: String
    var architecture: String
    var bytes: Int64
    var sizeIncomplete: Bool
    static func read(_ app: InstalledApp) throws -> ApplicationDetails {
        try Task.checkCancellation()
        let metadata = AppCatalog.metadataLocation(for: app.url)
        let plist = metadata.info
        let handle = try FileHandle(forReadingFrom: plist); defer { try? handle.close() }
        let data = try handle.read(upToCount: 4_000_001) ?? Data()
        guard data.count <= 4_000_000,
              let info = try PropertyListSerialization.propertyList(from: data, format: nil) as? [String: Any] else { throw CocoaError(.fileReadCorruptFile) }
        let version = info["CFBundleShortVersionString"] as? String ?? info["CFBundleVersion"] as? String ?? "—"
        var architecture = "—"
        if let executable = info["CFBundleExecutable"] as? String, executable == URL(fileURLWithPath: executable).lastPathComponent {
            let candidates = [
                metadata.bundle.appendingPathComponent("Contents/MacOS").appendingPathComponent(executable),
                metadata.bundle.appendingPathComponent(executable)
            ]
            if let binary = candidates.first(where: { FileManager.default.isExecutableFile(atPath: $0.path) }),
               let archs = MachOArchitectures.read(binary), !archs.isEmpty {
                // Read in-process: /usr/bin/lipo is an xcrun shim without Command Line Tools.
                architecture = archs.joined(separator: " ")
            }
        }
        let keys: Set<URLResourceKey> = [.isRegularFileKey, .isSymbolicLinkKey, .fileSizeKey]
        var complete = true, bytes: Int64 = 0, count = 0
        let started = ProcessInfo.processInfo.systemUptime
        if let files = FileManager.default.enumerator(at: app.url, includingPropertiesForKeys: Array(keys), options: [], errorHandler: { _, _ in complete = false; return false }) {
            while let file = files.nextObject() as? URL {
                try Task.checkCancellation(); count += 1
                if count > 200_000 || ProcessInfo.processInfo.systemUptime - started > 3 { complete = false; break }
                do {
                    let values = try file.resourceValues(forKeys: keys)
                    if values.isSymbolicLink == true { files.skipDescendants(); continue }
                    if values.isRegularFile == true {
                        let sum = bytes.addingReportingOverflow(Int64(values.fileSize ?? 0))
                        if sum.overflow { complete = false; break }; bytes = sum.partialValue
                    }
                } catch { complete = false }
            }
        } else { complete = false }
        return ApplicationDetails(version: version, architecture: architecture, bytes: bytes, sizeIncomplete: !complete)
    }
}

struct ApplicationInspector: View {
    let model: LauncherModel
    let app: InstalledApp
    @Environment(\.dismiss) private var dismiss
    @Environment(\.colorScheme) private var scheme
    @State private var details: ApplicationDetails?
    @State private var failure: String?
    @State private var copiedPath = false

    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            HStack(alignment: .center, spacing: 16) {
                ZStack {
                    Circle()
                        .fill(model.accentColor.opacity(scheme == .dark ? 0.24 : 0.15))
                        .frame(width: 70, height: 70)
                        .blur(radius: 12)
                    PreviewAppIcon(model: model, app: app)
                        .frame(width: 62, height: 62)
                        .shadow(color: .black.opacity(0.22), radius: 5, y: 2)
                }
                VStack(alignment: .leading, spacing: 6) {
                    Text(app.name)
                        .font(.system(size: 19, weight: .bold))
                        .lineLimit(2)
                    HStack(alignment: .center, spacing: 6) {
                        if let bundleID = app.bundleIdentifier, !bundleID.isEmpty {
                            SettingsStatusPill(text: bundleID, icon: "shippingbox")
                        } else {
                            SettingsStatusPill(text: model.text("应用速览"), icon: "app")
                        }
                    }
                }
                Spacer(minLength: 0)
            }
            .padding(16)
            .modifier(SettingsCardSurface())

            if let details {
                HStack(spacing: 10) {
                    metricCard(title: model.text("版本"), value: details.version, icon: "tag.fill")
                    metricCard(title: model.text("架构"), value: details.architecture, icon: "cpu")
                    metricCard(
                        title: model.text("体积"),
                        value: (details.sizeIncomplete ? "≥ " : "") + ByteCountFormatter.string(fromByteCount: details.bytes, countStyle: .file),
                        icon: "internaldrive"
                    )
                }
                Text(model.text("体积为应用包内文件大小之和，不包含个人数据；符号链接不重复计算。"))
                    .font(.system(size: 11.5))
                    .foregroundStyle(.secondary)
            } else if let failure {
                Text(failure).font(.system(size: 12.5)).foregroundStyle(.secondary)
            } else {
                HStack { Spacer(); ProgressView(); Spacer() }
                    .padding(.vertical, 16)
                    .modifier(SettingsCardSurface())
            }

            HStack(alignment: .center, spacing: 8) {
                Image(systemName: "folder.fill")
                    .font(.system(size: 12))
                    .foregroundStyle(model.accentColor)
                Text(app.url.path)
                    .font(.system(size: 11.5, design: .monospaced))
                    .foregroundStyle(.secondary)
                    .lineLimit(1)
                    .truncationMode(.middle)
                    .textSelection(.enabled)
                Spacer(minLength: 4)
                Button {
                    NSPasteboard.general.clearContents()
                    NSPasteboard.general.setString(app.url.path, forType: .string)
                    copiedPath = true
                } label: {
                    HStack(spacing: 4) {
                        Image(systemName: copiedPath ? "checkmark" : "doc.on.doc").font(.system(size: 10.5, weight: .semibold))
                        Text(model.text(copiedPath ? "已拷贝" : "拷贝路径"))
                    }
                }
                .settingsButton(copiedPath ? .accent(model.accentColor) : .secondary, compact: true)
            }
            .padding(.horizontal, 12)
            .padding(.vertical, 9)
            .modifier(SettingsCardSurface())

            HStack {
                Button {
                    NSWorkspace.shared.activateFileViewerSelecting([app.url])
                } label: {
                    HStack(spacing: 5) {
                        Image(systemName: "arrow.up.forward.app").font(.system(size: 11.5, weight: .semibold))
                        Text(model.text("在访达中显示"))
                    }
                }
                .settingsButton(.secondary)

                Spacer()

                Button(model.text("关闭")) { dismiss() }
                    .settingsButton(.accent(model.accentColor))
                    .keyboardShortcut(.cancelAction)
            }
        }
        .padding(24)
        .frame(width: 520, alignment: .leading)
        .background { SettingsBackdropView(accentColor: model.accentColor) }
        .tint(model.accentColor)
        .task(id: app.id) {
            let worker = Task.detached(priority: .utility) { try ApplicationDetails.read(app) }
            do { details = try await withTaskCancellationHandler(operation: { try await worker.value }, onCancel: { worker.cancel() }) }
            catch is CancellationError {} catch { failure = error.localizedDescription }
        }
    }

    private func metricCard(title: String, value: String, icon: String) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack(alignment: .center, spacing: 5) {
                Image(systemName: icon)
                    .font(.system(size: 10.5, weight: .semibold))
                    .foregroundStyle(model.accentColor)
                Text(title)
                    .font(.system(size: 11, weight: .medium))
                    .foregroundStyle(.secondary)
            }
            Text(value)
                .font(.system(size: 13.5, weight: .semibold, design: .rounded))
                .monospacedDigit()
                .lineLimit(1)
                .minimumScaleFactor(0.8)
        }
        .padding(12)
        .frame(maxWidth: .infinity, alignment: .leading)
        .modifier(SettingsCardSurface())
    }
}

struct InlineCommandSuggestionsView: View {
    let model: LauncherModel
    let commands: [SystemCommand]
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency
    private var clearBackdrop: Bool { model.preferences.backgroundTransparency > 0.7 && !reduceTransparency }

    var body: some View {
        ScrollView(.horizontal) {
            HStack(spacing: 8) {
                ForEach(commands, id: \.rawValue) { command in
                    CommandSuggestionChip(model: model, command: command, clearBackdrop: clearBackdrop)
                }
            }
            .padding(.vertical, 3)
        }
        .scrollIndicators(.hidden)
        .frame(maxWidth: model.gridWidth)
        .padding(.bottom, 10)
    }
}

private struct CommandSuggestionChip: View {
    let model: LauncherModel
    let command: SystemCommand
    let clearBackdrop: Bool
    @State private var hovered = false

    private var iconName: String {
        switch command {
        case .lock: return "lock.fill"
        case .sleep: return "moon.stars.fill"
        case .trash: return "trash.fill"
        }
    }

    var body: some View {
        let tint: Color = command == .trash ? .red : model.accentColor
        Button {
            model.query = "/" + command.rawValue
            model.focusGeneration += 1
        } label: {
            HStack(alignment: .center, spacing: 7) {
                ZStack {
                    Circle().fill(tint.opacity(0.20))
                    Image(systemName: iconName)
                        .font(.system(size: 10, weight: .semibold))
                        .foregroundStyle(tint)
                }
                .frame(width: 20, height: 20)

                Text("/" + command.rawValue)
                    .font(.system(size: model.preferences.textPoints(11.5), weight: .semibold, design: .monospaced))
                    .foregroundStyle(clearBackdrop ? Color.white : Color.primary)
                Text(model.text(command.title))
                    .font(.system(size: model.preferences.textPoints(11)))
                    .foregroundStyle(clearBackdrop ? Color.white.opacity(0.78) : Color.secondary)
            }
            .padding(.leading, 7)
            .padding(.trailing, 12)
            .frame(height: 30)
            .background {
                if clearBackdrop {
                    SmokedGlassCapsule()
                } else {
                    Capsule().fill(.regularMaterial)
                }
            }
            .overlay(
                Capsule().strokeBorder(
                    hovered ? tint.opacity(0.55) : .primary.opacity(clearBackdrop ? 0 : 0.12),
                    lineWidth: 1
                )
            )
            .scaleEffect(hovered ? 1.02 : 1)
        }
        .buttonStyle(.plain)
        .onHover { hovered = $0 }
    }
}

struct InlineResultView: View {
    let model: LauncherModel
    let result: InlineResult
    @Environment(\.colorScheme) private var scheme
    @State private var copied = false

    var body: some View {
        let shape = RoundedRectangle(cornerRadius: 14, style: .continuous)
        let isDestructive: Bool = {
            if case .command(.trash) = result { return true }
            return false
        }()
        let tint: Color = isDestructive ? .red : model.accentColor

        HStack(alignment: .center, spacing: 14) {
            ZStack {
                RoundedRectangle(cornerRadius: 10, style: .continuous)
                    .fill(tint.opacity(scheme == .dark ? 0.22 : 0.14))
                RoundedRectangle(cornerRadius: 10, style: .continuous)
                    .strokeBorder(tint.opacity(0.32), lineWidth: 1)
                Image(systemName: symbol)
                    .font(.system(size: 17, weight: .semibold))
                    .foregroundStyle(tint)
            }
            .frame(width: 40, height: 40)

            VStack(alignment: .leading, spacing: 3) {
                switch result {
                case .calculation(let value):
                    Text("= " + value)
                        .font(.system(size: 21, weight: .bold, design: .rounded))
                        .monospacedDigit()
                    Text(model.text("回车或点击拷贝结果"))
                        .font(.system(size: 11.5))
                        .foregroundStyle(.secondary)
                case .command(let command):
                    Text(model.text(command.title))
                        .font(.system(size: 15, weight: .semibold))
                    Text(model.text(command.available
                                    ? command.explanation
                                    : "当前系统没有可用的锁屏工具。请按 Control＋Command＋Q 锁屏；Aplo 不会代为关闭显示器。"))
                        .font(.system(size: 11.5))
                        .foregroundStyle(.secondary)
                        .lineLimit(2)
                }
            }

            Spacer(minLength: 8)

            if case .command(let command) = result, !command.available {
                SettingsStatusPill(text: "⌃⌘Q", icon: "keyboard")
            } else {
                Button {
                    model.performInlineResult(result)
                    if case .calculation = result {
                        copied = true
                    }
                } label: {
                    HStack(spacing: 5) {
                        Image(systemName: actionIcon).font(.system(size: 11, weight: .semibold))
                        Text(model.text(copied ? "已拷贝" : buttonTitle))
                    }
                }
                .settingsButton(isDestructive ? .destructive : .accent(model.accentColor))
            }
        }
        .padding(.horizontal, 16)
        .padding(.vertical, 13)
        .background(.regularMaterial, in: shape)
        .overlay(
            shape.strokeBorder(
                LinearGradient(
                    colors: [tint.opacity(0.42), .primary.opacity(0.12)],
                    startPoint: .topLeading,
                    endPoint: .bottomTrailing
                ),
                lineWidth: 1
            )
        )
        .shadow(color: .black.opacity(scheme == .dark ? 0.24 : 0.08), radius: 8, y: 3)
        .padding(.bottom, 12)
        .onChange(of: result) { _ in copied = false }
    }

    private var symbol: String {
        switch result {
        case .calculation: return "equal"
        case .command(.lock): return "lock.fill"
        case .command(.sleep): return "moon.stars.fill"
        case .command(.trash): return "trash.fill"
        }
    }

    private var actionIcon: String {
        if copied { return "checkmark" }
        switch result {
        case .calculation: return "doc.on.doc"
        case .command: return "play.fill"
        }
    }

    private var buttonTitle: String {
        if case .calculation = result { return "拷贝结果" }
        return "继续…"
    }
}

enum ConfirmedSystemActions {
    static func run(_ command: SystemCommand) throws {
        guard command.available else { throw CocoaError(.featureUnsupported) }
        if command == .trash {
            let trash = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent(".Trash", isDirectory: true)
            let attributes = try FileManager.default.attributesOfItem(atPath: trash.path)
            guard attributes[.type] as? FileAttributeType == .typeDirectory,
                  (attributes[.ownerAccountID] as? NSNumber)?.uint32Value == getuid() else { throw CocoaError(.fileWriteNoPermission) }
            for item in try FileManager.default.contentsOfDirectory(at: trash, includingPropertiesForKeys: nil) {
                try FileManager.default.removeItem(at: item)
            }
        } else {
            let process = Process()
            process.executableURL = URL(fileURLWithPath: command == .lock ? SystemCommand.lockTool : "/usr/bin/pmset")
            process.arguments = command == .lock ? ["-suspend"] : ["sleepnow"]
            process.standardOutput = FileHandle.nullDevice; process.standardError = FileHandle.nullDevice
            try process.run(); process.waitUntilExit()
            guard process.terminationStatus == 0 else { throw CocoaError(.featureUnsupported) }
        }
    }
}

/// Reads architecture names from a Mach-O (thin or universal) header without spawning tools.
enum MachOArchitectures {
    static func read(_ url: URL) -> [String]? {
        guard let handle = try? FileHandle(forReadingFrom: url) else { return nil }
        defer { try? handle.close() }
        guard let data = try? handle.read(upToCount: 4096) else { return nil }
        return parse(data)
    }
    static func parse(_ data: Data) -> [String]? {
        let bytes = [UInt8](data)
        func big(_ offset: Int) -> UInt32? {
            guard offset >= 0, offset + 4 <= bytes.count else { return nil }
            return bytes[offset..<offset + 4].reduce(0) { $0 << 8 | UInt32($1) }
        }
        func little(_ offset: Int) -> UInt32? { big(offset).map { $0.byteSwapped } }
        guard let magic = big(0) else { return nil }
        switch magic {
        case 0xCAFEBABE, 0xCAFEBABF: // FAT_MAGIC / FAT_MAGIC_64, big-endian on disk.
            guard let count = big(4), count > 0, count <= 32 else { return nil }
            let stride = magic == 0xCAFEBABF ? 32 : 20
            var names: [String] = []
            for index in 0..<Int(count) {
                guard let type = big(8 + index * stride), let subtype = big(12 + index * stride) else { return nil }
                names.append(name(cpuType: type, subtype: subtype))
            }
            return names
        case 0xCFFAEDFE, 0xCEFAEDFE: // MH_MAGIC_64 / MH_MAGIC, little-endian on disk.
            guard let type = little(4), let subtype = little(8) else { return nil }
            return [name(cpuType: type, subtype: subtype)]
        default: return nil
        }
    }
    static func name(cpuType: UInt32, subtype: UInt32) -> String {
        switch cpuType {
        case 0x0100000C: return (subtype & 0x00FFFFFF) == 2 ? "arm64e" : "arm64"
        case 0x01000007: return (subtype & 0x00FFFFFF) == 8 ? "x86_64h" : "x86_64"
        case 7: return "i386"
        case 12: return "arm"
        case 18: return "ppc"
        case 0x01000012: return "ppc64"
        default: return String(format: "cpu%u", cpuType)
        }
    }
}
