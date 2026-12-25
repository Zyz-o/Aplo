import AppKit
import SwiftUI
import UniformTypeIdentifiers

extension LauncherModel {
    var accentColor: Color {
        let mode = preferences.colorVision
        return Color(nsColor: NSColor(name: nil) { appearance in
            let dark = appearance.bestMatch(from: [.darkAqua, .aqua]) == .darkAqua
            switch mode {
            case .standard: return dark ? NSColor(srgbRed: 0.39, green: 0.83, blue: 0.75, alpha: 1) : NSColor(srgbRed: 0.08, green: 0.43, blue: 0.40, alpha: 1)
            case .redGreen: return dark ? NSColor(srgbRed: 0.50, green: 0.75, blue: 1, alpha: 1) : NSColor(srgbRed: 0.05, green: 0.32, blue: 0.75, alpha: 1)
            case .blueYellow: return dark ? NSColor(srgbRed: 1, green: 0.65, blue: 0.80, alpha: 1) : NSColor(srgbRed: 0.65, green: 0.15, blue: 0.35, alpha: 1)
            case .monochrome: return dark ? .white : .black
            }
        })
    }
}

let launcherDragType = UTType(exportedAs: "local.jianqi.layout-item")

struct LauncherView: View {
    @ObservedObject var model: LauncherModel
    let launch: (InstalledApp) -> Void
    @Environment(\.colorScheme) private var scheme
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var resizeHandleHovered = false
    private var clearBackdrop: Bool { model.preferences.backgroundTransparency > 0.7 && !reduceTransparency }
    private var columns: [GridItem] { Array(repeating: GridItem(.flexible(), spacing: LauncherGeometry.gridSpacing), count: model.columnCount) }

    var body: some View {
        Group {
            if model.showingSettings { Color.clear }
            else { launcherContent }
        }
        .padding(LauncherGeometry.contentInset(fullscreen: model.isFullscreen))
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background {
            LauncherBackdrop(style: model.preferences.backgroundStyle,
                             transparency: model.preferences.backgroundTransparency)
        }
        .background { MagnificationSurface(enabled: model.preferences.magnificationEnabled && !NSWorkspace.shared.accessibilityDisplayShouldReduceMotion) }
        .clipShape(RoundedRectangle(cornerRadius: model.isFullscreen ? 0 : LauncherGeometry.compactCornerRadius, style: .continuous))
        .overlay {
            if !model.isFullscreen {
                let rimShape = RoundedRectangle(cornerRadius: LauncherGeometry.compactCornerRadius, style: .continuous)
                ZStack {
                    rimShape.strokeBorder(
                        LinearGradient(
                            colors: [
                                clearBackdrop ? .white.opacity(0.42) : .white.opacity(scheme == .dark ? 0.28 : 0.78),
                                .primary.opacity(scheme == .dark ? 0.14 : 0.10),
                                .black.opacity(scheme == .dark ? 0.34 : 0.12)
                            ],
                            startPoint: .topLeading,
                            endPoint: .bottomTrailing
                        ),
                        lineWidth: 1
                    )
                    rimShape.inset(by: 1).strokeBorder(
                        LinearGradient(
                            colors: [.white.opacity(scheme == .dark ? 0.06 : 0.30), .clear],
                            startPoint: .top,
                            endPoint: .center
                        ),
                        lineWidth: 1
                    )
                }
                .allowsHitTesting(false)
            }
        }
        .overlay(alignment: .bottomTrailing) {
            if !model.isFullscreen {
                WindowResizeHandle { hovered in resizeHandleHovered = hovered }
                    .frame(width: LauncherGeometry.resizeHandleSize, height: LauncherGeometry.resizeHandleSize)
                    .background {
                        Image(systemName: "arrow.up.left.and.arrow.down.right")
                            .font(.system(size: 10, weight: .semibold))
                            .foregroundStyle(resizeHandleHovered ? Color.primary : Color.secondary.opacity(0.45))
                            .frame(width: 22, height: 22)
                            .background {
                                if resizeHandleHovered {
                                    Circle().fill(.regularMaterial)
                                        .overlay(Circle().strokeBorder(.primary.opacity(0.16)))
                                }
                            }
                            .opacity(resizeHandleHovered ? 1 : 0.45)
                            .animation(reduceMotion ? nil : .easeOut(duration: 0.14), value: resizeHandleHovered)
                            .allowsHitTesting(false)
                    }
                    .padding(4).help(model.text("拖动右下角调整窗口大小"))
            }
        }
        .overlay(alignment: .topLeading) {
            if model.preferences.showFrameStats && !model.showingSettings && model.inspectingApp == nil {
                FrameStatsOverlay(active: true)
                    .frame(width: 240, height: 24)
                    .padding(10)
                    .allowsHitTesting(false)
            }
        }
        .sheet(isPresented: $model.showingPageOrganizer) { PageOrganizer(model: model) }
        .sheet(item: $model.inspectingApp) { app in ApplicationInspector(model: model, app: app) }
        .tint(model.accentColor)
        .environment(\.locale, Locale(identifier: model.preferences.language.localeIdentifier))
    }

    private var inlineFullscreenSearch: Bool {
        model.isFullscreen && model.openFolderID == nil && model.gridWidth >= 640
    }

