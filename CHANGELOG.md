# 3.18.2 — 2026-12-27

- Fix the 3D Globe turning the wrong way: the left and right arrows and Tab now bring the app in that direction to the center, and vertical trackpad scrolling follows the fingers like dragging does.
- Describe the globe's own keys in settings instead of paging.
- Draw folder icons in neutral gray instead of tinting them with the accent color, which now only marks a drop target.

<!-- summary-zh -->
- 修复 3D 球体转动方向：左右方向键和 Tab 会把对应方向的应用转到正中；双指上下滑动时，球体跟着手指走，和拖动一致。
- 球体模式下，设置里改为显示球体自己的按键说明，不再写成翻页。
- 文件夹图标的底色改为中性灰，不再带强调色；只有拖动合并时才用强调色提示。

# 3.18.1 — 2026-12-27

- Remove the status bar below the 3D Globe and center the globe in the window. Clicking an icon or pressing Return still opens the app.
- Fix settings: hidden apps no longer appear in previews; choosing the globe or paging while Free Placement is active now takes effect and keeps saved positions; search results explain what a setting depends on; every page opens at the top.
- Show the reverse-swipe switch for the globe, and keep folders and search scrolling continuously under Free Placement.
- Simplify settings: remove the resize-and-compare sheet, the frame-rate overlay and the separate folder browsing style (folders follow the main view), merge the organize wiggle into interface animations, and show rows only where they apply.
- Offer `/lock` only where macOS still ships the lock tool. Elsewhere, press Control-Command-Q.

<!-- summary-zh -->
- 去掉 3D 球体下方的信息条，球体移到画面正中；点击图标或按回车照样打开应用。
- 修复设置问题：隐藏的应用不再出现在预览图里；使用「自由放置」时选择球体或分页会真正生效，摆好的位置会保留；搜索结果会说明需要先选什么；每个设置页都从顶部打开。
- 球体模式显示「反向滑动」开关；使用「自由放置」时，文件夹和搜索结果保持连续滚动。
- 精简设置：移除「调整大小与对比」、帧率显示和单独的文件夹浏览方式（文件夹跟随主界面），整理时的轻晃并入「界面动画」，「行数」只在起作用时显示。
- 仅在系统仍提供锁屏工具时显示 `/lock`；其他系统请直接按 Control + Command + Q 锁屏。

# 3.18.0 — 2026-12-25

- Add borderless 3D Globe browsing mode with matte obsidian dark theme, full context menu, live appearance syncing, keyboard rotation, and off-main icon sculpting.
- Trim reconstructible icon and 3D caches automatically after hiding the launcher, add explicit layer shadow paths, and strip release binaries to cut memory and bundle footprint.
- Fix catalog scans so helper bundles lacking `CFBundlePackageType` no longer lock imports or scan throttling; add configurable extra scan folders and directory depth limits.
- Normalize full-width CJK math input in inline calculator, support iOS `WrappedBundle` apps in App Inspector, surface unavailable `/lock` guidance inline, refine hot-corner edge/drag guards, support universal release assets, and complete missing English translations.

<!-- summary-zh -->
- 新增无边框 3D 球体浏览模式与深邃黑曜石暗色主题，支持右键菜单、外观设置实时联动、键盘旋转与后台异步图标处理。
- 面板收起待机后自动收缩可重建图标与 3D 缓存，补充阴影路径并剥离发行包冗余符号，显著降低常驻内存与安装包体积。
- 修复缺少 `CFBundlePackageType` 的辅助包导致全局扫描锁死导入和限频的问题；新增自定义额外扫描目录与子目录限深。
- 原生算式支持中文全角符号与数字，应用速览兼容 Apple Silicon 的 iOS 封装应用，`/lock` 不可用时直接在卡片提示快捷键，优化屏幕热角边界与拖拽防误触，更新检查兼容通用架构包，并补全缺失的英文翻译。

# 3.17.4 — 2026-11-29

- Refresh the launcher, settings controls, app inspector, backup previews, and page organizer.
- Add Command-1 through Command-9 quick launch, recent-app management, and slash command suggestions with Chinese aliases.
- Preserve folder edits when switching from automatic grouping, and improve layout saving and installer checks.

