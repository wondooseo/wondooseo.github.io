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
      themeToggleBtn.setAttribute(
        "title",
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
        visitorCard.title = "Visitor counting paused on this browser (?track=on to resume)";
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
        footerVisitors.title = "Visitor counting paused on this browser (?track=on to resume)";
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

  initVisitorCounter();
})();