    private var launcherContent: some View {
        VStack(spacing: 0) {
            header.frame(maxWidth: model.gridWidth).padding(.bottom, model.isFullscreen ? 10 : 4)
            if model.openFolderID != nil || (model.isFullscreen && !inlineFullscreenSearch) {
                browsingSearch.frame(maxWidth: 390).padding(.bottom, 12)
            }
            if model.preferences.toolbarPosition == .top { toolbar.padding(.bottom, 12) }
            MessageBanner(model: model).frame(maxWidth: model.gridWidth)
            if let result = model.inlineResult { InlineResultView(model: model, result: result).frame(maxWidth: model.gridWidth) }
            else if !model.commandSuggestions.isEmpty { InlineCommandSuggestionsView(model: model, commands: model.commandSuggestions) }
            if model.isSearching && model.inlineResult == nil && model.commandSuggestions.isEmpty { SearchCategoryBar(model: model).padding(.bottom, 12) }
            frequentRow
            // Opening or closing a folder swaps the whole grid; a short cross-fade keeps
            // the change legible without animating dozens of tiles individually.
            Group {
                if model.usesFreePlacement { freeContent }
                else if model.visibleItems.isEmpty && (model.inlineResult != nil || !model.commandSuggestions.isEmpty) {
                    Spacer(minLength: 0)
                } else if model.visibleItems.isEmpty {
                    LauncherEmptyState(model: model)
                } else if model.isSphereBrowsing {
                    LauncherSphereView(model: model, launch: launch)
                } else if model.isContinuousScrolling {
                    continuousContent
                } else {
                    GeometryReader { geometry in
                        PageStrip(motion: model.pageMotion, size: geometry.size) {
                            ZStack(alignment: .topLeading) { pageFrames(size: geometry.size) }
                                .frame(width: geometry.size.width, height: geometry.size.height, alignment: .topLeading)
                        }
                            .onAppear { model.pageHeight = geometry.size.height }
                            .onChange(of: geometry.size) { model.pageHeight = $0.height }
                    }.clipped()
                }
            }
            .padding(model.openFolderID != nil && !model.isSearching ? 14 : 0)
            .background {
                if model.openFolderID != nil && !model.isSearching {
                    let shape = RoundedRectangle(cornerRadius: AploVisual.windowRadius, style: .continuous)
                    ZStack {
                        if !reduceTransparency {
                            shape.fill(.ultraThinMaterial)
                        }
                        shape.fill(clearBackdrop ? .black.opacity(0.28) : .primary.opacity(scheme == .dark ? 0.045 : 0.025))
                    }
                    .overlay {
                        shape.strokeBorder(
                            LinearGradient(
                                colors: [
                                    .white.opacity(clearBackdrop ? 0.32 : (scheme == .dark ? 0.20 : 0.65)),
                                    .primary.opacity(0.10)
                                ],
                                startPoint: .top,
                                endPoint: .bottom
                            ),
                            lineWidth: 1
                        )
                    }
                    .shadow(color: .black.opacity(scheme == .dark ? 0.22 : 0.06), radius: 10, y: 4)
                }
            }
            .id(model.openFolderID ?? "root")
            .transition(reduceMotion ? .opacity : .opacity.combined(with: .scale(scale: 0.975)))
            .animation(model.preferences.animationsEnabled && !reduceMotion ? .spring(response: 0.24, dampingFraction: 0.86) : nil, value: model.openFolderID)
            if !model.isContinuousScrolling && !model.isSphereBrowsing && !model.usesFreePlacement {
                PageInteractionLock(motion: model.pageMotion) { pagination }
                    .padding(.top, model.isFullscreen ? 16 : 4)
            }
            if model.preferences.toolbarPosition == .bottom { toolbar.padding(.top, 8) }
        }
    }

    private var arrangementControls: some View {
        HStack(spacing: 6) {
            Menu {
                ForEach(LauncherArrangement.allCases, id: \.self) { mode in
                    Button { model.chooseArrangement(mode) } label: {
                        Label(model.text(mode.title), systemImage: !model.preferences.automaticCategories && model.activeArrangement == mode ? "checkmark" : "square.grid.2x2")
                    }
                }
                Divider()
                Button(model.text("将自动分类转为手动文件夹")) { model.convertCategoriesToManualLayout() }
                    .disabled(model.apps.isEmpty || model.importInProgress)
                Button(model.text("下载应用优先")) { model.organizeDownloadedFirst() }
                Button(model.text("按名称排序")) { model.sortByName() }
                Button(model.text("随机打乱")) { model.shuffleLayout() }
                Divider()
                Button(model.text(model.multiSelectionActive ? "结束多选" : "多选应用")) { model.toggleMultiSelection() }.disabled(model.isSearching || model.importInProgress)
                Button(model.text("页面顺序…")) { model.beginEditing(); model.showingPageOrganizer = true }
                    .disabled(model.preferences.automaticCategories || model.openFolderID != nil || model.customGridEnabled)
                Divider()
                Button(model.text(model.editing ? "完成整理" : "手动整理")) { model.toggleEditing() }
            } label: {
                HStack(alignment: .center, spacing: 5) {
                    Image(systemName: "square.grid.2x2")
                        .font(.system(size: 12, weight: .medium))
                    Text(model.text("整理"))
                        .font(.system(size: 12.5, weight: .medium))
                    Image(systemName: "chevron.down")
                        .font(.system(size: 9, weight: .semibold))
                        .opacity(0.7)
                }
                .foregroundStyle(clearBackdrop ? Color.white : Color.primary)
            }
            .buttonStyle(.plain)
            .fixedSize()
            .modifier(LauncherHoverPill(clearBackdrop: clearBackdrop, horizontalPadding: 10))
            .accessibilityLabel(model.text("整理应用"))
            .help(model.text(model.canOrganize ? model.dropDescription : "方向键选择   ↵ 打开   esc 返回"))
            if model.multiSelectionActive {
                Menu {
                    Button(model.text("合并所选应用")) { model.createFolderFromSelection() }.disabled(model.selectedAppIDs.count < 2 || model.openFolderID != nil)
                    ForEach(model.layout.folders.filter { $0.id != model.openFolderID }) { folder in
                        Button(model.name(for: folder)) { model.moveSelection(toFolder: folder.id) }
                    }
                    if model.openFolderID != nil { Button(model.text("移出文件夹")) { model.moveSelection(toFolder: nil) } }
                } label: {
                    HStack(alignment: .center, spacing: 5) {
                        Text("\(model.selectedItemIDs.count)")
                            .font(.system(size: 12.5, weight: .semibold))
                            .monospacedDigit()
                        Image(systemName: "square.on.square")
                            .font(.system(size: 12, weight: .medium))
                    }
                    .foregroundStyle(clearBackdrop ? Color.white : Color.primary)
                }
                .buttonStyle(.plain)
                .fixedSize()
                .modifier(LauncherHoverPill(clearBackdrop: clearBackdrop, horizontalPadding: 10))
                .accessibilityLabel(model.text("批量移动或合并"))
                .disabled(model.selectedItemIDs.isEmpty)
                .help(model.text("批量移动或合并"))
            }
            if model.editing {
                Button(model.text("完成")) { model.toggleEditing() }
                    .buttonStyle(.plain)
                    .font(.system(size: 12.5, weight: .medium))
                    .foregroundStyle(clearBackdrop ? Color.white : Color.primary)
                    .modifier(LauncherHoverPill(clearBackdrop: clearBackdrop, horizontalPadding: 10))
            }
        }
    }