<!-- summary-zh -->
- 调整启动台、设置控件、应用速览、备份预览和页面排序的界面。
- 支持 ⌘1–⌘9 快速启动、最近使用管理和带中文别名的斜杠命令提示。
- 自动分类可转为手动文件夹并撤销，改进布局保存与安装校验。

# 3.17.3 — 2026-11-10

- Unify settings cards, keycap shortcuts, numeric badges, and adaptive control rows.
- Show descriptions inline, use stable non-text title symbols, and rely on native window closing controls.
- Add lightweight initial-loading placeholders and hover feedback for launcher toolbar actions.

<!-- summary-zh -->
- 统一设置卡片、快捷键键帽、数值徽标和自适应设置行。
- 说明文字直接显示，替换带文字字形的标题符号，并使用原生窗口关闭按钮。
- 首次扫描增加轻量占位效果，工具栏操作增加悬停反馈。

# 3.17.2 — 2026-11-07

- Show the launcher immediately on normal application startup.
- Choose an external uninstaller under Applications settings. Context-menu uninstall sends the selected app to that tool, with errors surfaced when the tool is unavailable.

<!-- summary-zh -->
- 正常打开 Aplo 后直接显示启动台。
- 应用管理新增卸载工具选择，右键卸载可交给所选工具处理；工具失效时显示提示。

# 3.17.1 — 2026-11-06

- Compact the settings sidebar and use lighter groups for everyday controls.
- Preview icon size, label wrapping, and column density for compact and fullscreen grids directly in Layout. Keep the side-by-side size comparison there as well.

<!-- summary-zh -->
- 缩小设置侧栏，普通选项改用标题和分隔线分组。
- 布局页可直接预览小窗口和全屏的图标尺寸、名称换行与列数，大小对比也移到布局页。

# 3.17.0 — 2026-11-05

- Settings now opens in a separate resizable window and remembers its position, size, and last category.
- Reorganize settings into seven categories, with direct search results, scroll-to-setting highlights, and responsive controls.
- Pin appearance previews above controls in compact windows and beside them in wide windows; move page resets into the page menu.
- Keep keyboard recording, text undo, backup dialogs, and appearance sheets attached to the active settings window.

<!-- summary-zh -->
- 设置使用独立窗口，记住大小、位置和上次分类。
- 重新整理为七个分类；搜索可跳转到设置分组或具体开关，短暂高亮目标。
- 外观预览在窄窗顶部、宽窗右侧显示；恢复本页默认收进页面菜单，说明实际影响范围。
- 录制快捷键、文字撤销和备份弹窗跟随设置窗口，保留已有布局与偏好。

# 3.16.9 — 2026-11-05

- Moving a single app no longer starts the organize jiggle on every other icon. The wobble now appears only after entering organize mode deliberately, while dragging still enables drop targets.
- The jiggle phase is derived from each item's identifier, so reordering no longer restarts the wobble with a new rhythm.

<!-- summary-zh -->
- 移动单个应用不再让其他图标一起抖动；只有主动进入「整理」模式才会出现抖动，拖拽本身仍照常启用投放目标。
- 抖动相位改为按应用标识计算，排序后不会突然换节奏重新抖一次。

# 3.16.8 — 2026-11-05

- Keyboard selection now draws a crisp inner ring plus a soft outer halo, so it can never be confused with the mouse hover lift.
- Hovering a tile raises it with a short neutral shadow; idle tiles stay flat so scrolling keeps its frame budget.
- The active page dot expands with a spring instead of jumping when the page changes.

<!-- summary-zh -->
- 键盘选中改为「清晰内环 + 柔和外圈」双层描边，不会与鼠标悬停的抬升效果混淆。
- 悬停磁贴出现轻微抬升投影，静止磁贴保持扁平，不影响滚动帧预算。
- 当前页圆点改用弹簧展开动画，翻页时不再瞬间跳变。

# 3.16.7 — 2026-11-05

