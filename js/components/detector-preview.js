/* =========================================================
   ECO LÓGICA García — Demo interactiva Detector IC (#app-logica)
   ========================================================= */

(function (global) {
  "use strict";

  const DEMO_CHIPS = [
    {
      code: "JZ186",
      tier: "64",
      cap: "64 GB",
      brand: "Micron",
      ram: "4GB RAM",
      type: "uMCP",
      rule: "Base oficial Micron FBGA",
      why: "JZ186 decodifica a MT29VZZZAD8GQFSL (64 GB uMCP)."
    },
    {
      code: "KM8V9001JM",
      tier: "128",
      cap: "128 GB",
      brand: "Samsung",
      ram: "LPDDR4X",
      type: "uMCP",
      rule: "Nomenclatura Samsung KM8V9",
      why: "Familia KM8V9 equivale a 128 GB UFS + RAM integrada."
    },
    {
      code: "J999",
      tier: "256",
      cap: "256 GB",
      brand: "Micron",
      ram: "LPDDR5",
      type: "uMCP",
      rule: "Base oficial Micron FBGA",
      why: "Código Micron FBGA J999 corresponde a paquete 256 GB."
    },
    {
      code: "MT29F4T08",
      tier: "512",
      cap: "512 GB",
      brand: "Micron / UFS",
      ram: "UFS 3.1",
      type: "NAND",
      rule: "Densidad 4Tb (512 GB)",
      why: "Densidad 4T08 equivale a 512 GB de almacenamiento."
    }
  ];

  const OS_GUIDES = {
    android: "En Chrome abre ecologicagarcia.com/logica/, toca el menú (⋮) y elige «Instalar aplicación».",
    ios: "En Safari abre ecologicagarcia.com/logica/, toca Compartir y selecciona «Agregar a inicio».",
    pc: "Abre la app en Chrome o Edge y haz clic en el ícono de instalar en la barra de direcciones."
  };

  const EcoDetectorPreview = {
    lookup(rawCode) {
      const clean = String(rawCode || "").trim().toUpperCase();
      if (!clean) return DEMO_CHIPS[0];
      const exact = DEMO_CHIPS.find((c) => clean.includes(c.code) || c.code.includes(clean));
      if (exact) return exact;
      if (/512|4T0|29F4|KLUG|HN8T2/.test(clean)) {
        return {
          code: clean,
          tier: "512",
          cap: "512 GB",
          brand: "Detección heurística",
          ram: "UFS / uMCP",
          type: "Alta capacidad",
          rule: "Patrón de densidad 512 GB",
          why: "El código coincide con marcación estándar de 512 GB. Verifica en la app completa."
        };
      }
      if (/256|2T0|KLUE|HN8T1/.test(clean)) {
        return {
          code: clean,
          tier: "256",
          cap: "256 GB",
          brand: "Detección heurística",
          ram: "UFS / LPDDR5",
          type: "Alta gama",
          rule: "Patrón de densidad 256 GB",
          why: "Coincidencia probable con chip de 256 GB. Confírmalo en la app Detector IC."
        };
      }
      return {
        code: clean,
        tier: "64",
        cap: "Consultar en app",
        brand: "Catálogo completo",
        ram: "uMCP / eMCP",
        type: "Memoria móvil",
        rule: "+25,000 chips offline",
        why: "Abre Detector IC para decodificar este código exacto al instante."
      };
    },

    renderResult(chip) {
      const resBox = document.getElementById("appPreviewResult");
      const openLink = document.getElementById("appPreviewOpenLink");
      if (resBox) resBox.dataset.tier = chip.tier || "64";

      const map = {
        appPreviewCap: chip.cap,
        appPreviewBrand: chip.brand,
        appPreviewRam: chip.ram,
        appPreviewType: chip.type,
        appPreviewRule: chip.rule,
        appPreviewCodeHighlight: chip.code,
        appPreviewWhy: chip.why
      };
      Object.entries(map).forEach(([id, val]) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
      });
      if (openLink) {
        openLink.href = `logica/index.html?q=${encodeURIComponent(chip.code)}`;
      }
    },

    init() {
      const presetsWrap = document.getElementById("appPreviewPresets");
      const input = document.getElementById("appPreviewInput");
      const statusEl = document.getElementById("appPreviewCloudStatus");
      if (!input) return;

      if (input.dataset.previewBound === "1") return;
      input.dataset.previewBound = "1";

      if (statusEl) {
        statusEl.textContent = "Offline + Nube";
      }

      if (presetsWrap) {
        presetsWrap.innerHTML = DEMO_CHIPS.map((c, i) => `
          <button type="button" class="app-preset-btn ${i === 0 ? "active" : ""}" data-chip-code="${esc(c.code)}">${esc(c.code)}</button>
        `).join("");

        presetsWrap.addEventListener("click", (e) => {
          const btn = e.target.closest("[data-chip-code]");
          if (!btn) return;
          presetsWrap.querySelectorAll(".app-preset-btn").forEach((b) => b.classList.toggle("active", b === btn));
          input.value = btn.dataset.chipCode;
          EcoDetectorPreview.renderResult(EcoDetectorPreview.lookup(input.value));
        });
      }

      input.addEventListener("input", () => {
        presetsWrap?.querySelectorAll(".app-preset-btn").forEach((b) => {
          b.classList.toggle("active", b.dataset.chipCode === input.value.trim().toUpperCase());
        });
        EcoDetectorPreview.renderResult(EcoDetectorPreview.lookup(input.value));
      });

      const osMap = [
        { id: "appOsAndroid", key: "android" },
        { id: "appOsIos", key: "ios" },
        { id: "appOsPc", key: "pc" }
      ];
      const osDesc = document.getElementById("appOsDesc");
      osMap.forEach(({ id, key }) => {
        const btn = document.getElementById(id);
        btn?.addEventListener("click", () => {
          osMap.forEach(({ id: oid }) => document.getElementById(oid)?.classList.toggle("active", oid === id));
          if (osDesc) osDesc.textContent = OS_GUIDES[key];
        });
      });

      const themeBtn = document.getElementById("appPreviewThemeBtn");
      const screenEl = document.getElementById("appPhoneScreen");
      if (themeBtn && screenEl) {
        themeBtn.addEventListener("click", () => {
          const isLight = screenEl.classList.toggle("is-light-screen");
          themeBtn.innerHTML = isLight
            ? '<i class="bi bi-moon-fill" aria-hidden="true"></i>'
            : '<i class="bi bi-sun-fill" aria-hidden="true"></i>';
          themeBtn.setAttribute("aria-pressed", String(isLight));
        });
      }

      const voiceBtn = document.getElementById("appPreviewVoiceBtn");
      if (voiceBtn) {
        voiceBtn.addEventListener("click", () => {
          if (!("speechSynthesis" in window)) return;
          const cap = document.getElementById("appPreviewCap")?.textContent || "";
          const type = document.getElementById("appPreviewType")?.textContent || "";
          const spoken = `${cap.replace("GB", "gigas")}, ${type}`.trim();
          window.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(spoken);
          u.lang = "es-MX";
          u.rate = 1.04;
          window.speechSynthesis.speak(u);
        });
      }

      input.value = DEMO_CHIPS[0].code;
      EcoDetectorPreview.renderResult(DEMO_CHIPS[0]);
    }
  };

  global.EcoDetectorPreview = EcoDetectorPreview;
})(window);