    private var toolbar: some View {
        HStack(spacing: model.isFullscreen ? 10 : 6) {
            HStack(alignment: .center, spacing: 6) {
                if model.editing {
                    OrganizeToolbarStatus(model: model, status: model.dragStatus, clearBackdrop: clearBackdrop)
                } else if !model.isSearching {
                    let count = model.openFolder?.children.count ?? model.visibleApplicationCount
                    Text(model.text("\(count) 个应用")).monospacedDigit().lineLimit(1).padding(.leading, 4)
                }
            }.frame(maxWidth: .infinity, alignment: .leading)
            arrangementControls
            Button { model.openSettings() } label: {
                Image(systemName: "gearshape").font(.system(size: 16, weight: .medium))
                    .frame(width: 22, height: 32)
                    .foregroundStyle(clearBackdrop ? Color.white : Color.primary)
                    .modifier(LauncherHoverPill(clearBackdrop: clearBackdrop))
            }.buttonStyle(.plain)
                .help(model.text("设置与备份"))
                .accessibilityLabel(model.text("设置与备份"))
        }
        .padding(.horizontal, clearBackdrop ? 8 : 6)
        .font(.system(size: model.preferences.textPoints(11)))
        .foregroundStyle(clearBackdrop ? Color.white : Color.primary)
        .background {
            if clearBackdrop { SmokedGlassCapsule() }
        }
        .frame(maxWidth: model.gridWidth)
        .frame(height: LauncherGeometry.toolbarHeight)
    }

    private var freeContent: some View {
        GeometryReader { viewport in
            let vertical = model.navigationDirection == .vertical
            let tileWidth = model.tileWidth
            let tileHeight = model.displayedIconSize + model.preferences.labelHeight + 18
            let rows = model.fittedRows(height: viewport.size.height, tileHeight: tileHeight)
            let count = model.containerItems.count
            let canvas = CGSize(width: vertical ? model.gridWidth : max(viewport.size.width, CGFloat((count + rows - 1) / rows) * (tileWidth + LauncherGeometry.gridSpacing)),
                                height: vertical ? max(viewport.size.height, CGFloat((count + model.columnCount - 1) / model.columnCount) * (tileHeight + LauncherGeometry.gridSpacing)) : viewport.size.height)
            let tileSize = CGSize(width: tileWidth, height: tileHeight)
            let entries = Array(model.containerItems.enumerated()).map { index, item in
                    let column = vertical ? index % model.columnCount : index / rows
                    let row = vertical ? index / model.columnCount : index % rows
                    let fallback = CGPoint(x: CGFloat(column) * (tileWidth + LauncherGeometry.gridSpacing), y: CGFloat(row) * (tileHeight + LauncherGeometry.gridSpacing))
                    let origin = FreePlacementGeometry.origin(position: model.layout.freePositions?[model.freePositionKey(item.id)], fallback: fallback, canvas: canvas, tile: tileSize)
                    return FreeCanvasEntry(item: item, index: index, origin: origin)
                }
            ScrollView(vertical ? .vertical : .horizontal) {
                CulledFreeCanvas(entries: entries, canvas: canvas, viewport: viewport.size, tileSize: tileSize, draggedID: model.draggingID,
                    selectedID: model.keyboardSelectionActive ? model.selectedItem?.id : nil, revealGeneration: model.keyboardNavigationGeneration,
                    begin: { model.beginFreeDrag($0) }, end: { model.endDrag() },
                    save: { id, point in model.setFreePosition(id, x: point.x, y: point.y) }) { entry in tile(entry.item, index: entry.index) }
                    .allowsHitTesting(!model.importInProgress)
            }.coordinateSpace(name: "free-viewport")
            .id("free-\(model.isFullscreen)-\(model.openFolderID ?? "root")-\(model.navigationDirection)")
            .onAppear { model.horizontalRowCount = rows; model.updateFreeFrames(Dictionary(uniqueKeysWithValues: entries.map { ($0.id, CGRect(origin: $0.origin, size: tileSize)) })) }
            .onChange(of: entries) { entries in model.updateFreeFrames(Dictionary(uniqueKeysWithValues: entries.map { ($0.id, CGRect(origin: $0.origin, size: tileSize)) })) }
            .onChange(of: rows) { model.horizontalRowCount = $0 }
        }
    }

