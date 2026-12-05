(() => {
  const ICONS = {
    ide: `<svg viewBox="0 0 32 32" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="6" width="24" height="20" rx="4" fill="rgba(255,255,255,0.14)"/><path d="M11 13l-3 3 3 3M21 13l3 3-3 3M17.5 11.5l-3 9"/></svg>`,
    term: `<svg viewBox="0 0 32 32" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="6" width="24" height="20" rx="4" fill="rgba(99,212,191,0.16)" stroke="rgba(255,255,255,0.65)"/><path d="M9.5 13l4 3.5-4 3.5"/><path d="M16.5 20h6" stroke="#63d4bf"/></svg>`,
    notes: `<svg viewBox="0 0 32 32" fill="none"><rect x="6" y="5" width="20" height="22" rx="4" fill="rgba(255,255,255,0.92)"/><path d="M6 9a4 4 0 014-4h12a4 4 0 014 4v2H6V9z" fill="#f59e0b"/><path d="M10 15h12M10 19h12M10 23h8" stroke="#94a3b8" stroke-width="1.8" stroke-linecap="round"/></svg>`,
    browser: `<svg viewBox="0 0 32 32" fill="none" stroke="#fff" stroke-width="2"><circle cx="16" cy="16" r="11" fill="rgba(255,255,255,0.15)"/><polygon points="19.8,12.2 17.2,17.2 12.2,19.8 14.8,14.8" fill="#fff" stroke="none"/><circle cx="16" cy="16" r="1.5" fill="#0284c7" stroke="none"/></svg>`,
    cal: `<svg viewBox="0 0 32 32" fill="none"><rect x="5" y="6" width="22" height="21" rx="4.5" fill="#fff"/><path d="M5 10.5A4.5 4.5 0 019.5 6h13A4.5 4.5 0 0127 10.5V12H5v-1.5z" fill="#ef4444"/><text x="16" y="23.5" text-anchor="middle" fill="#0f172a" font-size="11" font-weight="800" font-family="-apple-system,sans-serif">12</text></svg>`,
    mail: `<svg viewBox="0 0 32 32" fill="none" stroke="#fff" stroke-width="2.1" stroke-linejoin="round"><rect x="4" y="7.5" width="24" height="17" rx="3.5" fill="rgba(255,255,255,0.18)"/><path d="M5.5 9.5L16 17.5 26.5 9.5"/></svg>`,
    remind: `<svg viewBox="0 0 32 32" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11.5" r="2" fill="#fff" stroke="none"/><path d="M16 11.5h9"/><circle cx="11" cy="20.5" r="2" fill="#fff" stroke="none"/><path d="M16 20.5h9"/></svg>`,
    canvas: `<svg viewBox="0 0 32 32" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"><path d="M8 22c3-8 13-12 16-4s-9 9-7 2" fill="rgba(255,255,255,0.12)"/><circle cx="9" cy="22" r="2.2" fill="#fff"/></svg>`,
    vector: `<svg viewBox="0 0 32 32" fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M16 6l9 18-9-4-9 4 9-18z" fill="rgba(255,255,255,0.2)"/><circle cx="16" cy="15" r="2" fill="#fff"/></svg>`,
    photo: `<svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="11" r="4.8" fill="#fb7185" opacity="0.9"/><circle cx="20.5" cy="15.5" r="4.8" fill="#fbbf24" opacity="0.9"/><circle cx="18.5" cy="20.5" r="4.8" fill="#34d399" opacity="0.9"/><circle cx="13" cy="20.5" r="4.8" fill="#38bdf8" opacity="0.9"/><circle cx="11.5" cy="15.5" r="4.8" fill="#a78bfa" opacity="0.9"/></svg>`,
    music: `<svg viewBox="0 0 32 32" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M13 22V9l11-2.5V19.5"/><circle cx="10" cy="22.5" r="3" fill="#fff"/><circle cx="21" cy="20" r="3" fill="#fff"/></svg>`,
    monitor: `<svg viewBox="0 0 32 32" fill="none" stroke="#63d4bf" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="6" width="24" height="20" rx="4" stroke="rgba(255,255,255,0.5)" fill="rgba(15,23,42,0.45)"/><path d="M7 17h4l2.5-6 4 11 2.5-5H25"/></svg>`,
    git: `<svg viewBox="0 0 32 32" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round"><circle cx="11" cy="9.5" r="2.5" fill="#fff"/><circle cx="11" cy="22.5" r="2.5" fill="#fff"/><circle cx="21" cy="14" r="2.5" fill="#fff"/><path d="M11 12v8M21 16.5c0 3.5-4 3.5-10 3.5"/></svg>`,
    finder: `<svg viewBox="0 0 32 32" fill="none"><rect x="5" y="6" width="22" height="20" rx="4.5" fill="rgba(255,255,255,0.18)"/><path d="M16 6c-1.8 5-2 10-.5 20" stroke="#fff" stroke-width="2" stroke-linecap="round"/><circle cx="11.5" cy="13" r="1.4" fill="#fff"/><circle cx="20.5" cy="13" r="1.4" fill="#fff"/><path d="M11 19.5c2.8 2.4 7.2 2.4 10 0" stroke="#fff" stroke-width="2.1" stroke-linecap="round"/></svg>`,
    prefs: `<svg viewBox="0 0 32 32" fill="none" stroke="#fff" stroke-width="2.1"><circle cx="16" cy="16" r="4.5" fill="rgba(255,255,255,0.2)"/><path d="M16 6v3M16 23v3M6 16h3M23 16h3M8.9 8.9l2.1 2.1M21 21l2.1 2.1M23.1 8.9L21 11M11 21l-2.1 2.1" stroke-linecap="round"/></svg>`
  };

  const APPS = [
    { id: "xcode", zh: "开发工作台", en: "Studio IDE", py: "kaifagongzuotai kfgzt studio ide xcode", cat: "dev", color: "linear-gradient(145deg, #3b82f6, #1d4ed8)", svg: ICONS.ide },
    { id: "term", zh: "终端", en: "Terminal", py: "zhongduan zd terminal shell", cat: "dev", color: "linear-gradient(145deg, #1e293b, #090d16)", svg: ICONS.term },
    { id: "notes", zh: "备忘录", en: "Notes", py: "beiwanglu bwl notes", cat: "prod", color: "linear-gradient(145deg, #fbbf24, #d97706)", svg: ICONS.notes },
    { id: "browser", zh: "浏览器", en: "Browser", py: "liulanqi llq safari browser", cat: "prod", color: "linear-gradient(145deg, #38bdf8, #0284c7)", svg: ICONS.browser },
    {
      id: "folder-work",
      isFolder: true,
      zh: "效率与笔记",
      en: "Productivity",
      py: "xiaolvyubiji xlybj folder",
      cat: "prod",
      children: [
        { id: "cal", zh: "日历", en: "Calendar", py: "rili rl calendar", cat: "prod", color: "linear-gradient(145deg, #f87171, #dc2626)", svg: ICONS.cal },
        { id: "mail", zh: "邮件", en: "Mail", py: "youjian yj mail", cat: "prod", color: "linear-gradient(145deg, #60a5fa, #2563eb)", svg: ICONS.mail },
        { id: "remind", zh: "提醒事项", en: "Reminders", py: "tixingshixiang txsx reminders", cat: "prod", color: "linear-gradient(145deg, #34d399, #059669)", svg: ICONS.remind },
        { id: "freeform", zh: "无边记", en: "Freeform", py: "wubianji wbj freeform", cat: "design", color: "linear-gradient(145deg, #a78bfa, #6d28d9)", svg: ICONS.canvas }
      ]
    },
    { id: "design", zh: "矢量画板", en: "Vector Studio", py: "shilianghuaban slhb vector design", cat: "design", color: "linear-gradient(145deg, #f472b6, #db2777)", svg: ICONS.vector },
    { id: "photos", zh: "图库与调色", en: "Photo Lab", py: "tukuyutiaose tkyts photo", cat: "design", color: "linear-gradient(145deg, #1e293b, #334155)", svg: ICONS.photo },
    { id: "music", zh: "音乐", en: "Music", py: "yinyue yy music", cat: "design", color: "linear-gradient(145deg, #fb7185, #e11d48)", svg: ICONS.music },
    { id: "monitor", zh: "活动监视器", en: "Activity Monitor", py: "huodongjianshiqi hdjsq activity monitor", cat: "sys", color: "linear-gradient(145deg, #0f172a, #1e293b)", svg: ICONS.monitor },
    { id: "git", zh: "版本仓库", en: "Git Client", py: "banbencangku bbck git", cat: "dev", color: "linear-gradient(145deg, #fb923c, #ea580c)", svg: ICONS.git },
    { id: "files", zh: "访达", en: "Finder", py: "fangda fd finder files", cat: "sys", color: "linear-gradient(145deg, #38bdf8, #2563eb)", svg: ICONS.finder },
    { id: "prefs", zh: "系统设置", en: "System Settings", py: "xitongshezhi xtsz settings", cat: "sys", color: "linear-gradient(145deg, #64748b, #334155)", svg: ICONS.prefs }
  ];

  const COMMANDS = {
    lock: { zhTitle: "锁屏", enTitle: "Lock Screen", zhDesc: "执行前弹窗确认，默认按钮为取消防误触。", enDesc: "Confirms before running; Cancel is focused by default." },
    sleep: { zhTitle: "休眠", enTitle: "Sleep Mac", zhDesc: "让这台 Mac 安全进入休眠，执行前需确认。", enDesc: "Puts this Mac to sleep after explicit confirmation." },
    trash: { zhTitle: "清空本机废纸篓", enTitle: "Empty Local Trash", zhDesc: "仅清理当前用户 ~/.Trash，不触碰外置磁盘。", enDesc: "Empties ~/.Trash only; never touches external volumes." }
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
        { zh: "图标与文字缩放", en: "Icon & Label Scale", valZh: "100% / 100% · 双栏对比", valEn: "100% / 100% · Live Compare" },
        { zh: "移动与排列（全屏/小窗独立）", en: "Arrangement (Per Mode)", valZh: "网格排列 | 自由放置", valEn: "Grid | Free Placement" },
        { zh: "小窗口与全屏网格密度", en: "Custom Grid Density", valZh: "列数 自动 ⌄ · 行数 自动 ⌄", valEn: "Columns Auto ⌄ · Rows Auto ⌄" }
      ]
    },
    shortcuts: {
      zhTitle: "操作 · 全局呼出键、滚动手势、微震动与音效",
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

  let lang = "zh";
  let activeTab = "launcher";
  let isFullscreen = false;
  let showCmdBadges = false;
  let openFolderId = null;
  let selectedCat = "all";
  let activeSettingsCat = "appearance";
  let accentRGB = [99, 212, 191];

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function evalSafeMath(expr) {
    const cleaned = expr.replace(/^=/, "").replace(/×/g, "*").replace(/÷/g, "/").replace(/\s+/g, "");
    if (!cleaned || !/^[0-9+\-*/().%^]+$/.test(cleaned) || !/[0-9]/.test(cleaned)) return null;
    if (!expr.trim().startsWith("=") && !/[+\-*/×÷^%]/.test(expr)) return null;
    try {
      const jsExpr = cleaned.replace(/\^/g, "**");
      const val = Function(`"use strict"; return (${jsExpr});`)();
      if (typeof val === "number" && Number.isFinite(val)) {
        return Number(val.toPrecision(12)).toString();
      }
    } catch (_) {}
    return null;
  }

  function renderLauncher() {
    const queryInput = $("#demoSearchInput");
    const clearBtn = $("#demoClearBtn");
    const raw = queryInput.value.trim();
    clearBtn.style.display = raw ? "inline-flex" : "none";

    const inlineCard = $("#demoInlineCard");
    const chipsBar = $("#demoChips");
    const gridWrap = $("#demoGridWrap");
    const winTitle = $("#demoWinTitle");
    const backBtn = $("#demoBackBtn");

    inlineCard.style.display = "none";
    chipsBar.style.display = "none";

    const mathVal = evalSafeMath(raw);
    const cmdKey = raw.startsWith("/") ? Object.keys(COMMANDS).find((k) => k.startsWith(raw.slice(1).toLowerCase())) : null;

    if (mathVal !== null) {
      inlineCard.style.display = "flex";
      $("#demoInlineSymbol").textContent = "=";
      $("#demoInlineTitle").textContent = `= ${mathVal}`;
      $("#demoInlineSub").textContent = lang === "zh" ? "回车或点击右侧按钮拷贝结果" : "Press Return or click Copy";
      const copyBtn = $("#demoInlineAction");
      copyBtn.textContent = lang === "zh" ? "拷贝结果" : "Copy";
      copyBtn.onclick = () => {
        navigator.clipboard?.writeText(mathVal);
        copyBtn.textContent = lang === "zh" ? "✓ 已拷贝" : "✓ Copied";
      };
    } else if (cmdKey) {
      const cmd = COMMANDS[cmdKey];
      inlineCard.style.display = "flex";
      $("#demoInlineSymbol").textContent = "/";
      $("#demoInlineTitle").textContent = `/${cmdKey} · ${lang === "zh" ? cmd.zhTitle : cmd.enTitle}`;
      $("#demoInlineSub").textContent = lang === "zh" ? cmd.zhDesc : cmd.enDesc;
      const actBtn = $("#demoInlineAction");
      actBtn.textContent = lang === "zh" ? "确认预览" : "Confirm";
      actBtn.onclick = () => {
        actBtn.textContent = lang === "zh" ? "✓ 默认安全取消" : "✓ Safe Cancel";
      };
    }

    const activeFolder = !raw && openFolderId ? APPS.find((a) => a.id === openFolderId) : null;
    if (activeFolder) {
      winTitle.textContent = lang === "zh" ? activeFolder.zh : activeFolder.en;
      backBtn.style.display = "inline-flex";
    } else {
      winTitle.textContent = "Aplo";
      backBtn.style.display = "none";
    }

    const allApps = APPS.flatMap((item) => (item.isFolder ? item.children : [item]));
    let items = [];

    if (raw) {
      const q = raw.toLowerCase();
      const matched = allApps.filter((a) =>
        a.zh.toLowerCase().includes(q) || a.en.toLowerCase().includes(q) || a.py.includes(q)
      );
      if (matched.length > 0 && mathVal === null && !cmdKey) {
        chipsBar.style.display = "flex";
        renderCategoryChips(matched);
      }
      items = selectedCat === "all" ? matched : matched.filter((a) => a.cat === selectedCat);
    } else if (activeFolder) {
      items = activeFolder.children;
    } else {
      items = APPS;
    }

    gridWrap.className = activeFolder ? "demo-folder-drawer" : "";
    const grid = $("#demoGrid");
    grid.className = `demo-grid${showCmdBadges ? " show-cmd" : ""}`;
    grid.innerHTML = "";

    if (items.length === 0) {
      grid.style.display = "block";
      grid.innerHTML = `<div style="text-align:center;padding:38px 12px;opacity:0.82;font-size:13.5px;">${
        lang === "zh" ? "没有匹配的应用 · 试试输入 bwl、zd、= (128+64)*3 或 /sleep" : "No matching apps · Try bwl, term, = (128+64)*3 or /sleep"
      }</div>`;
    } else {
      grid.style.display = "grid";
      items.forEach((item, idx) => {
        const tile = document.createElement("div");
        tile.className = "demo-tile";
        const badgeHtml = idx < 9 ? `<span class="cmd-badge">⌘${idx + 1}</span>` : "";

        if (item.isFolder) {
          const minis = item.children.slice(0, 4).map((c) => `<span class="mini-squircle" style="background:${c.color}"></span>`).join("");
          tile.innerHTML = `
            ${badgeHtml}
            <div class="demo-folder-icon">
              ${minis}
              <span class="folder-count-badge">${item.children.length}</span>
            </div>
            <span class="demo-app-name">${lang === "zh" ? item.zh : item.en}</span>
          `;
          tile.onclick = () => {
            openFolderId = item.id;
            renderLauncher();
          };
        } else {
          tile.innerHTML = `
            ${badgeHtml}
            <div class="squircle-icon" style="background:${item.color}">${item.svg}</div>
            <span class="demo-app-name">${lang === "zh" ? item.zh : item.en}</span>
          `;
          tile.onclick = () => {
            tile.classList.remove("launching");
            void tile.offsetWidth;
            tile.classList.add("launching");
          };
        }
        grid.appendChild(tile);
      });
    }

    $("#demoAppCount").textContent = lang === "zh" ? `${allApps.length} 个应用 · 连续惯性滚动` : `${allApps.length} apps · Inertial Scroll`;
  }

  function renderCategoryChips(matched) {
    const cats = [
      { key: "all", zh: "全部", en: "All" },
      { key: "dev", zh: "开发工具", en: "Developer" },
      { key: "prod", zh: "效率办公", en: "Productivity" },
      { key: "design", zh: "创意设计", en: "Creative" },
      { key: "sys", zh: "系统实用", en: "Utilities" }
    ];
    const bar = $("#demoChips");
    bar.innerHTML = "";
    cats.forEach((c) => {
      const count = c.key === "all" ? matched.length : matched.filter((a) => a.cat === c.key).length;
      if (c.key !== "all" && count === 0) return;
      const btn = document.createElement("button");
      btn.className = `demo-chip${selectedCat === c.key ? " active" : ""}`;
      btn.textContent = `${lang === "zh" ? c.zh : c.en} · ${count}`;
      btn.onclick = () => {
        selectedCat = c.key;
        renderLauncher();
      };
      bar.appendChild(btn);
    });
  }

  function renderSettingsSim() {
    const data = SETTINGS_CARDS[activeSettingsCat];
    $("#simPageTitle").textContent = lang === "zh" ? data.zhTitle : data.enTitle;
    $("#simRowsContainer").innerHTML = data.rows.map((r) => `
      <div class="sim-row">
        <span>${lang === "zh" ? r.zh : r.en}</span>
        <span class="sim-dropdown-pill">${lang === "zh" ? r.valZh : r.valEn}</span>
      </div>
    `).join("");
    $$(".sim-nav-item").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.cat === activeSettingsCat);
    });
  }

  function applyLanguage() {
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
    $$("[data-zh]").forEach((el) => {
      el.textContent = lang === "zh" ? el.dataset.zh : el.dataset.en;
    });
    $$("[data-placeholder-zh]").forEach((el) => {
      el.placeholder = lang === "zh" ? el.dataset.placeholderZh : el.dataset.placeholderEn;
    });
    $("#langToggle").textContent = lang === "zh" ? "EN" : "中文";
    renderLauncher();
    renderSettingsSim();
  }

  /* Living Dual-Canvas Aurora & Dynamic macOS Stage Wallpaper */
  function initShaders() {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const aurora = $("#auroraCanvas");
    const stage = $("#stageWallpaper");
    if (!aurora || !stage) return;

    const aCtx = aurora.getContext("2d");
    const sCtx = stage.getContext("2d");

    function resize() {
      aurora.width = Math.min(window.innerWidth, 1440);
      aurora.height = Math.min(window.innerHeight, 900);
      stage.width = 640;
      stage.height = 400;
    }
    resize();
    window.addEventListener("resize", resize, { passive: true });

    let t = 0;
    function frame() {
      const isLight = document.documentElement.getAttribute("data-theme") === "light";
      const [ar, ag, ab] = accentRGB;

      // 1. Background Ambient Aurora
      aCtx.clearRect(0, 0, aurora.width, aurora.height);
      const w = aurora.width, h = aurora.height;
      const blobs = [
        { x: w * (0.78 + Math.sin(t * 0.6) * 0.08), y: h * (0.16 + Math.cos(t * 0.5) * 0.06), r: w * 0.42, c: `${ar}, ${ag}, ${ab}`, a: isLight ? 0.13 : 0.16 },
        { x: w * (0.22 + Math.cos(t * 0.45) * 0.07), y: h * (0.24 + Math.sin(t * 0.55) * 0.06), r: w * 0.38, c: "37, 99, 235", a: isLight ? 0.09 : 0.14 },
        { x: w * (0.50 + Math.sin(t * 0.35) * 0.09), y: h * 0.85, r: w * 0.35, c: "225, 29, 72", a: isLight ? 0.05 : 0.075 }
      ];
      blobs.forEach((b) => {
        const g = aCtx.createRadialGradient(b.x, b.y, 8, b.x, b.y, b.r);
        g.addColorStop(0, `rgba(${b.c}, ${b.a})`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        aCtx.fillStyle = g;
        aCtx.fillRect(0, 0, w, h);
      });

      // 2. Stage Dynamic macOS Silk Mesh Wallpaper
      const sw = stage.width, sh = stage.height;
      const base = sCtx.createLinearGradient(0, 0, sw, sh);
      base.addColorStop(0, "#0b1930");
      base.addColorStop(0.52, "#191c3b");
      base.addColorStop(1, "#09252c");
      sCtx.fillStyle = base;
      sCtx.fillRect(0, 0, sw, sh);

      const waves = [
        { x: sw * (0.25 + Math.sin(t * 0.9) * 0.16), y: sh * (0.32 + Math.cos(t * 0.7) * 0.14), r: 260, c: `${ar}, ${ag}, ${ab}`, a: 0.52 },
        { x: sw * (0.76 + Math.cos(t * 0.8) * 0.14), y: sh * (0.35 + Math.sin(t * 0.6) * 0.15), r: 280, c: "56, 189, 248", a: 0.48 },
        { x: sw * (0.52 + Math.sin(t * 0.65) * 0.18), y: sh * (0.78 + Math.cos(t * 0.85) * 0.10), r: 250, c: "244, 63, 94", a: 0.36 }
      ];
      waves.forEach((wv) => {
        const g = sCtx.createRadialGradient(wv.x, wv.y, 10, wv.x, wv.y, wv.r);
        g.addColorStop(0, `rgba(${wv.c}, ${wv.a})`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        sCtx.fillStyle = g;
        sCtx.fillRect(0, 0, sw, sh);
      });

      if (!reduced) {
        t += 0.014;
        requestAnimationFrame(frame);
      }
    }
    frame();
  }

  document.addEventListener("DOMContentLoaded", () => {
    initShaders();

    // Populate 120Hz Frame-Time Telemetry Bars
    const fpsBars = $("#fpsBars");
    if (fpsBars) {
      const heights = [62, 68, 64, 70, 66, 65, 72, 68, 64, 67, 69, 63, 66, 71, 65, 68, 64, 66];
      fpsBars.innerHTML = heights.map((h, i) =>
        `<span class="fps-bar" style="height:${h}%;animation-delay:${(i * 0.09).toFixed(2)}s"></span>`
      ).join("");
    }

    // Mouse-Tracking Radial Spotlight on Bento Cards
    $$(".spotlight-card").forEach((card) => {
      card.addEventListener("mousemove", (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
        card.style.setProperty("--my", `${e.clientY - rect.top}px`);
      });
    });

    // Subtle 3D Tilt on Desktop Stage
    const beamFrame = $("#stageBeamFrame");
    if (beamFrame && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      beamFrame.addEventListener("mousemove", (e) => {
        const r = beamFrame.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        beamFrame.style.setProperty("--stage-rx", `${(-ny * 2.4).toFixed(2)}deg`);
        beamFrame.style.setProperty("--stage-ry", `${(nx * 2.8).toFixed(2)}deg`);
      });
      beamFrame.addEventListener("mouseleave", () => {
        beamFrame.style.setProperty("--stage-rx", "0deg");
        beamFrame.style.setProperty("--stage-ry", "0deg");
      });
    }

    // Scroll Reveal Observer (Progressive Enhancement)
    if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      document.documentElement.classList.add("js-reveal");
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.04, rootMargin: "0px 0px -24px 0px" });
      $$(".reveal").forEach((el) => {
        if (el.getBoundingClientRect().top < window.innerHeight * 0.96) {
          el.classList.add("is-visible");
        } else {
          observer.observe(el);
        }
      });
    }

    // Live Color-Vision Accent Swatch Picker (Bento Card 5)
    $$(".swatch-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        $$(".swatch-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const hex = btn.dataset.hex;
        const rgb = btn.dataset.rgb.split(",").map(Number);
        accentRGB = rgb;
        document.documentElement.style.setProperty("--accent", hex);
        document.documentElement.style.setProperty("--accent-rgb", btn.dataset.rgb);
      });
    });

    // Interactive Shortcut Deck (Click + Physical Keyboard)
    const hud = $("#shortcutHud");
    function triggerShortcutCard(card) {
      if (!card) return;
      card.classList.add("pressed");
      setTimeout(() => card.classList.remove("pressed"), 220);
      if (hud) {
        const msg = lang === "zh" ? card.dataset.hudZh : card.dataset.hudEn;
        hud.textContent = `⚡ ${msg}`;
      }
    }
    $$(".shortcut-card").forEach((card) => {
      card.addEventListener("click", () => triggerShortcutCard(card));
    });
    window.addEventListener("keydown", (e) => {
      if (document.activeElement === $("#demoSearchInput")) return;
      const map = { " ": "sc-summon", "f": "sc-mode", "F": "sc-mode", "1": "sc-num", "2": "sc-num", "z": "sc-undo", "Z": "sc-undo", "Escape": "sc-esc" };
      const id = map[e.key];
      if (id) triggerShortcutCard(document.getElementById(id));
    });

    // Theme Toggle
    const themeBtn = $("#themeToggle");
    themeBtn.addEventListener("click", () => {
      const next = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", next);
      themeBtn.querySelector("span").textContent = next === "light"
        ? (lang === "zh" ? "深色" : "Dark")
        : (lang === "zh" ? "浅色" : "Light");
    });

    // Language Toggle
    $("#langToggle").addEventListener("click", () => {
      lang = lang === "zh" ? "en" : "zh";
      applyLanguage();
    });

    // Stage View Switcher
    $$("[data-stage-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTab = btn.dataset.stageTab;
        $$("[data-stage-tab]").forEach((b) => b.classList.toggle("active", b === btn));
        $("#launcherWindow").style.display = activeTab === "launcher" ? "flex" : "none";
        $("#settingsWindow").style.display = activeTab === "settings" ? "block" : "none";
        $("#launcherSubControls").style.display = activeTab === "launcher" ? "flex" : "none";
      });
    });

    // Window Size Mode Toggle
    const toggleWinSize = () => {
      isFullscreen = !isFullscreen;
      $("#desktopStage").classList.toggle("is-fullscreen", isFullscreen);
      $("#modeToggleBtn").dataset.zh = isFullscreen ? "切换小面板" : "切换全屏";
      $("#modeToggleBtn").dataset.en = isFullscreen ? "Compact Mode" : "Full Screen";
      $("#modeToggleBtn").textContent = lang === "zh" ? $("#modeToggleBtn").dataset.zh : $("#modeToggleBtn").dataset.en;
    };
    $("#modeToggleBtn").addEventListener("click", toggleWinSize);
    $("#demoExpandBtn").addEventListener("click", toggleWinSize);
    $("#menubarAploBtn")?.addEventListener("click", () => {
      document.querySelector('[data-stage-tab="launcher"]').click();
    });

    // Command Badges Toggle
    $("#cmdBadgeBtn").addEventListener("click", () => {
      showCmdBadges = !showCmdBadges;
      $("#cmdBadgeBtn").classList.toggle("active", showCmdBadges);
      renderLauncher();
    });

    // Transparency Slider
    const alphaSlider = $("#alphaSlider");
    alphaSlider.addEventListener("input", () => {
      const transparency = Number(alphaSlider.value);
      $("#alphaValue").textContent = `${transparency}%`;
      const panelAlpha = Math.max(0.16, (100 - transparency * 0.82) / 100).toFixed(2);
      $("#launcherWindow").style.setProperty("--panel-alpha", panelAlpha);
    });

    // Search Input & Clear
    const searchInput = $("#demoSearchInput");
    searchInput.addEventListener("input", () => {
      selectedCat = "all";
      renderLauncher();
    });
    $("#demoClearBtn").addEventListener("click", () => {
      searchInput.value = "";
      selectedCat = "all";
      renderLauncher();
      searchInput.focus();
    });

    // Folder Back & Open Settings
    $("#demoBackBtn").addEventListener("click", () => {
      openFolderId = null;
      renderLauncher();
    });
    $("#demoOpenSettingsBtn").addEventListener("click", () => {
      document.querySelector('[data-stage-tab="settings"]').click();
    });

    // Settings Sidebar Clicks
    $$(".sim-nav-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeSettingsCat = btn.dataset.cat;
        renderSettingsSim();
      });
    });

    // Quick Try Prompt Chips
    $$(".prompt-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        if (activeTab !== "launcher") {
          document.querySelector('[data-stage-tab="launcher"]').click();
        }
        openFolderId = null;
        selectedCat = "all";
        searchInput.value = chip.dataset.query;
        renderLauncher();
      });
    });

    // Copy Terminal Commands
    $$("[data-copy]").forEach((btn) => {
      btn.addEventListener("click", () => {
        navigator.clipboard?.writeText(btn.dataset.copy);
        const old = btn.textContent;
        btn.textContent = lang === "zh" ? "✓ 已复制" : "✓ Copied";
        setTimeout(() => { btn.textContent = old; }, 1600);
      });
    });

    applyLanguage();
  });
})();
