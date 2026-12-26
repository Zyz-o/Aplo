import Foundation
import SwiftUI

enum UpdateCheck {
    struct Release: Decodable {
        struct Asset: Decodable { let name: String; let state: String }
        let tag_name: String
        let draft: Bool
        let prerelease: Bool
        let body: String?
        let assets: [Asset]
        var downloadPage: URL? {
            guard UpdateCheck.version(tag_name) != nil else { return nil }
            return URL(string: "https://github.com/Zyz-o/Aplo/releases/tag/" + tag_name)
        }
    }

    static func version(_ tag: String) -> [Int]? {
        let parts = (tag.hasPrefix("v") ? String(tag.dropFirst()) : tag).split(separator: ".", omittingEmptySubsequences: false)
        guard parts.count == 3, parts.allSatisfy({ !$0.isEmpty && $0.utf8.allSatisfy { (48...57).contains($0) } }) else { return nil }
        let values = parts.compactMap { Int($0) }
        return values.count == 3 ? values : nil
    }

    static func compatiblePackageNames(for version: String) -> Set<String> {
        #if arch(x86_64)
        let native = "Aplo-\(version)-macOS-x86_64.zip"
        #else
        let native = "Aplo-\(version)-macOS-arm64.zip"
        #endif
        return [native, "Aplo-\(version)-macOS-universal.zip"]
    }

    static func newest(in data: Data) throws -> Release {
        let releases = try JSONDecoder().decode([Release].self, from: data)
        guard let release = releases.compactMap({ release -> (Release, [Int])? in
            guard !release.draft, let number = version(release.tag_name) else { return nil }
            let accepted = compatiblePackageNames(for: number.map(String.init).joined(separator: "."))
            guard release.assets.contains(where: { $0.state == "uploaded" && accepted.contains($0.name) }) else { return nil }
            return (release, number)
        }).max(by: { $0.1.lexicographicallyPrecedes($1.1) })?.0 else { throw URLError(.resourceUnavailable) }
        return release
    }

    static func fetch() async throws -> Release {
        let config = URLSessionConfiguration.ephemeral
        config.timeoutIntervalForRequest = 12
        config.timeoutIntervalForResource = 20
        config.urlCache = nil
        let session = URLSession(configuration: config)
        defer { session.finishTasksAndInvalidate() }
        var request = URLRequest(url: URL(string: "https://api.github.com/repos/Zyz-o/Aplo/releases?per_page=50")!)
        request.setValue("application/vnd.github+json", forHTTPHeaderField: "Accept")
        let appVersion = Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "3.18.0"
        request.setValue("Aplo/\(appVersion)", forHTTPHeaderField: "User-Agent")
        let (data, response) = try await session.data(for: request)
        guard (response as? HTTPURLResponse)?.statusCode == 200 else { throw URLError(.badServerResponse) }
        return try newest(in: data)
    }
}

struct UpdateCheckView: View {
    @ObservedObject var model: LauncherModel
    let version: String
    @State private var checking = false
    @State private var networkFailed = false
    @State private var noPublishedPackage = false
    @State private var latest: UpdateCheck.Release?

    var body: some View {
        VStack(alignment: .leading, spacing: 11) {
            HStack(alignment: .center, spacing: 10) {
                Button {
                    Task { await check() }
                } label: {
                    HStack(spacing: 6) {
                        if checking {
                            ProgressView().controlSize(.small)
                        } else {
                            Image(systemName: "arrow.triangle.2.circlepath")
                                .font(.system(size: 11.5, weight: .semibold))
                        }
                        Text(model.text("检查更新"))
                    }
                }
                .settingsButton(.accent(model.accentColor))
                .disabled(checking)

                if noPublishedPackage {
                    SettingsStatusPill(
                        text: model.text("当前没有可用的新版。"),
                        icon: "checkmark.circle.fill",
                        tint: model.accentColor
                    )
                } else if networkFailed {
                    SettingsStatusPill(
                        text: model.text("暂时无法检查更新，请稍后重试。"),
                        icon: "wifi.exclamationmark"
                    )
                }
            }

            Text(model.text("仅在点击时联网，不会自动下载或安装。"))
                .font(.system(size: 11.5))
                .foregroundStyle(.secondary)

            if let latest, let remote = UpdateCheck.version(latest.tag_name), let local = UpdateCheck.version(version) {
                if local.lexicographicallyPrecedes(remote) {
                    VStack(alignment: .leading, spacing: 8) {
                        HStack(alignment: .center) {
                            SettingsStatusPill(
                                text: model.text(latest.prerelease ? "发现新预览版" : "发现新版本") + " · " + latest.tag_name,
                                icon: "sparkles",
                                tint: model.accentColor
                            )
                            Spacer()
                            if let url = latest.downloadPage {
                                Link(destination: url) {
                                    HStack(spacing: 5) {
                                        Image(systemName: "arrow.down.circle.fill").font(.system(size: 11.5))
                                        Text(model.text("前往 GitHub 下载"))
                                    }
                                }
                                .settingsButton(.accent(model.accentColor), compact: true)
                            }
                        }
                        if let body = latest.body, !body.isEmpty {
                            let parts = body.components(separatedBy: "<!-- summary-zh -->")
                            Text(verbatim: String((model.preferences.language.isEnglish ? parts.first : parts.last)?.prefix(4500) ?? ""))
                                .font(.system(size: 12))
                                .foregroundStyle(.secondary)
                                .textSelection(.enabled)
                        }
                    }
                    .padding(12)
                    .background(.primary.opacity(0.035), in: RoundedRectangle(cornerRadius: 9, style: .continuous))
                } else {
                    SettingsStatusPill(
                        text: model.text("当前没有可用的新版。"),
                        icon: "checkmark.circle.fill",
                        tint: model.accentColor
                    )
                }
            }
        }
    }

    private func check() async {
        guard !checking else { return }
        checking = true; networkFailed = false; noPublishedPackage = false; latest = nil
        defer { checking = false }
        do {
            latest = try await UpdateCheck.fetch()
        } catch let error as URLError where error.code == .resourceUnavailable {
            noPublishedPackage = true
        } catch {
            networkFailed = true
        }
    }
}