    private var continuousContent: some View {
        GeometryReader { geometry in
            let vertical = model.navigationDirection == .vertical
            let tileHeight = model.displayedIconSize + model.preferences.labelHeight + 18
            let rows = model.fittedRows(height: geometry.size.height, tileHeight: tileHeight)
            let count = model.containerItems.count
            let columns = model.columnCount
            let rowCount = (count + columns - 1) / columns
            let centered = model.openFolderID == nil && !model.isSearching
            Group {
                if vertical && LauncherGeometry.keepsRowsMounted(itemCount: count, rowCount: rowCount) {
                    MountedGridScrollView(
                        viewport: geometry.size, rowCount: rowCount, tileHeight: tileHeight,
                        query: model.query, selectedRow: model.selectedIndex / columns,
                        navigationGeneration: model.keyboardNavigationGeneration,
                        content: verticalSections(tileHeight: tileHeight, rowCount: rowCount, lazy: false)
                            .frame(minHeight: geometry.size.height, alignment: centered ? .center : .top)
                            .tint(model.accentColor)
                            .environment(\.locale, Locale(identifier: model.preferences.language.localeIdentifier))
                    )
                    .frame(width: geometry.size.width, height: geometry.size.height)
                } else {
                    ScrollViewReader { proxy in
                        ScrollView(vertical ? .vertical : .horizontal) {
                            if vertical {
                                verticalSections(tileHeight: tileHeight, rowCount: rowCount, lazy: true)
                                    .frame(minHeight: geometry.size.height, alignment: centered ? .center : .top)
                            } else {
                                horizontalGrid(tileHeight: tileHeight, rows: rows)
                                    .frame(minWidth: geometry.size.width, alignment: centered ? .center : .leading)
                            }
                        }
                        .onChange(of: model.selectedIndex) { index in
                            guard model.containerItems.indices.contains(index) else { return }
                            proxy.scrollTo(vertical ? verticalRowAnchor(for: index) : model.containerItems[index].id)
                        }
                        .onChange(of: model.query) { _ in
                            if let first = model.containerItems.first { proxy.scrollTo(vertical ? verticalRowAnchor(for: 0) : first.id, anchor: .topLeading) }
                        }
                    }
                }
            }
            .onAppear { model.horizontalRowCount = rows }
            .onChange(of: rows) { model.horizontalRowCount = $0 }
            .id("\(model.isFullscreen)-\(model.navigationDirection)-\(model.openFolderID ?? "continuous-root")")
        }
    }

    private func verticalRowAnchor(for index: Int) -> String {
        let items = model.containerItems
        guard items.indices.contains(index) else { return "" }
        return "row:" + items[index / model.columnCount * model.columnCount].id
    }

    private func verticalSections(tileHeight: CGFloat, rowCount: Int, lazy: Bool) -> some View {
        let items = model.containerItems
        let columns = model.columnCount
        let count = items.count
        let tileWidth = model.tileWidth
        let rows = ForEach(0..<rowCount, id: \.self) { row in
            let start = row * columns
            let end = min(count, start + columns)
            HStack(spacing: LauncherGeometry.gridSpacing) {
                ForEach(start..<end, id: \.self) { index in
                    tile(items[index], index: index)
                        .frame(width: tileWidth, height: tileHeight)
                }
            }
            .frame(height: tileHeight)
            .id("row:" + items[start].id)
        }
        return Group {
            if lazy {
                LazyVStack(alignment: .leading, spacing: LauncherGeometry.gridSpacing) { rows }
            } else {
                VStack(alignment: .leading, spacing: LauncherGeometry.gridSpacing) { rows }
            }
        }.frame(width: model.gridWidth).frame(maxWidth: .infinity).padding(.vertical, LauncherGeometry.gridSpacing / 2)
    }

    private var showsRecentApps: Bool {
        guard model.preferences.showRecentApps, model.openFolderID == nil, !model.isSearching else { return false }
        if model.isSphereBrowsing && !model.isFullscreen { return false }
        let minimumHeight = max(575, 390 + model.displayedIconSize + model.preferences.labelHeight)
        return (model.isFullscreen || model.displayHeight >= minimumHeight) && !model.recentApplications.isEmpty
    }

    @ViewBuilder private var frequentRow: some View {
        if showsRecentApps {
            let recent = model.recentApplications
            VStack(spacing: 8) {
                if model.isFullscreen {
                    HStack {
                        Text(model.text("最近使用"))
                            .font(.system(size: model.preferences.textPoints(12), weight: .semibold))
                            .foregroundStyle(clearBackdrop ? Color.white : Color.primary)
                            .shadow(color: clearBackdrop ? .black.opacity(0.75) : .clear, radius: 1.5, y: 1)
                        Spacer()
                        Button(model.text("清空最近使用")) { model.clearRecentLaunches() }
                            .buttonStyle(.plain)
                            .font(.system(size: model.preferences.textPoints(11)))
                            .foregroundStyle(clearBackdrop ? Color.white.opacity(0.78) : Color.secondary)
                    }
                }
                HStack(spacing: LauncherGeometry.gridSpacing) {
                    ForEach(recent, id: \.id) { app in
                        LauncherTile(model: model, item: .app(app.id), index: -1, selected: false) { launch(app) }
                            .equatable().frame(width: model.tileWidth)
                            // Slightly desaturated so the pinned row reads as a
                            // shortcut strip rather than part of the main grid.
                            .saturation(0.9)
                            .modifier(RecentAppContextMenuModifier(model: model, app: app))
                    }
                }.frame(maxWidth: .infinity, alignment: .leading).accessibilityElement(children: .contain).accessibilityLabel(model.text("最近使用"))
                LinearGradient(
                    colors: [
                        .clear,
                        (clearBackdrop ? Color.white : Color.primary).opacity(clearBackdrop ? 0.28 : 0.13),
                        .clear
                    ],
                    startPoint: .leading,
                    endPoint: .trailing
                )
                .frame(height: 1)
                .padding(.top, 2)
            }.frame(width: model.gridWidth).frame(maxWidth: .infinity).padding(.bottom, 8)
                .allowsHitTesting(!model.editing).accessibilityHidden(model.editing)
        }
    }