- Split the 1095-line launcher view into focused files (main view, tile, tile interactions, chrome, free-placement canvas) so a change to one area no longer recompiles the whole interface.
- Centralise radii, stroke weights and shadow levels in `AploVisual` instead of repeating literals at each call site.
- Tile and panel outlines now strengthen in dark mode and follow the system "Increase contrast" accessibility option, refreshing when that setting changes.

<!-- summary-zh -->
- 将 1095 行的界面文件拆分为主视图、磁贴、磁贴交互、通用组件、自由摆放画布五个文件，修改一处不再重编译整个界面。
- 圆角、描边权重、阴影层级集中到 `AploVisual`，不再在每个调用点重复字面量。
- 磁贴与面板描边在深色模式下更清晰，并跟随系统「增强对比度」设置，该设置变更时自动刷新。

# 3.16.6 — 2026-11-04

- Add a search focus glow, subtle folder hover scaling, stronger keyboard selection, and clearer icon press feedback.
- Cross-fade the grid on folder changes and slightly desaturate the recent apps row.

<!-- summary-zh -->
- 搜索框进入搜索状态时增加描边和微光；文件夹悬停轻微放大。
- 键盘选中更明显，图标按下时有缩放和透明度反馈。
- 打开或关闭文件夹时网格改用短促淡入淡出，不再瞬间切换。
- 最近使用栏略微降低饱和度，与主网格在视觉上区分开。

# 3.16.5 — 2026-11-04

- Consolidate the launcher into one grid. Keep recent apps stationary during continuous-grid organization and hide them in short compact windows.
- Put search above the fullscreen grid. Keep a compact search entry in small windows and show organization guidance only while editing.
- Mark folder merges with an outline and reorder targets with an insertion line. Update only the affected tiles.
- Prioritize appearance and browsing controls in Settings and move the frame overlay into advanced diagnostics.

<!-- summary-zh -->
- 合并为一套应用网格；连续浏览整理时常用栏不跳位，较矮的小窗自动隐藏常用栏。
- 全屏搜索移到顶部，小窗保留紧凑入口；整理提示只在整理时显示。
- 拖到中心以边框提示分组，拖到边缘以细线提示插入位置。
- 常用外观和浏览选项前置，帧率浮层移入高级诊断。

# 3.16.4 — 2026-11-04

- Frame overlay now uses the actual display-link period as its baseline, so ProMotion panels no longer report false drops when the system lowers its refresh rate.
- The overlay shows both the current window's drops and a running total, and it stops sampling while settings or the inspector are open.
- Experimental comparison builds no longer register the global hotkey, preventing shortcut conflicts with the main Aplo instance.

<!-- summary-zh -->
- 帧率浮层改用实际显示链路周期作为基准，ProMotion 屏幕降刷时不再误报掉帧。
- 浮层同时显示当前窗口与累计掉帧数，打开设置或应用速览时自动停止采样。
- 实验对比副本不再注册全局快捷键，避免与主程序冲突。

# 3.16.3 — 2026-11-04

- Keep SwiftUI as the default grid after the physical trackpad comparison showed similar scroll feel.
- Preserve the opt-in AppKit fullscreen vertical grid with folder previews, hover magnification, context menus and in-grid dragging. Dropping at the center groups apps; dropping at an edge reorders them. The recent-app row stays in place while dragging.

<!-- summary-zh -->
- 实体触控板对比中，两种网格的快速滚动手感接近，因此继续使用 SwiftUI 作为默认。
- 保留可选的 AppKit 全屏纵向网格，支持文件夹缩略图、悬停放大、右键菜单和网格内拖放。拖到中心分组，拖到边缘排序，常用栏在拖动时保持原位。

# 3.16.2 — 2026-11-04

- Add an optional frame-rate overlay (Appearance settings) reporting live fps, peak frame time and dropped frames, so scroll smoothness can be measured instead of guessed.
- Build the folder 3×3 preview from fixed stacks instead of a fixed-column grid, removing grid layout work from every folder tile on every pass.

<!-- summary-zh -->
- 外观设置新增「显示帧率与帧耗时」：实时显示帧率、单帧峰值与掉帧数，滑动是否顺畅可以直接测量。
- 文件夹的 3×3 预览改为固定栈佈局，不再在每次渲染时运行网格布局。

