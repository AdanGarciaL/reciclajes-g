/* =========================================================
   ECO LÓGICA García — Orquestador principal de la aplicación
   ========================================================= */

(function (global) {
  "use strict";

  const MOTION_ESPERA_MS = 1500;
  let revealObserver = null;
  let motionEsperaVencida = false;
  let motionEsperaTimer = null;

  function observeReveals() {
    if (global.__MOTION__ && global.__MOTION__.activo) {
      global.__MOTION__.refrescar();
      return;
    }
    if (global.__MOTION_ESPERADO__ && !motionEsperaVencida) {
      if (!motionEsperaTimer) {
        motionEsperaTimer = setTimeout(() => {
          motionEsperaVencida = true;
          observeReveals();
        }, MOTION_ESPERA_MS);
      }
      return;
    }

    const targets = document.querySelectorAll(
      ".reveal:not(.show), .reveal-left:not(.show), .reveal-right:not(.show), .reveal-scale:not(.show)"
    );
    if ("IntersectionObserver" in window) {
      if (!revealObserver) {
        revealObserver = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("show");
              revealObserver.unobserve(entry.target);
            }
          });
        }, { threshold: 0.12 });
      }
      targets.forEach((el) => revealObserver.observe(el));
    } else {
      targets.forEach((el) => el.classList.add("show"));
    }
  }

  function renderEverything() {
    const { safeRender } = EcoApp;
    safeRender("applyWaLinks", () => global.EcoNav?.applyWaLinks());
    safeRender("renderHeroSlider", () => global.EcoSliders?.init());
    safeRender("renderPrices", () => global.EcoPricing?.renderPrices());
    safeRender("renderCalculator", () => global.EcoPricing?.renderCalculator());
    safeRender("renderSelector", () => global.EcoPricing?.renderSelector());
    safeRender("renderGalleryGeneral", () => global.EcoCommunity?.renderGalleryGeneral());
    safeRender("renderBranches", () => global.EcoBranches?.renderBranches());
    safeRender("renderTeam", () => global.EcoCommunity?.renderTeam());
    safeRender("renderSocial", () => global.EcoCommunity?.renderSocial());
    safeRender("renderCoverageStats", () => global.EcoBranches?.renderCoverageStats());
    safeRender("renderFAQ", () => global.EcoCommunity?.renderFAQ());
    safeRender("initDetectorPreview", () => global.EcoDetectorPreview?.init());

    global.__DATOS_LISTOS__ = true;
    observeReveals();
    if (global.__KIT__) global.__KIT__.reenganchar();

    const params = new URLSearchParams(window.location.search);
    const preselect = params.get("material");
    if (preselect && global.EcoPricing) {
      if (preselect === "gb") {
        global.EcoPricing.switchPricingTab("gb");
        document.getElementById("precios")?.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
      } else {
        global.EcoPricing.selectMaterial(preselect);
      }
    }

    if (params.get("promo") === "1") {
      const strip = document.getElementById("campaignStrip");
      if (strip) strip.hidden = false;
    }
  }

  function boot() {
    global.EcoNav?.init();
    renderEverything();

    EcoApp.DATA_READY = EcoApp.loadData()
      .then(() => {
        renderEverything();
      })
      .catch((err) => {
        console.warn("[eco] Usando datos locales de respaldo:", err);
      });

    global.EcoBranches?.observeMapLazy();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})(window);