    private func horizontalGrid(tileHeight: CGFloat, rows: Int) -> some View {
        // Read the container once: containerItems is a computed property and the slot
        // list is rebuilt on every SwiftUI pass, which allocated per frame while scrolling.
        let items = model.containerItems
        let occupiedRows = min(rows, max(1, (items.count + model.columnCount - 1) / model.columnCount))
        let slots = LauncherGeometry.horizontalSlots(itemCount: items.count, rows: occupiedRows, columns: model.columnCount)
        return LazyHGrid(rows: Array(repeating: GridItem(.fixed(tileHeight), spacing: LauncherGeometry.gridSpacing), count: occupiedRows), spacing: LauncherGeometry.gridSpacing) {
            ForEach(slots, id: \.self) { index in
                if items.indices.contains(index) {
                    let item = items[index]
                    tile(item, index: index)
                        .frame(width: model.tileWidth, height: tileHeight)
                        .id(item.id)
                } else {
                    Color.clear.frame(width: model.tileWidth, height: tileHeight)
                        .accessibilityHidden(true)
                }
            }
        }.frame(height: tileHeight * CGFloat(occupiedRows) + CGFloat(occupiedRows - 1) * LauncherGeometry.gridSpacing)
            .padding(.vertical, 4).frame(maxHeight: .infinity, alignment: model.openFolderID == nil && !model.isSearching ? .center : .top)
    }

    private func pageFrames(size: CGSize) -> some View {
        let current = model.pageIndex
        let pages = ((current - 1)...(current + 1)).filter { $0 >= 0 && $0 < model.pageCount }
        return ForEach(pages, id: \.self) { page in
            let origin = PageMotion.origin(relativePage: page - current, size: size,
                                           vertical: model.navigationDirection == .vertical)
            pageContent(page, interactive: page == current)
                .frame(width: size.width, height: size.height)
                .offset(x: origin.x, y: origin.y)
                .allowsHitTesting(page == current)
                .accessibilityHidden(page != current)
        }
    }

    @ViewBuilder private func pageContent(_ page: Int, interactive: Bool) -> some View {
        let pageItems = model.items(onPage: page)
        let pageRows = max(1, (pageItems.count + model.columnCount - 1) / model.columnCount)
        let tileHeight = model.displayedIconSize + model.preferences.labelHeight + 18
        let contentHeight = CGFloat(pageRows) * tileHeight + CGFloat(max(0, pageRows - 1)) * LauncherGeometry.gridSpacing + 8
        let overflows = contentHeight > model.pageHeight + 4
        if interactive {
            ScrollViewReader { proxy in
                ScrollView(.vertical) {
                    LazyVGrid(columns: columns, spacing: LauncherGeometry.gridSpacing) {
                        ForEach(Array(pageItems.enumerated()), id: \.element.id) { index, item in
                            tile(item, index: index, interactive: true).id(item.id)
                        }
                    }.frame(width: model.gridWidth).frame(maxWidth: .infinity)
                }
                .scrollIndicators(overflows ? .automatic : .hidden)
                .padding(.top, 4)
                .overlay(alignment: .bottom) {
                    if overflows {
                        LinearGradient(colors: [.clear, Color(nsColor: .windowBackgroundColor).opacity(clearBackdrop ? 0 : 0.45)],
                                       startPoint: .top, endPoint: .bottom)
                            .frame(height: 16)
                            .allowsHitTesting(false)
                    }
                }
                .onReceive(model.$selectedIndex) { index in
                    guard page == model.pageIndex, !model.pageTransitionActive, model.draggingID == nil,
                          model.visibleItems.indices.contains(index) else { return }
                    // Rapid arrow-key navigation lands on the final selection; the anchor is
                    // animated so intermediate steps do not queue conflicting scroll offsets.
                    withAnimation(.easeOut(duration: 0.12)) {
                        proxy.scrollTo(model.visibleItems[index].id, anchor: .center)
                    }
                }
            }
        } else {
            // Off-screen neighbour pages only require a static grid representation:
            // no ScrollViewReader, no keyboard selection observers, no drag handles.
            ScrollView(.vertical) {
                LazyVGrid(columns: columns, spacing: LauncherGeometry.gridSpacing) {
                    ForEach(Array(pageItems.enumerated()), id: \.element.id) { index, item in
                        tile(item, index: index, interactive: false).id(item.id)
                    }
                }.frame(width: model.gridWidth).frame(maxWidth: .infinity)
            }
            .scrollIndicators(.hidden)
            .padding(.top, 4)
        }
    }

    private var brandTitle: some View {
        Text("Aplo")
            .font(.system(size: model.preferences.brandNamePoints, weight: .semibold))
            .foregroundStyle(clearBackdrop ? Color.white : Color.primary)
            .shadow(color: clearBackdrop ? .black.opacity(0.75) : .clear, radius: 2, y: 1)
            .allowsHitTesting(false)
    }

