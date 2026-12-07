/* =========================================================
   ECO LÓGICA García — Navegación, tema, barra de progreso y cookies
   ========================================================= */

(function (global) {
  "use strict";

  const EcoNav = {
    initTheme() {
      const themeToggle = document.getElementById("themeToggle");
      const themeIcon = document.getElementById("themeIcon");

      function applyTheme(isDark) {
        document.body.classList.toggle("dark-mode", isDark);
        if (themeIcon) themeIcon.className = isDark ? "bi bi-sun-fill" : "bi bi-moon-fill";
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute("content", isDark ? "#0B1F13" : "#0B3B22");
        if (themeToggle) {
          themeToggle.setAttribute("aria-label", isDark ? "Cambiar a tema claro" : "Cambiar a tema oscuro");
        }
      }

      function saveTheme(isDark) {
        try { localStorage.setItem("theme-preference", isDark ? "dark" : "light"); } catch (_e) {}
      }

      function savedTheme() {
        try { return localStorage.getItem("theme-preference"); } catch (_e) { return null; }
      }

      const saved = savedTheme();
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)");
      applyTheme(saved ? saved === "dark" : prefersDark.matches);

      themeToggle?.addEventListener("click", () => {
        const next = !document.body.classList.contains("dark-mode");
        applyTheme(next);
        saveTheme(next);
      });

      const onChange = (e) => { if (!savedTheme()) applyTheme(e.matches); };
      if (prefersDark.addEventListener) prefersDark.addEventListener("change", onChange);
      else if (prefersDark.addListener) prefersDark.addListener(onChange);
    },

    initNavigationAndScroll() {
      const menuBtn = document.getElementById("menuBtn");
      const navLinks = document.getElementById("navLinks");
      const siteHeader = document.getElementById("siteHeader");
      const scrollProgress = document.getElementById("scrollProgress");
      const backToTopBtn = document.getElementById("backToTop");
      const marcaIntro = document.getElementById("marcaIntro");
      const scrollRail = document.getElementById("scrollRail");
      const scrollRailFill = document.getElementById("scrollRailFill");
      const scrollRailThumb = document.getElementById("scrollRailThumb");
      const scrollRailPct = document.getElementById("scrollRailPct");
      const railDots = Array.from(document.querySelectorAll(".scroll-rail-dot"));

      function updateHeaderOffset() {
        if (!siteHeader) return;
        document.documentElement.style.setProperty("--header-total-h", `${siteHeader.getBoundingClientRect().bottom}px`);
      }

      function setMenu(open) {
        if (!navLinks || !menuBtn) return;
        if (open) updateHeaderOffset();
        navLinks.classList.toggle("open", open);
        menuBtn.setAttribute("aria-expanded", String(open));
        menuBtn.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
      }

      menuBtn?.addEventListener("click", () => setMenu(!navLinks.classList.contains("open")));
      navLinks?.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && navLinks?.classList.contains("open")) {
          setMenu(false);
          menuBtn?.focus();
        }
      });

      updateHeaderOffset();
      window.addEventListener("resize", updateHeaderOffset);
      if (window.ResizeObserver && siteHeader) new ResizeObserver(updateHeaderOffset).observe(siteHeader);

      if (backToTopBtn) backToTopBtn.hidden = false;
      backToTopBtn?.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: scrollBehavior() });
        document.getElementById("contenido")?.focus({ preventScroll: true });
      });

      let reduced = false;
      try { reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (_e) {}
      if (marcaIntro && !reduced) document.body.classList.add("marca-activa");

      let marcaUltimo = -1;
      function actualizarMarca(scrollTop) {
        if (!marcaIntro) return;
        const v = Math.round(Math.min(1, Math.max(0, scrollTop / 220)) * 50) / 50;
        if (v === marcaUltimo) return;
        marcaUltimo = v;
        marcaIntro.style.setProperty("--marca-p", v);
        document.body.classList.toggle("marca-fuera", v > 0.55);
      }

      let maxScroll = 1;
      function medirScroll() {
        maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      }
      medirScroll();
      window.addEventListener("resize", medirScroll);
      window.addEventListener("load", medirScroll);
      if (window.ResizeObserver) new ResizeObserver(medirScroll).observe(document.body);

      const railSections = railDots
        .map((dot) => {
          const href = dot.getAttribute("href") || "";
          const el = href.startsWith("#") ? document.querySelector(href) : null;
          return el ? { dot, el } : null;
        })
        .filter(Boolean);

      let railPctUltimo = -1;
      function onScroll() {
        const scrollTop = window.scrollY;
        const p = Math.min(1, Math.max(0, scrollTop / maxScroll));
        siteHeader?.classList.toggle("is-scrolled", scrollTop > 8);
        actualizarMarca(scrollTop);

        if (scrollProgress && !(window.__MOTION__ && window.__MOTION__.activo)) {
          scrollProgress.style.transform = `scaleX(${p})`;
        }

        const pct = Math.round(p * 100);
        if (scrollRail && pct !== railPctUltimo) {
          railPctUltimo = pct;
          if (scrollRailFill) scrollRailFill.style.height = `${pct}%`;
          if (scrollRailThumb) scrollRailThumb.style.top = `${pct}%`;
          if (scrollRailPct) scrollRailPct.textContent = `${pct}%`;
        }

        if (railSections.length) {
          const mark = scrollTop + window.innerHeight * 0.35;
          let activeItem = railSections[0];
          for (const item of railSections) {
            if (item.el.offsetTop <= mark) activeItem = item;
          }
          railDots.forEach((d) => d.classList.toggle("is-active", d === activeItem.dot));
        }

        backToTopBtn?.classList.toggle("visible", scrollTop > 520);
      }

      let ticking = false;
      window.addEventListener("scroll", () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          onScroll();
          ticking = false;
        });
      }, { passive: true });
      onScroll();
    },

    initCookieBanner() {
      const banner = document.getElementById("cookieBanner");
      const acceptBtn = document.getElementById("cookieAcceptBtn");
      const essentialBtn = document.getElementById("cookieEssentialBtn");
      if (!banner) return;

      let consent = null;
      try { consent = localStorage.getItem("cookie-notice-ack"); } catch (_e) {}
      if (consent) {
        banner.hidden = true;
        return;
      }
      banner.hidden = false;

      const dismiss = (val) => {
        try { localStorage.setItem("cookie-notice-ack", val); } catch (_e) {}
        banner.hidden = true;
      };
      acceptBtn?.addEventListener("click", () => dismiss("all"));
      essentialBtn?.addEventListener("click", () => dismiss("essential"));
    },

    applyWaLinks() {
      document.querySelectorAll(".js-wa-link").forEach((el) => {
        el.setAttribute("href", EcoApp.waLink(el.dataset.waMsg || ""));
      });
      const display = formatMexPhone(EcoApp.WA_NUMBER);
      document.querySelectorAll(".js-wa-text").forEach((el) => {
        el.textContent = display;
      });
    },

    init() {
      EcoNav.initTheme();
      EcoNav.initNavigationAndScroll();
      EcoNav.initCookieBanner();
    }
  };

  global.EcoNav = EcoNav;
})(window);
