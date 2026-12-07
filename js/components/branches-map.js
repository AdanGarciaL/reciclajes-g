/* =========================================================
   ECO LÓGICA García — Mapa Interactivo de la República Mexicana
   (Pines luminosos de Plazas, 32 estados y ficha unificada)
   ========================================================= */

(function (global) {
  "use strict";

  const PLAZA_PINS = [
    { stateId: "aguascalientes", x: 480, y: 395, lx: 382, ly: 345, tag: "AGS · Local 83" },
    { stateId: "cdmx", x: 580, y: 483, lx: 695, ly: 432, tag: "CDMX · Local 218" },
    { stateId: "guerrero", x: 551, y: 540, lx: 432, ly: 584, tag: "GRO · Local 144" }
  ];

  const EcoBranches = {
    selectedStateId: "cdmx",
    selectedBranchIdx: 0,

    getActiveStateSet() {
      return new Set(EcoApp.COVERAGE?.activeStateIds || []);
    },

    getStateBranches(stateId) {
      const list = (EcoApp.BRANCHES?.branches || []).filter(
        (b) => b.activo !== false && b.estado === stateId
      );
      return list.sort((a, b) => (a.kind === "sucursal" ? 0 : 1) - (b.kind === "sucursal" ? 0 : 1));
    },

    getStateTier(stateId) {
      const list = EcoBranches.getStateBranches(stateId);
      if (list.some((b) => b.kind === "sucursal")) return "plaza";
      if (list.length > 0) return "direct";
      if (EcoBranches.getActiveStateSet().has(stateId)) return "coverage";
      return "shipping";
    },

    renderCoverageStats() {
      const active = EcoApp.getActiveStates();
      const plazasCount = (EcoApp.BRANCHES?.branches || []).filter((b) => b.activo !== false && b.kind === "sucursal").length || 3;
      const setText = (id, txt) => {
        const el = document.getElementById(id);
        if (el) el.textContent = txt;
      };
      setText("coverageActiveInline", active.length);
      setText("heroStatStates", `${active.length}+`);
      setText("mapMetricPlazas", plazasCount);
      setText("mapMetricStates", active.length);
    },

    renderBranches() {
      EcoBranches.renderCoverageStats();
      EcoBranches.initMexicoMap();
      EcoBranches.selectState(EcoBranches.selectedStateId);
    },

    injectPlazaPins(svg) {
      if (!svg || svg.querySelector(".mx-pins-layer")) return;
      // Ajustar ligeramente el viewBox para recortar aire innecesario
      svg.setAttribute("viewBox", "6 18 960 622");

      const ns = "http://www.w3.org/2000/svg";
      const layer = document.createElementNS(ns, "g");
      layer.setAttribute("class", "mx-pins-layer");

      PLAZA_PINS.forEach((pin) => {
        const g = document.createElementNS(ns, "g");
        g.setAttribute("class", "mx-pin-group");
        g.dataset.stateId = pin.stateId;
        g.setAttribute("role", "button");
        g.setAttribute("tabindex", "0");
        g.setAttribute("aria-label", `Ver ${pin.tag}`);

        // Línea guía sutil hacia la etiqueta
        const line = document.createElementNS(ns, "line");
        line.setAttribute("class", "mx-pin-line");
        line.setAttribute("x1", String(pin.x));
        line.setAttribute("y1", String(pin.y));
        line.setAttribute("x2", String(pin.lx));
        line.setAttribute("y2", String(pin.ly));
        g.appendChild(line);

        // Anillo pulsante dorado
        const pulse = document.createElementNS(ns, "circle");
        pulse.setAttribute("class", "mx-pin-pulse");
        pulse.setAttribute("cx", String(pin.x));
        pulse.setAttribute("cy", String(pin.y));
        pulse.setAttribute("r", "12");
        g.appendChild(pulse);

        // Punto central del pin
        const dot = document.createElementNS(ns, "circle");
        dot.setAttribute("class", "mx-pin-dot");
        dot.setAttribute("cx", String(pin.x));
        dot.setAttribute("cy", String(pin.y));
        dot.setAttribute("r", "6");
        g.appendChild(dot);

        // Etiqueta tipo pastilla flotante
        const labelW = pin.tag.length * 7.2 + 20;
        const rect = document.createElementNS(ns, "rect");
        rect.setAttribute("class", "mx-pin-pill");
        rect.setAttribute("x", String(pin.lx - labelW / 2));
        rect.setAttribute("y", String(pin.ly - 13));
        rect.setAttribute("width", String(labelW));
        rect.setAttribute("height", "24");
        rect.setAttribute("rx", "12");
        g.appendChild(rect);

        const text = document.createElementNS(ns, "text");
        text.setAttribute("class", "mx-pin-text");
        text.setAttribute("x", String(pin.lx));
        text.setAttribute("y", String(pin.ly + 3));
        text.setAttribute("text-anchor", "middle");
        text.textContent = pin.tag;
        g.appendChild(text);

        layer.appendChild(g);
      });

      svg.appendChild(layer);
    },

    initMexicoMap() {
      const canvas = document.getElementById("mexicoMapCanvas");
      const plazasWrap = document.getElementById("mapQuickPlazas");
      const quickWrap = document.getElementById("mapQuickStates");
      const tooltip = document.getElementById("mexicoMapTooltip");
      if (!canvas) return;

      if (!canvas.dataset.rendered && typeof global.MEXICO_MAP_SVG === "string") {
        canvas.innerHTML = global.MEXICO_MAP_SVG;
        canvas.dataset.rendered = "1";
        EcoBranches.injectPlazaPins(canvas.querySelector("svg"));
      }

      const paths = canvas.querySelectorAll(".mx-state");
      paths.forEach((p) => {
        const stId = p.dataset.stateId;
        const tier = EcoBranches.getStateTier(stId);
        p.classList.remove("is-plaza", "is-direct", "is-coverage");
        if (tier === "plaza") p.classList.add("is-plaza");
        else if (tier === "direct") p.classList.add("is-direct");
        else if (tier === "coverage") p.classList.add("is-coverage");
        p.classList.toggle("is-selected", stId === EcoBranches.selectedStateId);
      });

      const branches = (EcoApp.BRANCHES?.branches || []).filter((b) => b.activo !== false);
      const plazaBranches = branches.filter((b) => b.kind === "sucursal");
      const plazaStateSet = new Set(plazaBranches.map((b) => b.estado));
      const activeList = EcoApp.getActiveStates();

      if (plazasWrap) {
        plazasWrap.innerHTML = plazaBranches.map((b) => {
          const stName = MEXICO_STATES.find((s) => s.id === b.estado)?.name || b.estado;
          const shortName = stName === "Ciudad de México" ? "CDMX" : stName;
          return `
            <button type="button" class="map-quick-pill is-plaza ${b.estado === EcoBranches.selectedStateId ? "active" : ""}" data-select-state="${esc(b.estado)}">
              <i class="bi bi-shop-window" aria-hidden="true"></i>
              <span>${esc(shortName)} · ${esc(b.local || "Plaza")}</span>
            </button>`;
        }).join("");
      }

      if (quickWrap) {
        const otherStates = activeList.filter((st) => !plazaStateSet.has(st.id));
        quickWrap.innerHTML = otherStates.map((st) => `
          <button type="button" class="map-quick-pill ${st.id === EcoBranches.selectedStateId ? "active" : ""}" data-select-state="${esc(st.id)}">
            <span>${esc(st.name)}</span>
          </button>`).join("");
      }

      if (!canvas.dataset.wired) {
        canvas.dataset.wired = "1";
        canvas.addEventListener("click", (e) => {
          const pinEl = e.target.closest(".mx-pin-group");
          if (pinEl?.dataset.stateId) {
            EcoBranches.selectState(pinEl.dataset.stateId);
            return;
          }
          const stEl = e.target.closest(".mx-state");
          if (stEl?.dataset.stateId) EcoBranches.selectState(stEl.dataset.stateId);
        });
        canvas.addEventListener("keydown", (e) => {
          if (e.key !== "Enter" && e.key !== " ") return;
          const targetEl = e.target.closest(".mx-pin-group, .mx-state");
          if (!targetEl?.dataset.stateId) return;
          e.preventDefault();
          EcoBranches.selectState(targetEl.dataset.stateId);
        });
        canvas.addEventListener("mousemove", (e) => {
          const stEl = e.target.closest(".mx-state");
          if (!tooltip) return;
          if (!stEl) {
            tooltip.hidden = true;
            return;
          }
          const stId = stEl.dataset.stateId;
          const tier = EcoBranches.getStateTier(stId);
          const tag = tier === "plaza" ? "Local en Plaza" : tier === "direct" ? "Compra directa" : tier === "coverage" ? "Cobertura activa" : "Envío nacional";
          tooltip.textContent = `${stEl.dataset.name} · ${tag}`;
          tooltip.hidden = false;
          const rect = canvas.getBoundingClientRect();
          tooltip.style.left = `${Math.min(rect.width - 190, Math.max(8, e.clientX - rect.left + 14))}px`;
          tooltip.style.top = `${Math.max(8, e.clientY - rect.top - 36)}px`;
        });
        canvas.addEventListener("mouseleave", () => {
          if (tooltip) tooltip.hidden = true;
        });

        [plazasWrap, quickWrap].forEach((wrap) => {
          wrap?.addEventListener("click", (e) => {
            const btn = e.target.closest("[data-select-state]");
            if (btn?.dataset.selectState) EcoBranches.selectState(btn.dataset.selectState);
          });
        });
      }
    },

    renderBranchTabs(list) {
      if (list.length < 2) return "";
      return `
        <div class="state-branch-tabs" role="tablist" aria-label="Puntos de atención en este estado">
          ${list.map((b, idx) => {
            const active = idx === EcoBranches.selectedBranchIdx;
            const label = b.kind === "sucursal"
              ? `${b.local || "Plaza"} · Presencial`
              : (b.id === "cdmx" ? "Compra directa CDMX" : (b.cobertura || "Compra directa").split(",")[0]);
            return `
              <button type="button" class="state-branch-tab ${active ? "active" : ""}" role="tab" aria-selected="${active}" data-branch-idx="${idx}">
                <i class="bi ${b.kind === "sucursal" ? "bi-shop-window" : "bi-truck"}" aria-hidden="true"></i>
                <span>${esc(label)}</span>
              </button>`;
          }).join("")}
        </div>`;
    },

    renderPlazaCard(b, stateName, list) {
      const photo = b.plazaFoto || "icons/portadas/portada-comunidad.webp";
      const encName = b.encargadoNombre || b.nombre || "Encargado de plaza";
      const encWa = isWaNumber(b.encargadoWhatsapp || b.whatsapp) ? (b.encargadoWhatsapp || b.whatsapp) : EcoApp.WA_NUMBER;
      const empName = (b.empleadoNombre || "").trim();
      const empWa = isWaNumber(b.empleadoWhatsapp) ? b.empleadoWhatsapp : "";
      const mapsUrl = isSafeHttpUrl(b.googleMapsUrl) ? b.googleMapsUrl : "";
      const waEncHref = waLinkTo(encWa, `Hola ${encName}, vi la página de ECO LÓGICA García y quiero cotizar material en ${b.ubicacion || stateName} (${b.local || ""}).`);
      const waEmpHref = empWa ? waLinkTo(empWa, `Hola ${empName}, ¿están atendiendo en ${b.local || "mostrador"} de ${b.ubicacion || stateName}?`) : "";

      return `
        <article class="state-detail-card tab-panel-anim">
          ${EcoBranches.renderBranchTabs(list)}

          <div class="plaza-photo-wrap">
            <img src="${esc(photo)}" alt="Foto real de ${esc(b.ubicacion || stateName)}" loading="lazy" />
            <div class="plaza-photo-scrim" aria-hidden="true"></div>
            ${b.local ? `<span class="plaza-local-badge"><i class="bi bi-shop-window" aria-hidden="true"></i> ${esc(b.local)}</span>` : ""}
            ${mapsUrl ? `
              <a class="plaza-maps-chip" href="${esc(mapsUrl)}" target="_blank" rel="noopener noreferrer">
                <i class="bi bi-geo-alt-fill" aria-hidden="true"></i> Google Maps
              </a>` : ""}
          </div>

          <div class="state-detail-header">
            <div>
              <span class="sucursal-badge">Sucursal en Plaza de la Tecnología</span>
              <h3>${esc(b.ubicacion || stateName)}</h3>
            </div>
          </div>

          <div class="plaza-address-row">
            <i class="bi bi-signpost-2-fill" aria-hidden="true"></i>
            <span>${esc(b.direccion || b.cobertura || stateName)}</span>
          </div>

          <div class="plaza-contacts-grid">
            <div class="plaza-contact-box">
              <span class="plaza-contact-role"><i class="bi bi-person-check-fill" aria-hidden="true"></i> Empleado en plaza</span>
              ${empWa ? `
                <strong class="plaza-contact-name">${esc(empName || "Mostrador")}</strong>
                <span class="plaza-contact-phone">${esc(formatMexPhone(empWa))}</span>
                <a class="btn btn-secondary btn-sm plaza-contact-btn" href="${esc(waEmpHref)}" target="_blank" rel="noopener noreferrer">
                  <i class="bi bi-whatsapp" aria-hidden="true"></i> Mostrador
                </a>
              ` : `
                <strong class="plaza-contact-name">Atención en mostrador</strong>
                <span class="plaza-contact-sub">Revisión directa en ${esc(b.local || "el local")}.</span>
                <span class="plaza-contact-tag"><i class="bi bi-clock" aria-hidden="true"></i> Lunes a sábado</span>
              `}
            </div>

            <div class="plaza-contact-box is-manager">
              <span class="plaza-contact-role"><i class="bi bi-person-badge-fill" aria-hidden="true"></i> Encargado de plaza</span>
              <strong class="plaza-contact-name">${esc(encName)}</strong>
              <span class="plaza-contact-phone">${esc(formatMexPhone(encWa))}</span>
              <span class="plaza-gb-note">Fija tarifa diaria Por GB</span>
              <a class="btn btn-whatsapp btn-sm plaza-contact-btn" href="${esc(waEncHref)}" target="_blank" rel="noopener noreferrer">
                <i class="bi bi-whatsapp" aria-hidden="true"></i> WhatsApp
              </a>
            </div>
          </div>

          ${isSafeHttpUrl(b.grupoUrl) ? `
            <a class="btn btn-secondary btn-sm plaza-group-btn" href="${esc(b.grupoUrl)}" target="_blank" rel="noopener noreferrer">
              <i class="bi bi-people-fill" aria-hidden="true"></i> Grupo oficial de ${esc(stateName)}
            </a>` : ""}
        </article>`;
    },

    renderZoneCard(b, stateName, list) {
      const waDigits = isWaNumber(b.whatsapp) ? b.whatsapp : EcoApp.WA_NUMBER;
      const waHref = waLinkTo(waDigits, `Hola ${b.nombre || ""}, quiero vender material electrónico en ${b.cobertura || stateName}.`);
      return `
        <article class="state-detail-card tab-panel-anim">
          ${EcoBranches.renderBranchTabs(list)}

          <div class="state-detail-header">
            <div>
              <span class="sucursal-badge">Compra directa en zona${b.primary ? " · Matriz" : ""}</span>
              <h3>${esc(b.cobertura || stateName)}</h3>
            </div>
          </div>

          <div class="zone-contact-box">
            <div class="zone-contact-row">
              <span class="plaza-contact-role"><i class="bi bi-person-badge-fill" aria-hidden="true"></i> Encargado de zona</span>
              <strong class="plaza-contact-name">${esc(b.nombre || "Atención directa")}</strong>
              <span class="plaza-contact-phone">${esc(formatMexPhone(waDigits))}</span>
              <span class="plaza-gb-note">Atención directa y tarifa Por GB</span>
            </div>
            ${b.direccion ? `<p class="zone-contact-desc"><i class="bi bi-truck" aria-hidden="true"></i> ${esc(b.direccion)}</p>` : ""}
          </div>

          <div class="zone-actions-stack">
            <a class="btn btn-whatsapp btn-sm" href="${esc(waHref)}" target="_blank" rel="noopener noreferrer" style="width:100%;">
              <i class="bi bi-whatsapp" aria-hidden="true"></i> Cotizar con ${esc(b.nombre || "encargado")}
            </a>
            ${isSafeHttpUrl(b.grupoUrl) ? `
              <a class="btn btn-secondary btn-sm" href="${esc(b.grupoUrl)}" target="_blank" rel="noopener noreferrer" style="width:100%;">
                <i class="bi bi-people-fill" aria-hidden="true"></i> Grupo oficial de ${esc(stateName)}
              </a>` : ""}
          </div>
        </article>`;
    },

    renderCurrentDetail() {
      const panel = document.getElementById("stateDetailPanel");
      if (!panel) return;
      const stateId = EcoBranches.selectedStateId;
      const stateObj = MEXICO_STATES.find((s) => s.id === stateId);
      const stateName = stateObj ? stateObj.name : "México";
      const list = EcoBranches.getStateBranches(stateId);

      if (list.length) {
        const idx = Math.min(EcoBranches.selectedBranchIdx, list.length - 1);
        const branch = list[idx];
        panel.innerHTML = branch.kind === "sucursal"
          ? EcoBranches.renderPlazaCard(branch, stateName, list)
          : EcoBranches.renderZoneCard(branch, stateName, list);

        panel.querySelectorAll("[data-branch-idx]").forEach((btn) => {
          btn.addEventListener("click", () => {
            EcoBranches.selectedBranchIdx = Number(btn.dataset.branchIdx);
            EcoBranches.renderCurrentDetail();
          });
        });
        return;
      }

      const isActiveCov = EcoBranches.getActiveStateSet().has(stateId);
      const waHref = EcoApp.waLink(`Hola ECO LÓGICA García, soy de ${stateName} y quiero cotizar envío o entrega de material.`);
      panel.innerHTML = `
        <article class="state-detail-card tab-panel-anim">
          <div class="state-detail-header">
            <div>
              <span class="sucursal-badge">${isActiveCov ? "Ruta y cobertura activa" : "Compra por envío nacional"}</span>
              <h3>${esc(stateName)}</h3>
            </div>
          </div>
          <div class="zone-contact-box">
            <p class="zone-contact-desc" style="margin:0;">
              ${isActiveCov
                ? `Contamos con cobertura activa en ${esc(stateName)}. Escríbenos para coordinar punto de entrega o recolección según volumen.`
                : `Recibimos lotes desde ${esc(stateName)} por paquetería asegurada. Pesa tu lote, envíanos foto por WhatsApp y te cotizamos al instante.`}
            </p>
            <div class="zone-contact-row" style="padding-top:6px;border-top:1px solid var(--border);">
              <span class="plaza-contact-role"><i class="bi bi-whatsapp" aria-hidden="true"></i> Atención nacional</span>
              <strong class="plaza-contact-phone">${esc(formatMexPhone(EcoApp.WA_NUMBER))}</strong>
            </div>
          </div>
          <a class="btn btn-whatsapp btn-sm" href="${esc(waHref)}" target="_blank" rel="noopener noreferrer" style="width:100%;">
            <i class="bi bi-whatsapp" aria-hidden="true"></i> Cotizar desde ${esc(stateName)}
          </a>
        </article>`;
    },

    selectState(stateId) {
      EcoBranches.selectedStateId = stateId || "cdmx";
      EcoBranches.selectedBranchIdx = 0;
      const stateObj = MEXICO_STATES.find((s) => s.id === EcoBranches.selectedStateId);
      const stateName = stateObj ? stateObj.name : "México";
      const tier = EcoBranches.getStateTier(EcoBranches.selectedStateId);

      const pill = document.getElementById("mapSelectedPill");
      if (pill) {
        const shortState = stateName === "Ciudad de México" ? "CDMX" : stateName;
        const suffix = tier === "plaza" ? "Plaza" : tier === "direct" ? "Compra directa" : tier === "coverage" ? "Cobertura" : "Envío nacional";
        pill.textContent = `${shortState} · ${suffix}`;
        pill.dataset.tier = tier;
      }

      document.querySelectorAll("#mexicoMapCanvas .mx-state").forEach((el) => {
        el.classList.toggle("is-selected", el.dataset.stateId === EcoBranches.selectedStateId);
      });
      document.querySelectorAll("#mexicoMapCanvas .mx-pin-group").forEach((el) => {
        el.classList.toggle("is-selected", el.dataset.stateId === EcoBranches.selectedStateId);
      });
      document.querySelectorAll("[data-select-state]").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.selectState === EcoBranches.selectedStateId);
      });

      EcoBranches.renderCurrentDetail();
    },

    observeMapLazy() {
      // Mapa SVG vectorial ya integrado sin dependencias externas
    }
  };

  global.EcoBranches = EcoBranches;
})(window);