    private var header: some View {
        ZStack {
            WindowDragHandle(enabled: !model.isFullscreen)
                .help(model.text("拖动顶部移动窗口"))
            if let folder = model.openFolder, !model.isSearching {
                HStack(alignment: .center, spacing: 6) {
                    if model.renamingFolderID != nil {
                        NativeInput(text: $model.folderNameDraft, placeholder: "文件夹名称", focusGeneration: model.focusGeneration,
                            identifier: "folder-title", language: model.preferences.language, textScale: model.preferences.textScalePercent / 100)
                            .frame(width: 210, height: 28)
                            .padding(.horizontal, 10).padding(.vertical, 3)
                            .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 8, style: .continuous))
                            .overlay(RoundedRectangle(cornerRadius: 8, style: .continuous).strokeBorder(model.accentColor, lineWidth: 1.5))
                    } else {
                        FolderTitlePill(
                            title: model.name(for: folder),
                            fontSize: max(15, model.preferences.brandNamePoints * 0.9),
                            editable: !model.preferences.automaticCategories,
                            clearBackdrop: clearBackdrop
                        ) {
                            model.beginRename(folder)
                        }
                        .disabled(model.preferences.automaticCategories)
                        .accessibilityLabel(model.text(model.preferences.automaticCategories ? "分类名称" : "重命名文件夹"))
                    }
                }.frame(maxWidth: 320)
            } else if inlineFullscreenSearch {
                browsingSearch.frame(width: min(440, model.gridWidth - 240))
            } else if !model.isFullscreen && model.openFolderID == nil && !model.editing {
                search.frame(width: min(360, max(140, model.gridWidth - 200)))
            } else {
                brandTitle.padding(.horizontal, clearBackdrop ? 7 : 0)
            }
            HStack(alignment: .center) {
                if model.openFolder != nil && !model.isSearching {
                    Button { model.closeFolder() } label: {
                        HStack(alignment: .center, spacing: 4) {
                            Image(systemName: "chevron.left").font(.system(size: 12, weight: .semibold))
                            Text(model.text("返回")).font(.system(size: 12.5, weight: .medium))
                        }
                        .modifier(LauncherHoverPill(clearBackdrop: clearBackdrop, horizontalPadding: 10, minHeight: 28, restingFill: clearBackdrop))
                    }
                    .buttonStyle(.plain)
                    .foregroundStyle(clearBackdrop ? Color.white : Color.primary)
                    .accessibilityLabel(model.text("返回全部应用"))
                }
                if inlineFullscreenSearch {
                    brandTitle
                } else if !model.isFullscreen && showsRecentApps {
                    Text(model.text("最近使用"))
                        .font(.system(size: model.preferences.textPoints(12), weight: .medium))
                        .foregroundStyle(clearBackdrop ? Color.white : Color.secondary)
                        .allowsHitTesting(false)
                        .accessibilityHidden(true)
                }
                Spacer()
                HStack(spacing: 4) {
                    Button { model.onMinimize?() } label: {
                        Image(systemName: "minus")
                            .frame(width: 28, height: 28)
                            .modifier(LauncherHoverPill(clearBackdrop: clearBackdrop, horizontalPadding: 0, minHeight: 28, restingFill: false))
                    }.buttonStyle(.plain).help(model.text("最小化")).accessibilityLabel(model.text("最小化"))
                    Button { model.onDisplayModeRequested?() } label: {
                        Image(systemName: model.isFullscreen ? "arrow.down.right.and.arrow.up.left" : "arrow.up.left.and.arrow.down.right")
                            .font(.system(size: model.preferences.textPoints(13)))
                            .frame(width: 28, height: 28)
                            .modifier(LauncherHoverPill(clearBackdrop: clearBackdrop, horizontalPadding: 0, minHeight: 28, restingFill: false))
                    }.buttonStyle(.plain).disabled(model.draggingID != nil)
                        .help(model.text("切换全屏 / 小面板 · ⌃⌘F"))
                        .accessibilityLabel(model.text(model.isFullscreen ? "切换小面板" : "切换全屏"))
                }
                .padding(.horizontal, clearBackdrop ? 4 : 0)
                .padding(.vertical, clearBackdrop ? 2 : 0)
                .background {
                    if clearBackdrop { SmokedGlassCapsule() }
                }
                .foregroundStyle(clearBackdrop ? Color.white : Color.secondary)
            }.frame(maxHeight: .infinity, alignment: .center)
        }.frame(height: max(44, model.preferences.brandNamePoints * 1.3 + 8,
                            inlineFullscreenSearch ? model.preferences.textPoints(24) + 16 : 0))
    }

    private var browsingSearch: some View {
        search.opacity(model.editing ? 0.45 : 1)
            .allowsHitTesting(!model.editing).accessibilityHidden(model.editing)
    }

    private var search: some View {
        let compact = !model.isFullscreen
        let content = HStack(spacing: compact ? 8 : 10) {
            Image(systemName: "magnifyingglass")
                .font(.system(size: model.preferences.textPoints(compact ? 13 : 15), weight: .medium))
                .foregroundStyle(model.accentColor)
            NativeInput(text: $model.query, placeholder: "搜索应用、拼音或首字母…",
                        focusGeneration: model.focusGeneration,
                        identifier: "app-search", onEditingBegan: { model.searchExpanded = true }, requestsFocus: model.searchExpanded && !model.editing && model.renamingFolderID == nil, language: model.preferences.language, textScale: model.preferences.textScalePercent / 100)
                .frame(height: compact ? 22 : model.preferences.textPoints(24))
            if !model.query.isEmpty {
                if model.inlineResult == nil && model.commandSuggestions.isEmpty {
                    Text("\(model.results.count)")
                        .font(.system(size: 10.5, weight: .semibold, design: .monospaced))
                        .foregroundStyle(model.accentColor)
                        .padding(.horizontal, 6)
                        .padding(.vertical, 1.5)
                        .background(model.accentColor.opacity(scheme == .dark ? 0.18 : 0.12), in: Capsule())
                        .accessibilityHidden(true)
                }
                Button { model.query = ""; model.focusGeneration += 1 } label: {
                    Image(systemName: "xmark.circle.fill")
                        .foregroundStyle(compact && clearBackdrop ? Color.white.opacity(0.72) : Color.secondary)
                }.buttonStyle(.plain).accessibilityLabel(model.text("清空搜索"))
            }
        }
        let shape = RoundedRectangle(cornerRadius: AploVisual.panelRadius, style: .continuous)
        let active = model.searchExpanded
        return content
            .padding(.horizontal, compact ? 11 : 13)
            .padding(.vertical, compact ? 0 : 8)
            .frame(height: compact ? 34 : nil)
            .background {
                if reduceTransparency {
                    shape.fill(Color(nsColor: .controlBackgroundColor))
                } else if compact && clearBackdrop {
                    shape.fill(.ultraThinMaterial)
                    shape.fill(.black.opacity(0.22))
                } else {
                    shape.fill(.regularMaterial)
                }
            }
            .overlay {
                shape.strokeBorder(
                    active
                        ? AnyShapeStyle(model.accentColor.opacity(AploVisual.panelStroke(
                            dark: scheme == .dark, increaseContrast: AploAccessibility.increasesContrast, active: true
                        )))
                        : AnyShapeStyle(LinearGradient(
                            colors: [
                                .white.opacity(scheme == .dark ? 0.22 : 0.72),
                                .primary.opacity(AploAccessibility.increasesContrast ? 0.55 : 0.14)
                            ],
                            startPoint: .top,
                            endPoint: .bottom
                        )),
                    lineWidth: active ? 1.5 : 1
                )
                .allowsHitTesting(false)
            }
            .shadow(
                color: active ? model.accentColor.opacity(scheme == .dark ? 0.20 : 0.12) : .black.opacity(scheme == .dark ? 0.16 : 0.04),
                radius: active ? AploVisual.focusShadowRadius : AploVisual.hoverShadowRadius,
                y: active ? 2 : 1
            )
            .animation(reduceMotion || !model.preferences.animationsEnabled ? nil : .easeOut(duration: 0.16), value: active)
    }

    @ViewBuilder private func tile(_ item: LayoutItem, index: Int, interactive: Bool = true) -> some View {
        LauncherTile(model: model, item: item, index: index, selected: model.selectedIndex == index) {
            if model.multiSelectionActive && item.kind == .app { model.toggleItemSelection(item); return }
            model.select(index)
            if item.kind == .folder { model.open(item) }
            else if !model.editing, let id = item.appID, let app = model.app(for: id) { launch(app) }
        }
        .equatable()
        .overlay {
            // Neighbour pages are excluded from hit testing, so their drag handle can
            // never fire. Skipping it avoids creating an AppKit view per off-screen tile.
            if interactive && model.canBeginIconDrag {
                NativeDragHandle(model: model, item: item) {
                    if model.multiSelectionActive && item.kind == .app { model.toggleItemSelection(item); return }
                    model.select(index)
                    if item.kind == .folder { model.open(item) }
                    else if !model.editing, let id = item.appID, let app = model.app(for: id) { launch(app) }
                }
            }
        }
        .overlay(alignment: .topLeading) {
            let showQuickKey = interactive && model.preferences.numberShortcutsEnabled && !model.editing
                && model.draggingID == nil && index >= 0 && index < 9
                && (model.commandModifierHeld || model.isSearching)
            if showQuickKey {
                let capShape = RoundedRectangle(cornerRadius: 5.5, style: .continuous)
                Text("⌘\(index + 1)")
                    .font(.system(size: 10, weight: .bold, design: .rounded))
                    .monospacedDigit()
                    .foregroundStyle(.primary)
                    .lineLimit(1)
                    .padding(.horizontal, 5.5)
                    .padding(.vertical, 2)
                    .background(.regularMaterial, in: capShape)
                    .overlay(
                        capShape.strokeBorder(
                            LinearGradient(
                                colors: [.white.opacity(scheme == .dark ? 0.30 : 0.80), .primary.opacity(0.16)],
                                startPoint: .top,
                                endPoint: .bottom
                            ),
                            lineWidth: 1
                        )
                    )
                    .shadow(color: .black.opacity(0.20), radius: 1.5, y: 1)
                    .padding(5)
                    .transition(.opacity.combined(with: .scale(scale: 0.9)))
                    .allowsHitTesting(false)
                    .accessibilityHidden(true)
            }
        }
        .animation(reduceMotion || !model.preferences.animationsEnabled ? nil : .easeOut(duration: 0.10), value: model.commandModifierHeld)
        .overlay(alignment: .topTrailing) {
            if model.multiSelectionActive, model.selectedItemIDs.contains(item.id) {
                Image(systemName: "checkmark.circle.fill").foregroundStyle(.white, model.accentColor)
                    .padding(4).allowsHitTesting(false)
            }
        }
        .modifier(TileDropModifier(model: model, target: item, width: model.tileWidth, enabled: interactive && model.canBeginIconDrag))
        .modifier(TileContextMenuModifier(model: model, item: item, enabled: interactive))
    }

    private var visiblePageRange: Range<Int> {
        let start = min(max(0, model.pageIndex - 3), max(0, model.pageCount - 7))
        return start..<min(model.pageCount, start + 7)
    }

    private var pagination: some View {
        HStack(alignment: .center, spacing: 8) {
            Button { model.changePage(by: -1) } label: {
                Image(systemName: model.navigationDirection == .vertical ? "chevron.up" : "chevron.left")
                    .font(.system(size: 11, weight: .semibold))
                    .frame(width: 24, height: 24)
                    .modifier(LauncherHoverPill(clearBackdrop: clearBackdrop, horizontalPadding: 0, minHeight: 24, restingFill: false))
            }
            .buttonStyle(.plain)
            .disabled(model.pageIndex == 0)
            .opacity(model.pageIndex == 0 ? 0.35 : 1)
            .accessibilityLabel(model.text("上一页"))
            if model.pageCount > 0 {
                ForEach(visiblePageRange, id: \.self) { page in
                    Button { model.requestPage(page) } label: {
                        Capsule()
                            .fill(page == model.pageIndex
                                  ? model.accentColor
                                  : (clearBackdrop ? Color.white.opacity(0.38) : Color.primary.opacity(0.22)))
                            .frame(width: page == model.pageIndex ? 16 : 6, height: 6)
                            .animation(model.preferences.animationsEnabled && !reduceMotion
                                       ? .spring(response: 0.28, dampingFraction: 0.8) : nil,
                                       value: model.pageIndex)
                            .frame(width: 24, height: 24).contentShape(Rectangle())
                    }.buttonStyle(.plain).accessibilityLabel(model.pageTitle(page))
                        .accessibilityAddTraits(page == model.pageIndex ? .isSelected : [])
                        .overlay { if model.canOrganize { NativePageDropTarget(model: model, page: page) } }
                }
            }
            if model.pageCount > 7 {
                Text("\(model.pageIndex + 1)/\(model.pageCount)")
                    .font(.system(size: 11, design: .monospaced))
                    .foregroundStyle(clearBackdrop ? Color.white.opacity(0.82) : Color.secondary)
            }
            Button { model.changePage(by: 1) } label: {
                Image(systemName: model.navigationDirection == .vertical ? "chevron.down" : "chevron.right")
                    .font(.system(size: 11, weight: .semibold))
                    .frame(width: 24, height: 24)
                    .modifier(LauncherHoverPill(clearBackdrop: clearBackdrop, horizontalPadding: 0, minHeight: 24, restingFill: false))
            }
            .buttonStyle(.plain)
            .disabled(model.pageIndex == model.pageCount - 1)
            .opacity(model.pageIndex == model.pageCount - 1 ? 0.35 : 1)
            .accessibilityLabel(model.text("下一页"))
            if model.canOrganize {
                if model.openFolderID == nil && !model.customGridEnabled {
                    Text(model.text("新一页")).font(.system(size: 11))
                        .foregroundStyle(clearBackdrop ? Color.white.opacity(0.88) : Color.secondary)
                        .padding(.horizontal, 8).padding(.vertical, 4)
                        .background(clearBackdrop ? .white.opacity(0.14) : .primary.opacity(0.06), in: Capsule())
                        .overlay { NativePageDropTarget(model: model, page: model.browsingLayout.pages.count) }
                } else if model.openFolderID != nil {
                    Text(model.text("拖到此处移出文件夹")).font(.system(size: 11))
                        .foregroundStyle(clearBackdrop ? Color.white.opacity(0.88) : Color.secondary)
                        .padding(.horizontal, 8).padding(.vertical, 4)
                        .background(clearBackdrop ? .white.opacity(0.14) : .primary.opacity(0.06), in: Capsule())
                        .overlay { NativePageDropTarget(model: model, page: model.rootDisplayPages.count - 1) }
                }
            }
        }
        .padding(.horizontal, clearBackdrop ? 10 : 0)
        .padding(.vertical, clearBackdrop ? 2 : 0)
        .background {
            if clearBackdrop { SmokedGlassCapsule() }
        }
        .foregroundStyle(clearBackdrop ? Color.white : Color.secondary)
        .frame(maxWidth: .infinity)
        .frame(height: 28)
    }
}

