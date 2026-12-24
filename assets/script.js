(() => {
  const STORAGE_KEY = "wondoo-site-theme";
  const root = document.documentElement;
  const themeToggleBtn = document.getElementById("theme-toggle");
  const themeLabel = document.getElementById("theme-toggle-label");
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

  function getSavedTheme() {
    try {
      const value = localStorage.getItem(STORAGE_KEY);
      return value === "light" || value === "dark" ? value : null;
    } catch {
      return null;
    }
  }

  function saveTheme(theme) {
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors in restricted contexts.
    }
  }

  function resolveTheme() {
    return getSavedTheme() || (mediaQuery.matches ? "dark" : "light");
  }

  function updateThemeUI(theme) {
    const isDark = theme === "dark";
    root.dataset.theme = theme;

    if (themeMeta) {
      themeMeta.setAttribute("content", isDark ? "#0d1016" : "#f6f7f9");
    }

    if (themeToggleBtn) {
      themeToggleBtn.setAttribute("role", "switch");
      themeToggleBtn.removeAttribute("aria-pressed");
      themeToggleBtn.setAttribute("aria-checked", String(isDark));
      themeToggleBtn.setAttribute(
        "aria-label",
        isDark ? "Switch to light mode" : "Switch to dark mode"
      );
    }

    if (themeLabel) {
      themeLabel.textContent = isDark ? "Light" : "Dark";
    }
  }

  updateThemeUI(resolveTheme());

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener("click", () => {
      const current = root.dataset.theme === "dark" ? "dark" : "light";
      const next = current === "dark" ? "light" : "dark";
      saveTheme(next);
      updateThemeUI(next);
    });
  }

  mediaQuery.addEventListener("change", (event) => {
    if (!getSavedTheme()) {
      updateThemeUI(event.matches ? "dark" : "light");
    }
  });

  // Desktop dropdown submenu toggle & outside-click/Escape dismissal
  const desktopSubmenuItems = document.querySelectorAll(".nav-item.has-submenu");
  desktopSubmenuItems.forEach((item) => {
    const btn = item.querySelector(".nav-submenu-btn");
    if (!btn) return;

    function setOpen(open) {
      item.classList.toggle("is-open", open);
      if (open) {
        item.classList.remove("is-dismissed");
      }
      btn.setAttribute("aria-expanded", String(open));
    }

    btn.addEventListener("click", (event) => {
      event.stopPropagation();
      const next = !item.classList.contains("is-open");
      setOpen(next);
      if (!next) {
        item.classList.add("is-dismissed");
      }
    });

    item.addEventListener("mouseleave", () => {
      item.classList.remove("is-dismissed");
    });

    item.addEventListener("focusout", (event) => {
      if (!item.contains(event.relatedTarget)) {
        item.classList.remove("is-dismissed");
      }
    });

    document.addEventListener("click", (event) => {
      if (!item.contains(event.target)) {
        setOpen(false);
        item.classList.remove("is-dismissed");
      }
    });

    item.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        item.classList.add("is-dismissed");
        btn.focus();
      }
    });
  });

  // Mobile navigation drawer (auto-closes when expanding past mobile breakpoint)
  const mobileBtn = document.getElementById("mobile-menu-btn");
  const mobileDrawer = document.getElementById("mobile-drawer");
  if (mobileBtn && mobileDrawer) {
    function setMobileDrawerOpen(open) {
      mobileBtn.setAttribute("aria-expanded", String(open));
      mobileDrawer.classList.toggle("is-open", open);
    }

    mobileBtn.addEventListener("click", () => {
      const expanded = mobileBtn.getAttribute("aria-expanded") === "true";
      setMobileDrawerOpen(!expanded);
    });

    const mobileBreakpoint = window.matchMedia("(max-width: 860px)");
    mobileBreakpoint.addEventListener("change", (event) => {
      if (!event.matches) {
        setMobileDrawerOpen(false);
      }
    });
  }

  // Shared submenu accordion toggles (mobile drawer & desktop sidebar)
  const submenuToggles = document.querySelectorAll(".mobile-submenu-toggle, .category-submenu-toggle");
  submenuToggles.forEach((toggleBtn) => {
    const targetId = toggleBtn.getAttribute("aria-controls");
    const targetPanel = targetId ? document.getElementById(targetId) : null;
    if (!targetPanel) return;

    toggleBtn.addEventListener("click", () => {
      const expanded = toggleBtn.getAttribute("aria-expanded") === "true";
      toggleBtn.setAttribute("aria-expanded", String(!expanded));
      targetPanel.classList.toggle("is-open", !expanded);
    });
  });

  // Interactive section tabs (e.g., ABOUT ME) with keyboard navigation & hash sync
  const sectionTabs = Array.from(document.querySelectorAll('[role="tab"][data-tab]'));
  const sectionPanels = Array.from(document.querySelectorAll('[role="tabpanel"]'));

  if (sectionTabs.length > 0 && sectionPanels.length > 0) {
    function activateTab(tab, { focus = false, updateHash = false } = {}) {
      const targetId = tab.dataset.tab;

      sectionTabs.forEach((btn) => {
        const isSelected = btn === tab;
        btn.setAttribute("aria-selected", String(isSelected));
        btn.setAttribute("tabindex", isSelected ? "0" : "-1");
      });

      sectionPanels.forEach((panel) => {
        panel.hidden = panel.id !== targetId;
      });

      if (focus) {
        tab.focus();
      }

      if (updateHash && targetId) {
        try {
          history.replaceState(null, "", `#${targetId}`);
        } catch {
          // Ignore history errors in restricted origins.
        }
      }
    }

    function activateTabByHash() {
      const hashId = window.location.hash.replace(/^#/, "");
      if (!hashId) return;
      const matched = sectionTabs.find((btn) => btn.dataset.tab === hashId);
      if (matched) {
        activateTab(matched);
      }
    }

    sectionTabs.forEach((tab, index) => {
      tab.addEventListener("click", () => {
        activateTab(tab, { updateHash: true });
      });

      tab.addEventListener("keydown", (event) => {
        let nextIndex = null;
        if (event.key === "ArrowRight") {
          nextIndex = (index + 1) % sectionTabs.length;
        } else if (event.key === "ArrowLeft") {
          nextIndex = (index - 1 + sectionTabs.length) % sectionTabs.length;
        } else if (event.key === "Home") {
          nextIndex = 0;
        } else if (event.key === "End") {
          nextIndex = sectionTabs.length - 1;
        }

        if (nextIndex !== null) {
          event.preventDefault();
          activateTab(sectionTabs[nextIndex], { focus: true, updateHash: true });
        }
      });
    });

    activateTabByHash();
    window.addEventListener("hashchange", activateTabByHash);
  }

  // Category filtering for Publications
  const filterButtons = document.querySelectorAll(".filter-tab[data-filter]");
  const pubCards = document.querySelectorAll(".pub-card[data-category]");
  const pubStatus = document.getElementById("pub-filter-status");

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter;
      let visibleCount = 0;

      filterButtons.forEach((btn) => {
        btn.setAttribute("aria-pressed", String(btn === button));
      });

      pubCards.forEach((item) => {
        const match = filter === "all" || item.dataset.category === filter;
        item.hidden = !match;
        if (match) visibleCount += 1;
      });

      if (pubStatus) {
        pubStatus.textContent = `Showing ${visibleCount} ${visibleCount === 1 ? "item" : "items"}`;
      }
    });
  });

  // Ko-fi profile widget button & embedded support dialog (with new-tab fallback)
  const KOFI_HANDLE = "wondooseo";
  const KOFI_URL = `https://ko-fi.com/${KOFI_HANDLE}`;
  const KOFI_EMBED_URL = `${KOFI_URL}/?hidefeed=true&widget=true&embed=true`;
  const profileCards = document.querySelectorAll(".sidebar-profile-card");

  if (profileCards.length > 0) {
    const kofiCupSvg =
      '<svg class="sidebar-kofi-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<path d="M3.5 6.5h13a1 1 0 0 1 1 1V12a5.5 5.5 0 0 1-5.5 5.5H9A5.5 5.5 0 0 1 3.5 12V7.5a1 1 0 0 1 1-1Z" fill="var(--kofi-cup-fill)" stroke="var(--kofi-cup-stroke)" stroke-width="1.5" stroke-linejoin="round"></path>' +
      '<path d="M16.5 8.5h1.8a2.2 2.2 0 0 1 0 4.4h-1.8" stroke="var(--kofi-cup-stroke)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path>' +
      '<path d="M10 14.15c-.95-.74-2.1-1.68-2.1-2.85a1.28 1.28 0 0 1 2.1-.92 1.28 1.28 0 0 1 2.1.92c0 1.17-1.15 2.11-2.1 2.85Z" fill="#ff5e5b"></path>' +
      '</svg>';

    let kofiDialog = null;
    let lastTriggerBtn = null;

    function ensureKofiDialog() {
      if (kofiDialog) return kofiDialog;

      const dialog = document.createElement("dialog");
      dialog.id = "kofi-support-dialog";
      dialog.className = "kofi-dialog";
      dialog.setAttribute("aria-labelledby", "kofi-dialog-title");
      dialog.innerHTML =
        '<div class="kofi-dialog-head">' +
        `<h2 id="kofi-dialog-title" class="kofi-dialog-title">${kofiCupSvg}<span>Support me on Ko-fi</span></h2>` +
        '<button type="button" class="kofi-dialog-close" aria-label="Close Ko-fi widget">' +
        '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"></path></svg>' +
        '</button>' +
        '</div>' +
        '<div class="kofi-dialog-body">' +
        '<div class="kofi-dialog-status" id="kofi-dialog-status">' +
        '<p id="kofi-status-text" style="margin:0;">Loading Ko-fi widget...</p>' +
        `<a class="kofi-dialog-fallback-btn" id="kofi-fallback-btn" href="${KOFI_URL}" target="_blank" rel="noopener noreferrer" hidden>Open Ko-fi Page ↗</a>` +
        '</div>' +
        '<iframe class="kofi-dialog-iframe" title="Support Won-Doo Seo on Ko-fi" allow="payment"></iframe>' +
        '</div>' +
        '<div class="kofi-dialog-foot">' +
        '<span>Not loading inside the modal?</span>' +
        `<a class="kofi-dialog-ext" href="${KOFI_URL}" target="_blank" rel="noopener noreferrer">Open on Ko-fi ↗</a>` +
        '</div>';

      const closeBtn = dialog.querySelector(".kofi-dialog-close");
      const iframe = dialog.querySelector(".kofi-dialog-iframe");
      const statusBox = dialog.querySelector("#kofi-dialog-status");
      const statusText = dialog.querySelector("#kofi-status-text");
      const fallbackBtn = dialog.querySelector("#kofi-fallback-btn");
      let loadTimer = null;
      let loadedOnce = false;

      function showFallback(message) {
        if (loadTimer) {
          clearTimeout(loadTimer);
          loadTimer = null;
        }
        statusText.textContent = message;
        fallbackBtn.hidden = false;
        statusBox.hidden = false;
      }

      iframe.addEventListener("load", () => {
        if (!iframe.getAttribute("src")) return;
        loadedOnce = true;
        if (loadTimer) {
          clearTimeout(loadTimer);
          loadTimer = null;
        }
        statusBox.hidden = true;
      });

      iframe.addEventListener("error", () => {
        showFallback("Unable to load the embedded Ko-fi widget here.");
      });

      closeBtn.addEventListener("click", () => {
        dialog.close();
      });

      dialog.addEventListener("click", (event) => {
        if (event.target === dialog) {
          dialog.close();
        }
      });

      dialog.addEventListener("close", () => {
        if (loadTimer) {
          clearTimeout(loadTimer);
          loadTimer = null;
        }
        if (lastTriggerBtn && typeof lastTriggerBtn.focus === "function") {
          lastTriggerBtn.focus();
        }
      });

      dialog.openWidget = () => {
        if (!loadedOnce) {
          statusText.textContent = "Loading Ko-fi widget...";
          fallbackBtn.hidden = true;
          statusBox.hidden = false;
          iframe.src = KOFI_EMBED_URL;
          loadTimer = window.setTimeout(() => {
            if (!loadedOnce) {
              showFallback("Ko-fi embed is taking longer than expected or was blocked.");
            }
          }, 5000);
        }
        if (typeof dialog.showModal === "function") {
          dialog.showModal();
        } else {
          window.open(KOFI_URL, "_blank", "noopener,noreferrer");
        }
      };

      document.body.appendChild(dialog);
      kofiDialog = dialog;
      return dialog;
    }

    profileCards.forEach((card) => {
      if (card.querySelector(".sidebar-kofi-btn")) return;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sidebar-kofi-btn";
      btn.setAttribute("aria-haspopup", "dialog");
      btn.setAttribute("aria-controls", "kofi-support-dialog");
      btn.setAttribute("aria-label", "Support Won-Doo Seo on Ko-fi");
      btn.innerHTML = kofiCupSvg + '<span>Support me on Ko-fi</span>';

      btn.addEventListener("click", () => {
        lastTriggerBtn = btn;
        const dialog = ensureKofiDialog();
        dialog.openWidget();
      });

      card.appendChild(btn);
    });
  }

  // Cloudflare D1 Visitor Counter Widget (with owner opt-out & session dedup)
  const VISITOR_API_URL = "https://githubio-visitor-counter.wdseo.workers.dev/visit";
  const VISITOR_IGNORE_KEY = "wondoo-visitor-ignore";
  const VISITOR_SESSION_KEY = "wondoo-visitor-counted";

  function syncVisitorTrackPreference() {
    try {
      const url = new URL(window.location.href);
      const track = url.searchParams.get("track");
      if (track === "off") {
        localStorage.setItem(VISITOR_IGNORE_KEY, "1");
      } else if (track === "on") {
        localStorage.removeItem(VISITOR_IGNORE_KEY);
      } else {
        return;
      }
      url.searchParams.delete("track");
      const cleanUrl =
        url.pathname +
        (url.searchParams.toString() ? `?${url.searchParams.toString()}` : "") +
        url.hash;
      history.replaceState(null, "", cleanUrl);
    } catch {
      // Ignore storage or history restriction errors.
    }
  }

  function mountVisitorWidgets(isIgnored) {
    const valueNodes = [];
    const profilesCard = document.querySelector(".sidebar-profiles-card");
    if (profilesCard && profilesCard.parentElement) {
      let visitorCard = profilesCard.parentElement.querySelector(".sidebar-visitor-card");
      if (!visitorCard) {
        visitorCard = document.createElement("div");
        visitorCard.className = "sidebar-card sidebar-visitor-card";
        visitorCard.setAttribute("aria-label", "Visitor statistics");
        visitorCard.innerHTML =
          '<div class="sidebar-section-title">Visitors</div>' +
          '<div class="visitor-stats-grid">' +
          '<div class="visitor-stat-box">' +
          '<span class="visitor-stat-label">Today</span>' +
          '<span class="visitor-stat-value" data-visitor-role="today">\u2014</span>' +
          "</div>" +
          '<div class="visitor-stat-box">' +
          '<span class="visitor-stat-label">Total</span>' +
          '<span class="visitor-stat-value" data-visitor-role="total">\u2014</span>' +
          "</div>" +
          "</div>";
        profilesCard.insertAdjacentElement("afterend", visitorCard);
      }
      if (isIgnored) {
        visitorCard.dataset.trackingIgnored = "true";
      }
      valueNodes.push(...visitorCard.querySelectorAll("[data-visitor-role]"));
    }

    const footerProfiles = document.querySelector(".footer-profiles");
    if (footerProfiles && footerProfiles.parentElement) {
      let footerVisitors = footerProfiles.parentElement.querySelector(".footer-visitors");
      if (!footerVisitors) {
        footerVisitors = document.createElement("div");
        footerVisitors.className = "footer-visitors";
        footerVisitors.setAttribute("aria-label", "Visitor statistics");
        footerVisitors.innerHTML =
          '<span class="footer-profiles-title">Visitors</span>' +
          '<div class="footer-visitors-list">' +
          '<div class="footer-visitor-pill">' +
          '<span class="footer-visitor-label">Today</span>' +
          '<strong class="footer-visitor-num" data-visitor-role="today">\u2014</strong>' +
          "</div>" +
          '<div class="footer-visitor-pill">' +
          '<span class="footer-visitor-label">Total</span>' +
          '<strong class="footer-visitor-num" data-visitor-role="total">\u2014</strong>' +
          "</div>" +
          "</div>";
        footerProfiles.insertAdjacentElement("afterend", footerVisitors);
      }
      if (isIgnored) {
        footerVisitors.dataset.trackingIgnored = "true";
      }
      valueNodes.push(...footerVisitors.querySelectorAll("[data-visitor-role]"));
    }

    return valueNodes;
  }

  async function initVisitorCounter() {
    syncVisitorTrackPreference();

    let isIgnored = false;
    let alreadyCounted = false;
    try {
      isIgnored = localStorage.getItem(VISITOR_IGNORE_KEY) === "1";
      alreadyCounted = sessionStorage.getItem(VISITOR_SESSION_KEY) === "1";
    } catch {
      // Ignore storage restrictions.
    }

    const isLocalHost =
      window.location.hostname === "127.0.0.1" ||
      window.location.hostname === "localhost";

    const valueNodes = mountVisitorWidgets(isIgnored);
    if (valueNodes.length === 0) return;

    const shouldIncrement = !isLocalHost && !isIgnored && !alreadyCounted;

    try {
      const response = await fetch(VISITOR_API_URL, {
        method: shouldIncrement ? "POST" : "GET",
        cache: "no-store",
      });
      if (!response.ok) return;

      const data = await response.json();
      const todayVal = Number(data?.today);
      const totalVal = Number(data?.total);

      valueNodes.forEach((node) => {
        const role = node.dataset.visitorRole;
        if (role === "today" && Number.isFinite(todayVal)) {
          node.textContent = todayVal.toLocaleString("en-US");
        } else if (role === "total" && Number.isFinite(totalVal)) {
          node.textContent = totalVal.toLocaleString("en-US");
        }
      });

      if (shouldIncrement) {
        try {
          sessionStorage.setItem(VISITOR_SESSION_KEY, "1");
        } catch {
          // Ignore storage restrictions.
        }
      }
    } catch {
      // Keep fallback placeholder if the counter service is unreachable.
    }
  }

  function initGameReviewArchive() {
    const dataEl = document.getElementById("game-review-data");
    const editorialMount = document.getElementById("gr-editorial-mount");
    const archiveMount = document.getElementById("gr-archive-list");
    if (!dataEl || !editorialMount || !archiveMount) return;

    let games = [];
    try {
      games = JSON.parse(dataEl.textContent || "[]");
    } catch {
      return;
    }

    const paginationMount = document.getElementById("gr-pagination");
    const statsEl = document.getElementById("gr-archive-stats");
    const searchInput = document.getElementById("gr-search-input");
    const sortSelect = document.getElementById("gr-sort-select");
    const platformBtns = Array.from(document.querySelectorAll("[data-gr-platform]"));
    const columnsOnlyBtn = document.getElementById("gr-columns-only");

    const perPage = 10;
    const state = {
      platform: "ALL",
      columnsOnly: false,
      query: "",
      sort: "score-desc",
      page: 1
    };

    const starUidPrefix = "gr-half-";
    let starCounter = 0;

    function esc(str) {
      return String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    }

    function scoreTone(score) {
      if (score >= 7) return "gr-score--high";
      if (score >= 4) return "gr-score--mid";
      return "gr-score--low";
    }

    function getPlatforms(g) {
      if (Array.isArray(g.platforms) && g.platforms.length) return g.platforms;
      if (g.platform) return [g.platform];
      return [];
    }

    function renderPlatformChips(platforms, showLabel) {
      if (!platforms.length) return "";
      const chips = platforms.map((p) => '<span class="gr-platform-chip">' + esc(p) + "</span>").join("");
      return '<div class="gr-platform-list">'
        + (showLabel ? '<span class="gr-platform-label">Played on</span>' : "")
        + chips
        + "</div>";
    }

    function renderHalfStars(score10, large) {
      const clamped = Math.max(0, Math.min(10, Math.round(Number(score10) || 0)));
      const starValue = clamped / 2;
      const cls = large ? "gr-stars gr-stars--lg" : "gr-stars";
      const label = "WD Score " + clamped + " out of 10 (" + starValue.toFixed(1) + " of 5 stars)";
      let svgs = "";
      for (let i = 1; i <= 5; i++) {
        const starPath = "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z";
        if (starValue >= i) {
          svgs += '<svg class="gr-star" viewBox="0 0 24 24" aria-hidden="true"><path fill="#f59e0b" d="' + starPath + '"></path></svg>';
        } else if (starValue >= i - 0.5) {
          const gid = starUidPrefix + (++starCounter);
          svgs += '<svg class="gr-star" viewBox="0 0 24 24" aria-hidden="true">'
            + '<defs><linearGradient id="' + gid + '" x1="0" x2="1" y1="0" y2="0">'
            + '<stop offset="50%" stop-color="#f59e0b"></stop>'
            + '<stop offset="50%" stop-color="rgba(148, 163, 184, 0.35)"></stop>'
            + '</linearGradient></defs>'
            + '<path fill="url(#' + gid + ')" d="' + starPath + '"></path></svg>';
        } else {
          svgs += '<svg class="gr-star" viewBox="0 0 24 24" aria-hidden="true"><path fill="rgba(148, 163, 184, 0.35)" d="' + starPath + '"></path></svg>';
        }
      }
      return '<span class="' + cls + '" role="img" aria-label="' + esc(label) + '">' + svgs + "</span>";
    }

    function renderFeaturedColumn() {
      const featured = games.find((g) => g.featured) || games.find((g) => g.hasColumn);
      if (!featured) {
        editorialMount.innerHTML = "";
        return;
      }
      const coverSrc = "../../assets/images/game-review/" + encodeURIComponent(featured.slug) + ".webp";
      const colHref = encodeURIComponent(featured.slug) + "/";
      const platforms = getPlatforms(featured);

      const specsHtml =
        '<div class="gr-spec-grid gr-spec-grid--4">'
        + '<div class="gr-spec-item"><span class="gr-spec-label">Genre</span><span class="gr-spec-value">' + esc(featured.genre || "-") + "</span></div>"
        + '<div class="gr-spec-item"><span class="gr-spec-label">Developer</span><span class="gr-spec-value">' + esc(featured.developer || "-") + "</span></div>"
        + '<div class="gr-spec-item"><span class="gr-spec-label">Publisher</span><span class="gr-spec-value">' + esc(featured.publisher || "-") + "</span></div>"
        + '<div class="gr-spec-item"><span class="gr-spec-label">Release</span><span class="gr-spec-value">' + esc(featured.release || "-") + "</span></div>"
        + "</div>";

      const playChips = [];
      if (featured.playtime) playChips.push('<span class="gr-play-chip">' + esc(featured.playtime) + "</span>");
      if (featured.completion) playChips.push('<span class="gr-play-chip">' + esc(featured.completion) + "</span>");
      const playRecordHtml = playChips.length
        ? '<div class="gr-play-record"><span class="gr-play-record-title">My Play Record</span><div class="gr-play-chips">' + playChips.join("") + "</div></div>"
        : "";

      editorialMount.innerHTML =
        '<div class="gr-kicker-row">'
        + '<span class="gr-kicker">Latest Editorial Review</span>'
        + "</div>"
        + '<div class="gr-editorial-grid">'
        + '<a class="gr-cover-link" href="' + esc(colHref) + '">'
        + '<img src="' + esc(coverSrc) + '" alt="' + esc(featured.title) + ' box art" width="512" height="512" loading="eager" decoding="async">'
        + "</a>"
        + '<div class="gr-editorial-body">'
        + '<div class="gr-editorial-header">'
        + '<div class="gr-editorial-heading-group">'
        + '<h2 class="gr-editorial-title"><a href="' + esc(colHref) + '">' + esc(featured.title) + "</a></h2>"
        + renderPlatformChips(platforms, true)
        + "</div>"
        + '<div class="gr-editorial-score-row">'
        + '<span class="gr-score-pair">'
        + '<span class="gr-score-badge ' + scoreTone(featured.score) + '">' + esc(featured.score) + "</span>"
        + renderHalfStars(featured.score, false)
        + "</span>"
        + "</div>"
        + "</div>"
        + specsHtml
        + playRecordHtml
        + (featured.summary
          ? '<div class="gr-summary-block"><span class="gr-summary-label">Summary</span><p class="gr-editorial-excerpt">' + esc(featured.summary) + "</p></div>"
          : "")
        + '<div class="gr-editorial-actions">'
        + '<a class="gr-cta-btn" href="' + esc(colHref) + '">Read Review \u2192</a>'
        + "</div>"
        + "</div>"
        + "</div>";
    }

    function getFilteredGames() {
      const q = state.query.trim().toLowerCase();
      const filtered = games.filter((g) => {
        const platforms = getPlatforms(g);
        if (state.platform !== "ALL" && !platforms.includes(state.platform)) return false;
        if (state.columnsOnly && !g.hasColumn) return false;
        if (q) {
          const hay = [
            g.title,
            platforms.join(" "),
            g.genre || "",
            g.developer || "",
            g.publisher || "",
            g.oneLiner || ""
          ].join(" ").toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      filtered.sort((a, b) => {
        if (state.sort === "score-asc") {
          if (a.score !== b.score) return a.score - b.score;
          return a.title.localeCompare(b.title);
        }
        if (state.sort === "title-asc") {
          return a.title.localeCompare(b.title);
        }
        if (state.sort === "columns-first") {
          if (Boolean(a.hasColumn) !== Boolean(b.hasColumn)) return a.hasColumn ? -1 : 1;
          if (b.score !== a.score) return b.score - a.score;
          return a.title.localeCompare(b.title);
        }
        if (b.score !== a.score) return b.score - a.score;
        return a.title.localeCompare(b.title);
      });

      return filtered;
    }

    function renderArchive() {
      const list = getFilteredGames();
      if (statsEl) {
        statsEl.textContent = games.length + " Games";
      }

      const totalPages = Math.max(1, Math.ceil(list.length / perPage));
      if (state.page > totalPages) state.page = totalPages;

      const slice = list.slice((state.page - 1) * perPage, state.page * perPage);

      if (slice.length === 0) {
        archiveMount.innerHTML = '<div class="gr-empty-state">No games match the current filter. Try clearing the search or switching platforms.</div>';
      } else {
        archiveMount.innerHTML = slice.map((g) => {
          const coverSrc = "../../assets/images/game-review/" + encodeURIComponent(g.slug) + ".webp";
          const colHref = encodeURIComponent(g.slug) + "/";
          const platforms = getPlatforms(g);

          const thumbHtml = g.hasColumn
            ? '<a class="gr-row-thumb" href="' + esc(colHref) + '"><img src="' + esc(coverSrc) + '" alt="' + esc(g.title) + ' box art" width="512" height="512" loading="lazy" decoding="async"></a>'
            : '<div class="gr-row-thumb"><img src="' + esc(coverSrc) + '" alt="' + esc(g.title) + ' box art" width="512" height="512" loading="lazy" decoding="async"></div>';

          const titleHtml = g.hasColumn
            ? '<a class="gr-row-title" href="' + esc(colHref) + '">' + esc(g.title) + "</a>"
            : '<span class="gr-row-title">' + esc(g.title) + "</span>";

          const oneLinerHtml = g.oneLiner
            ? '<p class="gr-row-sub">' + esc(g.oneLiner) + "</p>"
            : "";

          return '<article class="gr-archive-row">'
            + thumbHtml
            + '<div class="gr-row-main">'
            + titleHtml
            + renderPlatformChips(platforms, false)
            + oneLinerHtml
            + "</div>"
            + '<div class="gr-row-right">'
            + '<div class="gr-score-pair">'
            + '<span class="gr-score-badge ' + scoreTone(g.score) + '">' + esc(g.score) + "</span>"
            + renderHalfStars(g.score, false)
            + "</div>"
            + "</div>"
            + "</article>";
        }).join("");
      }

      if (!paginationMount) return;
      if (list.length === 0 || totalPages <= 1) {
        paginationMount.innerHTML = "";
        return;
      }

      let controlsHtml = '<button class="gr-page-btn" type="button" data-gr-page="' + (state.page - 1) + '"' + (state.page === 1 ? " disabled" : "") + ' aria-label="Previous page">\u2190</button>';
      for (let p = 1; p <= totalPages; p++) {
        controlsHtml += '<button class="gr-page-btn' + (p === state.page ? " is-active" : "") + '" type="button" data-gr-page="' + p + '"' + (p === state.page ? ' aria-current="page"' : "") + ">" + p + "</button>";
      }
      controlsHtml += '<button class="gr-page-btn" type="button" data-gr-page="' + (state.page + 1) + '"' + (state.page === totalPages ? " disabled" : "") + ' aria-label="Next page">\u2192</button>';

      paginationMount.innerHTML = '<div class="gr-page-controls">' + controlsHtml + "</div>";

      paginationMount.querySelectorAll("[data-gr-page]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const next = Number(btn.getAttribute("data-gr-page"));
          if (next >= 1 && next <= totalPages) {
            state.page = next;
            renderArchive();
          }
        });
      });
    }

    platformBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.platform = btn.getAttribute("data-gr-platform") || "ALL";
        state.page = 1;
        platformBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });
        renderArchive();
      });
    });

    if (columnsOnlyBtn) {
      columnsOnlyBtn.addEventListener("click", () => {
        state.columnsOnly = !state.columnsOnly;
        state.page = 1;
        columnsOnlyBtn.classList.toggle("is-active", state.columnsOnly);
        columnsOnlyBtn.setAttribute("aria-pressed", String(state.columnsOnly));
        renderArchive();
      });
    }

    if (searchInput) {
      searchInput.addEventListener("input", () => {
        state.query = searchInput.value;
        state.page = 1;
        renderArchive();
      });
    }

    if (sortSelect) {
      sortSelect.addEventListener("change", () => {
        state.sort = sortSelect.value;
        state.page = 1;
        renderArchive();
      });
    }

    renderFeaturedColumn();
    renderArchive();
  }

  function initGameReviewDetailStars() {
    const els = document.querySelectorAll("[data-gr-stars-score]");
    if (!els.length) return;
    let uid = 0;
    const starPath = "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z";
    els.forEach((el) => {
      const clamped = Math.max(0, Math.min(10, Math.round(Number(el.getAttribute("data-gr-stars-score")) || 0)));
      const val = clamped / 2;
      const isLg = el.getAttribute("data-gr-stars-size") === "lg";
      let svgs = "";
      for (let i = 1; i <= 5; i++) {
        if (val >= i) {
          svgs += '<svg class="gr-star" viewBox="0 0 24 24" aria-hidden="true"><path fill="#f59e0b" d="' + starPath + '"></path></svg>';
        } else if (val >= i - 0.5) {
          const gid = "gr-dstar-" + (++uid);
          svgs += '<svg class="gr-star" viewBox="0 0 24 24" aria-hidden="true">'
            + '<defs><linearGradient id="' + gid + '" x1="0" x2="1" y1="0" y2="0">'
            + '<stop offset="50%" stop-color="#f59e0b"></stop>'
            + '<stop offset="50%" stop-color="rgba(148, 163, 184, 0.35)"></stop>'
            + '</linearGradient></defs>'
            + '<path fill="url(#' + gid + ')" d="' + starPath + '"></path></svg>';
        } else {
          svgs += '<svg class="gr-star" viewBox="0 0 24 24" aria-hidden="true"><path fill="rgba(148, 163, 184, 0.35)" d="' + starPath + '"></path></svg>';
        }
      }
      el.innerHTML = '<span class="' + (isLg ? "gr-stars gr-stars--lg" : "gr-stars") + '" role="img" aria-label="WD Score ' + clamped + ' out of 10 (' + val.toFixed(1) + ' of 5 stars)">' + svgs + "</span>";
    });
  }

  function initReviewLangToggle() {
    const toggle = document.querySelector("[data-gr-lang-toggle]");
    if (!toggle) return;
    const btns = Array.from(toggle.querySelectorAll("[data-gr-lang]"));
    const nodes = Array.from(document.querySelectorAll("[data-i18n-en][data-i18n-ko]"));
    if (!btns.length || !nodes.length) return;

    function applyLang(lang) {
      const normalized = lang === "ko" ? "ko" : "en";
      nodes.forEach((el) => {
        const text = normalized === "ko"
          ? el.getAttribute("data-i18n-ko")
          : el.getAttribute("data-i18n-en");
        if (text !== null) {
          el.textContent = text;
          el.setAttribute("lang", normalized);
        }
      });
      btns.forEach((btn) => {
        const active = btn.getAttribute("data-gr-lang") === normalized;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
    }

    btns.forEach((btn) => {
      btn.addEventListener("click", () => {
        applyLang(btn.getAttribute("data-gr-lang") || "en");
      });
    });
  }

  function initImageSaveProtection() {
    document.addEventListener("contextmenu", (event) => {
      if (event.target instanceof Element && event.target.closest("img")) {
        event.preventDefault();
      }
    });

    document.addEventListener("dragstart", (event) => {
      if (event.target instanceof Element && event.target.closest("img")) {
        event.preventDefault();
      }
    });
  }

  function initImageLightbox() {
    const candidates = Array.from(
      document.querySelectorAll(".article-figure img, .kendo-photo-card img")
    ).filter((img) => !img.closest("a[href]"));
    if (!candidates.length || typeof HTMLDialogElement === "undefined") return;

    let dialog = null;
    let imgEl = null;
    let captionEl = null;
    let counterEl = null;
    let prevBtn = null;
    let nextBtn = null;
    let closeBtn = null;
    let currentIndex = 0;
    let lastTrigger = null;

    function getCaption(targetImg) {
      const fig = targetImg.closest("figure");
      const cap = fig ? fig.querySelector("figcaption") : null;
      if (cap && cap.textContent.trim()) {
        return cap.textContent.trim();
      }
      return (targetImg.getAttribute("alt") || "").trim();
    }

    function ensureLightbox() {
      if (dialog) return dialog;

      dialog = document.createElement("dialog");
      dialog.className = "lightbox-dialog";
      dialog.setAttribute("aria-label", "Image preview");
      dialog.setAttribute("closedby", "any");
      dialog.innerHTML =
        '<div class="lightbox-shell">' +
        '<div class="lightbox-topbar">' +
        '<span class="lightbox-counter" aria-live="polite"></span>' +
        '<button type="button" class="lightbox-close" aria-label="Close image preview">' +
        '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"></path></svg>' +
        '</button>' +
        '</div>' +
        '<div class="lightbox-stage">' +
        '<button type="button" class="lightbox-nav lightbox-nav--prev" aria-label="Previous image">' +
        '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg>' +
        '</button>' +
        '<img class="lightbox-img" alt="" draggable="false">' +
        '<button type="button" class="lightbox-nav lightbox-nav--next" aria-label="Next image">' +
        '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"></path></svg>' +
        '</button>' +
        '</div>' +
        '<p class="lightbox-caption"></p>' +
        '</div>';

      const stageEl = dialog.querySelector(".lightbox-stage");
      imgEl = dialog.querySelector(".lightbox-img");
      captionEl = dialog.querySelector(".lightbox-caption");
      counterEl = dialog.querySelector(".lightbox-counter");
      prevBtn = dialog.querySelector(".lightbox-nav--prev");
      nextBtn = dialog.querySelector(".lightbox-nav--next");
      closeBtn = dialog.querySelector(".lightbox-close");

      prevBtn.addEventListener("click", () => showAt(currentIndex - 1));
      nextBtn.addEventListener("click", () => showAt(currentIndex + 1));
      closeBtn.addEventListener("click", () => dialog.close());

      let swipeStartX = 0;
      let swipeStartY = 0;
      let trackingSwipe = false;

      stageEl.addEventListener("touchstart", (event) => {
        if (candidates.length <= 1 || event.touches.length !== 1) return;
        swipeStartX = event.touches[0].clientX;
        swipeStartY = event.touches[0].clientY;
        trackingSwipe = true;
      }, { passive: true });

      stageEl.addEventListener("touchend", (event) => {
        if (!trackingSwipe || candidates.length <= 1 || !event.changedTouches.length) return;
        trackingSwipe = false;
        const dx = event.changedTouches[0].clientX - swipeStartX;
        const dy = event.changedTouches[0].clientY - swipeStartY;
        if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          showAt(currentIndex + (dx < 0 ? 1 : -1));
        }
      }, { passive: true });

      // Explicit light-dismiss fallback for browsers without closedby="any"
      dialog.addEventListener("click", (event) => {
        if (event.target === dialog) {
          dialog.close();
        }
      });

      dialog.addEventListener("keydown", (event) => {
        if (candidates.length <= 1) return;
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          showAt(currentIndex - 1);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          showAt(currentIndex + 1);
        }
      });

      dialog.addEventListener("close", () => {
        if (lastTrigger && typeof lastTrigger.focus === "function") {
          lastTrigger.focus();
        }
      });

      document.body.appendChild(dialog);
      return dialog;
    }

    function showAt(index) {
      const total = candidates.length;
      currentIndex = ((index % total) + total) % total;
      const target = candidates[currentIndex];
      const src = target.currentSrc || target.getAttribute("src") || target.src;
      imgEl.src = src;
      imgEl.alt = target.getAttribute("alt") || "";

      const caption = getCaption(target);
      captionEl.textContent = caption;
      captionEl.hidden = !caption;

      counterEl.textContent = total > 1 ? (currentIndex + 1) + " / " + total : "";
      const multi = total > 1;
      prevBtn.hidden = !multi;
      nextBtn.hidden = !multi;
    }

    function openAt(index, trigger) {
      ensureLightbox();
      lastTrigger = trigger;
      showAt(index);
      if (!dialog.open) {
        dialog.showModal();
      }
      if (closeBtn) closeBtn.focus();
    }

    candidates.forEach((img, index) => {
      img.classList.add("is-lightbox-trigger");
      img.setAttribute("tabindex", "0");
      img.setAttribute("role", "button");
      if (!img.getAttribute("aria-label")) {
        const altText = (img.getAttribute("alt") || "").trim();
        img.setAttribute("aria-label", altText ? "Enlarge image: " + altText : "Enlarge image");
      }
      img.addEventListener("click", () => openAt(index, img));
      img.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openAt(index, img);
        }
      });
    });
  }

  function initScrollControls() {
    const group = document.createElement("div");
    group.className = "scroll-fab-group";
    group.setAttribute("role", "region");
    group.setAttribute("aria-label", "Page scroll controls");
    group.hidden = true;

    const topBtn = document.createElement("button");
    topBtn.type = "button";
    topBtn.className = "scroll-fab";
    topBtn.setAttribute("aria-label", "Scroll to top");
    topBtn.title = "Scroll to top";
    topBtn.innerHTML =
      '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5"></path><path d="m5 12 7-7 7 7"></path></svg>';

    const bottomBtn = document.createElement("button");
    bottomBtn.type = "button";
    bottomBtn.className = "scroll-fab";
    bottomBtn.setAttribute("aria-label", "Scroll to bottom");
    bottomBtn.title = "Scroll to bottom";
    bottomBtn.innerHTML =
      '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14"></path><path d="m19 12-7 7-7-7"></path></svg>';

    group.appendChild(topBtn);
    group.appendChild(bottomBtn);
    document.body.appendChild(group);

    const footerEl = document.querySelector(".site-footer");

    function scrollBehavior() {
      return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    }

    function updateState() {
      const doc = document.documentElement;
      const maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
      const isScrollable = maxScroll > 160;
      group.hidden = !isScrollable;
      if (!isScrollable) return;

      const y = window.scrollY || doc.scrollTop || 0;
      topBtn.disabled = y <= 40;
      bottomBtn.disabled = y >= maxScroll - 40;

      let footerOffset = 0;
      if (footerEl) {
        const rect = footerEl.getBoundingClientRect();
        if (rect.top < window.innerHeight) {
          footerOffset = Math.ceil(window.innerHeight - rect.top);
        }
      }
      group.style.setProperty("--fab-footer-offset", footerOffset + "px");
    }

    topBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: scrollBehavior() });
    });

    bottomBtn.addEventListener("click", () => {
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: scrollBehavior() });
    });

    window.addEventListener("scroll", updateState, { passive: true });
    window.addEventListener("resize", updateState, { passive: true });
    window.addEventListener("load", updateState);
    if (typeof ResizeObserver !== "undefined") {
      new ResizeObserver(updateState).observe(document.body);
    }
    updateState();
  }

  function initConferenceCalendar() {
    const gridEl = document.getElementById("conf-grid");
    const expoGridEl = document.getElementById("expo-grid");
    const calGridEl = document.getElementById("conf-cal-grid");
    if (!gridEl || !calGridEl) return;

    const calTitleEl = document.getElementById("conf-cal-title");
    const calDetailEl = document.getElementById("conf-cal-detail");
    const updatedAtEl = document.getElementById("conf-updated-at");
    const tabsWrap = document.getElementById("conf-list-tabs");
    const prevBtn = document.getElementById("conf-cal-prev");
    const nextBtn = document.getElementById("conf-cal-next");
    const todayBtn = document.getElementById("conf-cal-today");

    const MONTH_NAMES = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"
    ];
    const MONTH_SHORT = [
      "Jan", "Feb", "Mar", "Apr", "May", "Jun",
      "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
    ];

    let allConferences = [];
    let allExhibitions = [];
    let confUpdatedStr = "";
    let expoUpdatedStr = "";
    let activeTab = "conferences";
    const now = new Date();
    const minYear = now.getFullYear();
    const minMonth = now.getMonth();
    const todayIso = toIsoDate(minYear, minMonth, now.getDate());
    let viewYear = minYear;
    let viewMonth = minMonth;
    let selectedIso = todayIso;

    function escapeHtml(str) {
      return String(str == null ? "" : str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    }

    function pad2(n) {
      return n < 10 ? "0" + n : String(n);
    }

    function toIsoDate(year, monthIndex, day) {
      return year + "-" + pad2(monthIndex + 1) + "-" + pad2(day);
    }

    function parseIsoDate(iso) {
      if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
      const parts = iso.split("-").map(Number);
      return { year: parts[0], month: parts[1] - 1, day: parts[2] };
    }

    function formatDisplayDate(iso) {
      const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
      return m ? (m[1] + ". " + m[2] + ". " + m[3] + ".") : String(iso || "");
    }

    function formatDisplayDateRange(start, end, fallbackText) {
      if (start) {
        const s = formatDisplayDate(start);
        return (end && end !== start) ? (s + " \u2013 " + formatDisplayDate(end)) : s;
      }
      if (!fallbackText) return "TBA";
      return String(fallbackText).replace(
        /(\d{4}-\d{2}-\d{2})\s*~\s*(\d{4}-\d{2}-\d{2})/g,
        (_, a, b) => formatDisplayDate(a) + " \u2013 " + formatDisplayDate(b)
      ).replace(/(\d{4})-(\d{2})-(\d{2})/g, "$1. $2. $3.");
    }

    function addDaysIso(iso, deltaDays) {
      const p = parseIsoDate(iso);
      if (!p) return "";
      const dt = new Date(Date.UTC(p.year, p.month, p.day + deltaDays));
      return dt.getUTCFullYear() + "-" + pad2(dt.getUTCMonth() + 1) + "-" + pad2(dt.getUTCDate());
    }

    function isBeforeMinMonth(year, month) {
      return year < minYear || (year === minYear && month < minMonth);
    }

    function isAtOrBeforeMinMonth(year, month) {
      return year < minYear || (year === minYear && month <= minMonth);
    }

    function fieldSlug(field) {
      if (field === "CV") return "cv";
      if (field === "Signal") return "signal";
      if (field === "Healthcare") return "healthcare";
      return "aiml";
    }

    function fieldBadgeClass(field) {
      if (field === "Exhibition") return "type-badge type-badge--exhibition";
      if (field === "CV") return "type-badge type-badge--patent";
      if (field === "Signal") return "type-badge type-badge--signal";
      if (field === "Healthcare") return "type-badge type-badge--journal";
      return "type-badge type-badge--conference";
    }

    function computeDday(isoDate, endIsoDate) {
      if (!isoDate) return { label: "TBA", urgent: false };
      const startParts = parseIsoDate(isoDate);
      if (!startParts) return { label: isoDate, urgent: false };
      const todayUtc = Date.UTC(minYear, minMonth, now.getDate());
      const startUtc = Date.UTC(startParts.year, startParts.month, startParts.day);
      const diffDays = Math.round((startUtc - todayUtc) / 86400000);
      if (diffDays > 0) {
        return { label: "D-" + diffDays, urgent: diffDays <= 45 };
      }
      if (diffDays === 0) {
        return { label: "Today", urgent: true };
      }
      if (endIsoDate) {
        const endParts = parseIsoDate(endIsoDate);
        if (endParts) {
          const endUtc = Date.UTC(endParts.year, endParts.month, endParts.day);
          if (todayUtc <= endUtc) return { label: "Ongoing", urgent: true };
        }
      }
      return { label: "Ended", urgent: false };
    }

    function buildSpanningEvents() {
      const spans = [];
      allConferences.forEach((conf) => {
        if (conf.deadline_date) {
          const subStart = conf.submission_start || addDaysIso(conf.deadline_date, -9);
          spans.push({
            id: conf.id + ":deadline",
            kind: "deadline",
            mod: fieldSlug(conf.field),
            start: subStart,
            end: conf.deadline_date,
            label: conf.title + " Submission (" + (conf.deadline_label || "Deadline") + ")",
            conf: conf
          });
        }
        if (conf.start) {
          const confEnd = conf.end || conf.start;
          spans.push({
            id: conf.id + ":conf",
            kind: "conference",
            mod: fieldSlug(conf.field),
            start: conf.start,
            end: confEnd,
            label: conf.title + " " + conf.year,
            conf: conf
          });
        }
      });
      allExhibitions.forEach((expo) => {
        if (expo.start) {
          const expoEnd = expo.end || expo.start;
          spans.push({
            id: expo.id + ":expo",
            kind: "exhibition",
            mod: "exhibition",
            start: expo.start,
            end: expoEnd,
            label: expo.title + " " + expo.year,
            conf: expo
          });
        }
      });
      spans.sort((a, b) => {
        if (a.start !== b.start) return a.start < b.start ? -1 : 1;
        return a.end > b.end ? -1 : 1;
      });
      return spans;
    }

    function formatShortMonthButton(year, month) {
      return MONTH_SHORT[month] + " " + year;
    }

    function updateNavButtons() {
      const prevDate = new Date(viewYear, viewMonth - 1, 1);
      const nextDate = new Date(viewYear, viewMonth + 1, 1);
      const prevStr = formatShortMonthButton(prevDate.getFullYear(), prevDate.getMonth());
      const nextStr = formatShortMonthButton(nextDate.getFullYear(), nextDate.getMonth());

      if (prevBtn) {
        const atFloor = isAtOrBeforeMinMonth(viewYear, viewMonth);
        prevBtn.disabled = atFloor;
        prevBtn.textContent = "\u2039 " + prevStr;
        prevBtn.setAttribute("aria-label", "Previous month (" + prevStr + ")");
      }
      if (nextBtn) {
        nextBtn.textContent = nextStr + " \u203A";
        nextBtn.setAttribute("aria-label", "Next month (" + nextStr + ")");
      }
    }

    function renderDetailPanel(spans) {
      if (!calDetailEl) return;
      if (!selectedIso) {
        calDetailEl.innerHTML =
          '<p class="conf-cal-detail-empty">Select a highlighted date or schedule bar to inspect conference details.</p>';
        return;
      }

      const matches = spans.filter((ev) => selectedIso >= ev.start && selectedIso <= ev.end);
      if (!matches.length) {
        const formattedSelected = formatDisplayDate(selectedIso);
        const suffix = formattedSelected.endsWith(".") ? "" : ".";
        calDetailEl.innerHTML =
          '<p class="conf-cal-detail-empty">No tracked conference sessions or submission windows fall on ' + escapeHtml(formattedSelected) + suffix + "</p>";
        return;
      }

      const itemsHtml = matches.map((ev) => {
        const c = ev.conf;
        let kindBadge = "";
        let scheduleMeta = "";

        if (ev.kind === "deadline") {
          const isDeadlineDay = selectedIso === c.deadline_date;
          kindBadge = isDeadlineDay
            ? '<span class="conf-dday">' + escapeHtml(c.deadline_label || "Deadline") + " (Due Today)</span>"
            : '<span class="conf-dday">' + escapeHtml(c.title) + " Submission Available</span>";
          scheduleMeta =
            escapeHtml((c.deadline_label || "Submission") + " window: " + formatDisplayDateRange(ev.start, c.deadline_date, "")) +
            " \u00b7 Conference: " + escapeHtml(formatDisplayDateRange(c.start, c.end, c.date_text)) +
            " (" + escapeHtml(c.location || "TBA") + ")";
        } else if (ev.kind === "exhibition") {
          kindBadge = '<span class="conf-dday">Exhibition Dates</span>';
          scheduleMeta = escapeHtml(formatDisplayDateRange(c.start, c.end, c.date_text)) + " \u00b7 " + escapeHtml(c.location || "TBA");
        } else {
          kindBadge = '<span class="conf-dday">Conference Dates</span>';
          scheduleMeta = escapeHtml(formatDisplayDateRange(c.start, c.end, c.date_text)) + " \u00b7 " + escapeHtml(c.location || "TBA");
        }

        const badgeText = ev.kind === "exhibition" ? "Exhibition" : (c.field || "Conference");
        const linkHtml = c.link
          ? '<div class="pub-links"><a class="pub-link-btn" href="' + escapeHtml(c.link) + '" target="_blank" rel="noopener noreferrer">Official Site &#x2197;</a></div>'
          : "";

        return (
          '<div class="conf-detail-item">' +
            '<div class="conf-detail-main">' +
              '<div class="conf-detail-badges">' +
                '<span class="' + fieldBadgeClass(badgeText) + '">' + escapeHtml(badgeText) + "</span>" +
                kindBadge +
              "</div>" +
              '<div class="conf-detail-title">' + escapeHtml(c.title + " " + c.year) + "</div>" +
              '<div class="conf-detail-sub">' + escapeHtml(c.full_name) + "</div>" +
              '<div class="conf-detail-meta">' + scheduleMeta + "</div>" +
            "</div>" +
            linkHtml +
          "</div>"
        );
      }).join("");

      calDetailEl.innerHTML = '<div class="conf-detail-list">' + itemsHtml + "</div>";
    }

    function renderMonthCalendar() {
      const spans = buildSpanningEvents();

      const firstDow = new Date(viewYear, viewMonth, 1).getDay();
      const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
      const prevMonthLastDay = new Date(viewYear, viewMonth, 0).getDate();

      const gridDays = [];
      for (let i = firstDow - 1; i >= 0; i--) {
        const prevDay = prevMonthLastDay - i;
        const pm = viewMonth === 0 ? 11 : viewMonth - 1;
        const py = viewMonth === 0 ? viewYear - 1 : viewYear;
        gridDays.push({
          day: prevDay,
          iso: toIsoDate(py, pm, prevDay),
          isOutside: true
        });
      }
      for (let day = 1; day <= daysInMonth; day++) {
        gridDays.push({
          day: day,
          iso: toIsoDate(viewYear, viewMonth, day),
          isOutside: false
        });
      }
      const totalCells = gridDays.length <= 35 ? 35 : 42;
      let nextDay = 1;
      while (gridDays.length < totalCells) {
        const nm = viewMonth === 11 ? 0 : viewMonth + 1;
        const ny = viewMonth === 11 ? viewYear + 1 : viewYear;
        gridDays.push({
          day: nextDay,
          iso: toIsoDate(ny, nm, nextDay),
          isOutside: true
        });
        nextDay++;
      }

      const monthPrefix = viewYear + "-" + pad2(viewMonth + 1) + "-";
      const monthFirstIso = toIsoDate(viewYear, viewMonth, 1);

      if (!selectedIso || !selectedIso.startsWith(monthPrefix)) {
        selectedIso = (viewYear === minYear && viewMonth === minMonth) ? todayIso : monthFirstIso;
      }

      if (calTitleEl) {
        calTitleEl.textContent = MONTH_NAMES[viewMonth] + " " + viewYear;
      }

      const weeksHtml = [];
      for (let w = 0; w < gridDays.length; w += 7) {
        const weekDays = gridDays.slice(w, w + 7);
        const wStart = weekDays[0].iso;
        const wEnd = weekDays[6].iso;

        const weekEvents = spans.filter((ev) => ev.end >= wStart && ev.start <= wEnd);
        const laneEnds = [];
        const placedBars = [];

        weekEvents.forEach((ev) => {
          const segStart = ev.start < wStart ? wStart : ev.start;
          const segEnd = ev.end > wEnd ? wEnd : ev.end;
          const startIdx = weekDays.findIndex((d) => d.iso === segStart);
          const endIdx = weekDays.findIndex((d) => d.iso === segEnd);
          if (startIdx < 0 || endIdx < 0) return;

          let lane = 0;
          while (lane < laneEnds.length && laneEnds[lane] >= startIdx) {
            lane++;
          }
          laneEnds[lane] = endIdx;

          const barClasses = [
            "conf-span-bar",
            "conf-span-bar--" + ev.mod
          ];
          if (ev.start >= wStart) barClasses.push("is-start");
          if (ev.end <= wEnd) barClasses.push("is-end");

          placedBars.push(
            '<div class="' + barClasses.join(" ") + '"' +
              ' style="grid-column: ' + (startIdx + 1) + " / span " + (endIdx - startIdx + 1) + "; grid-row: " + (lane + 1) + ';"' +
              ' aria-hidden="true">' +
              '<span class="conf-span-label">' + escapeHtml(ev.label) + "</span>" +
            "</div>"
          );
        });

        const weekLanes = Math.max(1, laneEnds.length);
        const bgCellsHtml = weekDays.map((d, idx) => {
          const cellClasses = ["conf-day-cell"];
          if (d.isOutside) cellClasses.push("is-outside");
          if (d.iso === todayIso) cellClasses.push("is-today");
          if (d.iso === selectedIso) cellClasses.push("is-selected");
          if (idx === 0) cellClasses.push("is-sun");
          if (idx === 6) cellClasses.push("is-sat");

          return (
            '<button type="button" class="' + cellClasses.join(" ") + '" data-date="' + escapeHtml(d.iso) + '" aria-label="' + escapeHtml(d.iso) + '">' +
              '<span class="conf-day-num">' + d.day + "</span>" +
            "</button>"
          );
        }).join("");

        weeksHtml.push(
          '<div class="conf-week" style="--week-lanes: ' + weekLanes + ';">' +
            '<div class="conf-week-bg">' + bgCellsHtml + "</div>" +
            (placedBars.length ? '<div class="conf-week-events">' + placedBars.join("") + "</div>" : "") +
          "</div>"
        );
      }

      calGridEl.innerHTML = weeksHtml.join("");
      updateNavButtons();
      renderDetailPanel(spans);
    }

    function renderConferenceCards() {
      if (!allConferences.length) {
        gridEl.innerHTML = '<div class="conf-empty-state">No upcoming conferences available.</div>';
        return;
      }

      gridEl.innerHTML = allConferences.map((c) => {
        const dday = computeDday(c.start, c.end);
        const ddayCls = dday.urgent ? "conf-dday conf-dday--urgent" : "conf-dday";
        const dateStr = formatDisplayDateRange(c.start, c.end, c.date_text);
        const dlHtml = c.deadline_date
          ? '<div class="conf-meta-row"><span>Key Date</span><strong>' + escapeHtml((c.deadline_label || "Deadline") + " (" + formatDisplayDate(c.deadline_date) + ")") + "</strong></div>"
          : '<div class="conf-meta-row"><span>Submission</span><strong>Pending announcement</strong></div>';

        return (
          '<article class="conf-card">' +
            '<div class="conf-top">' +
              '<div class="conf-badges">' +
                '<span class="' + fieldBadgeClass(c.field) + '">' + escapeHtml(c.field) + "</span>" +
                '<span class="' + ddayCls + '">' + escapeHtml(dday.label) + "</span>" +
              "</div>" +
              '<a class="conf-link" href="' + escapeHtml(c.link) + '" target="_blank" rel="noopener noreferrer">Official Site &#x2197;</a>' +
            "</div>" +
            '<h3 class="conf-title">' + escapeHtml(c.title + " " + c.year) + "</h3>" +
            '<p class="conf-fullname">' + escapeHtml(c.full_name) + "</p>" +
            '<div class="conf-meta">' +
              '<div class="conf-meta-row"><span>Dates</span><strong>' + escapeHtml(dateStr) + "</strong></div>" +
              '<div class="conf-meta-row"><span>Location</span><strong>' + escapeHtml(c.location || "TBA") + "</strong></div>" +
              dlHtml +
            "</div>" +
          "</article>"
        );
      }).join("");
    }

    function renderExhibitionCards() {
      if (!expoGridEl) return;
      if (!allExhibitions.length) {
        expoGridEl.innerHTML = '<div class="conf-empty-state">No upcoming exhibitions available.</div>';
        return;
      }

      expoGridEl.innerHTML = allExhibitions.map((ex) => {
        const dday = computeDday(ex.start, ex.end);
        const ddayCls = dday.urgent ? "conf-dday conf-dday--urgent" : "conf-dday";
        const dateStr = formatDisplayDateRange(ex.start, ex.end, ex.date_text);
        const organizerRow = ex.organizer
          ? '<div class="conf-meta-row"><span>Organizer</span><strong>' + escapeHtml(ex.organizer) + "</strong></div>"
          : "";

        return (
          '<article class="conf-card">' +
            '<div class="conf-top">' +
              '<div class="conf-badges">' +
                '<span class="' + fieldBadgeClass("Exhibition") + '">Exhibition</span>' +
                '<span class="' + ddayCls + '">' + escapeHtml(dday.label) + "</span>" +
              "</div>" +
              '<a class="conf-link" href="' + escapeHtml(ex.link) + '" target="_blank" rel="noopener noreferrer">Official Site &#x2197;</a>' +
            "</div>" +
            '<h3 class="conf-title">' + escapeHtml(ex.title + " " + ex.year) + "</h3>" +
            '<p class="conf-fullname">' + escapeHtml(ex.full_name) + "</p>" +
            '<div class="conf-meta">' +
              '<div class="conf-meta-row"><span>Dates</span><strong>' + escapeHtml(dateStr) + "</strong></div>" +
              '<div class="conf-meta-row"><span>Location</span><strong>' + escapeHtml(ex.location || "TBA") + "</strong></div>" +
              organizerRow +
            "</div>" +
          "</article>"
        );
      }).join("");
    }

    function updateUpdatedTimestamp() {
      if (!updatedAtEl) return;
      const dateStr = activeTab === "exhibitions" ? (expoUpdatedStr || confUpdatedStr) : confUpdatedStr;
      updatedAtEl.textContent = dateStr ? ("Updated " + formatDisplayDate(dateStr)) : "";
    }

    function setActiveListTab(nextTab) {
      activeTab = nextTab === "exhibitions" ? "exhibitions" : "conferences";
      if (tabsWrap) {
        tabsWrap.querySelectorAll("[data-cal-tab]").forEach((btn) => {
          const isSelected = btn.getAttribute("data-cal-tab") === activeTab;
          btn.setAttribute("aria-selected", isSelected ? "true" : "false");
          btn.setAttribute("tabindex", isSelected ? "0" : "-1");
        });
      }
      gridEl.hidden = activeTab !== "conferences";
      if (expoGridEl) expoGridEl.hidden = activeTab !== "exhibitions";
      updateUpdatedTimestamp();
    }

    function shiftMonth(delta) {
      const d = new Date(viewYear, viewMonth + delta, 1);
      if (isBeforeMinMonth(d.getFullYear(), d.getMonth())) return;
      viewYear = d.getFullYear();
      viewMonth = d.getMonth();
      selectedIso = (viewYear === minYear && viewMonth === minMonth) ? todayIso : toIsoDate(viewYear, viewMonth, 1);
      renderMonthCalendar();
    }

    if (tabsWrap) {
      const tabButtons = Array.from(tabsWrap.querySelectorAll("[data-cal-tab]"));
      tabButtons.forEach((btn, idx) => {
        btn.addEventListener("click", () => {
          setActiveListTab(btn.getAttribute("data-cal-tab"));
        });
        btn.addEventListener("keydown", (event) => {
          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
          event.preventDefault();
          const nextIdx = event.key === "ArrowRight"
            ? (idx + 1) % tabButtons.length
            : (idx - 1 + tabButtons.length) % tabButtons.length;
          const nextBtn = tabButtons[nextIdx];
          setActiveListTab(nextBtn.getAttribute("data-cal-tab"));
          nextBtn.focus();
        });
      });
    }

    if (prevBtn) prevBtn.addEventListener("click", () => shiftMonth(-1));
    if (nextBtn) nextBtn.addEventListener("click", () => shiftMonth(1));
    if (todayBtn) {
      todayBtn.addEventListener("click", () => {
        viewYear = minYear;
        viewMonth = minMonth;
        selectedIso = todayIso;
        renderMonthCalendar();
      });
    }

    calGridEl.addEventListener("click", (event) => {
      const cell = event.target.closest(".conf-day-cell[data-date]");
      if (!cell) return;
      const iso = cell.getAttribute("data-date");
      if (!iso) return;
      const p = parseIsoDate(iso);
      if (p && (p.year !== viewYear || p.month !== viewMonth)) {
        if (isBeforeMinMonth(p.year, p.month)) return;
        viewYear = p.year;
        viewMonth = p.month;
      }
      selectedIso = iso;
      renderMonthCalendar();
    });

    const isLocalPreview =
      window.location.hostname === "127.0.0.1" ||
      window.location.hostname === "localhost" ||
      window.location.protocol === "file:";
    const remoteBaseUrl =
      "https://raw.githubusercontent.com/wondooseo/wondooseo.github.io/conference-data/data/";

    function fetchCalendarDataset(filename, required) {
      if (isLocalPreview) {
        return fetch("../data/" + filename).then((resp) => {
          if (!resp.ok) {
            if (!required) return {};
            throw new Error("Failed to fetch " + filename);
          }
          return resp.json();
        });
      }
      return fetch(remoteBaseUrl + filename, { cache: "no-store" })
        .then((resp) => {
          if (!resp.ok) throw new Error("Failed to fetch remote " + filename);
          return resp.json();
        })
        .catch(() =>
          fetch("../data/" + filename)
            .then((resp) => {
              if (!resp.ok) throw new Error("Failed to fetch fallback " + filename);
              return resp.json();
            })
            .catch((err) => {
              if (!required) return {};
              throw err;
            })
        );
    }

    Promise.all([
      fetchCalendarDataset("conferences.json", true),
      fetchCalendarDataset("exhibitions.json", false)
    ])
      .then(([confPayload, expoPayload]) => {
        allConferences = Array.isArray(confPayload.conferences) ? confPayload.conferences : [];
        allExhibitions = Array.isArray(expoPayload.exhibitions) ? expoPayload.exhibitions : [];
        confUpdatedStr = confPayload.updated_at ? confPayload.updated_at.slice(0, 10) : "";
        expoUpdatedStr = expoPayload.updated_at ? expoPayload.updated_at.slice(0, 10) : "";
        renderMonthCalendar();
        renderConferenceCards();
        renderExhibitionCards();
        updateUpdatedTimestamp();
      })
      .catch(() => {
        gridEl.innerHTML = '<div class="conf-empty-state">Unable to load conference data right now.</div>';
        if (calDetailEl) {
          calDetailEl.innerHTML = '<p class="conf-cal-detail-empty">Unable to load conference calendar data.</p>';
        }
      });
  }
  initImageSaveProtection();
  initImageLightbox();
  initScrollControls();
  initGameReviewArchive();
  initGameReviewDetailStars();
  initReviewLangToggle();
  initVisitorCounter();
  initConferenceCalendar();
})();