# 3.16.1 — 2026-11-04

- Trim the remaining per-tile work during fast trackpad scrolling: read the appearance bundle once per tile body, drop the redundant name tooltip when labels are visible, and skip magnification hit tests for an unchanged pointer position.

<!-- summary-zh -->
- 削减快速滑动时每个磁贴的剩余开销：外观参数每帧只读取一次，名称可见时不再重复注册提示气泡，指针位置未变时跳过放大命中测试。

# 3.16.0 — 2026-11-04

- Eliminate scroll hitching on high-refresh trackpads: coalesce raw scroll events to the display refresh rate, defer context menu construction until clicked, pre-chunk continuous vertical grid rows without intermediate allocations, and prune off-screen page hierarchies.

<!-- summary-zh -->
- 彻底解决高刷触控板快速滑动掉帧：将高频滚轮手势对齐到显示帧率，上下文右键菜单改为延迟求值，纵向连续滚动采用零堆分配行索引，并精简屏幕外页面层级。

# 3.15.9 — 2026-11-03

- Keep the page strip moving as one composited layer, so a page drag translates the finished image instead of redrawing every tile.
- Off-screen neighbour pages no longer build drag handles or drop targets, and hovering an icon only resizes the icon that actually changed.

<!-- summary-zh -->
- 翻页画布整体合成，拖动时平移已渲染图层，不再逐个重绘磁贴。
- 屏幕外的相邻页不再创建拖放句柄与投放目标；悬停放大只调整真正变化的图标。

# 3.15.8 — 2026-11-03

- Reading a ready icon no longer allocates a wake-up callback or touches the screen scale on every view pass, which removes per-frame work from scrolling.

<!-- summary-zh -->
- 读取已缓存图标时不再重复分配唤醒回调，也不再每帧查询屏幕缩放，降低滚动时的每帧开销。

# 3.15.7 — 2026-11-03

- Reduce scroll jank: icon identity checks no longer resolve bitmaps on every diff pass, the moving page strip composites as one layer, and label shadows pause during gestures.
- Keyboard-driven scrolling inside a page animates to the final selection instead of queueing conflicting jumps.

<!-- summary-zh -->
- 降低滚动卡顿：图标身份比对不再在每帧解析位图，翻页画布整体合成，手势期间暂停文字阴影。
- 分页内的键盘导航滚动改为平滑动画，快速按键不再排队冲突的跳转。

# 3.15.6 — 2026-11-03

- The system-last display ordering now applies to paged grids as well as continuous scrolling, without rewriting saved layouts.
- Folder sorting uses the same localized display names as the root grid, and multi-page page jumps animate with the spring transition.
- Slightly longer spring settle time removes a residual snap at the end of page gestures.

<!-- summary-zh -->
- 「系统应用排在最后」在网格分页模式下同样生效，仅调整显示顺序，不改写已保存布局。
- 文件夹内排序与根网格一致，按当前语言的显示名排序；跨多页跳转也使用弹簧动画。
- 弹簧动画收尾时间略微延长，消除翻页结束瞬间的像素吸附。

# 3.15.5 — 2026-11-03

- Add name sorting and non-system apps first to the Arrange menu. Back up the layout before saving the new order.
- Restore optional system-last display ordering without a separate system category.
- Use a spring transition for adjacent pages; jump directly across non-adjacent pages.

<!-- summary-zh -->
- 整理菜单新增「下载应用优先」和「按名称排序」，保存新顺序前先备份。
- 可在连续滚动时将系统应用排在最后，仍按用途分类。
- 相邻页使用弹簧动画，跨多页直接跳转。

# 3.15.4 — 2026-11-03

- Group built-in and installed apps by function, pin a recent-app row above the home grid, and resolve drag thumbnails only when dragging starts.

<!-- summary-zh -->
- 取消系统应用单独分组；主页顶部固定显示最近使用的一排图标。
- 滚动时不再为拖放层重复准备图标，拖动开始时才读取缩略图。

# 3.15.3 — 2026-11-03