private struct FolderTitlePill: View {
    let title: String
    let fontSize: CGFloat
    let editable: Bool
    let clearBackdrop: Bool
    let action: () -> Void
    @State private var hovered = false

    var body: some View {
        Button(action: action) {
            HStack(alignment: .center, spacing: 6) {
                Text(title)
                    .font(.system(size: fontSize, weight: .semibold))
                    .lineLimit(1)
                if editable {
                    Image(systemName: "pencil")
                        .font(.system(size: 11, weight: .semibold))
                        .foregroundStyle(clearBackdrop ? Color.white.opacity(0.85) : Color.secondary)
                        .opacity(hovered ? 1 : 0.35)
                }
            }
            .padding(.horizontal, 12)
            .padding(.vertical, 5)
            .foregroundStyle(clearBackdrop ? Color.white : Color.primary)
            .shadow(color: clearBackdrop ? .black.opacity(0.65) : .clear, radius: 2, y: 1)
            .background {
                if clearBackdrop {
                    SmokedGlassCapsule()
                } else if hovered && editable {
                    Capsule().fill(.primary.opacity(0.06))
                }
            }
            .overlay {
                if !clearBackdrop && hovered && editable {
                    Capsule().strokeBorder(.primary.opacity(0.12), lineWidth: 1)
                }
            }
        }
        .buttonStyle(.plain)
        .onHover { hovered = $0 }
    }
}

private struct OrganizeToolbarStatus: View {
    let model: LauncherModel
    @ObservedObject var status: DragStatusPresentation
    let clearBackdrop: Bool
    var body: some View {
        let detail = model.usesFreePlacement
            ? "拖动图标自由放置 · 整理菜单可返回网格"
            : (status.hint ?? (model.openFolder == nil ? "拖到图标中心分组，边缘排序" : "拖放排序 · 右键可移出文件夹"))
        HStack(alignment: .center, spacing: 6) {
            Circle().fill(model.accentColor).frame(width: 6, height: 6)
            Text(model.text("正在整理")).fontWeight(.semibold)
            Text("·").foregroundStyle(clearBackdrop ? Color.white.opacity(0.55) : Color.secondary)
            Text(model.text(detail))
                .foregroundStyle(clearBackdrop ? Color.white.opacity(0.85) : Color.secondary)
        }.lineLimit(1).padding(.leading, 6)
    }
}
