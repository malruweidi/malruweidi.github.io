/* Ruwaidix Atelier 2026 — Interactive Science Studio tabs, unified header controls,
   and Stories sticky chapter rail. Progressive enhancement, zero deletions. */
(() => {
  "use strict";

  const root = document.documentElement;
  const isArabic = () => root.lang.toLowerCase().startsWith("ar");

  function initUnifiedHeader() {
    const header = document.querySelector("header.header");
    if (!header) return;
    const navRow = header.querySelector(".nav");
    const nav = header.querySelector("#navlinks");
    const menuBtn = header.querySelector("#menu");
    const more = header.querySelector(".rx-more");

    if (menuBtn && nav) {
      const updateMenuLabel = (open) => {
        const ar = isArabic();
        menuBtn.setAttribute("aria-expanded", String(open));
        menuBtn.textContent = open
          ? (ar ? "إغلاق ×" : "Close ×")
          : (ar ? "القائمة +" : "Menu +");
      };
      if (!menuBtn.dataset.rxBound) {
        menuBtn.dataset.rxBound = "true";
        menuBtn.addEventListener("click", () => {
          const open = nav.classList.toggle("open");
          updateMenuLabel(open);
        });
      }
      const closeMenu = () => {
        if (!nav.classList.contains("open")) return;
        nav.classList.remove("open");
        updateMenuLabel(false);
      };
      nav.querySelectorAll("a").forEach((a) => {
        a.addEventListener("click", () => {
          closeMenu();
          if (more) more.open = false;
        });
      });
      document.addEventListener("pointerdown", (e) => {
        if (!header.contains(e.target)) {
          closeMenu();
          if (more) more.open = false;
        }
      });
      document.addEventListener("keydown", (e) => {
        if (e.key !== "Escape") return;
        if (more?.open) more.open = false;
        if (nav.classList.contains("open")) {
          closeMenu();
          menuBtn.focus();
        }
      });
      document.addEventListener("ruwaidix:languagechange", () => {
        updateMenuLabel(nav.classList.contains("open"));
      });
    }

    // Dock .site-lang-switch neatly inside the desktop header bar
    const syncLangPosition = () => {
      const switcher = document.querySelector(".site-lang-switch");
      if (!switcher || !navRow) return;
      const isDesktop = window.matchMedia("(min-width:1101px)").matches;
      const dest = isDesktop ? navRow : document.body;
      if (switcher.parentElement !== dest) dest.appendChild(switcher);
    };
    syncLangPosition();
    window.addEventListener("resize", syncLangPosition, { passive: true });
    new MutationObserver(syncLangPosition).observe(document.body, { childList: true });
  }

  function initScienceStudio() {
    if (root.dataset.rxPage !== "home") return;
    const studio = document.getElementById("rx-science-studio");
    if (!studio) return;
    const panelsWrap = studio.querySelector(".rx-studio-panels");
    const tabs = Array.from(studio.querySelectorAll('[role="tab"][data-studio-target]'));
    if (!panelsWrap || !tabs.length) return;

    const targetIds = tabs.map((t) => t.dataset.studioTarget);

    function collectPanels() {
      // Collect dynamically injected exhibits (#rx-world-crossing, #question-atlas) into the studio
      targetIds.forEach((id) => {
        const el = document.getElementById(id);
        if (el && el.parentElement !== panelsWrap) {
          panelsWrap.appendChild(el);
        }
      });
      // Re-order panels to match tab order
      targetIds.forEach((id) => {
        const el = document.getElementById(id);
        if (el) panelsWrap.appendChild(el);
      });
    }

    function activateTab(targetId, focusTab = false) {
      collectPanels();
      let matched = false;
      tabs.forEach((tab) => {
        const id = tab.dataset.studioTarget;
        const active = id === targetId;
        if (active) matched = true;
        tab.setAttribute("aria-selected", String(active));
        tab.tabIndex = active ? 0 : -1;
        const panel = document.getElementById(id);
        if (panel) {
          panel.hidden = !active;
          panel.setAttribute("role", "tabpanel");
          panel.setAttribute("aria-labelledby", tab.id);
        }
        if (active && focusTab) tab.focus();
      });
      if (matched) {
        requestAnimationFrame(() => window.dispatchEvent(new Event("resize")));
      }
      return matched;
    }

    tabs.forEach((tab, idx) => {
      tab.addEventListener("click", () => activateTab(tab.dataset.studioTarget, false));
      tab.addEventListener("keydown", (e) => {
        const dir = root.dir === "rtl" ? -1 : 1;
        let nextIdx = null;
        if (e.key === "ArrowRight") nextIdx = (idx + dir + tabs.length) % tabs.length;
        else if (e.key === "ArrowLeft") nextIdx = (idx - dir + tabs.length) % tabs.length;
        else if (e.key === "Home") nextIdx = 0;
        else if (e.key === "End") nextIdx = tabs.length - 1;
        if (nextIdx === null) return;
        e.preventDefault();
        activateTab(tabs[nextIdx].dataset.studioTarget, true);
      });
    });

    function routeToStudioHash(rawHash) {
      const id = decodeURIComponent((rawHash || "").replace(/^#/, ""));
      if (!id) return false;
      const el = document.getElementById(id);
      if (!el) return false;
      const panelId = targetIds.find((tid) => {
        const panel = document.getElementById(tid);
        return panel && (panel === el || panel.contains(el));
      });
      if (!panelId) return false;
      activateTab(panelId, false);
      requestAnimationFrame(() => {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      return true;
    }

    document.addEventListener("click", (e) => {
      const link = e.target.closest?.('a[href^="#"]');
      if (!link) return;
      if (routeToStudioHash(link.getAttribute("href"))) {
        e.preventDefault();
        history.replaceState(null, "", link.getAttribute("href"));
      }
    });
    window.addEventListener("hashchange", () => routeToStudioHash(location.hash));

    collectPanels();
    if (!routeToStudioHash(location.hash)) {
      activateTab(targetIds[0], false);
    }
  }

  function initStoriesChapterRail() {
    if (root.dataset.rxPage !== "stories") return;
    const main = document.querySelector("main");
    if (!main || document.getElementById("rx-story-rail")) return;
    const chapters = Array.from(main.querySelectorAll("section[id]"))
      .map((sec) => {
        const h = sec.querySelector("h2, h3");
        const title = h ? h.innerText.replace(/\s+/g, " ").trim() : "";
        return title ? { id: sec.id, title: title.slice(0, 48), el: sec } : null;
      })
      .filter(Boolean);
    if (chapters.length < 3) return;

    const rail = document.createElement("nav");
    rail.id = "rx-story-rail";
    rail.className = "rx-story-rail";
    rail.setAttribute("aria-label", "Story chapters");

    const inner = document.createElement("div");
    inner.className = "rx-story-rail-inner";

    const label = document.createElement("span");
    label.className = "rx-story-rail-label";
    label.textContent = isArabic() ? "فصول الحكاية" : "Chapters";
    inner.appendChild(label);

    const links = chapters.map((ch) => {
      const a = document.createElement("a");
      a.href = "#" + encodeURIComponent(ch.id);
      a.textContent = ch.title;
      inner.appendChild(a);
      return a;
    });

    rail.appendChild(inner);
    main.insertAdjacentElement("beforebegin", rail);

    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const id = entry.target.id;
            links.forEach((a) => {
              const match = a.getAttribute("href") === "#" + encodeURIComponent(id);
              if (match) a.setAttribute("aria-current", "true");
              else a.removeAttribute("aria-current");
            });
          });
        },
        { rootMargin: "-25% 0px -65% 0px", threshold: 0.01 }
      );
      chapters.forEach((ch) => io.observe(ch.el));
    }

    document.addEventListener("ruwaidix:languagechange", () => {
      label.textContent = isArabic() ? "فصول الحكاية" : "Chapters";
      chapters.forEach((ch, idx) => {
        const h = ch.el.querySelector("h2, h3");
        if (h) links[idx].textContent = h.innerText.replace(/\s+/g, " ").trim().slice(0, 48);
      });
    });
  }

  function init() {
    initUnifiedHeader();
    initScienceStudio();
    initStoriesChapterRail();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
