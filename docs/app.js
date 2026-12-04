(() => {
  // Same operators and precedence as the Mac app. This parser never executes code.
  function calculate(input) {
    const query = input.trim().normalize("NFKC");
    if (query.length > 257 || (!query.startsWith("=") && !/[+*/×÷^%-]/.test(query))) return null;
    const source = query.replace(/^=/, "").replace(/×/g, "*").replace(/÷/g, "/");
    const tokens = source.match(/\d+(?:\.\d*)?|\.\d+|\S/g) ?? [];
    const precedence = { "+": 1, "-": 1, "*": 2, "/": 2, "%": 2, "^": 3 };
    const operations = {
      "+": (a, b) => a + b, "-": (a, b) => a - b, "*": (a, b) => a * b,
      "/": (a, b) => a / b, "%": (a, b) => a % b, "^": (a, b) => a ** b
    };
    let position = 0;

    function read(minimum = 1, depth = 0) {
      if (depth >= 32) return NaN;
      const token = tokens[position++];
      let value;
      if (token === "+" || token === "-") {
        value = read(3, depth + 1) * (token === "-" ? -1 : 1);
      } else if (token === "(") {
        value = read(1, depth + 1);
        if (tokens[position++] !== ")") return NaN;
      } else {
        value = /^\d|^\.\d/.test(token ?? "") ? Number(token) : NaN;
      }

      while (Number.isFinite(value) && precedence[tokens[position]] >= minimum) {
        const operator = tokens[position++];
        const right = read(precedence[operator] + (operator === "^" ? 0 : 1), depth + 1);
        if (!Number.isFinite(right)) return NaN;
        value = operations[operator](value, right);
      }
      return value;
    }

    const value = read();
    return position === tokens.length && Number.isFinite(value) ? String(Number(value.toPrecision(14))) : null;
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { calculate };
    return;
  }

  const APPS = [
    { id: "xcode", zh: "开发工作台", en: "Studio IDE", py: "kaifagongzuotai kfgzt studio ide xcode", cat: "dev", color: "linear-gradient(145deg, #2563eb, #1d4ed8)", icon: "⌘" },
    { id: "term", zh: "终端", en: "Terminal", py: "zhongduan zd terminal shell", cat: "dev", color: "linear-gradient(145deg, #1e293b, #0f172a)", icon: ">_" },
    { id: "notes", zh: "备忘录", en: "Notes", py: "beiwanglu bwl notes", cat: "prod", color: "linear-gradient(145deg, #f59e0b, #d97706)", icon: "✎" },
    { id: "browser", zh: "浏览器", en: "Browser", py: "liulanqi llq safari browser", cat: "prod", color: "linear-gradient(145deg, #0ea5e9, #0284c7)", icon: "◎" },
    { id: "folder-work", isFolder: true, zh: "效率与笔记", en: "Productivity", py: "xiaolvyubiji xlybj folder", cat: "prod", children: [
      { id: "cal", zh: "日历", en: "Calendar", py: "rili rl calendar", cat: "prod", color: "linear-gradient(145deg, #ef4444, #dc2626)", icon: "31" },
      { id: "mail", zh: "邮件", en: "Mail", py: "youjian yj mail", cat: "prod", color: "linear-gradient(145deg, #3b82f6, #2563eb)", icon: "✉" },
      { id: "remind", zh: "提醒事项", en: "Reminders", py: "tixingshixiang txsx reminders", cat: "prod", color: "linear-gradient(145deg, #10b981, #059669)", icon: "✓" },
      { id: "freeform", zh: "无边记", en: "Freeform", py: "wubianji wbj freeform", cat: "design", color: "linear-gradient(145deg, #8b5cf6, #6d28d9)", icon: "∞" }
    ]},
    { id: "design", zh: "矢量画板", en: "Vector Canvas", py: "shilianghuaban slhb vector design", cat: "design", color: "linear-gradient(145deg, #ec4899, #db2777)", icon: "◈" },
    { id: "photos", zh: "图库与调色", en: "Photo Lab", py: "tukuyutiaose tkyts photo", cat: "design", color: "linear-gradient(145deg, #a855f7, #7e22ce)", icon: "✿" },
    { id: "music", zh: "音乐", en: "Music", py: "yinyue yy music", cat: "design", color: "linear-gradient(145deg, #f43f5e, #e11d48)", icon: "♫" },
    { id: "monitor", zh: "活动监视器", en: "Activity Monitor", py: "huodongjianshiqi hdjsq activity monitor", cat: "sys", color: "linear-gradient(145deg, #14b8a6, #0d9488)", icon: "∿" },
    { id: "git", zh: "版本仓库", en: "Git Client", py: "banbencangku bbck git", cat: "dev", color: "linear-gradient(145deg, #f97316, #ea580c)", icon: "⎇" },
    { id: "files", zh: "访达", en: "Finder", py: "fangda fd finder files", cat: "sys", color: "linear-gradient(145deg, #38bdf8, #2563eb)", icon: "⊞" },
    { id: "prefs", zh: "系统设置", en: "System Settings", py: "xitongshezhi xtsz settings", cat: "sys", color: "linear-gradient(145deg, #64748b, #475569)", icon: "⚙" }
  ];

  const COMMANDS = {
    lock: { zhTitle: "锁屏", enTitle: "Lock Screen", zhDesc: "执行前弹窗确认，默认焦点为取消防误触。", enDesc: "Asks for confirmation first; Cancel is default." },
    sleep: { zhTitle: "休眠", enTitle: "Sleep Mac", zhDesc: "让这台 Mac 进入休眠；执行前需确认。", enDesc: "Puts this Mac to sleep after explicit confirmation." },
    trash: { zhTitle: "清空本机废纸篓", enTitle: "Empty Local Trash", zhDesc: "仅清理当前用户 ~/.Trash，不触碰外置磁盘。", enDesc: "Empties ~/.Trash only; never touches external drives." }
  };

  const SETTINGS_CARDS = {
    general: {
      zhTitle: "通用 · 窗口模式、程序坞入口与界面语言",
      enTitle: "General · Window mode, Dock access & language",
      rows: [
        { zh: "当前窗口模式", en: "Current Window Mode", valZh: "居中小面板 · 切换全屏", valEn: "Compact Panel · Full Screen" },
        { zh: "收起方式", en: "Dismissal Style", valZh: "点击外部收起 ⌄", valEn: "Click Outside ⌄" },
        { zh: "Aplo 入口位置", en: "Entry Points", valZh: "两处都显示 ⌄", valEn: "Dock & Menu Bar ⌄" },
        { zh: "界面语言", en: "Language", valZh: "跟随系统 / 简 / 繁 / EN ⌄", valEn: "System / 中文 / EN ⌄" }
      ]
    },
    appearance: {
      zhTitle: "外观 · 毛玻璃背景、主题配色与应用名称字体",
      enTitle: "Appearance · Frosted glass, theme & label typography",
      rows: [
        { zh: "背景透明度与样式", en: "Backdrop & Opacity", valZh: "通透玻璃 · 60%", valEn: "Frosted Glass · 60%" },
        { zh: "外观主题", en: "Theme", valZh: "跟随系统 | 浅色 | 深色", valEn: "System | Light | Dark" },
        { zh: "应用名称字体与字重", en: "Label Font & Weight", valZh: "系统字体 · 常规 ⌄", valEn: "System Font · Regular ⌄" },
        { zh: "色盲友好配色", en: "Accessible Palette", valZh: "标准 / 红绿 / 蓝黄 / 高对比 ⌄", valEn: "Standard / Accessible ⌄" }
      ]
    },
    layout: {
      zhTitle: "布局 · 图标文字比例、排列方式与网格密度",
      enTitle: "Layout · Scaling, arrangement & grid density",
      rows: [
        { zh: "图标与文字缩放", en: "Icon & Label Scale", valZh: "100% / 100% · 实时对比", valEn: "100% / 100% · Live Compare" },
        { zh: "移动与排列（全屏/小窗独立）", en: "Arrangement (Per Mode)", valZh: "网格排列 | 自由放置", valEn: "Grid | Free Placement" },
        { zh: "小窗口与全屏网格密度", en: "Custom Grid Density", valZh: "列数 自动 ⌄ · 行数 自动 ⌄", valEn: "Columns Auto ⌄ · Rows Auto ⌄" }
      ]
    },
    shortcuts: {
      zhTitle: "操作 · 全局呼出键、滚动手势、动效与界面音效",
      enTitle: "Interaction · Hotkeys, scrolling, haptics & sounds",
      rows: [
        { zh: "全局呼出快捷键", en: "Global Hotkey", valZh: "⌃  ⌥  空格", valEn: "⌃  ⌥  Space" },
        { zh: "浏览方式与方向", en: "Navigation & Axis", valZh: "连续滚动 · 左右/上下", valEn: "Continuous · Horizontal/Vertical" },
        { zh: "触控板震动反馈 & 悬停放大", en: "Trackpad Haptics & Magnify", valZh: "已开启 ✓", valEn: "Enabled ✓" },
        { zh: "打开/收起/翻页音效", en: "System Sound Effects", valZh: "Submarine ⌄  ▶ 试听", valEn: "Submarine ⌄  ▶ Preview" }
      ]
    },
    backup: {
      zhTitle: "备份与恢复 · 自动历史、JSON 快照与旧版导入",
      enTitle: "Backup & Restore · History, JSON & Legacy Launchpad",
      rows: [
        { zh: "自动历史与手动快照", en: "Snapshots & History", valZh: "保留最近 20 份自动备份", valEn: "Keeps 20 recent auto-backups" },
        { zh: "双布局预览与恢复", en: "Dual-Profile Restore", valZh: "导出备份… / 恢复备份…", valEn: "Export JSON… / Restore…" },
        { zh: "旧版 Launchpad 导入", en: "Legacy Launchpad Import", valZh: "支持 .db / .lmy / .zip", valEn: "Supports .db / .lmy / .zip" }
      ]
    }
  };

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => Array.from(document.querySelectorAll(selector));
  const root = document.documentElement;
  const input = $("#demoSearchInput");
  const grid = $("#demoGrid");
  const chips = $("#demoChips");
  const inlineCard = $("#demoInlineCard");
  const inlineAction = $("#demoInlineAction");
  const back = $("#demoBackBtn");
  const clear = $("#demoClearBtn");
  const tabs = $$("[data-stage-tab]");
  const settingsNav = $$(".sim-nav-item");
  const translations = $$("[data-en], [data-placeholder-zh], [data-label-zh]").map((element) => ({
    element,
    chinese: element.dataset.zh ?? element.textContent.trim(),
    markup: element.childElementCount ? [...element.childNodes] : null
  }));
  const categories = {
    all: ["全部", "All"], dev: ["开发工具", "Developer"], prod: ["效率办公", "Productivity"],
    design: ["创意设计", "Creative"], sys: ["系统实用", "Utilities"]
  };
  const normalize = (value) => value.normalize("NFKC").toLowerCase();
  const apps = APPS.flatMap((item) => item.children ?? item);
  const index = apps.map((app) => ({ app, terms: [app.zh, app.en, app.py].map(normalize) }));

  let english = false;
  let folder = null;
  let category = "all";
  let settingsPage = "appearance";
  let lastQuery = "";
  let result = {};
  let renderedItems;
  const t = (zh, en) => english ? en : zh;
  const name = (app) => t(app.zh, app.en);

  function resolve(query) {
    const token = query.slice(1).trim();
    const key = query.startsWith("/") && token
      ? Object.keys(COMMANDS).find((command) => command.startsWith(token))
      : Object.keys(COMMANDS).find((command) => command === query);
    if (key) return { key, command: COMMANDS[key] };
    const value = calculate(query);
    if (value !== null) return { value };
    const matches = index.filter(({ terms }) => terms.some((term) => term.includes(query))).map(({ app }) => app);
    return { matches };
  }

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }

  function renderInline() {
    const { command, key, value } = result;
    inlineCard.hidden = !command && value === undefined;
    if (inlineCard.hidden) return;
    $("#demoInlineSymbol").textContent = command ? "/" : "=";
    $("#demoInlineTitle").textContent = command ? `/${key} · ${t(command.zhTitle, command.enTitle)}` : `= ${value}`;
    $("#demoInlineSub").textContent = command
      ? t("网页仅预览，系统操作请在 Mac 应用内使用。", "Browser preview only. Run system actions in the Mac app.")
      : t("按回车或点击按钮复制结果。", "Press Return or click Copy.");
    inlineAction.textContent = command ? t("确认预览", "Preview confirmation") : t("复制结果", "Copy");
  }

  function tileFor(app) {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "demo-tile";
    tile.dataset.app = app.id;
    const icon = document.createElement("span");
    icon.className = app.children ? "demo-folder-icon" : "demo-app-icon";
    icon.setAttribute("aria-hidden", "true");
    if (app.children) {
      for (const child of app.children) {
        const dot = document.createElement("span");
        dot.className = "mini-dot";
        dot.style.background = child.color;
        icon.append(dot);
      }
      const count = document.createElement("span");
      count.className = "folder-count-badge";
      count.textContent = app.children.length;
      icon.append(count);
    } else {
      icon.style.background = app.color;
      icon.textContent = app.icon;
    }
    const rank = document.createElement("span");
    rank.className = "cmd-badge";
    rank.setAttribute("aria-hidden", "true");
    const label = document.createElement("span");
    label.className = "demo-app-name";
    tile.append(rank, icon, label);
    return { app, tile, rank, label };
  }

  const tiles = new Map([...apps, ...APPS.filter((app) => app.children)].map((app) => [app.id, tileFor(app)]));
  const chipButtons = new Map(Object.keys(categories).map((key) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "demo-chip";
    button.dataset.category = key;
    chips.append(button);
    return [key, button];
  }));

  function renderChips(matches) {
    chips.hidden = !matches?.length;
    if (chips.hidden) return;
    const counts = { all: matches.length };
    for (const app of matches) counts[app.cat] = (counts[app.cat] ?? 0) + 1;
    for (const [key, button] of chipButtons) {
      button.hidden = !counts[key];
      button.classList.toggle("active", key === category);
      button.setAttribute("aria-pressed", String(key === category));
      button.textContent = `${t(...categories[key])} · ${counts[key] ?? 0}`;
    }
  }

  function renderLauncher() {
    const matches = lastQuery ? result.matches : undefined;
    const open = !lastQuery && folder;
    const items = lastQuery
      ? (category === "all" ? matches : matches?.filter((app) => app.cat === category))
      : open ? folder.children : APPS;

    $("#demoWinTitle").textContent = open ? name(folder) : "Aplo";
    back.hidden = !open;
    $("#demoGridWrap").classList.toggle("demo-folder-drawer", Boolean(open));
    renderInline();
    renderChips(matches);
    $("#demoEmpty").hidden = !items || items.length > 0;
    grid.hidden = !items?.length;
    if (items && (items.length !== renderedItems?.length || items.some((app, i) => app !== renderedItems[i]))) {
      const visible = new Set(items);
      for (const app of renderedItems ?? []) {
        if (!visible.has(app)) tiles.get(app.id).tile.remove();
      }
      items.forEach((app, i) => {
        const { tile, rank } = tiles.get(app.id);
        rank.hidden = i >= 9;
        rank.textContent = `⌘${i + 1}`;
        const current = grid.children[i];
        if (tile !== current) grid.insertBefore(tile, current ?? null);
      });
      renderedItems = items;
    }
    const count = items?.reduce((sum, item) => sum + (item.children?.length ?? 1), 0);
    $("#demoAppCount").textContent = count === undefined ? "" : t(`${count} 个应用`, `${count} ${count === 1 ? "app" : "apps"}`);
  }

  function updateSearch() {
    const query = normalize(input.value.trim());
    const empty = !input.value;
    if (clear.hidden !== empty) clear.hidden = empty;
    if (query === lastQuery) return;
    lastQuery = query;
    category = "all";
    result = query ? resolve(query) : {};
    renderLauncher();
  }

  function renderSettings() {
    const { zhTitle, enTitle, rows } = SETTINGS_CARDS[settingsPage];
    $("#simPageTitle").textContent = t(zhTitle, enTitle);
    $("#simRowsContainer").replaceChildren(...rows.map(({ zh, en, valZh, valEn }) => {
      const row = document.createElement("div");
      const title = document.createElement("span");
      const value = document.createElement("span");
      row.className = "sim-row";
      value.className = "sim-dropdown-pill";
      title.textContent = t(zh, en);
      value.textContent = t(valZh, valEn);
      row.append(title, value);
      return row;
    }));
    for (const button of settingsNav) {
      const active = button.dataset.cat === settingsPage;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    }
  }

  function updateThemeLabel() {
    const light = root.dataset.theme === "light";
    $("#themeToggle span").textContent = light ? t("深色", "Dark") : t("浅色", "Light");
    $("#themeToggle").setAttribute("aria-label", light
      ? t("切换深色主题", "Switch to dark theme") : t("切换浅色主题", "Switch to light theme"));
  }

  function updateModeLabel() {
    const full = $("#desktopStage").classList.contains("is-fullscreen");
    $("#modeToggleBtn").textContent = full ? t("切换小面板", "Compact Mode") : t("切换全屏", "Full Screen");
  }

  function applyLanguage() {
    root.lang = t("zh-CN", "en");
    for (const { element: el, chinese, markup } of translations) {
      const d = el.dataset;
      if (d.en !== undefined) {
        if (!english && markup) el.replaceChildren(...markup);
        else el.textContent = t(chinese, d.en);
      }
      if (d.placeholderZh) el.placeholder = t(d.placeholderZh, d.placeholderEn);
      if (d.labelZh) el.setAttribute("aria-label", t(d.labelZh, d.labelEn));
    }
    $("#langToggle").textContent = t("EN", "中文");
    $("#langToggle").setAttribute("aria-label", t("Switch to English", "切换到中文"));
    for (const { app, label } of tiles.values()) label.textContent = name(app);
    updateThemeLabel();
    updateModeLabel();
    renderLauncher();
    renderSettings();
  }

  function selectTab(tab) {
    const settings = tab === "settings";
    for (const button of tabs) {
      const active = button.dataset.stageTab === tab;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    }
    $("#launcherWindow").hidden = settings;
    $("#launcherSubControls").hidden = settings;
    $("#settingsWindow").hidden = !settings;
  }

  $("#themeToggle").onclick = () => {
    root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
    updateThemeLabel();
  };
  $("#langToggle").onclick = () => {
    english = !english;
    applyLanguage();
  };
  for (const button of tabs) button.onclick = () => selectTab(button.dataset.stageTab);
  for (const button of settingsNav) button.onclick = () => {
    settingsPage = button.dataset.cat;
    renderSettings();
  };
  $("#demoOpenSettingsBtn").onclick = () => {
    selectTab("settings");
    tabs.find((tab) => tab.dataset.stageTab === "settings").focus();
  };
  const toggleSize = () => {
    $("#desktopStage").classList.toggle("is-fullscreen");
    updateModeLabel();
  };
  $("#modeToggleBtn").onclick = toggleSize;
  $("#demoExpandBtn").onclick = toggleSize;
  $("#cmdBadgeBtn").onclick = (event) => {
    event.currentTarget.setAttribute("aria-pressed", String(grid.classList.toggle("show-cmd")));
  };
  const slider = $("#alphaSlider");
  slider.oninput = () => {
    $("#alphaValue").textContent = `${slider.value}%`;
    $("#launcherWindow").style.setProperty("--panel-alpha", 1 - Number(slider.value) * 0.008);
  };
  input.oninput = (event) => {
    if (!event.isComposing) updateSearch();
  };
  input.addEventListener("compositionend", updateSearch);
  input.onkeydown = (event) => {
    if (event.key === "Enter" && !event.isComposing && result.value !== undefined) {
      event.preventDefault();
      inlineAction.click();
    }
  };
  clear.onclick = () => {
    input.value = "";
    updateSearch();
    input.focus();
  };
  back.onclick = () => {
    const previous = folder;
    folder = null;
    renderLauncher();
    tiles.get(previous?.id)?.tile.focus();
  };
  chips.onclick = (event) => {
    const key = event.target.closest("[data-category]")?.dataset.category;
    if (!key || key === category) return;
    category = key;
    renderLauncher();
  };
  grid.onclick = (event) => {
    const tile = event.target.closest(".demo-tile");
    const app = tiles.get(tile?.dataset.app)?.app;
    if (!app) return;
    if (app.children) {
      folder = app;
      renderLauncher();
      back.focus();
    } else if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const icon = tile.querySelector(".demo-app-icon");
      icon.getAnimations().forEach((animation) => animation.cancel());
      icon.animate([
        { transform: "scale(1)", opacity: 1 },
        { transform: "scale(1.45)", opacity: 0.45, offset: 0.55 },
        { transform: "scale(1)", opacity: 1 }
      ], { duration: 380, easing: "ease-out" });
    }
  };
  inlineAction.onclick = async () => {
    const current = result;
    if (current.command) {
      inlineAction.textContent = t("✓ 默认取消", "✓ Cancel is default");
    } else if (current.value !== undefined) {
      const ok = await copy(current.value);
      if (current === result) inlineAction.textContent = ok ? t("✓ 已复制", "✓ Copied") : t("请手动复制", "Copy manually");
    }
  };
  for (const button of $$(".prompt-chip")) button.onclick = () => {
    selectTab("launcher");
    folder = null;
    category = "all";
    input.value = button.dataset.query;
    if (normalize(input.value.trim()) === lastQuery) renderLauncher();
    updateSearch();
  };
  for (const button of $$("[data-copy]")) button.onclick = async () => {
    button.disabled = true;
    const label = translations.find(({ element }) => element === button).chinese;
    const ok = await copy(button.closest(".code-block").querySelector("pre").textContent.trim());
    button.textContent = ok ? t("✓ 已复制", "✓ Copied") : t("请手动复制", "Copy manually");
    setTimeout(() => {
      button.textContent = t(label, button.dataset.en);
      button.disabled = false;
    }, 1600);
  };

  slider.oninput();
  applyLanguage();
})();
