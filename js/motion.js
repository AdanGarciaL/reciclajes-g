/* =========================================================
   ECO LÓGICA García — animación de desplazamiento (GSAP + ScrollTrigger)
   Limpia, fluida y sin texto oculto permanentemente.
   ========================================================= */

(function () {
  "use strict";

  const raiz = document.documentElement;
  const menosMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (menosMovimiento) return;
  if (!window.gsap || !window.ScrollTrigger) return;
  if (!window.matchMedia("(min-width: 901px)").matches) return;

  const gsap = window.gsap;
  gsap.registerPlugin(window.ScrollTrigger);
  const ST = window.ScrollTrigger;

  raiz.classList.add("motion-listo");
  const SUAVE = "power3.out";

  function tomarControl(el) {
    if (!el) return el;
    el.classList.remove("reveal", "reveal-left", "reveal-right", "reveal-scale", "show", "visible", "delay-1", "delay-2", "delay-3", "delay-4");
    el.classList.add("motion-tomado");
    return el;
  }

  function alTerminar(objetivos) {
    gsap.utils.toArray(objetivos).forEach((el) => {
      gsap.set(el, { clearProps: "transform,willChange,opacity" });
      el.classList.add("motion-hecho");
    });
  }

  function estaEnPantallaOArriba(el) {
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    return rect.top < window.innerHeight * 0.96;
  }

  function leerCifra(el) {
    const original = el.textContent.trim();
    const m = original.match(/^(\D*)([\d.,]+)(.*)$/s);
    if (!m) return null;
    const destino = parseFloat(m[2].replace(/,/g, ""));
    if (!isFinite(destino)) return null;
    return { original, antes: m[1], despues: m[3], destino, decimales: (m[2].split(".")[1] || "").length };
  }

  function animarConteo(el) {
    if (!el || el.dataset.contado === "1" || !leerCifra(el)) return;
    el.dataset.contado = "1";
    let cifra = null;
    const avance = { p: 0 };

    gsap.to(avance, {
      p: 1,
      duration: 1.25,
      ease: "power2.out",
      scrollTrigger: { trigger: el, start: "top 92%", once: true },
      onStart: () => { cifra = leerCifra(el); },
      onUpdate: () => {
        if (!cifra) return;
        const v = cifra.destino * avance.p;
        const n = cifra.decimales ? v.toFixed(cifra.decimales) : Math.round(v).toLocaleString("es-MX");
        el.textContent = cifra.antes + n + cifra.despues;
      },
      onComplete: () => { if (cifra) el.textContent = cifra.original; },
    });
  }

  /* 1. Portada Hero */
  function portada() {
    const hero = document.querySelector(".hero");
    if (!hero || hero.dataset.animado === "1") return;
    hero.dataset.animado = "1";

    const h1 = hero.querySelector("h1");
    const media = hero.querySelector(".hero-media");
    const bloques = [
      ".hero-live-pill",
      "h1",
      ".hero-lead",
      ".hero-actions",
      ".hero-stats",
    ].map((s) => hero.querySelector(s)).filter(Boolean);

    bloques.concat(media ? [media] : []).forEach(tomarControl);

    const tl = gsap.timeline({ defaults: { ease: SUAVE } });
    tl.fromTo(bloques,
      { y: 20, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.7, stagger: 0.08, onComplete: () => alTerminar(bloques) },
      0.04
    );

    if (media) {
      tl.fromTo(media,
        { y: 24, opacity: 0, scale: 0.97 },
        { y: 0, opacity: 1, scale: 1, duration: 0.85, onComplete: () => alTerminar(media) },
        0.15
      );
    }

    if (media && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      gsap.set(media, { transformPerspective: 950 });
      const girarX = gsap.quickTo(media, "rotationX", { duration: 0.65, ease: "power3" });
      const girarY = gsap.quickTo(media, "rotationY", { duration: 0.65, ease: "power3" });
      media.addEventListener("mousemove", (e) => {
        const r = media.getBoundingClientRect();
        girarX((0.5 - (e.clientY - r.top) / r.height) * 4);
        girarY(((e.clientX - r.left) / r.width - 0.5) * 5);
      });
      media.addEventListener("mouseleave", () => { girarX(0); girarY(0); });
    }
  }

  /* 2. Titulares y cabeceras: fade-up confiable (nunca se quedan ocultos) */
  function titulares() {
    document.querySelectorAll(".section-head, .cta-band-inner").forEach((head) => {
      if (head.classList.contains("motion-tomado")) return;
      tomarControl(head);
      if (estaEnPantallaOArriba(head)) {
        alTerminar(head);
        return;
      }
      gsap.fromTo(head,
        { y: 22, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.65,
          ease: SUAVE,
          scrollTrigger: { trigger: head, start: "top 94%", once: true },
          onComplete: () => alTerminar(head),
        }
      );
    });
  }

  /* 3. Rejillas escalonadas */
  const GRUPOS = [
    { sel: ".trust-grid", hijos: ".trust-item" },
    { sel: ".quick-prices-grid", hijos: ".price-card" },
    { sel: ".gb-rates-grid", hijos: ".gb-rate-card" },
    { sel: ".rules-compare-grid", hijos: ".compare-card" },
    { sel: ".reject-visual-grid", hijos: ".reject-card", escalon: 0.04 },
    { sel: ".app-feature-grid", hijos: ".app-feature-item" },
    { sel: ".faq-list", hijos: ".faq-item", escalon: 0.05 },
    { sel: ".gallery-grid", hijos: ".gallery-card", escalon: 0.03 },
    { sel: ".team-grid", hijos: ".team-card", escalon: 0.08 },
  ];

  function grupos() {
    GRUPOS.forEach(({ sel, hijos, escalon }) => {
      document.querySelectorAll(sel).forEach((cont) => {
        const items = Array.from(cont.querySelectorAll(hijos))
          .filter((el) => !el.classList.contains("motion-tomado"));
        if (!items.length) return;
        items.forEach(tomarControl);
        tomarControl(cont);

        if (estaEnPantallaOArriba(cont)) {
          alTerminar(items);
          return;
        }
        gsap.fromTo(items,
          { y: 26, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            ease: SUAVE,
            stagger: escalon || 0.06,
            scrollTrigger: { trigger: cont, start: "top 92%", once: true },
            onComplete: () => alTerminar(items),
          }
        );
      });
    });
  }

  /* 4. Bloques sueltos .reveal / .reveal-left / .reveal-right / .reveal-scale */
  function sueltos() {
    document.querySelectorAll(".reveal:not(.motion-tomado), .reveal-left:not(.motion-tomado), .reveal-right:not(.motion-tomado), .reveal-scale:not(.motion-tomado)").forEach((el) => {
      const fromProps = el.classList.contains("reveal-left")
        ? { x: -24, opacity: 0 }
        : el.classList.contains("reveal-right")
          ? { x: 24, opacity: 0 }
          : el.classList.contains("reveal-scale")
            ? { scale: 0.96, y: 14, opacity: 0 }
            : { y: 24, opacity: 0 };
      tomarControl(el);
      if (estaEnPantallaOArriba(el)) {
        alTerminar(el);
        return;
      }
      gsap.fromTo(el,
        fromProps,
        {
          x: 0,
          y: 0,
          scale: 1,
          opacity: 1,
          duration: 0.7,
          ease: SUAVE,
          scrollTrigger: { trigger: el, start: "top 93%", once: true },
          onComplete: () => alTerminar(el),
        }
      );
    });
  }

  /* 5. Barra de progreso + inclinación 3D del teléfono */
  function progreso() {
    const barra = document.getElementById("scrollProgress");
    if (!barra || barra.dataset.animado === "1") return;
    barra.dataset.animado = "1";
    gsap.set(barra, { width: "100%", scaleX: 0, transformOrigin: "left center" });
    gsap.to(barra, {
      scaleX: 1,
      ease: "none",
      scrollTrigger: { start: 0, end: "max", scrub: 0.25 },
    });

    const phone = document.getElementById("appPhoneMockup");
    if (phone && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      gsap.set(phone, { transformPerspective: 950 });
      const rx = gsap.quickTo(phone, "rotationX", { duration: 0.65, ease: "power3" });
      const ry = gsap.quickTo(phone, "rotationY", { duration: 0.65, ease: "power3" });
      phone.addEventListener("mousemove", (e) => {
        const r = phone.getBoundingClientRect();
        rx((0.5 - (e.clientY - r.top) / r.height) * 5);
        ry(((e.clientX - r.left) / r.width - 0.5) * 6);
      });
      phone.addEventListener("mouseleave", () => { rx(0); ry(0); });
    }
  }

  /* 6. Header compacto al hacer scroll */
  function encabezado() {
    const header = document.getElementById("siteHeader");
    if (!header || header.dataset.animado === "1") return;
    header.dataset.animado = "1";
    ST.create({
      start: 80,
      end: "max",
      onToggle: (self) => header.classList.toggle("is-compacto", self.isActive),
    });
  }

  /* 7. Contadores */
  function contadores() {
    ["heroStatStates", "coverageActiveInline"].forEach((id) => animarConteo(document.getElementById(id)));
  }

  /* 8. Proceso en 4 pasos */
  let procesoMontado = false;
  function proceso() {
    const pista = document.querySelector("#proceso .steps");
    if (!pista || procesoMontado) return;
    const pasos = gsap.utils.toArray(pista.querySelectorAll(".step-card"));
    if (!pasos.length) return;
    procesoMontado = true;
    const linea = pista.querySelector(".steps-linea");
    pasos.forEach(tomarControl);
    if (estaEnPantallaOArriba(pista)) {
      if (linea) gsap.set(linea, { scaleX: 1 });
      alTerminar(pasos);
      return;
    }
    const tl = gsap.timeline({ scrollTrigger: { trigger: pista, start: "top 90%", once: true } });
    if (linea) tl.fromTo(linea, { scaleX: 0 }, { scaleX: 1, duration: 0.9, ease: "power2.inOut" }, 0);
    tl.fromTo(pasos,
      { y: 24, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.65, ease: SUAVE, stagger: 0.1, onComplete: () => alTerminar(pasos) },
      0.08
    );
  }

  let pendiente = null;
  function refrescar() {
    clearTimeout(pendiente);
    pendiente = setTimeout(() => {
      titulares();
      proceso();
      grupos();
      sueltos();
      if (window.__DATOS_LISTOS__) contadores();
      ST.refresh();
    }, 60);
  }

  window.__MOTION__ = { activo: true, refrescar: refrescar };

  portada();
  progreso();
  encabezado();
  refrescar();

  window.addEventListener("load", () => ST.refresh());
})();
