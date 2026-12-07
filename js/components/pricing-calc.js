/* =========================================================
   ECO LÓGICA García — Precios (General + Nueva Por GB), Detalle y Calculadora
   ========================================================= */

(function (global) {
  "use strict";

  const SHORT_COPY = {
    celular: "1ra, 2da y 3ra por kilo. Acepta cámaras y blindajes.",
    sinpila: "1–2 cámaras $250/kg · 3+ cámaras $400/kg.",
    ram: "Módulos DDR a DDR5, cualquier capacidad.",
    laptop: "Motherboards sin disipador ni blindajes pesados.",
    tablet: "Placas de iPad, Samsung, Lenovo y similares.",
    teclado: "Placas de equipos con teclado mecánico."
  };

  const EcoPricing = {
    pricingTab: "general",
    selectedCalcId: "tipo1",
    calcWeightKg: 1.0,
    calcBatch: [],
    lastMinVal: 0,
    lastMaxVal: 0,

    carouselImages: [],
    carouselIndex: 0,
    carouselTimer: null,
    carouselPaused: false,

    selectorLastFocused: null,
    selectorAfterClose: null,
    selectorClosingViaHistory: false,
    detailLastFocused: null,

    switchPricingTab(tab) {
      EcoPricing.pricingTab = tab === "gb" ? "gb" : "general";
      document.querySelectorAll("[data-pricing-tab]").forEach((btn) => {
        const active = btn.dataset.pricingTab === EcoPricing.pricingTab;
        btn.classList.toggle("active", active);
        btn.setAttribute("aria-selected", String(active));
      });
      const generalPanel = document.getElementById("pricingGeneralPanel");
      const gbPanel = document.getElementById("pricingGbPanel");
      if (generalPanel) {
        generalPanel.hidden = EcoPricing.pricingTab !== "general";
        if (!generalPanel.hidden) {
          generalPanel.classList.remove("tab-panel-anim");
          void generalPanel.offsetWidth;
          generalPanel.classList.add("tab-panel-anim");
        }
      }
      if (gbPanel) {
        gbPanel.hidden = EcoPricing.pricingTab !== "gb";
        if (!gbPanel.hidden) {
          gbPanel.classList.remove("tab-panel-anim");
          void gbPanel.offsetWidth;
          gbPanel.classList.add("tab-panel-anim");
        }
      }
    },

    renderPrices() {
      const prices = EcoApp.PRICES || {};
      const mats = prices.materials || [];
      const tierStrip = document.getElementById("celularTierStrip");
      const quickGrid = document.getElementById("quickPricesGrid");
      const gbGrid = document.getElementById("gbRatesGrid");
      const updatedEl = document.getElementById("pricingUpdatedLabel");

      if (updatedEl && prices.updatedAt) {
        updatedEl.textContent = `Actualizado: ${prices.updatedAt}`;
      }

      const bestCel = EcoApp.bestCelularType();
      const bestPriceEl = document.getElementById("heroBestPrice");
      const bestLabelEl = document.getElementById("heroBestLabel");
      if (bestPriceEl && bestCel) {
        bestPriceEl.textContent = `$${Number(bestCel.max).toLocaleString("es-MX")}`;
      }
      if (bestLabelEl) {
        bestLabelEl.textContent = "Primera general /kg";
      }

      const statMatEl = document.getElementById("heroStatMaterials");
      if (statMatEl) {
        const plazaCount = (EcoApp.BRANCHES?.branches || []).filter((b) => b.activo !== false && b.kind === "sucursal").length || 3;
        statMatEl.textContent = `${plazaCount} Plazas`;
      }

      const mobileStickyPrice = document.getElementById("mobileStickyPrice");
      if (mobileStickyPrice && bestCel) {
        mobileStickyPrice.textContent = `1ra $${Number(bestCel.max).toLocaleString("es-MX")} /kg · + Por GB`;
      }

      // Franja rápida 1ra / 2da / 3ra
      if (tierStrip) {
        const coreTypes = (prices.celularTypes || []).filter((t) => ["tipo1", "tipo2", "tipo3"].includes(t.id));
        tierStrip.innerHTML = coreTypes.map((t, idx) => `
          <button type="button" class="celular-tier-pill ${idx === 0 ? "is-top" : ""}" data-celular-type="${esc(t.id)}">
            <span class="celular-tier-name">${esc(t.shortLabel || t.label)}</span>
            <strong class="celular-tier-price">${esc(formatPrice(t.min, t.max))}</strong>
          </button>`).join("");

        tierStrip.querySelectorAll("[data-celular-type]").forEach((btn) => {
          btn.addEventListener("click", () => {
            EcoPricing.showCelularTypes(btn.dataset.celularType);
            document.getElementById("materialDetail")?.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
          });
        });
      }

      // Rejilla unificada de todos los materiales (6 tarjetas equilibradas)
      if (quickGrid) {
        const catMap = {
          celular: "celular-tipo-1",
          sinpila: "sin-pila-tapa",
          ram: "ram",
          laptop: "laptop",
          tablet: "celular-tipo-3",
          teclado: "teclas-o-grande"
        };
        quickGrid.innerHTML = mats.map((m) => {
          const imgs = EcoApp.getGalleryImages(catMap[m.id] || "celular-tipo-1");
          const img = imgs[0] || { src: "Galeria/Celular Tipo 1/logica_celular12.webp", alt: m.name };
          const copy = SHORT_COPY[m.id] || m.quickCopy || m.note || "";
          return `
            <article class="price-card reveal brillo-borde" tabindex="0" role="button" data-material="${esc(m.id)}" aria-label="Ver detalles de ${esc(m.name)}">
              <div class="price-card-media">
                <img src="${esc(miniatura(img.src))}" data-full="${esc(img.src)}" alt="${esc(img.alt || m.name)}" loading="lazy" decoding="async" />
                ${m.id === "celular" ? `<span class="featured-price-badge">Más vendido</span>` : ""}
              </div>
              <div class="price-card-body">
                <h3 class="price-card-title">${esc(m.name)}</h3>
                <p class="price-card-desc">${esc(copy)}</p>
                <div class="price-card-foot">
                  <span class="price-card-amount">${esc(formatPrice(m.min, m.max, m.unit))}</span>
                  <span class="price-card-link">Ver ficha <i class="bi bi-arrow-right" aria-hidden="true"></i></span>
                </div>
              </div>
            </article>`;
        }).join("");

        quickGrid.querySelectorAll(".price-card").forEach((card) => {
          card.addEventListener("click", () => EcoPricing.selectMaterial(card.dataset.material));
          card.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              EcoPricing.selectMaterial(card.dataset.material);
            }
          });
        });
      }

      // Pestaña Nueva clasificación · Por GB (sin precios numéricos)
      if (gbGrid) {
        const gbRates = prices.gbRates || [];
        gbGrid.innerHTML = gbRates.map((g, idx) => {
          const isPremium = idx < 3;
          return `
            <article class="gb-rate-card ${isPremium ? "is-premium" : ""}">
              <div class="gb-rate-top">
                <span class="gb-rate-cap">${esc(g.capacity || g.label)}</span>
                <span class="gb-rate-badge">${esc(g.badge || "Nueva clasificación")}</span>
              </div>
              <div class="gb-rate-price">Tarifa del día con encargado / local</div>
              <p class="gb-rate-note">${esc(g.note || "Limpia, sin cámaras ni blindajes.")}</p>
              <div class="gb-rate-foot">
                <a class="btn btn-secondary btn-sm" href="#cobertura" style="width:100%;">
                  <i class="bi bi-geo-alt-fill" aria-hidden="true"></i> Consultar encargado en mapa
                </a>
              </div>
            </article>`;
        }).join("");
      }

      if (!document.body.dataset.pricingTabsWired) {
        document.body.dataset.pricingTabsWired = "1";
        document.querySelectorAll("[data-pricing-tab]").forEach((btn) => {
          btn.addEventListener("click", () => EcoPricing.switchPricingTab(btn.dataset.pricingTab));
        });
      }
    },

    /* ---------- Modal selector ---------- */
    renderSelector() {
      const grid = document.getElementById("selectorGrid");
      if (!grid) return;
      const mats = (EcoApp.PRICES?.materials || []).filter((m) => m.showInSelector !== false);
      const catMap = {
        celular: "celular-tipo-1",
        teclado: "teclas-o-grande",
        ram: "ram",
        laptop: "laptop",
        tablet: "celular-tipo-3",
        sinpila: "sin-pila-tapa"
      };
      const defaultImg = "Galeria/Celular Tipo 1/logica_celular12.webp";
      grid.innerHTML = mats.map((m) => {
        const imgs = EcoApp.getGalleryImages(catMap[m.id] || "celular-tipo-1");
        const src = imgs[0]?.src || defaultImg;
        return `
        <button class="selector-option" type="button" data-material="${esc(m.id)}">
          <img src="${esc(miniatura(src))}" data-full="${esc(src)}" alt="${esc(m.name)}" loading="lazy" />
          <strong>${esc(m.name)}</strong>
          <span class="muted">${esc(formatPrice(m.min, m.max, m.unit))}</span>
        </button>`;
      }).join("") + `
        <button class="selector-option" type="button" data-material="otro">
          <strong><i class="bi bi-question-circle" aria-hidden="true"></i> Otro material</strong>
          <span class="muted">Cotización directa por WhatsApp</span>
        </button>`;

      grid.querySelectorAll("[data-material]").forEach((btn) => {
        btn.addEventListener("click", () => EcoPricing.selectMaterial(btn.dataset.material));
      });
    },

    showSelector() {
      const modal = document.getElementById("selectorModal");
      const closeBtn = document.getElementById("selectorClose");
      if (!modal) return;
      EcoPricing.selectorLastFocused = document.activeElement;
      modal.hidden = false;
      modal.setAttribute("aria-hidden", "false");
      document.documentElement.classList.add("modal-abierto");
      closeBtn?.focus({ preventScroll: true });
      if (window.location.hash !== "#modal") history.pushState(null, "", "#modal");
    },

    hideSelector(opts) {
      const modal = document.getElementById("selectorModal");
      if (!modal || modal.hidden) {
        if (opts && typeof opts.then === "function") opts.then();
        return;
      }
      const fromPop = opts === true;
      const then = opts && typeof opts.then === "function" ? opts.then : null;
      const restoreFocus = !(opts && opts.restoreFocus === false);
      modal.hidden = true;
      modal.setAttribute("aria-hidden", "true");
      document.documentElement.classList.remove("modal-abierto");
      if (restoreFocus && EcoPricing.selectorLastFocused && document.contains(EcoPricing.selectorLastFocused)) {
        EcoPricing.selectorLastFocused.focus({ preventScroll: true });
      }
      EcoPricing.selectorLastFocused = null;
      if (!fromPop && window.location.hash === "#modal") {
        EcoPricing.selectorAfterClose = then;
        EcoPricing.selectorClosingViaHistory = true;
        history.back();
        setTimeout(() => {
          if (EcoPricing.selectorClosingViaHistory) EcoPricing.finishSelectorClose();
        }, 400);
      } else if (then) {
        then();
      }
    },

    finishSelectorClose() {
      EcoPricing.selectorClosingViaHistory = false;
      const fn = EcoPricing.selectorAfterClose;
      EcoPricing.selectorAfterClose = null;
      if (fn) requestAnimationFrame(fn);
    },

    wireSelectorEvents() {
      document.querySelectorAll(".open-material-selector, [data-open-selector]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.preventDefault();
          EcoPricing.showSelector();
        });
      });
      document.getElementById("selectorOverlay")?.addEventListener("click", () => EcoPricing.hideSelector());
      document.getElementById("selectorClose")?.addEventListener("click", () => EcoPricing.hideSelector());
      document.addEventListener("keydown", (e) => {
        const modal = document.getElementById("selectorModal");
        if (modal && !modal.hidden && e.key === "Escape") EcoPricing.hideSelector();
      });
      window.addEventListener("popstate", () => {
        if (EcoPricing.selectorClosingViaHistory) {
          EcoPricing.finishSelectorClose();
          return;
        }
        const modal = document.getElementById("selectorModal");
        if (modal && !modal.hidden && window.location.hash !== "#modal") {
          EcoPricing.hideSelector(true);
        }
      });
      if (window.location.hash === "#modal") {
        history.replaceState(null, "", window.location.pathname + window.location.search);
      }
    },

    /* ---------- Detalle de material + Carrusel con miniaturas ---------- */
    selectMaterial(materialId) {
      if (materialId === "otro") {
        EcoPricing.hideSelector();
        window.open(EcoApp.waLink("Hola, tengo material electrónico que no aparece en el catálogo, ¿me pueden cotizar?"), "_blank", "noopener");
        return;
      }
      const mat = EcoApp.getMaterial(materialId);
      if (mat && mat.directContact) {
        EcoPricing.hideSelector();
        window.open(EcoApp.waLink(`Hola, tengo ${mat.name.toLowerCase()} para vender, ¿me pueden cotizar?`), "_blank", "noopener");
        return;
      }
      const shown = materialId === "celular"
        ? EcoPricing.showCelularTypes(EcoApp.bestCelularType()?.id)
        : EcoPricing.showOtherMaterial(materialId);

      if (!shown) {
        EcoPricing.hideSelector();
        window.open(EcoApp.waLink(`Hola, tengo ${mat ? mat.name.toLowerCase() : "material"} para vender, ¿me pueden cotizar?`), "_blank", "noopener");
        return;
      }
      const detail = document.getElementById("materialDetail");
      EcoPricing.hideSelector({
        restoreFocus: false,
        then: () => detail?.scrollIntoView({ behavior: scrollBehavior(), block: "start" })
      });
    },

    openDetailPanel() {
      const detail = document.getElementById("materialDetail");
      if (!detail) return;
      const wasHidden = detail.hidden;
      if (wasHidden) {
        const modal = document.getElementById("selectorModal");
        EcoPricing.detailLastFocused = modal?.contains(document.activeElement)
          ? EcoPricing.selectorLastFocused
          : document.activeElement;
      }
      detail.hidden = false;
      EcoPricing.resetCarouselAutoplay();
      if (wasHidden) document.getElementById("detailBack")?.focus({ preventScroll: true });
    },

    showCelularTypes(typeId) {
      const tabsWrap = document.getElementById("detailTabs");
      const types = EcoApp.PRICES?.celularTypes || [];
      const type = types.find((t) => t.id === typeId) || types[0];
      if (!type || !tabsWrap) return false;

      document.getElementById("detailEyebrow").textContent = "Lógica de celular · Clasificación general";
      document.getElementById("detailTitle").textContent = "Tipos y precios por kilo";
      tabsWrap.hidden = false;
      tabsWrap.innerHTML = types.map((t) => `
        <button type="button" class="type-tab ${t.id === type.id ? "active" : ""}" data-type="${esc(t.id)}" aria-pressed="${t.id === type.id}">
          ${esc(t.shortLabel || t.label)} · ${esc(formatPrice(t.min, t.max))}
        </button>`).join("");
      tabsWrap.querySelectorAll(".type-tab").forEach((tab) => {
        tab.addEventListener("click", () => EcoPricing.showCelularTypes(tab.dataset.type));
      });

      document.getElementById("detailInfoEyebrow").textContent = type.shortLabel;
      document.getElementById("detailCaption").textContent = `Referencia · ${type.label}`;
      document.getElementById("detailPrice").textContent = formatPrice(type.min, type.max);
      document.getElementById("detailSpecs").innerHTML = (type.specs || []).map((s) => `<li><i class="bi bi-check2-circle" aria-hidden="true"></i><span>${esc(s)}</span></li>`).join("");
      document.getElementById("detailWaLink").href = EcoApp.waLink(`Hola, tengo lógica de celular (${type.shortLabel}) para vender.`);

      EcoPricing.setCarousel(EcoApp.getGalleryImages(type.galleryCategory));
      EcoPricing.openDetailPanel();
      return true;
    },

    showOtherMaterial(materialId) {
      const fichas = EcoApp.PRICES?.otherMaterials || [];
      const data = fichas.find((o) => o.priceId === materialId) || fichas.find((o) => o.id === materialId);
      const price = EcoApp.getMaterial(data ? data.priceId : materialId);
      if (!data || !price) return false;

      const tabsWrap = document.getElementById("detailTabs");
      if (tabsWrap) { tabsWrap.hidden = true; tabsWrap.innerHTML = ""; }

      document.getElementById("detailEyebrow").textContent = data.eyebrow;
      document.getElementById("detailTitle").textContent = data.title;
      document.getElementById("detailInfoEyebrow").textContent = "Consideraciones";
      document.getElementById("detailCaption").textContent = `Referencia · ${data.eyebrow}`;
      document.getElementById("detailPrice").textContent = formatPrice(price.min, price.max, price.unit);
      document.getElementById("detailSpecs").innerHTML = (data.specs || []).map((s) => `<li><i class="bi bi-check2-circle" aria-hidden="true"></i><span>${esc(s)}</span></li>`).join("");
      document.getElementById("detailWaLink").href = EcoApp.waLink(`Hola, tengo ${String(data.eyebrow || price.name).toLowerCase()} para vender.`);

      EcoPricing.setCarousel(EcoApp.getGalleryImages(data.galleryCategory));
      EcoPricing.openDetailPanel();
      return true;
    },

    setCarousel(images) {
      EcoPricing.carouselImages = images?.length ? images : [{ src: "Galeria/Celular Tipo 1/logica_celular12.webp", alt: "Material de referencia" }];
      EcoPricing.carouselIndex = 0;

      const track = document.getElementById("carouselTrack");
      const dots = document.getElementById("carouselDots");
      const thumbs = document.getElementById("carouselThumbs");
      if (!track || !dots) return;

      track.innerHTML = EcoPricing.carouselImages.map((img, i) => `
        <div class="carousel-slide">
          <img src="${esc(img.src)}" alt="${esc(img.alt || "")}" ${i ? 'loading="lazy"' : ""} decoding="async" />
        </div>`).join("");

      const single = EcoPricing.carouselImages.length < 2;
      dots.hidden = single;
      dots.innerHTML = single ? "" : EcoPricing.carouselImages.map((_, i) => `
        <button type="button" class="carousel-dot ${i === 0 ? "active" : ""}" data-index="${i}" aria-label="Imagen ${i + 1}"></button>`).join("");

      if (thumbs) {
        thumbs.hidden = single;
        thumbs.innerHTML = single ? "" : EcoPricing.carouselImages.map((img, i) => `
          <button type="button" class="carousel-thumb-btn ${i === 0 ? "active" : ""}" data-index="${i}" aria-label="Miniatura ${i + 1}">
            <img src="${esc(miniatura(img.src))}" data-full="${esc(img.src)}" alt="" loading="lazy" />
          </button>`).join("");
        thumbs.querySelectorAll("[data-index]").forEach((btn) => {
          btn.addEventListener("click", () => EcoPricing.goToSlide(Number(btn.dataset.index)));
        });
      }

      ["carouselPrev", "carouselNext"].forEach((id) => {
        const b = document.getElementById(id);
        if (b) b.hidden = single;
      });
      dots.querySelectorAll("[data-index]").forEach((dot) => {
        dot.addEventListener("click", () => EcoPricing.goToSlide(Number(dot.dataset.index)));
      });
      EcoPricing.updateCarouselPosition();
    },

    updateCarouselPosition() {
      const track = document.getElementById("carouselTrack");
      if (!track) return;
      track.style.transform = `translateX(-${EcoPricing.carouselIndex * 100}%)`;
      document.querySelectorAll(".carousel-dot").forEach((d, i) => d.classList.toggle("active", i === EcoPricing.carouselIndex));
      document.querySelectorAll(".carousel-thumb-btn").forEach((t, i) => t.classList.toggle("active", i === EcoPricing.carouselIndex));
    },

    goToSlide(idx) {
      const len = EcoPricing.carouselImages.length;
      if (!len) return;
      EcoPricing.carouselIndex = (idx + len) % len;
      EcoPricing.updateCarouselPosition();
      EcoPricing.resetCarouselAutoplay();
    },

    resetCarouselAutoplay() {
      if (EcoPricing.carouselTimer) clearInterval(EcoPricing.carouselTimer);
      EcoPricing.carouselTimer = null;
      const detail = document.getElementById("materialDetail");
      let reduced = false;
      try { reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (_e) {}
      if (EcoPricing.carouselImages.length > 1 && !reduced && !document.hidden && !EcoPricing.carouselPaused && detail && !detail.hidden) {
        EcoPricing.carouselTimer = setInterval(() => EcoPricing.goToSlide(EcoPricing.carouselIndex + 1), 5000);
      }
    },

    wireDetailEvents() {
      document.getElementById("detailBack")?.addEventListener("click", () => {
        const detail = document.getElementById("materialDetail");
        if (detail) detail.hidden = true;
        EcoPricing.resetCarouselAutoplay();
        if (EcoPricing.detailLastFocused && document.contains(EcoPricing.detailLastFocused)) {
          EcoPricing.detailLastFocused.focus({ preventScroll: true });
        }
      });
      document.getElementById("detailOtherBtn")?.addEventListener("click", () => EcoPricing.showSelector());
      document.getElementById("carouselPrev")?.addEventListener("click", () => EcoPricing.goToSlide(EcoPricing.carouselIndex - 1));
      document.getElementById("carouselNext")?.addEventListener("click", () => EcoPricing.goToSlide(EcoPricing.carouselIndex + 1));
    },

    /* ---------- Calculadora limpia: SOLO precios originales / generales ---------- */
    getCalcOptions() {
      const prices = EcoApp.PRICES || {};
      const list = [];
      (prices.celularTypes || []).forEach((t) => {
        list.push({
          id: t.id,
          label: `Celular · ${t.shortLabel || t.label}`,
          short: t.shortLabel || t.label,
          min: t.min,
          max: t.max,
          piecesPerKg: t.id === "tipo4" ? 8 : 45
        });
      });
      (prices.materials || []).filter((m) => m.id !== "celular" && m.id !== "sinpila").forEach((m) => {
        list.push({
          id: m.id,
          label: m.name,
          short: m.name.replace("Lógica de ", "Lógica ").replace("Memorias ", ""),
          min: m.min,
          max: m.max,
          piecesPerKg: m.id === "ram" ? 180 : m.id === "laptop" ? 4 : m.id === "tablet" ? 16 : 30
        });
      });
      return list;
    },

    renderCalculatorOptions() {
      const grid = document.getElementById("calcMaterialGrid");
      const options = EcoPricing.getCalcOptions();
      if (!grid || !options.length) return;

      if (!options.some((o) => o.id === EcoPricing.selectedCalcId)) {
        EcoPricing.selectedCalcId = options[0].id;
      }

      grid.innerHTML = options.map((o) => {
        const active = o.id === EcoPricing.selectedCalcId;
        const rateTxt = o.min === o.max
          ? `$${Number(o.max).toLocaleString("es-MX")} /kg`
          : `$${Number(o.min).toLocaleString("es-MX")}–$${Number(o.max).toLocaleString("es-MX")}`;
        return `
          <button type="button" class="calc-mat-btn ${active ? "active" : ""}" role="radio" aria-checked="${active}" data-calc-id="${esc(o.id)}">
            <span class="calc-mat-name">${esc(o.short)}</span>
            <span class="calc-mat-rate">${esc(rateTxt)}</span>
          </button>`;
      }).join("");

      grid.querySelectorAll("[data-calc-id]").forEach((btn) => {
        btn.addEventListener("click", () => EcoPricing.selectCalcMaterial(btn.dataset.calcId));
      });

      EcoPricing.updateCalculation();
    },

    selectCalcMaterial(id) {
      const options = EcoPricing.getCalcOptions();
      if (!options.some((o) => o.id === id)) return;
      EcoPricing.selectedCalcId = id;
      document.querySelectorAll("#calcMaterialGrid .calc-mat-btn").forEach((btn) => {
        const active = btn.dataset.calcId === id;
        btn.classList.toggle("active", active);
        btn.setAttribute("aria-checked", String(active));
      });
      EcoPricing.updateCalculation();
    },

    setWeight(kg) {
      const clamped = Math.max(0.05, Math.min(50, Math.round(Number(kg || 1) * 100) / 100));
      EcoPricing.calcWeightKg = clamped;
      const kgInput = document.getElementById("calcWeightInput");
      const gInput = document.getElementById("calcGramsInput");
      const range = document.getElementById("calcWeightRange");
      if (kgInput) kgInput.value = clamped.toFixed(2).replace(/\.00$/, "");
      if (gInput) gInput.value = String(Math.round(clamped * 1000));
      if (range) {
        range.value = String(Math.min(20, clamped));
        const pct = Math.min(100, Math.max(2, (Math.min(20, clamped) / 20) * 100));
        range.style.setProperty("--range-pct", `${pct}%`);
      }
      document.querySelectorAll("[data-quick-kg]").forEach((p) => {
        p.classList.toggle("active", Number(p.dataset.quickKg) === clamped);
      });
      EcoPricing.updateCalculation();
    },

    updateCalculation() {
      const options = EcoPricing.getCalcOptions();
      const chosen = options.find((o) => o.id === EcoPricing.selectedCalcId) || options[0];
      if (!chosen) return;

      const kg = EcoPricing.calcWeightKg;
      const estPieces = Math.max(1, Math.round(kg * (chosen.piecesPerKg || 45)));
      const minEst = Math.round(chosen.min * kg);
      const maxEst = Math.round(chosen.max * kg);

      const titleEl = document.getElementById("calcResultTitle");
      const amountEl = document.getElementById("calcResultAmount");
      const formulaEl = document.getElementById("calcResultFormula");
      const waBtn = document.getElementById("calcWaBtn");

      if (titleEl) titleEl.textContent = `${chosen.short} · ${kg} kg (${Math.round(kg * 1000)} g)`;
      if (amountEl) {
        animateNumber(amountEl, EcoPricing.lastMaxVal || minEst, maxEst, (curMax) => {
          const curMin = maxEst > 0 ? Math.round((minEst / maxEst) * curMax) : 0;
          return curMin === curMax
            ? `$${curMax.toLocaleString("es-MX")} MXN`
            : `$${curMin.toLocaleString("es-MX")} – $${curMax.toLocaleString("es-MX")} MXN`;
        });
        EcoPricing.lastMinVal = minEst;
        EcoPricing.lastMaxVal = maxEst;
      }
      if (formulaEl) {
        formulaEl.textContent = `${formatPrice(chosen.min, chosen.max)} × ${kg} kg · Aprox. ~${estPieces.toLocaleString("es-MX")} pzas. Sujeto a revisión física.`;
      }
      if (waBtn) {
        const batchTxt = EcoPricing.calcBatch.length
          ? " + lote en lista: " + EcoPricing.calcBatch.map((b) => `${b.kg} kg ${b.short}`).join(", ")
          : "";
        waBtn.href = EcoApp.waLink(
          `Hola ECO LÓGICA García, calculé ${kg} kg de ${chosen.label} (aprox. $${minEst.toLocaleString("es-MX")}${minEst === maxEst ? "" : ` – $${maxEst.toLocaleString("es-MX")}`} MXN)${batchTxt}. ¿Me apoyas con cotización?`
        );
      }
    },

    renderBatch() {
      const box = document.getElementById("calcBatchBox");
      const list = document.getElementById("calcBatchList");
      const totalEl = document.getElementById("calcBatchTotal");
      if (!box || !list || !totalEl) return;

      if (!EcoPricing.calcBatch.length) {
        box.hidden = true;
        return;
      }
      box.hidden = false;
      let sumMin = 0, sumMax = 0, sumKg = 0;
      list.innerHTML = EcoPricing.calcBatch.map((item, idx) => {
        sumKg += item.kg;
        sumMin += item.minTotal;
        sumMax += item.maxTotal;
        const priceLabel = item.minTotal === item.maxTotal
          ? `$${item.maxTotal.toLocaleString("es-MX")}`
          : `$${item.minTotal.toLocaleString("es-MX")}–$${item.maxTotal.toLocaleString("es-MX")}`;
        return `
          <div class="calc-batch-item">
            <span><strong>${esc(item.short)}</strong> · ${esc(String(item.kg))} kg</span>
            <span>${esc(priceLabel)}</span>
            <button type="button" class="calc-batch-remove" data-remove-batch="${idx}" aria-label="Quitar partida">&times;</button>
          </div>`;
      }).join("");
      const kgLabel = `${Math.round(sumKg * 100) / 100} kg`;
      totalEl.textContent = `${kgLabel} · ${sumMin === sumMax ? `$${sumMax.toLocaleString("es-MX")}` : `$${sumMin.toLocaleString("es-MX")}–$${sumMax.toLocaleString("es-MX")}`} MXN`;
    },

    renderCalculator() {
      const grid = document.getElementById("calcMaterialGrid");
      if (!grid) return;

      EcoPricing.renderCalculatorOptions();

      if (!grid.dataset.wired) {
        grid.dataset.wired = "1";
        document.getElementById("calcMinusBtn")?.addEventListener("click", () => EcoPricing.setWeight(EcoPricing.calcWeightKg - 0.5));
        document.getElementById("calcPlusBtn")?.addEventListener("click", () => EcoPricing.setWeight(EcoPricing.calcWeightKg + 0.5));
        document.getElementById("calcMinusGramsBtn")?.addEventListener("click", () => EcoPricing.setWeight(EcoPricing.calcWeightKg - 0.1));
        document.getElementById("calcPlusGramsBtn")?.addEventListener("click", () => EcoPricing.setWeight(EcoPricing.calcWeightKg + 0.1));
        document.getElementById("calcWeightInput")?.addEventListener("input", (e) => {
          const val = parseFloat(e.target.value);
          if (!Number.isNaN(val)) EcoPricing.setWeight(val);
        });
        document.getElementById("calcGramsInput")?.addEventListener("input", (e) => {
          const g = parseFloat(e.target.value);
          if (!Number.isNaN(g)) EcoPricing.setWeight(g / 1000);
        });
        document.getElementById("calcWeightRange")?.addEventListener("input", (e) => {
          EcoPricing.setWeight(parseFloat(e.target.value));
        });
        document.querySelectorAll("[data-quick-kg]").forEach((pill) => {
          pill.addEventListener("click", () => EcoPricing.setWeight(parseFloat(pill.dataset.quickKg)));
        });
        document.getElementById("calcAddBatchBtn")?.addEventListener("click", () => {
          const options = EcoPricing.getCalcOptions();
          const chosen = options.find((o) => o.id === EcoPricing.selectedCalcId) || options[0];
          if (!chosen) return;
          const kg = EcoPricing.calcWeightKg;
          EcoPricing.calcBatch.push({
            label: chosen.label,
            short: chosen.short,
            kg,
            minTotal: Math.round(chosen.min * kg),
            maxTotal: Math.round(chosen.max * kg)
          });
          EcoPricing.renderBatch();
          EcoPricing.updateCalculation();
        });
        document.getElementById("calcClearBatchBtn")?.addEventListener("click", () => {
          EcoPricing.calcBatch = [];
          EcoPricing.renderBatch();
          EcoPricing.updateCalculation();
        });
        document.getElementById("calcBatchList")?.addEventListener("click", (e) => {
          const btn = e.target.closest("[data-remove-batch]");
          if (!btn) return;
          EcoPricing.calcBatch.splice(Number(btn.dataset.removeBatch), 1);
          EcoPricing.renderBatch();
          EcoPricing.updateCalculation();
        });
      }
      EcoPricing.setWeight(1);
      EcoPricing.wireSelectorEvents();
      EcoPricing.wireDetailEvents();
    }
  };

  global.EcoPricing = EcoPricing;
})(window);