- Restrict system classification to Apple bundles in macOS app locations and categorize Tailscale as networking.

<!-- summary-zh -->
- 修正系统应用识别：数据卷中的普通应用不归入系统区，保留 Safari 等系统自带应用；Tailscale 归入网络与浏览。

# 3.15.2 — 2026-11-03

- Preserve native trackpad momentum for vertical scrolling and render fixed-height lazy rows. Add recent launches and a system-app section to the vertical home view.
- Stack wide settings controls below labels and explain which choices each page reset affects.

<!-- summary-zh -->
- 优化纵向滚动，保留系统原生惯性。纵向主页新增最近使用和底部系统应用分区。
- 改善窄窗口设置排版，恢复默认前明确列出受影响的选项。

# 3.15.1 — 2026-11-03

- Add manual checks for published GitHub releases with a complete arm64 download. Show release notes and link to GitHub.

<!-- summary-zh -->
- 在「更新内容」页加入手动检查更新。发现新版时显示版本、预览版标识和更新说明，可前往 GitHub 下载。
- 仅在点击时联网，不自动下载或安装。

# 3.15.0 — 2026-11-03

- Add optional F4 and dwell-based hot corner entry points without changing system keyboard or Dock settings. F4 registration reports conflicts; Apple search keys may require Fn+F4.
- Add independent compact/fullscreen grid density, search category filters and folder-only vertical scrolling or paging. Grid reflow leaves stored layouts intact.
- Add opt-in multi-selection with batch dragging, grouping and folder/page moves, and whole-page drag reordering with arrow controls. Organization remains undoable and display layouts stay independent. Page reordering uses saved pages and is available with automatic grid density.
- Export native application file URLs during drags to support dropping installed apps onto the macOS Dock. Folders remain internal; external drags advertise copy, never file movement.
- Auto-dismiss informational notices while retaining errors, animate launch icons and editing hints with native layers, respect Reduce Motion, improve empty states and remember the last settings category.
- Cache filtered browsing layouts and display-page reflow; split application window, input, gesture and dialog responsibilities. Preserve legacy branding fields and storage identity.
- Add regression coverage for batch grouping at its original slot, single-step undo, layout isolation, page ordering, grid reflow, folder navigation, notice replacement, preference migration and search filtering.

<!-- summary-zh -->
- 新增可选 F4 呼出和屏幕热角；不改系统键盘或程序坞设置。
- 全屏与小窗可分别调整行列；搜索增加分类筛选，文件夹可独立选择纵向滚动或分页。
- 新增多选、批量拖动／分组／移入文件夹，以及整页拖动换序，均可撤销。页面换序需使用自动行列。
- 应用可原生拖到 macOS 程序坞；普通提示自动淡出，错误保留关闭按钮。
- 加入启动图标动画、整理轻微抖动和空态提示，并记住上次设置页面；系统“减少动态效果”会关闭这些动画。
- 保留原有数据位置、双布局及偏好，修复批量合并时的位置与成员一致性。

# 3.14.1 — 2026-11-03

- Store notification templates separately from interpolation arguments, localizing at render time. Preserve app names and system error details verbatim and support language changes while a message is visible.
- Translate the empty-folder-name validation and display recorded / legacy shortcut key names according to the current language, without migrating saved bindings.
- Inset folder count badges and constrain their width inside the icon, including small icons and large text.
- Add localization regressions for import counts, shortcut confirmation, save/export/action/launch failures, literal percent markers and language switching.

<!-- summary-zh -->
- 修复英文提示中夹杂中文的问题；切换语言后，屏幕上的消息会同步更新，应用名和错误详情保留原文。
- 补全文件夹空名称提示，快捷键的空格／回车名称随界面语言显示，原快捷键保持不变。
- 文件夹数量角标移入图标内部，小图标或大字号下也不会向外溢出。

# 3.14.0 — 2026-11-02

