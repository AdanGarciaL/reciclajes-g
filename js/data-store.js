/* =========================================================
   ECO LÓGICA García — Almacén de datos central (data/*.json)
   ========================================================= */

(function (global) {
  "use strict";

  const EcoApp = {
    WA_NUMBER: "522227548704",
    PRICES: typeof FALLBACK_PRICES !== "undefined" ? FALLBACK_PRICES : { materials: [], celularTypes: [], otherMaterials: [], gbRates: [] },
    GALLERY: typeof FALLBACK_GALLERY !== "undefined" ? FALLBACK_GALLERY : { categories: [] },
    FAQ: typeof FAQ_DATA !== "undefined" ? FAQ_DATA : [],
    BRANCHES: typeof FALLBACK_BRANCHES !== "undefined" ? FALLBACK_BRANCHES : { branches: [] },
    TEAM: typeof FALLBACK_TEAM !== "undefined" ? FALLBACK_TEAM : { members: [] },
    COVERAGE: typeof FALLBACK_COVERAGE !== "undefined" ? FALLBACK_COVERAGE : { activeStateIds: [] },
    SOCIAL: typeof FALLBACK_SOCIAL !== "undefined" ? FALLBACK_SOCIAL : { links: [] },
    MAP_INSTANCE: null,
    DATA_READY: null,

    waLink(message) {
      return waLinkTo(EcoApp.WA_NUMBER, message);
    },

    getMaterial(id) {
      return (EcoApp.PRICES?.materials || []).find((m) => m.id === id) || null;
    },

    bestCelularType() {
      const types = EcoApp.PRICES?.celularTypes || [];
      if (!types.length) return null;
      return [...types].sort((a, b) => (Number(b.max) || 0) - (Number(a.max) || 0))[0];
    },

    bestGbRate() {
      const rates = EcoApp.PRICES?.gbRates || [];
      if (!rates.length) return null;
      return [...rates].sort((a, b) => (Number(b.max) || 0) - (Number(a.max) || 0))[0];
    },

    getGalleryImages(catId) {
      const cats = EcoApp.GALLERY?.categories || [];
      if (!catId) return [];
      const cat = cats.find((c) => c.id === catId);
      return cat ? (cat.images || []) : [];
    },

    getAllGalleryImages() {
      const cats = EcoApp.GALLERY?.categories || [];
      const out = [];
      cats.forEach((cat) => {
        (cat.images || []).forEach((img) => {
          out.push({
            src: img.src,
            alt: img.alt || cat.label || "Material electrónico",
            categoryId: cat.id,
            categoryLabel: cat.label || "Material"
          });
        });
      });
      return out;
    },

    getActiveStates() {
      const ids = new Set(EcoApp.COVERAGE?.activeStateIds || []);
      return MEXICO_STATES.filter((s) => ids.has(s.id));
    },

    safeRender(label, fn) {
      try {
        fn();
      } catch (err) {
        console.error(`[render] Falló "${label}":`, err);
      }
    },

    async fetchJson(path, fallback) {
      if (window.location.protocol === "file:") return fallback;
      try {
        const res = await fetch(path, { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
      } catch (_err) {
        return fallback;
      }
    },

    async loadData() {
      const [prices, gallery, branches, team, coverage, social, faq] = await Promise.all([
        EcoApp.fetchJson("data/prices.json", EcoApp.PRICES),
        EcoApp.fetchJson("data/gallery.json", EcoApp.GALLERY),
        EcoApp.fetchJson("data/branches.json", EcoApp.BRANCHES),
        EcoApp.fetchJson("data/team.json", EcoApp.TEAM),
        EcoApp.fetchJson("data/coverage.json", EcoApp.COVERAGE),
        EcoApp.fetchJson("data/social.json", EcoApp.SOCIAL),
        EcoApp.fetchJson("data/faq.json", EcoApp.FAQ)
      ]);
      EcoApp.PRICES = prices;
      EcoApp.GALLERY = gallery;
      EcoApp.BRANCHES = branches;
      EcoApp.TEAM = team;
      EcoApp.COVERAGE = coverage;
      EcoApp.SOCIAL = social;
      EcoApp.FAQ = Array.isArray(faq) ? faq : (faq?.items || faq?.faq || EcoApp.FAQ);

      const branchList = (branches?.branches || []).filter((b) => b.activo !== false);
      const primaryBranch = branchList.find((b) => b.primary && isWaNumber(b.whatsapp)) || branchList.find((b) => isWaNumber(b.whatsapp));
      if (primaryBranch?.whatsapp) {
        EcoApp.WA_NUMBER = String(primaryBranch.whatsapp).replace(/\D/g, "");
      }
      return EcoApp;
    }
  };

  // Respaldo automático de miniaturas a imagen completa si _mini no existe
  document.addEventListener("error", (e) => {
    const img = e.target;
    if (!img || img.tagName !== "IMG") return;
    if (img.dataset.full && !img.dataset.fallbackUsed) {
      img.dataset.fallbackUsed = "1";
      img.src = img.dataset.full;
    }
  }, true);

  global.EcoApp = EcoApp;
})(window);
