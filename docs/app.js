(() => {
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

  let lang = "zh";
  let activeTab = "launcher";
  let isFullscreen = false;
  let showCmdBadges = false;
  let openFolderId = null;
  let selectedCat = "all";
  let activeSettingsCat = "appearance";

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

    // Check math or slash command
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
        actBtn.textContent = lang === "zh" ? "✓ 默认安全取消" : "✓ Safe Cancel Default";
      };
    }

    // Folder header state
    const activeFolder = !raw && openFolderId ? APPS.find((a) => a.id === openFolderId) : null;
    if (activeFolder) {
      winTitle.textContent = lang === "zh" ? activeFolder.zh : activeFolder.en;
      backBtn.style.display = "inline-flex";
    } else {
      winTitle.textContent = "Aplo";
      backBtn.style.display = "none";
    }

    // Flatten for search
    const allApps = APPS.flatMap((item) => (item.isFolder ? item.children : [item]));
    let items = [];

    if (raw) {
      const q = raw.toLowerCase();
      const matched = allApps.filter((a) =>
        a.zh.toLowerCase().includes(q) ||
        a.en.toLowerCase().includes(q) ||
        a.py.includes(q)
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
      grid.innerHTML = `<div style="text-align:center;padding:36px 12px;opacity:0.78;font-size:13.5px;">${
        lang === "zh" ? "没有匹配的应用 · 试试输入 zd、bwl、= (12+8)*6 或 /sleep" : "No matching apps · Try typing term, notes, = (12+8)*6 or /sleep"
      }</div>`;
    } else {
      grid.style.display = "grid";
      items.forEach((item, idx) => {
        const tile = document.createElement("div");
        tile.className = "demo-tile";
        const badgeHtml = idx < 9 ? `<span class="cmd-badge">⌘${idx + 1}</span>` : "";

        if (item.isFolder) {
          const dots = item.children.slice(0, 4).map((c) => `<span class="mini-dot" style="background:${c.color}"></span>`).join("");
          tile.innerHTML = `
            ${badgeHtml}
            <div class="demo-folder-icon">
              ${dots}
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
            <div class="demo-app-icon" style="background:${item.color}">${item.icon}</div>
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

    $("#demoAppCount").textContent = lang === "zh" ? `${allApps.length} 个应用` : `${allApps.length} apps`;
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
    const container = $("#simRowsContainer");
    container.innerHTML = data.rows.map((r) => `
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

  document.addEventListener("DOMContentLoaded", () => {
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

    // Stage View Switcher (Launcher vs Settings)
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
      const panelAlpha = Math.max(0.18, (100 - transparency * 0.8) / 100).toFixed(2);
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

    // Folder Back Button
    $("#demoBackBtn").addEventListener("click", () => {
      openFolderId = null;
      renderLauncher();
    });

    // Settings Gear inside Demo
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
        const text = btn.dataset.copy;
        navigator.clipboard?.writeText(text);
        const old = btn.textContent;
        btn.textContent = lang === "zh" ? "✓ 已复制" : "✓ Copied";
        setTimeout(() => { btn.textContent = old; }, 1600);
      });
    });

    applyLanguage();
  });
})();