- Guard empty application names and malformed folder merges. Use a private, no-follow installer lock and UID-scoped process matching; preserve personal-directory installations and fall back when shared installation is unavailable.
- Resize backup previews, adapt the settings sidebar to language and text scale, share actual label styles with comparison previews, and add settings search, scoped reset, live appearance preview and hidden-only filtering with app icons.
- Set an icon cache budget of 48 MiB / 160 entries, render immutable thumbnails sized for current scale and magnification on the serial worker and remove full-catalog warmup. Disable pointer tracking when hover magnification is off. Debounce FSEvents discovery; retain incomplete-scan layout protection.
- Separate hide-after-launch from desktop-click dismissal, preserving migrated preferences.
- Add Space app metadata, package/path/Terminal context actions, confirmed app recycling, a bounded arithmetic parser and confirmed system commands. Empty Trash is restricted to the current user's local Trash. Lock Screen explains the native keyboard shortcut when CGSession is unavailable.
- Add user-facing Chinese release summaries alongside developer records. No claim is made about a fixed memory-saving percentage or measured trackpad frame rate.

<!-- summary-zh -->
- 修复特殊应用名称及异常合并数据的崩溃隐患，改进安装锁、多用户处理与安装路径选择。
- 放大备份预览；设置支持搜索、本页重置、隐藏筛选和外观实时预览。大字号侧栏与大小对比更准确。
- 图标缓存有容量上限，关闭悬停放大后停止对应追踪，安装或卸载应用后自动刷新。
- 新增空格速览、右键高级操作、算式计算，以及执行前确认的系统指令；启动后自动收起可独立设置。
- 新系统无法直接锁屏时提示系统快捷键；清空废纸篓仅处理本机当前用户目录，无法撤销。

# 3.13.1 — 2026-11-02

- Leave the folder navigation context when hiding its final visible child, so returning to the root free canvas uses root coordinates. Preserve the hidden folder and positions in saved layouts.

<!-- summary-zh -->
修复隐藏文件夹内最后一个应用后，返回主界面时位置不正确的问题。原分组和坐标继续保留。

# 3.13.0 — 2026-11-02

- Replace apps with new folders in their original page and slot, preserving free-placement coordinates and the other display layout.
- Navigate free layouts using actual tile coordinates in either direction. Reveal keyboard selections in the native scroll view and show a lightweight keyboard-only focus ring.
- Add bounded, session-local organization undo/redo (Command-Z / Shift-Command-Z). Text editors retain their native undo behavior; inventory changes invalidate stale layout history.
- Hide apps from browsing and search without changing stored folders or positions. Manage hidden apps in Settings; manual backups include visibility choices.
- Browse automatic and manual backup history, preview both layouts, and restore through validated import. Cleanup moves older automatic backups to Trash, retains the latest 20, and preserves manual snapshots.
- Generate in-app update history from the bundled CHANGELOG.

<!-- summary-zh -->
- 新建文件夹保留原位置，方向键按照图标实际位置导航。
- 新增撤销／重做、隐藏应用管理，以及可预览和恢复的备份历史。
- 全屏与小窗口继续独立保存布局。

# 3.12.2 — 2026-11-01

- Preserve unknown applications, folders and positions in both layouts when organizing after incomplete discovery. Archive before the first write during an untrusted inventory and before confirmed removals; stop safely if the backup fails.
- Stage clean app bundles and verify signatures before replacement. Roll back the prior bundle and backed-up user state if installed verification or launch checks fail; serialize local installations.
- Run source tests and signed app builds on every main-branch push and pull request, including Python installer failure-injection tests.
- Measure search independently with an optimized benchmark. Prepare immutable pinyin/alias indices alongside discovery on a background task; keep low-latency queries synchronous and commit inventory/index together with generation checks.

<!-- summary-zh -->
- 扫描不完整时保护原布局，整理和升级前自动备份。
- 安装失败时恢复旧版本，并加强自动检查。
- 在后台准备搜索索引，减少界面等待。

# 3.12.1 — 2026-11-01

- Remove the central header photo and its size control; retain the Aplo title and existing saved preferences.
- Isolate hover magnification to one icon’s original bounds. Gaps and adjacent icons remain at normal size.
- Use consistent 32-point fullscreen / 24-point compact outer margins and a 16-point header gap; share geometry with paging and drag targets.

