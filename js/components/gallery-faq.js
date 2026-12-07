/* =========================================================
   ECO LÓGICA García — Galería + Visor, FAQ, Equipo y Redes
   ========================================================= */

(function (global) {
  "use strict";

  const SOCIAL_ICONS = {
    facebook: "bi-facebook",
    whatsapp: "bi-whatsapp",
    instagram: "bi-instagram",
    tiktok: "bi-tiktok",
    youtube: "bi-youtube",
    x: "bi-twitter-x",
    other: "bi-globe2"
  };

  const SHORT_CAT_LABELS = {
    "celular-tipo-1": "1ra (Primera)",
    "celular-tipo-2": "2da (Segunda)",
    "celular-tipo-3": "3ra / Tipo L",
    "sin-pila-tapa": "Sin pila/tapa",
    "laptop": "Laptop",
    "ram": "RAM",
    "general": "General",
    "teclas-o-grande": "Teclas"
  };

  const EcoCommunity = {
    galleryCat: "todas",
    galleryLimit: 8,
    galleryImages: [],
    visorImages: [],
    visorIdx: 0,

    renderGalleryGeneral() {
      const grid = document.getElementById("galleryGeneral");
      const filtersWrap = document.getElementById("galleryFilters");
      const moreBtn = document.getElementById("galleryMore");
      if (!grid) return;

      const cats = EcoApp.GALLERY?.categories || [];
      if (filtersWrap && !filtersWrap.dataset.wired) {
        filtersWrap.dataset.wired = "1";
        filtersWrap.innerHTML = `
          <button type="button" class="filter-pill active" data-gal-cat="todas" aria-pressed="true">Todas</button>` +
          cats.map((c) => `<button type="button" class="filter-pill" data-gal-cat="${esc(c.id)}" aria-pressed="false">${esc(SHORT_CAT_LABELS[c.id] || c.label)}</button>`).join("");

        filtersWrap.addEventListener("click", (e) => {
          const btn = e.target.closest("[data-gal-cat]");
          if (!btn) return;
          EcoCommunity.galleryCat = btn.dataset.galCat;
          EcoCommunity.galleryLimit = 8;
          filtersWrap.querySelectorAll("[data-gal-cat]").forEach((b) => {
            const active = b.dataset.galCat === EcoCommunity.galleryCat;
            b.classList.toggle("active", active);
            b.setAttribute("aria-pressed", String(active));
          });
          EcoCommunity.renderGalleryGeneral();
        });
      }

      const all = EcoApp.getAllGalleryImages();
      const filtered = EcoCommunity.galleryCat === "todas"
        ? all
        : all.filter((i) => i.categoryId === EcoCommunity.galleryCat);

      EcoCommunity.galleryImages = filtered;
      EcoCommunity.visorImages = filtered;
      const visible = filtered.slice(0, EcoCommunity.galleryLimit);

      grid.innerHTML = visible.map((img, i) => `
        <figure class="gallery-card">
          <button type="button" class="gallery-open" data-visor-idx="${i}" aria-label="Ampliar ${esc(img.alt)}">
            <img src="${esc(miniatura(img.src))}" data-full="${esc(img.src)}" alt="${esc(img.alt)}" loading="lazy" decoding="async" />
            <figcaption class="gallery-caption">${esc(SHORT_CAT_LABELS[img.categoryId] || img.categoryLabel)}</figcaption>
          </button>
        </figure>`).join("");

      if (moreBtn) {
        moreBtn.hidden = visible.length >= filtered.length;
        if (!moreBtn.dataset.wired) {
          moreBtn.dataset.wired = "1";
          moreBtn.addEventListener("click", () => {
            EcoCommunity.galleryLimit += 8;
            EcoCommunity.renderGalleryGeneral();
          });
        }
      }

      if (!grid.dataset.wired) {
        grid.dataset.wired = "1";
        grid.addEventListener("click", (e) => {
          const btn = e.target.closest("[data-visor-idx]");
          if (!btn) return;
          EcoCommunity.visorImages = EcoCommunity.galleryImages;
          EcoCommunity.openVisor(Number(btn.dataset.visorIdx));
        });
      }
      EcoCommunity.wireVisor();
      EcoCommunity.wireRejectExamples();
    },

    wireRejectExamples() {
      const rejectGrid = document.getElementById("rejectVisualGrid");
      if (!rejectGrid || rejectGrid.dataset.wired) return;
      rejectGrid.dataset.wired = "1";
      const cards = Array.from(rejectGrid.querySelectorAll("[data-reject-img]"));
      const imgs = cards.map((c) => ({
        src: c.dataset.rejectImg,
        alt: c.dataset.rejectTitle || "Material no aceptado",
        categoryLabel: c.dataset.rejectTitle || "Material no aceptado"
      }));
      rejectGrid.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-reject-img]");
        if (!btn) return;
        const idx = cards.indexOf(btn);
        if (idx < 0) return;
        EcoCommunity.visorImages = imgs;
        EcoCommunity.openVisor(idx);
      });
    },

    openVisor(idx) {
      const dialog = document.getElementById("visorGaleria");
      if (!dialog || !EcoCommunity.visorImages.length) return;
      EcoCommunity.visorIdx = idx;
      EcoCommunity.updateVisor();
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    },

    updateVisor() {
      const list = EcoCommunity.visorImages;
      if (!list.length) return;
      EcoCommunity.visorIdx = (EcoCommunity.visorIdx + list.length) % list.length;
      const cur = list[EcoCommunity.visorIdx];
      const imgEl = document.getElementById("visorImg");
      const titleEl = document.getElementById("visorTitulo");
      const countEl = document.getElementById("visorCuenta");
      if (imgEl) { imgEl.src = cur.src; imgEl.alt = cur.alt; }
      if (titleEl) titleEl.textContent = cur.categoryLabel || cur.alt;
      if (countEl) countEl.textContent = `${EcoCommunity.visorIdx + 1} / ${list.length}`;
    },

    wireVisor() {
      const dialog = document.getElementById("visorGaleria");
      if (!dialog || dialog.dataset.wired) return;
      dialog.dataset.wired = "1";
      document.getElementById("visorCerrar")?.addEventListener("click", () => dialog.close?.());
      document.getElementById("visorPrev")?.addEventListener("click", () => { EcoCommunity.visorIdx -= 1; EcoCommunity.updateVisor(); });
      document.getElementById("visorNext")?.addEventListener("click", () => { EcoCommunity.visorIdx += 1; EcoCommunity.updateVisor(); });
      dialog.addEventListener("click", (e) => {
        if (e.target === dialog) dialog.close?.();
      });
      dialog.addEventListener("keydown", (e) => {
        if (e.key === "ArrowLeft") { EcoCommunity.visorIdx -= 1; EcoCommunity.updateVisor(); }
        if (e.key === "ArrowRight") { EcoCommunity.visorIdx += 1; EcoCommunity.updateVisor(); }
      });
    },

    renderFAQ() {
      const list = document.getElementById("faqList");
      const items = EcoApp.FAQ?.length ? EcoApp.FAQ : (typeof FAQ_DATA !== "undefined" ? FAQ_DATA : []);
      if (!list || !items.length) return;
      list.innerHTML = items.map((f, i) => `
        <div class="faq-item" data-index="${i}">
          <h3 style="margin:0">
            <button class="faq-q" type="button" id="faq-q-${i}" aria-expanded="false" aria-controls="faq-panel-${i}">
              <span>${esc(f.q)}</span>
              <i class="bi bi-chevron-down" aria-hidden="true"></i>
            </button>
          </h3>
          <div class="faq-a" id="faq-panel-${i}" role="region" aria-labelledby="faq-q-${i}" aria-hidden="true" inert>
            <p>${esc(f.a)}</p>
          </div>
        </div>`).join("");

      list.querySelectorAll(".faq-q").forEach((q) => {
        q.addEventListener("click", () => {
          const item = q.closest(".faq-item");
          const a = item.querySelector(".faq-a");
          const wasOpen = item.classList.contains("open");

          list.querySelectorAll(".faq-item").forEach((other) => {
            other.classList.remove("open");
            other.querySelector(".faq-q")?.setAttribute("aria-expanded", "false");
            const oa = other.querySelector(".faq-a");
            if (oa) { oa.setAttribute("aria-hidden", "true"); oa.inert = true; }
          });

          if (!wasOpen) {
            item.classList.add("open");
            q.setAttribute("aria-expanded", "true");
            a.setAttribute("aria-hidden", "false");
            a.inert = false;
          }
        });
      });
    },

    renderTeam() {
      const section = document.getElementById("equipo");
      const grid = document.getElementById("teamGrid");
      const navItem = document.getElementById("navTeamItem");
      const members = ((EcoApp.TEAM && EcoApp.TEAM.members) || []).filter((m) => (m.name || "").trim());
      const hasMembers = members.length > 0;
      if (navItem) navItem.hidden = !hasMembers;
      if (!section || !grid) return;

      if (!hasMembers) {
        grid.innerHTML = `<p class="empty-note">Muy pronto conocerás aquí a nuestro equipo.</p>`;
        return;
      }
      section.hidden = false;
      grid.innerHTML = members.map((m, i) => `
        <article class="team-card reveal ${i ? `delay-${Math.min(i, 3)}` : ""}">
          ${m.photo ? `<img src="${esc(m.photo)}" alt="${esc(m.name)}" loading="lazy" />` : `<div class="empty-note">${esc(initials(m.name))}</div>`}
          <div>
            <h3>${esc(m.name)}</h3>
            <span class="team-role">${esc(m.role || "Equipo")}</span>
          </div>
          <div class="sucursal-actions">
            ${isWaNumber(m.whatsapp) ? `<a class="btn btn-primary btn-sm" href="${esc(waLinkTo(m.whatsapp, "Hola, quiero contactarte por Eco Lógica García"))}" target="_blank" rel="noopener noreferrer"><i class="bi bi-whatsapp" aria-hidden="true"></i> WhatsApp</a>` : ""}
            ${m.email ? `<a class="btn btn-secondary btn-sm" href="mailto:${esc(m.email)}" aria-label="Correo de ${esc(m.name)}"><i class="bi bi-envelope" aria-hidden="true"></i></a>` : ""}
            ${(m.social || []).filter((s) => isSafeHttpUrl(s.url)).map((s) => `<a class="btn btn-secondary btn-sm" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(s.network)}"><i class="bi ${SOCIAL_ICONS[s.network] || "bi-globe2"}" aria-hidden="true"></i></a>`).join("")}
          </div>
        </article>`).join("");
    },

    renderSocial() {
      const links = ((EcoApp.SOCIAL && EcoApp.SOCIAL.links) || []).filter((l) => isSafeHttpUrl(l.url));
      document.querySelectorAll(".js-social-links").forEach((wrap) => {
        wrap.innerHTML = links.map((l) => `
          <a class="social-link" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(l.label || l.network)}">
            <i class="bi ${SOCIAL_ICONS[l.network] || "bi-globe2"}" aria-hidden="true"></i>
          </a>`).join("");
        wrap.hidden = links.length === 0;
      });
    }
  };

  global.EcoCommunity = EcoCommunity;
})(window);
