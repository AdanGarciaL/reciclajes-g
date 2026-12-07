/* =========================================================
   ECO LÓGICA García — Hero Slider (limpio y conciso)
   ========================================================= */

(function (global) {
  "use strict";

  const HERO_SLIDES = [
    {
      tag: "Nueva clasificación · Por GB",
      isGold: true,
      title: "Lógica limpia por capacidad",
      sub: "512 a 8 GB · Sin cámaras ni blindajes",
      rateLabel: "Tarifa diaria",
      isGbSlide: true,
      fallbackRate: "Con encargado / local",
      catId: "celular-tipo-1",
      fallbackSrc: "Galeria/Celular Tipo 1/logica_celular12.webp"
    },
    {
      tag: "Clasificación general",
      isGold: false,
      title: "Lógica de celular · 1ra, 2da y 3ra",
      sub: "Acepta cámaras y blindajes · Pago al instante",
      rateLabel: "General / kg",
      materialId: "celular",
      fallbackRate: "$500 – $10,000 /kg",
      catId: "celular-tipo-2",
      fallbackSrc: "Galeria/Celular Tipo 2/4-1789078963111-acef.webp"
    },
    {
      tag: "Equipos completos",
      isGold: false,
      title: "Celular sin pila ni tapa",
      sub: "1–2 cámaras $250/kg · 3+ cámaras $400/kg",
      rateLabel: "Precio / kg",
      materialId: "sinpila",
      fallbackRate: "$250 – $400 /kg",
      catId: "sin-pila-tapa",
      fallbackSrc: "Galeria/Sin Pila y Tapa Tipo 4/sin_pila_y_tapa.webp"
    },
    {
      tag: "Cómputo y RAM",
      isGold: false,
      title: "Memorias RAM y Laptop",
      sub: "DDR a DDR5 y motherboards sin disipador",
      rateLabel: "RAM / kg",
      materialId: "ram",
      fallbackRate: "$300 – $1,000 /kg",
      catId: "ram",
      fallbackSrc: "Galeria/RAM/RAM.webp"
    }
  ];

  const EcoSliders = {
    heroTimer: null,
    heroIdx: 0,
    heroPaused: false,

    resolveSlideImage(catId, fallbackSrc) {
      const imgs = EcoApp.getGalleryImages(catId);
      if (imgs.length) return { src: imgs[0].src, alt: imgs[0].alt || "Material ECO LÓGICA García" };
      return { src: fallbackSrc, alt: "Material electrónico comprado por kilo" };
    },

    renderHeroSlider() {
      const track = document.getElementById("heroSliderTrack");
      const dots = document.getElementById("heroSliderDots");
      const progress = document.getElementById("heroSliderProgress");
      const prev = document.getElementById("heroSliderPrev");
      const next = document.getElementById("heroSliderNext");
      if (!track || !dots) return;

      track.innerHTML = HERO_SLIDES.map((s) => {
        const img = EcoSliders.resolveSlideImage(s.catId, s.fallbackSrc);
        let rateText = s.fallbackRate;
        if (!s.isGbSlide && s.materialId) {
          const mat = EcoApp.getMaterial(s.materialId);
          if (mat) rateText = formatPrice(mat.min, mat.max, mat.unit);
        }
        return `
          <div class="hero-slide">
            <div class="hero-media-frame">
              <img src="${esc(img.src)}" alt="${esc(img.alt)}" decoding="async" />
            </div>
            <div class="hero-slide-gradient" aria-hidden="true"></div>
            <div class="hero-slide-caption">
              <div>
                <span class="hero-slide-tag ${s.isGold ? "is-gold" : ""}">${esc(s.tag)}</span>
                <h2 class="hero-slide-title">${esc(s.title)}</h2>
                <p class="hero-slide-sub">${esc(s.sub)}</p>
              </div>
              <div class="hero-slide-rate">
                <span>${esc(s.rateLabel)}</span>
                <strong>${esc(rateText)}</strong>
              </div>
            </div>
          </div>`;
      }).join("");

      dots.innerHTML = HERO_SLIDES.map((_, i) => `
        <button type="button" class="hero-slider-dot ${i === 0 ? "active" : ""}" data-hero-dot="${i}" aria-label="Diapositiva ${i + 1} de ${HERO_SLIDES.length}"></button>
      `).join("");

      const goTo = (index) => {
        EcoSliders.heroIdx = (index + HERO_SLIDES.length) % HERO_SLIDES.length;
        track.style.transform = `translateX(-${EcoSliders.heroIdx * 100}%)`;
        dots.querySelectorAll(".hero-slider-dot").forEach((d, i) => d.classList.toggle("active", i === EcoSliders.heroIdx));
        if (progress) {
          progress.style.transition = "none";
          progress.style.width = "0%";
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              progress.style.transition = "width 4.8s linear";
              progress.style.width = "100%";
            });
          });
        }
      };

      const startTimer = () => {
        clearInterval(EcoSliders.heroTimer);
        let reduced = false;
        try { reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (_e) {}
        if (reduced || document.hidden || EcoSliders.heroPaused) return;
        EcoSliders.heroTimer = setInterval(() => goTo(EcoSliders.heroIdx + 1), 4800);
      };

      if (!track.dataset.wired) {
        track.dataset.wired = "1";
        prev?.addEventListener("click", () => { goTo(EcoSliders.heroIdx - 1); startTimer(); });
        next?.addEventListener("click", () => { goTo(EcoSliders.heroIdx + 1); startTimer(); });
        dots.addEventListener("click", (e) => {
          const btn = e.target.closest("[data-hero-dot]");
          if (!btn) return;
          goTo(Number(btn.dataset.heroDot));
          startTimer();
        });
        const box = track.closest(".hero-slider");
        box?.addEventListener("mouseenter", () => { EcoSliders.heroPaused = true; startTimer(); });
        box?.addEventListener("mouseleave", () => { EcoSliders.heroPaused = false; goTo(EcoSliders.heroIdx); startTimer(); });

        let touchX = 0;
        track.addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; }, { passive: true });
        track.addEventListener("touchend", (e) => {
          const dx = e.changedTouches[0].clientX - touchX;
          if (Math.abs(dx) > 40) {
            goTo(EcoSliders.heroIdx + (dx < 0 ? 1 : -1));
            startTimer();
          }
        }, { passive: true });
        document.addEventListener("visibilitychange", startTimer);
      }

      goTo(0);
      startTimer();
    },

    init() {
      EcoSliders.renderHeroSlider();
    }
  };

  global.EcoSliders = EcoSliders;
})(window);