# 3.12.0 — 2026-11-01

- Diff preference side effects; debounce continuous-value saves and flush them on quit. Avoid redundant frame updates and menu rebuilds.
- Bound and cache resolved-language translations, reuse tile names, narrow tile inputs and icon render identities, and prune stale drag feedback.
- Prefetch native icons on a serial worker, prioritize visible requests, and deliver readiness notifications only to affected tiles.
- Scan once at startup; throttle repeated panel-open scans to 20 seconds. Add an immediate refresh menu entry; imports and failure recovery still force discovery.
- Normalize search variants once, pre-expand alias entries, and keep compact layout files while preserving readable exports.
- Use SwiftPM for incremental app builds and XCTest regression suites; make build/test/install/package scripts executable.

# 3.11.2 — 2026-11-01

- Suspend hover magnification during scrolling and resume after motion stops, avoiding repeated geometry traversal and animation replacement during momentum.
- Use preload-aware viewport updates for free placement instead of rebuilding its visible tiles for every pixel; large jumps and viewport resizing update immediately.
- Defer catalog commits and icon prewarming during continuous scrolling. Cache native icon view content in backing layers.
- Preserve paging choices, scroll sensitivity, application layouts and preferences.

# 3.11.0 — 2026-10-20

- Require a completed, trustworthy inventory before restoring layouts. Incomplete application scans retain existing entries and both layouts; confirmed removals archive the prior layout before saving.
- Export full-screen and compact arrangement choices with layout backups; restore them with coordinates. Legacy backups retain the current presentation choice.
- Reject oversized backup files before allocation, cap streamed reads and encoded output, and parse backups and legacy imports off the main actor. Add cancellable import status, bounded archive/database work and a 30-second legacy read deadline.
- Cull free-canvas tiles outside the viewport plus preload margin, keep dragged tiles alive, and protect direct free dragging from background inventory updates.
- Recognize Apple-silicon iPhone/iPad WrappedBundle installations without treating them as corrupt Mac app bundles.
- Add regression coverage for the review's data-loss cases, old backup compatibility, cancelled/timed-out imports and free-drag update deferral.

# 3.10.0 — 2026-10-19

- Read modern Apple InfoPlist.loctable localization tables, including mac-specific overrides, alongside legacy InfoPlist.strings. Honor the selected application language during background discovery.
- Retain original bundle and file names as searchable aliases when displaying translated app names; preserve bundle identifiers, folders and ordering.
- Enable direct dragging in Free Placement without first entering edit mode. Add explicit Move and Arrange controls and selected-mode feedback; each display mode retains its own positions.

# 3.9.0 — 2026-10-19

- Move UI-triggered application discovery and metadata checks off the main actor. Present cached applications immediately; accept only the latest scan and preserve queries typed while it runs.
- Avoid republishing unchanged inventories, rebuilding their search indices or restarting icon warmup. Defer completed inventory updates during native dragging and page transitions.
- Replace per-app nested SwiftUI icon hosts with lightweight NSImageViews. Keep SwiftUI only for composite folder thumbnails and retain Retina images and layer magnification.
- Cache resolved label fonts and pace icon warmup one image at a time, pausing during native dragging/page transitions.

# 3.8.1 — 2026-10-19

- Isolate drag-destination feedback in per-tile observable state. Crossing destinations no longer publishes changes to the entire grid, labels or search field.
- Suppress SwiftUI hover state and unnecessary magnification scans during native icon dragging; retain direct AppKit drag tracking and existing drop behavior.
- Add rapid-destination, unaffected-tile, stale-exit and merge-to-reorder regression checks.

# 3.8.0 — 2026-10-19

- Expand full-screen grids across available screen width with adaptive column counts; use the available height for horizontal continuous browsing.
- Save independent full-screen and compact orders, folders and free positions atomically in the existing layout.json. Legacy layouts and positions seed full screen; compact starts as a regular grid.
- Retain independent arrangement choices, both layouts in exports/restores, and application reconciliation for each profile. Display switches clear transient drag, folder and scroll state.
- Match native drag targets and keyboard navigation to the actual adaptive grid geometry.

# 3.7.1 — 2026-10-19

- Remove full-tile selection/drop borders, checkmarks and edit handles; retain accessible selection semantics.
- Preview actual application thumbnails during folder creation/join instead of a folder symbol; dim the source icon while dragging.
- Cache unchanged native icon hosting content and coalesce pointer events to the latest sample per main-loop turn.
- Tighten horizontal grid width and row/column spacing without changing stored order or positions.

# 3.7.0 — 2026-10-19

- Replace isolated hover zoom with distance-based native layer magnification for the pointed icon and nearby neighbors.
- Enable direct native drag initiation in manual grids and show folder-creation/join feedback over center drop targets.
- Remove label/header/toolbar dark text backing, retain the high-contrast Settings button, and add app-label font, weight and color preferences.
- Add Traditional Chinese display using the system transform without rewriting personal folder names or layout data.

# 3.6.1 — 2026-10-18

- Add Dock-only, menu-bar-only and both access-point choices; retain both for existing preferences.
- Apply activation policy and status-item visibility without replacing user layout, identity or data paths. Keep Settings open during the activation-policy transition.

# 3.6.0 — 2026-10-18

- Apply sensitivity to native continuous scroll event deltas while retaining phases and momentum. Accumulate fractional integer-pixel deltas, retain fixed-point precision, and clear stale carry on direction reversal.
- Resize compact windows and persist dimensions per screen; add an explicit bottom-right resize handle and native minimization.
- Keep a window on its desktop, with outside-click or Esc-only dismissal. Pinning defaults to Esc-only and preserves the screen; launching apps retains Esc-only panels.
- Move Search, Settings and Arrange together between top and bottom toolbars.
- Add spring icon hover magnification, press feedback and scale/fade opening animation, respecting Reduce Motion.
- Allow 0–100% transparency for solid and glass backgrounds; keep the Settings button independently bright and backed by a contrasting capsule.

# 3.5.0 — 2026-10-18

- Fix size-preview sheet focus changes hiding the launcher; keep the parent visible through presentation.
- Display Aplo in the Dock and retain menu-bar and global-hotkey access.
- Move search into a collapsible bottom-left control; retain centered bottom Settings.
- Add selectable free placement, grid editing and backup-before-shuffle. Free coordinates are normalized, bounded, and included in layout backups; grid order and folders remain available.
- Cache derived application containers and remove hover animation during continuous scrolling. Free canvases bypass paged gesture interception.

# Aplo 更新记录

## 3.4.1 · 2026-10-17

- 小窗口与设置标题区域可拖动，按屏幕记住位置并支持重置。
- 顶部图标和名称居中排列，设置入口移至底部正中央。
- 顶部图标和名称可独立按百分比调整大小，不影响应用网格。

## 3.4.0 · 2026-10-17

- 程序坞：隐藏、跟随窗口、显示，仅在面板打开时临时生效，收起后恢复。
- 界面语言：跟随系统、简体中文、English，支持即时切换菜单、设置和提示。
- 色盲友好：标准、红绿友好、蓝黄友好、单色高对比；选中状态同时使用边框与勾选。
- 图标 50–150%、面板与设置文字 80–140%，在独立窗口对比当前和调整后的效果，确认后应用。
- 旧图标大小迁移为相近百分比；横向网格在大尺寸下自动减少行数，避免裁切。
- 连续浏览时系统应用稳定置后：纵向在底部、横向在最右侧；保留原布局与文件夹。
- 设置新增“更新内容”，可查看本版本与之前版本的主要变化。

## 3.3.0

- 独立选择连续滚动／分页切换，以及左右／上下方向。
- 原生连续滚动可停留在任意位置，不吸附整页；保留原来的分页布局。

## 3.2.4

- 明确选择左右或上下翻页；修正相邻页面的连续衔接。
# 3.11.1 · 2026-10-31

- 打开面板时直接复用系统原生多分辨率图标，移除主线程逐个强制重绘 384 像素位图的开销。
- 保留原生高清图标、内存缓存及应用更新时的图标失效处理；布局和偏好格式不变。

