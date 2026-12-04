(function () {
  "use strict";

  // Helper to access live mutable CMS content
  function getData() {
    return window.MMM_CONTENT;
  }

  function saveCmsData() {
    try {
      localStorage.setItem("mmm_cms_content_v5", JSON.stringify(window.MMM_CONTENT));
      window.MMM_HAS_LOCAL_EDITS = true;
    } catch (err) {
      showToast("Peringatan: Ukuran gambar terlalu besar untuk penyimpanan browser. Gunakan gambar lebih kecil.");
    }
  }

  // ==========================================================================
  // APPLICATION STATE
  // ==========================================================================
  const state = {
    lang: "id",
    theme: "default",
    route: "home", // home | company | brands | sustainability | news | careers | contact | admin
    heroPaused: false,
    marqueePaused: false,
    activeInnovation: "science",
    brandCategory: "all",
    newsQuery: "",
    newsCategory: "all",
    siteSearchQuery: "",
    headerSearchOpen: false,
    drawerOpen: false,
    contactTab: "partnership",
    contactSubmitted: false,
    // Admin CMS state
    adminUnlocked: sessionStorage.getItem("mmm_admin_unlocked") === "1",
    adminTab: "articles", // profile | articles | products | publish
    editingArticleId: null,
    editingProductId: null,
    uploadedArticleImg: "",
    uploadedProductImg: ""
  };

  function t(obj) {
    if (!obj) return "";
    if (typeof obj === "string") return obj;
    return obj[state.lang] || obj.id || "";
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Pure-JS salted hash (bekerja konsisten di https://, localhost, maupun file://)
  function hashSecret(raw) {
    const s = "MMM::2026::" + String(raw || "");
    let h1 = 0xdeadbeef ^ s.length;
    let h2 = 0x41c6ce57 ^ s.length;
    for (let i = 0; i < s.length; i++) {
      const ch = s.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return "mmm_h_" + (h1 >>> 0) + "_" + (h2 >>> 0);
  }

  function getActivePassHash() {
    const d = getData();
    if (d && d.adminSecurity && d.adminSecurity.passHash) {
      return d.adminSecurity.passHash;
    }
    return hashSecret("MasterMulia2026");
  }

  // ==========================================================================
  // INLINE SVG ICONS & OFFICIAL CANVA COMPANY LOGO (PT MASTER MULIA MANDIRI)
  // ==========================================================================
  const ICONS = {
    // Official transparent MMM logo exported directly from PT Master Mulia Mandiri Canva deck
    emblemSolid: function (size) {
      const logoSrc = (getData().images && getData().images.logoCompany) || "images/logo-mmm.png";
      return `
        <span style="display:inline-flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;background:#ffffff;border-radius:${Math.round(size * 0.24)}px;padding:${Math.max(4, Math.round(size * 0.1))}px;box-shadow:0 6px 18px rgba(40,2,10,0.22);flex-shrink:0;">
          <img src="${logoSrc}" alt="Logo PT Master Mulia Mandiri" style="width:100%;height:100%;object-fit:contain;" />
        </span>`;
    },
    emblemOutline: function () {
      const logoSrc = (getData().images && getData().images.logoCompany) || "images/logo-mmm.png";
      return `
        <div class="hero-logo-medallion">
          <img src="${logoSrc}" alt="Logo Resmi PT Master Mulia Mandiri" />
        </div>`;
    },
    globe: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`,
    search: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`,
    chevronDown: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`,
    arrowRight: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`,
    arrowLeft: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>`,
    menu: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>`,
    close: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`,
    pause: `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4.5" height="16" rx="1"/><rect x="13.5" y="4" width="4.5" height="16" rx="1"/></svg>`,
    play: `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6,4 20,12 6,20"/></svg>`,
    check: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>`,
    link: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,
    mail: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`,
    phone: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`,
    mapPin: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`,
    edit: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
    download: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>`,
    trash: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>`,
    whatsapp: `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.03 2C6.51 2 2.04 6.47 2.04 11.98c0 1.76.46 3.48 1.33 4.99L2 22l5.17-1.35a9.96 9.96 0 0 0 4.86 1.24h.01c5.51 0 9.98-4.47 9.98-9.98 0-2.67-1.04-5.17-2.92-7.05A9.93 9.93 0 0 0 12.03 2zm5.82 14.2c-.25.7-1.45 1.34-2 1.42-.51.08-1.17.11-1.88-.12-.44-.14-1-.33-1.72-.64-3.02-1.31-4.99-4.37-5.14-4.57-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.52.28-.3.61-.38.81-.38.2 0 .4 0 .58.01.19.01.44-.07.69.53.25.6.86 2.09.93 2.24.08.15.13.33.02.53-.1.2-.15.33-.3.5-.15.18-.32.4-.46.53-.15.15-.31.32-.13.62.18.3.78 1.29 1.68 2.09 1.15 1.03 2.13 1.35 2.43 1.5.3.15.48.13.66-.08.18-.2.76-.88.96-1.18.2-.3.4-.25.68-.15.28.1 1.77.83 2.07.98.3.15.5.23.58.35.08.13.08.73-.17 1.43z"/></svg>`,
    instagram: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="2.5" width="19" height="19" rx="5.5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.5" cy="6.5" r="1.1" fill="currentColor" stroke="none"/></svg>`,
    tiktok: `<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.298 0 .593.046.87.14V9.4a6.33 6.33 0 0 0-.87-.06A6.34 6.34 0 0 0 3.13 15.7a6.34 6.34 0 0 0 10.86 4.43 6.29 6.29 0 0 0 1.83-4.46V8.7a8.18 8.18 0 0 0 4.77 1.52V6.79a4.85 4.85 0 0 1-1-.1z"/></svg>`,
    shopeeLogo: `<svg width="86" height="86" viewBox="0 0 96 96" fill="none" aria-hidden="true"><path d="M34 30c0-8.2 6.3-14.5 14-14.5S62 21.8 62 30" stroke="#EE4D2D" stroke-width="5.5" stroke-linecap="round"/><rect x="16" y="28" width="64" height="54" rx="12" fill="#EE4D2D"/><path d="M59.2 47.4c-.3-5.3-4.7-8.7-11.1-8.7-6.3 0-10.9 3.6-10.9 8.7 0 4.5 3 7.2 9.4 8.7l3.1.7c4.1 1 5.8 2.3 5.8 4.8 0 2.9-2.8 4.9-6.9 4.9-4.5 0-7.6-2.1-8.1-5.7h-4.7c.5 5.9 5.3 9.7 12.7 9.7 7.1 0 11.9-3.9 11.9-9.4 0-4.7-2.8-7.4-9.5-9l-3.1-.7c-3.9-.9-5.6-2.2-5.6-4.4 0-2.6 2.5-4.4 6-4.4 3.8 0 6.1 1.7 6.4 4.8h4.6z" fill="#FFFFFF"/></svg>`,
    tokopediaLogo: `<svg width="86" height="86" viewBox="0 0 96 96" fill="none" aria-hidden="true"><path d="M36 27c0-6.8 5.4-12 12-12s12 5.2 12 12" stroke="#42B549" stroke-width="5.5" stroke-linecap="round"/><rect x="16" y="26" width="64" height="56" rx="14" fill="#42B549"/><circle cx="35" cy="52" r="12" fill="#FFFFFF"/><circle cx="61" cy="52" r="12" fill="#FFFFFF"/><circle cx="37" cy="52" r="5.5" fill="#1D1D1D"/><circle cx="59" cy="52" r="5.5" fill="#1D1D1D"/><circle cx="35.2" cy="50" r="2" fill="#FFFFFF"/><circle cx="57.2" cy="50" r="2" fill="#FFFFFF"/><path d="M44 63l4 6 4-6h-8z" fill="#FBBF24"/></svg>`
  };

  // ==========================================================================
  // IMAGE COMPRESSOR FOR DIRECT CMS FILE UPLOAD (No backend server required!)
  // ==========================================================================
  function compressImageFile(file, callback) {
    const reader = new FileReader();
    reader.onload = function (ev) {
      const img = new Image();
      img.onload = function () {
        const maxW = 1100;
        let w = img.width;
        let h = img.height;
        if (w > maxW) {
          h = Math.round((h * maxW) / w);
          w = maxW;
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.8);
        callback(dataUrl);
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  // ==========================================================================
  // TOAST FEEDBACK
  // ==========================================================================
  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById("toast-banner");
    el.textContent = msg;
    el.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove("is-show");
    }, 3200);
  }

  // ==========================================================================
  // SITE-WIDE SEARCH ENGINE
  // ==========================================================================
  function performSiteSearch(rawQuery) {
    const DATA = getData();
    const q = (rawQuery || "").trim().toLowerCase();
    if (!q) return [];
    const results = [];

    DATA.brands.forEach(function (b) {
      const hay = (b.name + " " + t(b.tagline) + " " + t(b.description) + " " + t(b.categoryLabel) + " " + t(b.badge)).toLowerCase();
      if (hay.includes(q)) {
        results.push({
          type: b.brandGroup === "mamuri" ? "Mamuri" : "Trilova",
          title: b.name + " — " + t(b.tagline),
          action: function () {
            navigate("brands");
            setTimeout(function () { openBrandModal(b.id); }, 80);
          }
        });
      }
    });

    DATA.news.forEach(function (n) {
      const hay = (t(n.title) + " " + t(n.excerpt) + " " + t(n.category)).toLowerCase();
      if (hay.includes(q)) {
        results.push({
          type: state.lang === "id" ? "Artikel" : "Article",
          title: t(n.title),
          action: function () { openNewsModal(n.id); }
        });
      }
    });

    DATA.partnershipPillars.forEach(function (p) {
      const hay = (t(p.title) + " " + t(p.desc)).toLowerCase();
      if (hay.includes(q)) {
        results.push({
          type: state.lang === "id" ? "Kemitraan" : "Partnership",
          title: t(p.title),
          action: function () { navigate("sustainability"); }
        });
      }
    });

    if ("halal bpom haccp visi misi profil alamat jagakarsa 15 oktober 2026".includes(q) || "halal bpom haccp vision mission profile address".includes(q)) {
      results.push({
        type: state.lang === "id" ? "Perusahaan" : "Company",
        title: state.lang === "id" ? "Identitas, Visi, Misi & Legalitas PT Master Mulia Mandiri" : "PT Master Mulia Mandiri Identity, Vision & Legality",
        action: function () { navigate("company"); }
      });
    }

    return results.slice(0, 7);
  }

  // ==========================================================================
  // HEADER & DRAWER
  // ==========================================================================
  function renderHeader() {
    const DATA = getData();
    const u = DATA.ui.utility;
    const nav = DATA.ui.nav;
    const header = document.getElementById("site-header");

    header.innerHTML = `
      <div class="utility-bar">
        <div class="container utility-inner">
          <div class="utility-group">
            <label for="theme-select" style="font-weight:600;">${t(u.theme)}:</label>
            <select id="theme-select" class="utility-select" aria-label="${t(u.theme)}">
              <option value="default" ${state.theme === "default" ? "selected" : ""}>${t(u.themeDefault)}</option>
              <option value="editorial" ${state.theme === "editorial" ? "selected" : ""}>${t(u.themeEditorial)}</option>
              <option value="contrast" ${state.theme === "contrast" ? "selected" : ""}>${t(u.themeContrast)}</option>
            </select>
          </div>
          <button type="button" class="utility-link" data-action="toggle-lang">
            ${t(u.switchLang)}
          </button>
          <div class="utility-location">
            ${ICONS.globe}
            <span>${t(u.location)}</span>
            <button type="button" class="utility-link" data-nav="contact" style="margin-left:0.2rem;">
              ${t(u.changeLoc)}
            </button>
          </div>
        </div>
      </div>

      <div class="container nav-row">
        <button type="button" class="brand-lockup" data-nav="home" aria-label="PT Master Mulia Mandiri Beranda">
          ${ICONS.emblemSolid(46)}
          <span class="brand-lockup-text">
            <span class="brand-lockup-title">${escapeHtml(DATA.company.shortName)}</span>
            <span class="brand-lockup-sub">${escapeHtml(DATA.company.name)}</span>
          </span>
        </button>

        <nav class="desktop-nav-pill" aria-label="Navigasi utama">
          <div class="nav-items-wrap">
            <div class="nav-item-wrapper">
              <button type="button" class="nav-link-btn ${state.route === "company" ? "is-active" : ""}" data-nav="company">
                ${t(nav.company)} ${ICONS.chevronDown}
              </button>
              <div class="nav-dropdown-panel">
                <button type="button" class="nav-dropdown-link" data-nav="company">
                  <span>${state.lang === "id" ? "Tentang Kami & Identitas" : "About Us & Identity"}</span> ${ICONS.arrowRight}
                </button>
                <button type="button" class="nav-dropdown-link" data-nav="company">
                  <span>${state.lang === "id" ? "Visi & Misi Perusahaan" : "Vision & Mission"}</span> ${ICONS.arrowRight}
                </button>
                <button type="button" class="nav-dropdown-link" data-nav="company">
                  <span>${state.lang === "id" ? "Standar Halal, BPOM & HACCP" : "Halal, BPOM & HACCP Standards"}</span> ${ICONS.arrowRight}
                </button>
              </div>
            </div>

            <div class="nav-item-wrapper">
              <button type="button" class="nav-link-btn ${state.route === "brands" ? "is-active" : ""}" data-nav="brands">
                ${t(nav.brands)} ${ICONS.chevronDown}
              </button>
              <div class="nav-dropdown-panel">
                <button type="button" class="nav-dropdown-link" data-brand-jump="mamuri">
                  <span>Mamuri — Bumbu Ajaib</span> ${ICONS.arrowRight}
                </button>
                <button type="button" class="nav-dropdown-link" data-brand-jump="trilova">
                  <span>Trilova — Nutrisi Anak & MPASI</span> ${ICONS.arrowRight}
                </button>
                <button type="button" class="nav-dropdown-link" data-brand-jump="all">
                  <span>${state.lang === "id" ? "Semua Katalog Produk" : "Full Product Catalog"}</span> ${ICONS.arrowRight}
                </button>
              </div>
            </div>

            <div class="nav-item-wrapper">
              <button type="button" class="nav-link-btn ${state.route === "sustainability" ? "is-active" : ""}" data-nav="sustainability">
                ${t(nav.sustainability)} ${ICONS.chevronDown}
              </button>
              <div class="nav-dropdown-panel">
                <button type="button" class="nav-dropdown-link" data-nav="sustainability">
                  <span>${state.lang === "id" ? "5 Pilar Keuntungan Mitra" : "5 Strategic Partner Pillars"}</span> ${ICONS.arrowRight}
                </button>
                <button type="button" class="nav-dropdown-link" data-nav="sustainability">
                  <span>${state.lang === "id" ? "Gerai Bubur Bayi Trilova" : "Trilova Baby Porridge Booths"}</span> ${ICONS.arrowRight}
                </button>
                <button type="button" class="nav-dropdown-link" data-nav="sustainability">
                  <span>${state.lang === "id" ? "Kolaborasi Event & Hampers" : "Event & Hampers Collaborations"}</span> ${ICONS.arrowRight}
                </button>
              </div>
            </div>

            <div class="nav-item-wrapper">
              <button type="button" class="nav-link-btn ${state.route === "news" ? "is-active" : ""}" data-nav="news">
                ${t(nav.news)}
              </button>
            </div>

            <div class="nav-item-wrapper">
              <button type="button" class="nav-link-btn ${state.route === "toko" || state.route === "careers" ? "is-active" : ""}" data-nav="toko">
                ${state.lang === "id" ? "Toko" : "Store"}
              </button>
            </div>

            <div class="nav-item-wrapper">
              <button type="button" class="nav-link-btn ${state.route === "contact" ? "is-active" : ""}" data-nav="contact">
                ${t(nav.contact)}
              </button>
            </div>
          </div>

          <button type="button" class="nav-search-segment" data-action="toggle-header-search" aria-expanded="${state.headerSearchOpen}">
            ${ICONS.search}
            <span>${t(nav.search)}</span>
          </button>
        </nav>

        <button type="button" class="compact-menu-btn" data-action="open-drawer" aria-label="${t(nav.menu)}">
          ${ICONS.menu}
          <span>${t(nav.menu)}</span>
        </button>
      </div>

      <div id="header-search-bar" class="header-search-bar ${state.headerSearchOpen ? "is-open" : ""}">
        <div class="container">
          <form id="header-search-form" style="display:flex;gap:0.75rem;flex-wrap:wrap;align-items:center;">
            <input
              id="header-search-input"
              type="search"
              class="form-control"
              style="flex:1;min-width:220px;"
              value="${escapeHtml(state.siteSearchQuery)}"
              placeholder="${escapeHtml(t(DATA.ui.home.searchPlaceholder))}"
            />
            <button type="submit" class="btn-crimson-pill">${ICONS.search} ${t(DATA.ui.home.searchBtn)}</button>
            <button type="button" class="btn-outline-pill" data-action="toggle-header-search">${ICONS.close}</button>
          </form>
          <div id="header-search-results"></div>
        </div>
      </div>
    `;

    const themeSel = document.getElementById("theme-select");
    if (themeSel) {
      themeSel.addEventListener("change", function (e) {
        state.theme = e.target.value;
        document.documentElement.setAttribute("data-theme", state.theme);
        showToast(state.lang === "id" ? "Tema tampilan diperbarui" : "Display theme updated");
      });
    }

    const hForm = document.getElementById("header-search-form");
    const hInput = document.getElementById("header-search-input");
    if (hForm && hInput) {
      const updateHeaderResults = function () {
        state.siteSearchQuery = hInput.value;
        renderSearchResultsInto("header-search-results", hInput.value);
      };
      hForm.addEventListener("submit", function (e) {
        e.preventDefault();
        updateHeaderResults();
      });
      hInput.addEventListener("input", updateHeaderResults);
      if (state.headerSearchOpen && state.siteSearchQuery) {
        renderSearchResultsInto("header-search-results", state.siteSearchQuery);
      }
    }

    renderDrawer();
    updateScrollHeaderState();
  }

  function renderDrawer() {
    const DATA = getData();
    const nav = DATA.ui.nav;
    const u = DATA.ui.utility;
    const drawer = document.getElementById("mobile-drawer");
    const items = [
      { route: "home", label: state.lang === "id" ? "Beranda" : "Home" },
      { route: "company", label: t(nav.company) },
      { route: "brands", label: t(nav.brands) },
      { route: "sustainability", label: t(nav.sustainability) },
      { route: "news", label: t(nav.news) },
      { route: "toko", label: state.lang === "id" ? "Toko" : "Store" },
      { route: "contact", label: t(nav.contact) }
    ];

    drawer.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1.5rem;">
        <div style="display:flex;align-items:center;gap:0.65rem;">
          ${ICONS.emblemSolid(38)}
          <strong style="font-size:1rem;">${escapeHtml(DATA.company.name)}</strong>
        </div>
        <button type="button" data-action="close-drawer" style="background:rgba(255,255,255,0.14);color:#fff;border:none;width:40px;height:40px;border-radius:0.8rem 0.2rem 0.8rem 0.2rem;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;" aria-label="Tutup menu">
          ${ICONS.close}
        </button>
      </div>

      <nav aria-label="Menu navigasi">
        ${items
          .map(
            (item) => `
          <button type="button" class="drawer-nav-btn ${state.route === item.route ? "is-active" : ""}" data-nav="${item.route}">
            <span>${item.label}</span>
            ${ICONS.arrowRight}
          </button>`
          )
          .join("")}
      </nav>

      <div style="margin-top:auto;padding-top:1.5rem;border-top:1px solid rgba(255,255,255,0.16);display:flex;flex-direction:column;gap:0.85rem;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:0.65rem;">
          <label for="drawer-theme-select" style="font-size:0.84rem;font-weight:700;color:rgba(255,241,242,0.92);">${t(u.theme)}:</label>
          <select id="drawer-theme-select" class="utility-select" style="flex:1;padding:0.42rem 0.65rem;" aria-label="${t(u.theme)}">
            <option value="default" ${state.theme === "default" ? "selected" : ""}>${t(u.themeDefault)}</option>
            <option value="editorial" ${state.theme === "editorial" ? "selected" : ""}>${t(u.themeEditorial)}</option>
            <option value="contrast" ${state.theme === "contrast" ? "selected" : ""}>${t(u.themeContrast)}</option>
          </select>
        </div>
        <button type="button" class="btn-white-pill" style="width:100%;" data-action="toggle-lang">
          ${ICONS.globe} ${t(u.switchLang)}
        </button>
        <div style="font-size:0.8rem;color:rgba(255,228,230,0.86);line-height:1.5;">
          ${t(DATA.company.address)}<br/>
          WhatsApp: ${escapeHtml(DATA.company.whatsapp)}
        </div>
      </div>
    `;

    const drawerThemeSel = document.getElementById("drawer-theme-select");
    if (drawerThemeSel) {
      drawerThemeSel.addEventListener("change", function (e) {
        state.theme = e.target.value;
        document.documentElement.setAttribute("data-theme", state.theme);
        const topThemeSel = document.getElementById("theme-select");
        if (topThemeSel) topThemeSel.value = state.theme;
        showToast(state.lang === "id" ? "Tema tampilan diperbarui" : "Display theme updated");
      });
    }
  }

  function setDrawerOpen(open) {
    state.drawerOpen = open;
    document.getElementById("mobile-drawer").classList.toggle("is-open", open);
    document.getElementById("drawer-backdrop").classList.toggle("is-open", open);
  }

  // ==========================================================================
  // FOOTER
  // ==========================================================================
  function renderFooter() {
    const DATA = getData();
    const f = DATA.ui.footer;
    const footer = document.getElementById("site-footer");
    const waKemitraanNum = DATA.company.whatsappKemitraanTrilova || "+62 877-2751-3335";
    const waKemitraanIntl = DATA.company.whatsappKemitraanTrilovaIntl || "6287727513335";
    const waMamuriNum = DATA.company.whatsappMamuri || "+62 822-2777-6521";
    const waMamuriIntl = DATA.company.whatsappMamuriIntl || "6282227776521";
    const waGeneralNum = DATA.company.whatsapp || "0821 7774 5857";
    const waGeneralIntl = DATA.company.whatsappIntl || "6282177745857";
    const waUrl = `https://wa.me/${waKemitraanIntl}?text=${encodeURIComponent("Halo PT Master Mulia Mandiri, saya ingin mendaftar Kemitraan Trilova.")}`;
    const waMamuriUrl = `https://wa.me/${waMamuriIntl}?text=${encodeURIComponent("Halo Mamuri, saya ingin membeli produk Bumbu Ajaib Mamuri.")}`;
    const waGeneralUrl = `https://wa.me/${waGeneralIntl}?text=${encodeURIComponent("Halo PT Master Mulia Mandiri, saya ingin menghubungi Layanan Umum.")}`;
    const isId = state.lang === "id";

    footer.innerHTML = `
      <div class="container">
        <div class="footer-main-card">
          <div>
            <h3>${isId ? "Ikuti sosial media kami" : "Follow our social media"}</h3>
            <div class="footer-social-groups">
              <div class="footer-social-group">
                <span class="footer-social-group-label">TikTok</span>
                <div class="footer-social-pills-row">
                  <a href="https://www.tiktok.com/@mamuri.official" target="_blank" rel="noopener noreferrer" class="footer-social-pill-white">
                    ${ICONS.tiktok} <span>MAMURI OFFICIAL</span>
                  </a>
                  <a href="https://www.tiktok.com/@kemitraantrilova.id" target="_blank" rel="noopener noreferrer" class="footer-social-pill-white">
                    ${ICONS.tiktok} <span>KEMITRAAN TRILOVA</span>
                  </a>
                </div>
              </div>
              <div class="footer-social-group">
                <span class="footer-social-group-label">Instagram</span>
                <div class="footer-social-pills-row">
                  <a href="https://www.instagram.com/mamuri.official/" target="_blank" rel="noopener noreferrer" class="footer-social-pill-white">
                    ${ICONS.instagram} <span>MAMURI OFFICIAL</span>
                  </a>
                  <a href="https://www.instagram.com/trilovaofficial.id/" target="_blank" rel="noopener noreferrer" class="footer-social-pill-white">
                    ${ICONS.instagram} <span>TRILOVA OFFICIAL</span>
                  </a>
                  <a href="https://www.instagram.com/kemitraantrilova.id/" target="_blank" rel="noopener noreferrer" class="footer-social-pill-white">
                    ${ICONS.instagram} <span>KEMITRAAN TRILOVA</span>
                  </a>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h3>${t(f.contactTitle)}</h3>
            <div class="footer-contact-stack">
              <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="btn-whatsapp-pill">
                ${ICONS.whatsapp} ${isId ? "Kemitraan Trilova" : "Trilova Partnership"}: ${escapeHtml(waKemitraanNum)}
              </a>
              <a href="${waMamuriUrl}" target="_blank" rel="noopener noreferrer" class="btn-white-pill">
                ${ICONS.whatsapp} ${isId ? "Beli Mamuri" : "Buy Mamuri"}: ${escapeHtml(waMamuriNum)}
              </a>
              <a href="${waGeneralUrl}" target="_blank" rel="noopener noreferrer" class="btn-white-pill">
                ${ICONS.whatsapp} ${isId ? "Layanan Umum" : "General Service"}: ${escapeHtml(waGeneralNum)}
              </a>
            </div>
          </div>
        </div>

        <div class="footer-legal-area">
          <ul class="footer-legal-links">
            ${f.legalLinks
              .map(
                (item) => {
                  const route = item.route === "careers" ? "toko" : item.route;
                  const label =
                    item.route === "careers" || item.route === "toko"
                      ? isId
                        ? "Toko Resmi Mamuri & Trilova"
                        : "Official Mamuri & Trilova Stores"
                      : t(item);
                  return `
              <li>
                <button type="button" class="footer-legal-btn" data-nav="${route}">
                  ${label}
                </button>
              </li>`;
                }
              )
              .join("")}
          </ul>
        </div>

        <div class="footer-bottom-row">
          <div style="display:flex;align-items:center;gap:0.9rem;">
            ${ICONS.emblemSolid(46)}
            <div>
              <div style="font-weight:800;font-size:1.05rem;color:#fff;">${escapeHtml(DATA.company.name)}</div>
              <div style="font-size:0.82rem;color:rgba(255,228,230,0.85);max-width:560px;">${t(DATA.company.address)}</div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:1.25rem;flex-wrap:wrap;">
            <span id="secret-copyright-trigger" style="cursor:default;user-select:none;">${f.copyright}</span>
            <button type="button" class="footer-legal-btn" data-nav="company">
              ${isId ? "Tata Kelola & Legal" : "Governance & Legal"}
            </button>
          </div>
        </div>
      </div>
    `;

    const backTopLbl = document.getElementById("back-to-top-label");
    if (backTopLbl) backTopLbl.textContent = t(DATA.ui.home.backToTop);
  }

  // ==========================================================================
  // PAGE 1: HOMEPAGE (EXACT 7 UNILEVER-REFERENCE SECTIONS WITH CANVA DATA)
  // ==========================================================================
  function renderHomePage() {
    const DATA = getData();
    const h = DATA.ui.home;
    const isId = state.lang === "id";
    const activeTab =
      DATA.innovationTabs.find((x) => x.id === state.activeInnovation) || DATA.innovationTabs[0];
    const igMarqueeItems = [
      { label: "MAMURI", url: "https://www.instagram.com/mamuri.official/" },
      { label: "TRILOVA", url: "https://www.instagram.com/trilovaofficial.id/" },
      { label: "KEMITRAAN TRILOVA", url: "https://www.instagram.com/kemitraantrilova.id/" }
    ];
    const marqueeHalf = igMarqueeItems.concat(igMarqueeItems, igMarqueeItems, igMarqueeItems);
    const marqueeList = marqueeHalf.concat(marqueeHalf);

    return `
      <!-- SECTION 1: HERO MEDIA BANNER + BRAND LOGOS -->
      <section class="hero-section">
        <div class="hero-media-frame">
          <img
            src="${DATA.images.hero}"
            alt="Keluarga modern Indonesia bersama PT Master Mulia Mandiri"
            class="hero-media-img ${state.heroPaused ? "is-paused" : ""}"
          />
          <div class="hero-media-overlay">
            ${ICONS.emblemOutline()}
            <div class="hero-emblem-caption">${t(h.heroCaption)}</div>
          </div>
          <button
            type="button"
            class="media-control-btn"
            data-action="toggle-hero-motion"
            aria-label="${state.heroPaused ? "Putar animasi hero" : "Jeda animasi hero"}"
          >
            ${state.heroPaused ? ICONS.play : ICONS.pause}
          </button>
        </div>

        <div class="container hero-stats-body">
          <h1 class="hero-h1">
            ${isId ? "Selamat Datang<br />di<br />PT Master Mulia Mandiri" : "Welcome<br />to<br />PT Master Mulia Mandiri"}
          </h1>
          <p class="hero-lead">
            ${isId
              ? "Perusahaan seasoning, kuliner, dan makanan anak yang memberikan solusi praktis dan bergizi keluarga modern Indonesia."
              : "A seasoning, culinary, and child nutrition company providing practical and nutritious solutions for modern Indonesian families."}
          </p>

          <div class="kpi-brand-grid">
            <button type="button" class="kpi-brand-card" data-brand-jump="mamuri" aria-label="Katalog Mamuri">
              <img src="images/logo-mamuri-card.png" alt="Logo Mamuri — Masak Mudah Setiap Hari" />
            </button>
            <button type="button" class="kpi-brand-card" data-brand-jump="trilova" aria-label="Katalog Trilova">
              <img src="images/logo-trilova-card.jpg" alt="Logo Trilova — Nutrisi Cinta Untuk Ananda" />
            </button>
          </div>

          <div class="center-cta-wrap">
            <button type="button" class="btn-white-pill" data-nav="company">
              ${t(h.aboutCta)} ${ICONS.arrowRight}
            </button>
          </div>
        </div>
      </section>

      <!-- SECTION 2: BRANDS SHOWCASE BANNER + INSTAGRAM MARQUEE -->
      <section class="brands-showcase-section">
        <div class="container brands-duo-showcase">
          <div class="brands-duo-banner-frame">
            <img src="images/brand-banner-duo.jpg" alt="Mamuri — Rasa Lezat Masakan Jadi Hebat & Trilova — Nutrisi Cinta Untuk Ananda" />
          </div>
          <div class="center-cta-wrap">
            <button type="button" class="btn-white-pill" data-brand-jump="all">
              ${t(h.brandsCta)} ${ICONS.arrowRight}
            </button>
          </div>
        </div>

        <div class="marquee-band">
          <div class="marquee-inner">
            <button
              type="button"
              class="marquee-pause-btn"
              data-action="toggle-marquee"
              aria-label="${state.marqueePaused ? "Putar animasi logo" : "Jeda animasi logo"}"
            >
              ${state.marqueePaused ? ICONS.play : ICONS.pause}
            </button>
            <div class="marquee-viewport">
              <div class="marquee-track ${state.marqueePaused ? "is-paused" : ""}">
                ${marqueeList
                  .map(
                    (item) => `
                  <a href="${item.url}" target="_blank" rel="noopener noreferrer" class="marquee-logo-pill" style="display:inline-flex;align-items:center;gap:0.5rem;">
                    ${ICONS.instagram} <span>${escapeHtml(item.label)}</span>
                  </a>`
                  )
                  .join("")}
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- SECTION 3: LATEST NEWS & ARTICLES (3x2 GRID) -->
      <div class="news-section-wrap">
        <section class="news-section">
          <div class="container">
            <h2 class="section-title">${t(h.newsTitle)}</h2>

            <div class="news-grid">
              ${DATA.news
                .slice(0, 6)
                .map(
                  (article) => `
                <button type="button" class="news-card" data-open-news="${escapeHtml(article.id)}">
                  <div class="news-card-img-wrap">
                    <img src="${article.image}" alt="${escapeHtml(t(article.title))}" loading="lazy" />
                  </div>
                  <div class="news-card-body">
                    <span class="news-card-cat">${escapeHtml(t(article.category))}</span>
                    <h3 class="news-card-title">${escapeHtml(t(article.title))}</h3>
                    <p class="news-card-date">${escapeHtml(t(article.date))}</p>
                  </div>
                </button>`
                )
                .join("")}
            </div>

            <div class="center-cta-wrap">
              <button type="button" class="btn-white-pill" data-nav="news">
                ${t(h.newsCta)} ${ICONS.arrowRight}
              </button>
            </div>
          </div>
        </section>
      </div>

      <!-- SECTION 4: DEDICATED BRAND TRILOVA WORLD SECTION (CANVA PALETTE: SKY BLUE, PINK & MEADOW GREEN) -->
      ${renderTrilovaShowcaseSection(DATA)}

      <!-- SECTION 5: INTERACTIVE STANDARDS & EXCELLENCE SHOWCASE -->
      <div class="innovation-outer" id="section-innovation">
        <section class="innovation-section">
          <div class="container">
            <span class="eyebrow-label">${t(h.innovationEyebrow)}</span>
            <h2 class="section-title" style="max-width:820px;">${t(h.innovationTitle)}</h2>

            <div class="innovation-controls" role="tablist" aria-label="Standar keunggulan">
              ${DATA.innovationTabs
                .map(
                  (tab) => `
                <button
                  type="button"
                  role="tab"
                  aria-selected="${tab.id === activeTab.id}"
                  class="innovation-tab-btn ${tab.id === activeTab.id ? "is-active" : ""}"
                  data-innovation-tab="${tab.id}"
                >
                  ${t(tab.label)}
                </button>`
                )
                .join("")}
            </div>

            <div class="innovation-showcase-card" role="tabpanel">
              <div class="innovation-card-grid">
                <div class="innovation-img-box">
                  <img src="${activeTab.image}" alt="${escapeHtml(t(activeTab.heading))}" />
                </div>
                <div class="innovation-content-panel">
                  <h3>${escapeHtml(t(activeTab.heading))}</h3>
                  <p>${escapeHtml(t(activeTab.description))}</p>
                  <div class="innovation-metrics">
                    ${activeTab.metrics
                      .map(
                        (m) => `
                      <div>
                        <div class="innovation-metric-val">${escapeHtml(m.value)}</div>
                        <div class="innovation-metric-lbl">${escapeHtml(t(m.label))}</div>
                      </div>`
                      )
                      .join("")}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      <!-- SECTION 6: SITE SEARCH BAND -->
      <div class="search-band-outer">
        <section class="search-band">
          <div class="container search-band-inner">
            <h2 class="section-title" style="margin-bottom:0.5rem;">${t(h.searchTitle)}</h2>
            <form id="home-search-form" class="search-form-row">
              <label for="home-search-input" class="sr-only">${t(h.searchTitle)}</label>
              <input
                id="home-search-input"
                type="search"
                class="search-input-dark"
                value="${escapeHtml(state.siteSearchQuery)}"
                placeholder="${escapeHtml(t(h.searchPlaceholder))}"
              />
              <button type="submit" class="search-submit-white">
                ${ICONS.search}
                <span>${t(h.searchBtn)}</span>
              </button>
            </form>
            <div id="home-search-results"></div>
          </div>
        </section>
      </div>

      <!-- SECTION 7: 3-COLUMN FEATURED PILLARS -->
      <section class="pillars-section">
        <div class="container">
          <div class="pillars-grid">
            ${DATA.pillars
              .map(
                (p) => {
                  const isStoreCard = p.id === "careers" || p.id === "toko" || p.route === "careers" || p.route === "toko";
                  const cardRoute = isStoreCard ? "toko" : p.route;
                  const cardImg = isStoreCard ? "images/brand-banner-duo.jpg" : p.image;
                  const cardTitle = isStoreCard ? (isId ? "Toko Resmi" : "Official Stores") : t(p.title);
                  const cardDesc = isStoreCard
                    ? isId
                      ? "Belanja produk resmi Mamuri dan Trilova dengan mudah, aman, dan terjamin keasliannya melalui Shopee dan Tokopedia."
                      : "Shop authentic Mamuri and Trilova products easily and securely through our official Shopee and Tokopedia stores."
                    : t(p.description);
                  return `
              <button type="button" class="pillar-card" data-nav="${cardRoute}">
                <div class="pillar-card-img">
                  <img src="${cardImg}" alt="${escapeHtml(cardTitle)}" loading="lazy" />
                </div>
                <div class="pillar-card-body">
                  <h2>${escapeHtml(cardTitle)}</h2>
                  <p>${escapeHtml(cardDesc)}</p>
                </div>
              </button>`;
                }
              )
              .join("")}
          </div>
        </div>
      </section>
    `;
  }

  // ==========================================================================
  // DEDICATED BRAND TRILOVA SECTION (EXACT CANVA SKY BLUE / PINK / GREEN THEME)
  // ==========================================================================
  function renderTrilovaShowcaseSection(DATA) {
    const tri = DATA.trilovaBrandSection;
    if (!tri) return "";
    const isId = state.lang === "id";
    const trilovaProducts = DATA.brands.filter((b) => b.category === "trilova");

    return `
      <div class="trilova-section-outer" id="section-trilova">
        <section class="trilova-world-section" aria-label="Brand Trilova — Nutrisi Anak & MPASI Organik">
          <div class="container trilova-world-inner">
            <!-- Top Certification Strip (Organik, BPOM, HACCP, Halal) & Official Trilova Cloud Logo -->
            <div class="trilova-topbar">
              <div class="trilova-cert-pill">
                <img src="${DATA.images.trilovaCertBadges || "images/trilova-cert-badges.jpg"}" alt="Organik Indonesia, Badan POM, HACCP Certified, Halal Indonesia" />
              </div>
              <div class="trilova-cloud-logo">
                <img src="${DATA.images.logoTrilova || "images/logo-trilova.png"}" alt="Logo Resmi Trilova" />
              </div>
            </div>

            <!-- Hero Split: Playful Trilova Title + Overview Cloud Box & Mother-Child Visual -->
            <div class="trilova-hero-grid">
              <div>
                <h2 class="trilova-sticker-blue">${escapeHtml(t(tri.headingTop))}</h2>
                <div class="trilova-sticker-pink">${escapeHtml(t(tri.headingBottom))}</div>
                <span class="trilova-pink-ribbon">${escapeHtml(t(tri.ribbon))}</span>

                <div class="trilova-overview-box">
                  ${escapeHtml(t(tri.overview))}
                </div>

                <div style="display:flex;flex-wrap:wrap;gap:0.85rem;">
                  <button type="button" class="btn-trilova-pink" data-brand-jump="trilova">
                    ${isId ? "Jelajahi 6 Menu Trilova" : "Explore 6 Trilova Menus"} ${ICONS.arrowRight}
                  </button>
                  <button type="button" class="btn-trilova-sky" data-nav="sustainability">
                    ${isId ? "Paket Kemitraan Trilova" : "Trilova Partnership Packages"}
                  </button>
                </div>
              </div>

              <div class="trilova-hero-visual">
                <img src="${DATA.images.trilovaHeroFamily || "images/trilova-hero-family.jpg"}" alt="Ibu menyuapi buah hati dengan menu nutrisi organik Trilova" loading="lazy" />
              </div>
            </div>

            <!-- 5 Alasan Orang Tua Memilih Trilova -->
            <div style="text-align:center;margin-bottom:2rem;">
              <h3 class="trilova-sticker-blue" style="font-size:clamp(1.5rem,2.6vw,2.15rem);">
                ${escapeHtml(t(tri.reasonsTitle))}
              </h3>
            </div>

            <div class="trilova-reasons-grid">
              ${tri.reasons
                .map(
                  (r) => `
                <div class="trilova-reason-card ${r.accent === "pink" ? "is-pink" : ""}">
                  <span class="trilova-reason-num">${escapeHtml(r.num)}</span>
                  <img src="${r.icon}" alt="${escapeHtml(t(r.title))}" class="trilova-reason-icon" loading="lazy" />
                  <h3>${escapeHtml(t(r.title))}</h3>
                  <p>${escapeHtml(t(r.desc))}</p>
                </div>`
                )
                .join("")}
            </div>

            <!-- Pilihan Menu Trilova (6 Produk Asli Canva) -->
            <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:1rem;margin-bottom:1.5rem;">
              <h3 class="trilova-sticker-pink" style="font-size:clamp(1.45rem,2.4vw,2rem);margin:0;">
                ${isId ? "Pilihan Menu Trilova" : "Trilova Menu Selection"}
              </h3>
              <span style="background:rgba(255,255,255,0.92);color:#2b5478;font-weight:800;font-size:0.84rem;padding:0.42rem 1rem;border-radius:999px;border:2px solid #87d0fa;">
                ${isId ? "Klik produk untuk lihat detail & varian rasa" : "Click any product for details & flavors"}
              </span>
            </div>

            <div class="trilova-menu-grid">
              ${trilovaProducts
                .map(
                  (b) => `
                <button type="button" class="trilova-menu-card" data-open-brand="${escapeHtml(b.id)}">
                  <div class="trilova-menu-img">
                    <img src="${b.image}" alt="${escapeHtml(b.name)}" loading="lazy" />
                  </div>
                  <div class="trilova-menu-body">
                    <h3>${escapeHtml(b.name.replace(/^Trilova\s*—\s*/, ""))}</h3>
                    <p>${escapeHtml(t(b.tagline))}</p>
                  </div>
                </button>`
                )
                .join("")}
            </div>
          </div>
        </section>
      </div>
    `;
  }

  // ==========================================================================
  // PAGE 2: PERUSAHAAN KAMI (AUTHENTIC CANVA IDENTITY, ABOUT, VISION & MISSION)
  // ==========================================================================
  function renderCompanyPage() {
    const DATA = getData();
    const isId = state.lang === "id";
    return `
      <section class="subpage-hero">
        <div class="container">
          <div class="subpage-breadcrumb">
            <button type="button" data-nav="home">${isId ? "Beranda" : "Home"}</button>
            <span>/</span>
            <span>${t(DATA.ui.nav.company)}</span>
          </div>
          <span class="gold-accent-badge" style="margin-bottom:1rem;">
            ${isId ? "Didirikan Tahun 2024" : "Established 2024"}
          </span>
          <h1 class="section-title" style="max-width:860px;">
            ${escapeHtml(DATA.company.name)}
          </h1>
          <p style="max-width:780px;font-size:1.05rem;color:rgba(255,241,242,0.92);margin:0;">
            ${escapeHtml(t(DATA.company.aboutParagraphs[0]))}
          </p>
        </div>
      </section>

      <section class="subpage-section">
        <div class="container grid-2" style="align-items:center;">
          <div class="showcase-photo-frame" style="border-color:var(--border-light);">
            <img src="${DATA.images.corporate}" alt="PT Master Mulia Mandiri" />
          </div>
          <div>
            <span class="eyebrow-label" style="color:var(--crimson-600);">${isId ? "Tentang Kami" : "About Us"}</span>
            <h2 class="section-title" style="color:var(--ink-dark);">
              ${isId ? "Inovasi Pangan, Kuliner & Nutrisi Keluarga Modern" : "Food, Culinary & Modern Family Nutrition Innovation"}
            </h2>
            ${DATA.company.aboutParagraphs
              .slice(1)
              .map((p) => `<p style="color:var(--ink-muted);margin:0 0 1rem;">${escapeHtml(t(p))}</p>`)
              .join("")}
            <div class="editorial-card" style="margin-top:1.25rem;background:var(--surface-soft);padding:1.25rem 1.5rem;">
              <div style="font-size:0.93rem;color:var(--ink-dark);line-height:1.65;">
                <strong>${isId ? "Kantor Pusat" : "Head Office"}:</strong> ${escapeHtml(t(DATA.company.address))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="subpage-section-alt">
        <div class="container">
          <div class="editorial-card" style="background:var(--burgundy-gradient);color:#fff;border:none;margin-bottom:2.5rem;padding:2.5rem;">
            <span class="gold-accent-badge" style="margin-bottom:1rem;">${isId ? "VISI PERUSAHAAN" : "CORPORATE VISION"}</span>
            <p style="font-size:clamp(1.15rem,2.1vw,1.5rem);font-weight:700;line-height:1.5;margin:0;color:#fff;">
              "${escapeHtml(t(DATA.company.vision))}"
            </p>
          </div>

          <span class="eyebrow-label" style="color:var(--crimson-600);">${isId ? "MISI PERUSAHAAN" : "CORPORATE MISSION"}</span>
          <h2 class="section-title" style="color:var(--ink-dark);margin-bottom:2rem;">
            ${isId ? "4 Pilar Misi PT Master Mulia Mandiri" : "4 Mission Pillars of PT Master Mulia Mandiri"}
          </h2>
          <div class="grid-2">
            ${DATA.company.missions
              .map(
                (m, idx) => `
              <div class="editorial-card" style="border-left:5px solid var(--crimson-600);">
                <div style="font-size:0.82rem;font-weight:800;color:var(--crimson-600);margin-bottom:0.35rem;">0${idx + 1}</div>
                <h3 style="margin:0 0 0.5rem;font-size:1.15rem;color:var(--ink-dark);">${escapeHtml(t(m.title))}</h3>
                <p style="margin:0;color:var(--ink-muted);font-size:0.94rem;">${escapeHtml(t(m.desc))}</p>
              </div>`
              )
              .join("")}
          </div>
        </div>
      </section>

      <section class="subpage-section">
        <div class="container">
          <h2 class="section-title" style="color:var(--ink-dark);margin-bottom:2rem;text-align:center;">
            ${isId ? "Pengawasan Mutu Ketat untuk Keamanan Keluarga" : "Strict Quality Control for Family Safety"}
          </h2>
          <div class="grid-3">
            <div class="editorial-card quality-cert-card" style="border-top:4px solid #eab308;">
              <div class="quality-cert-logo-wrap">
                <img src="images/cert-halal.png" alt="Logo Halal Indonesia" loading="lazy" />
              </div>
              <h3 style="margin:0;color:var(--crimson-800);font-size:1.18rem;">${isId ? "Sertifikasi Halal Indonesia" : "Halal Indonesia Certified"}</h3>
            </div>
            <div class="editorial-card quality-cert-card" style="border-top:4px solid var(--crimson-600);">
              <div class="quality-cert-logo-wrap">
                <img src="images/cert-bpom-haccp.png" alt="Logo Badan POM dan HACCP Certified" loading="lazy" />
              </div>
              <h3 style="margin:0;color:var(--crimson-800);font-size:1.18rem;">${isId ? "Standar BPOM & HACCP" : "BPOM & HACCP Food Safety"}</h3>
            </div>
            <div class="editorial-card quality-cert-card" style="border-top:4px solid #16a34a;">
              <div class="quality-cert-logo-wrap">
                <img src="images/cert-no-preservatives.png" alt="Tanpa Pengawet dan Pemanis Buatan" loading="lazy" />
              </div>
              <h3 style="margin:0;color:var(--crimson-800);font-size:1.18rem;">${isId ? "Tanpa Pengawet & Pemanis Buatan" : "Zero Preservatives & Artificial Sweeteners"}</h3>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  // ==========================================================================
  // PAGE 3: BRAND KAMI (MAMURI & TRILOVA CATALOG)
  // ==========================================================================
  function renderBrandsPage() {
    const DATA = getData();
    const isId = state.lang === "id";
    const mamuriCount = DATA.brands.filter((b) => b.category === "mamuri").length;
    const trilovaCount = DATA.brands.filter((b) => b.category === "trilova").length;
    const categories = [
      { id: "all", label: `${isId ? "Semua Produk" : "All Products"} (${DATA.brands.length})` },
      { id: "mamuri", label: `Mamuri — Bumbu Ajaib (${mamuriCount})` },
      { id: "trilova", label: `Trilova — Nutrisi Anak (${trilovaCount})` }
    ];

    const filtered =
      state.brandCategory === "all"
        ? DATA.brands
        : DATA.brands.filter((b) => b.category === state.brandCategory);

    let heroClass = "subpage-hero";
    let heroTitle = isId ? "Katalog Merek: Mamuri & Trilova" : "Brand Portfolio: Mamuri & Trilova";
    let heroSub = isId
      ? "Dua pilar merek unggulan PT Master Mulia Mandiri: Mamuri ('Masak Mudah Setiap Hari — 1 Bumbu untuk 1001 Masakan') dan Trilova (Nutrisi & MPASI Organik untuk tumbuh kembang anak)."
      : "Two flagship brands under PT Master Mulia Mandiri: Mamuri ('Easy Cooking Every Day — 1 Spice for 1001 Dishes') and Trilova (Organic Child Nutrition & MPASI).";

    if (state.brandCategory === "trilova") {
      heroClass = "subpage-hero subpage-hero--trilova";
      heroTitle = isId ? "Katalog Merek: Trilova" : "Brand Portfolio: Trilova";
      heroSub = isId
        ? "Pilihan Orang Tua untuk Menu Favorit Si Kecil — 6 rangkaian produk organik bebas pengawet & pemanis buatan untuk mendukung tumbuh kembang optimal."
        : "Parents' Trusted Choice for Little Ones' Favorite Meals — 6 organic products free from preservatives and artificial sweeteners for optimal growth.";
    } else if (state.brandCategory === "mamuri") {
      heroTitle = isId ? "Katalog Merek: Mamuri" : "Brand Portfolio: Mamuri";
      heroSub = isId
        ? 'Filosofi "1 Bumbu untuk 1001 Masakan" — tersedia varian Standar & Non-MSG (Netto 195g, Halal MUI ID32110020971421224). Ramah pemula, hemat, dan menyehatkan.'
        : '"1 Spice for 1001 Dishes" — available in Standard & Non-MSG jars (Netto 195g, Halal MUI ID32110020971421224). Beginner-friendly, economical, and wholesome.';
    }

    return `
      <section class="${heroClass}">
        <div class="container">
          <div class="subpage-breadcrumb">
            <button type="button" data-nav="home">${isId ? "Beranda" : "Home"}</button>
            <span>/</span>
            <span>${t(DATA.ui.nav.brands)}</span>
          </div>
          <h1 class="section-title">${heroTitle}</h1>
          <p class="subpage-hero-lead" style="max-width:760px;">
            ${heroSub}
          </p>
        </div>
      </section>

      <section class="subpage-section">
        <div class="container">
          <div class="filter-pill-row">
            ${categories
              .map(
                (c) => {
                  const activeCls =
                    state.brandCategory === c.id
                      ? c.id === "trilova"
                        ? "is-trilova-active"
                        : "is-active"
                      : "";
                  if (c.id === "mamuri") {
                    return `
              <button
                type="button"
                class="filter-pill filter-pill--logo ${activeCls}"
                data-brand-cat="mamuri"
                aria-label="Mamuri"
                title="Mamuri"
              >
                <img src="images/logo-mamuri-card.png" alt="Mamuri" />
              </button>`;
                  }
                  if (c.id === "trilova") {
                    return `
              <button
                type="button"
                class="filter-pill filter-pill--logo ${activeCls}"
                data-brand-cat="trilova"
                aria-label="Trilova"
                title="Trilova"
              >
                <img src="images/logo-trilova-pill.png" alt="Trilova" />
              </button>`;
                  }
                  return `
              <button
                type="button"
                class="filter-pill ${activeCls}"
                style="height:54px;display:inline-flex;align-items:center;"
                data-brand-cat="${c.id}"
              >
                ${escapeHtml(c.label)}
              </button>`;
                }
              )
              .join("")}
          </div>

          <div class="grid-3">
            ${filtered
              .map(
                (b) => {
                  const isTrilova = b.category === "trilova" || b.brandGroup === "trilova";
                  const badgeBg = isTrilova
                    ? "linear-gradient(135deg, #2563eb 0%, #34c9fb 100%)"
                    : "var(--crimson-600)";
                  const labelColor = isTrilova ? "#0284c7" : "var(--crimson-600)";
                  const btnClass = isTrilova ? "btn-blue-outline-pill" : "btn-outline-pill";
                  return `
              <article class="editorial-card" style="padding:0;overflow:hidden;display:flex;flex-direction:column;">
                <div style="aspect-ratio:1/1;overflow:hidden;position:relative;background:#faf9f5;padding:0;display:flex;align-items:center;justify-content:center;border-bottom:1px solid var(--border-light);">
                  <img src="${b.image}" alt="${escapeHtml(b.name)}" style="width:100%;height:100%;object-fit:contain;" />
                </div>
                <div style="padding:1.6rem;display:flex;flex-direction:column;flex:1;">
                  <span style="font-size:0.78rem;font-weight:700;color:${labelColor};text-transform:uppercase;letter-spacing:0.06em;">
                    ${escapeHtml(t(b.categoryLabel))}
                  </span>
                  <h2 style="margin:0.35rem 0 0.5rem;font-size:1.3rem;color:var(--ink-dark);">${escapeHtml(b.name)}</h2>
                  <p style="margin:0 0 1.25rem;color:var(--ink-muted);font-size:0.92rem;flex:1;">${escapeHtml(t(b.tagline))}</p>
                  <button type="button" class="${btnClass}" data-open-brand="${escapeHtml(b.id)}">
                    ${isId ? "Lihat Detail & Legalitas" : "View Details & Specs"} ${ICONS.arrowRight}
                  </button>
                </div>
              </article>`;
                }
              )
              .join("")}
          </div>
        </div>
      </section>
    `;
  }

  // ==========================================================================
  // PAGE 4: EKOSISTEM KEMITRAAN (CANVA PAGES 21–26)
  // ==========================================================================
  function renderPartnershipPage() {
    const DATA = getData();
    const isId = state.lang === "id";
    const waKemitraanNum = DATA.company.whatsappKemitraanTrilova || "+62 877-2751-3335";
    const waKemitraanIntl = DATA.company.whatsappKemitraanTrilovaIntl || "6287727513335";
    const waUrl = `https://wa.me/${waKemitraanIntl}?text=${encodeURIComponent("Halo PT Master Mulia Mandiri, saya ingin mendaftar Kemitraan Trilova.")}`;
    const waCollabUrl = `https://wa.me/${DATA.company.whatsappIntl}?text=${encodeURIComponent("Halo PT Master Mulia Mandiri, saya ingin berdiskusi mengenai kolaborasi event & hampers.")}`;

    const packageFallbackImages = [
      "images/paket-bronze.jpg",
      "images/paket-silver.jpg",
      "images/paket-gold.jpg"
    ];

    return `
      <section class="subpage-hero subpage-hero--trilova">
        <div class="container">
          <div class="subpage-breadcrumb">
            <button type="button" data-nav="home">${isId ? "Beranda" : "Home"}</button>
            <span>/</span>
            <span>${t(DATA.ui.nav.sustainability)}</span>
          </div>
          <span class="gold-accent-badge" style="margin-bottom:1rem;">${isId ? "5 Pilar Keuntungan Strategis Mitra" : "5 Strategic Partner Advantages"}</span>
          <h1 class="section-title" style="max-width:860px;">
            ${isId ? "Ekosistem Kemitraan Holistik & Gerai Bubur Bayi Trilova" : "Holistic Partnership Ecosystem & Trilova Baby Porridge Booths"}
          </h1>
          <p class="subpage-hero-lead">
            ${isId
              ? "Di PT Master Mulia Mandiri, kesuksesan korporat diukur dari seberapa besar kesejahteraan yang dirasakan oleh para mitranya. Kami menghadirkan ekosistem bisnis untuk kepastian pasar dan akselerasi omset di seluruh Indonesia."
              : "At PT Master Mulia Mandiri, corporate success is measured by the prosperity of our partners. We deliver a holistic business ecosystem designed for market certainty and accelerated growth across Indonesia."}
          </p>
        </div>
      </section>

      <section class="subpage-section">
        <div class="container">
          <div class="grid-2" style="align-items:center;margin-bottom:3.5rem;">
            <div class="showcase-photo-frame" style="border-color:var(--border-light);background:#fff9f5;aspect-ratio:auto;">
              <img src="images/mitra-indonesia-map.jpg" alt="Trilova Hadir di Berbagai Kota Indonesia — Ratusan+ Mitra Aktif" style="object-fit:contain;height:auto;" />
            </div>
            <div>
              <span class="eyebrow-label" style="color:var(--crimson-600);">${isId ? "Mitra Kami" : "Our Partners"}</span>
              <h2 class="section-title" style="color:var(--ink-dark);">
                ${isId ? "Gerai Bubur Bayi Trilova & Distribusi Mamuri" : "Trilova Baby Porridge Booths & Mamuri Distribution"}
              </h2>
              <p style="color:var(--ink-muted);margin:0 0 1.4rem;">
                ${isId
                  ? "Mengusung semangat 'Terbuat Dari Bahan Organik — Nutrisi Cinta Untuk Ananda', mitra kami mendapatkan panduan operasional lengkap, materi grand opening, pembinaan langsung dari CEO, dan dukungan pemasaran digital Meta nasional."
                  : "Built around 'Made from Organic Ingredients — Loving Nutrition for Your Little One', our partners receive complete operational guidance, grand opening support, direct CEO mentoring, and national Meta digital marketing."}
              </p>
              <div style="display:flex;flex-wrap:wrap;gap:0.8rem;">
                <a href="https://www.trilova.id" target="_blank" rel="noopener noreferrer" class="btn-whatsapp-pill">
                  ${isId ? "Lihat Selengkapnya" : "Learn More"} ${ICONS.arrowRight}
                </a>
                <button type="button" class="btn-blue-outline-pill" data-nav="contact">
                  ${isId ? "Formulir Kemitraan" : "Partnership Inquiry Form"}
                </button>
              </div>
            </div>
          </div>

          <div class="slider-section-head">
            <h2 class="section-title" style="color:var(--ink-dark);margin:0;">
              ${isId ? "Galeri Mitra Gerai Bubur Bayi Trilova" : "Trilova Baby Porridge Partner Gallery"}
            </h2>
            <div class="slider-nav-group">
              <button type="button" class="slider-arrow-btn" data-carousel-prev="mitra-carousel" aria-label="${isId ? "Geser kiri" : "Scroll left"}">${ICONS.arrowLeft}</button>
              <button type="button" class="slider-arrow-btn" data-carousel-next="mitra-carousel" aria-label="${isId ? "Geser kanan" : "Scroll right"}">${ICONS.arrowRight}</button>
            </div>
          </div>
          <div id="mitra-carousel" class="slider-track" data-auto-carousel="0.7" style="margin-bottom:3.25rem;">
            ${(function () {
              const list = DATA.images.mitraGallery || [
                "images/mitra-trilova-1.jpg",
                "images/mitra-trilova-2.jpg",
                "images/mitra-trilova-3.jpg",
                "images/mitra-trilova-4.jpg",
                "images/mitra-trilova-5.jpg",
                "images/mitra-trilova-6.jpg",
                "images/mitra-trilova-7.jpg",
                "images/mitra-trilova-8.jpg",
                "images/mitra-trilova-9.jpg"
              ];
              return list
                .concat(list)
                .map(
                  (src, idx) => `
              <div class="mitra-slide-card">
                <img src="${src}" alt="Mitra Gerai Bubur Bayi Trilova ${(idx % list.length) + 1}" loading="lazy" />
              </div>`
                )
                .join("");
            })()}
          </div>

          <h2 class="section-title" style="color:var(--ink-dark);margin-bottom:1.5rem;">
            ${isId ? "Pilihan Paket Kemitraan Trilova (Bronze, Silver & Gold)" : "Trilova Partnership Packages (Bronze, Silver & Gold)"}
          </h2>
          <div class="grid-3" style="margin-bottom:3.75rem;">
            ${((DATA.trilovaBrandSection && DATA.trilovaBrandSection.packages) || [])
              .map(
                (pkg, idx) => {
                  const pkgImage = pkg.image || packageFallbackImages[idx] || "";
                  return `
              <div class="editorial-card" style="border-top:5px solid ${pkg.accent};display:flex;flex-direction:column;">
                ${pkgImage
                  ? `<div class="package-card-media">
                      <img src="${pkgImage}" alt="${escapeHtml(pkg.tier)}" loading="lazy" />
                    </div>`
                  : ""}
                <span style="align-self:flex-start;background:#eff9ff;color:#2b5478;border:1.5px solid #87d0fa;font-size:0.75rem;font-weight:800;padding:0.25rem 0.75rem;border-radius:999px;margin-bottom:0.75rem;">
                  ${escapeHtml(t(pkg.badge))}
                </span>
                <h3 style="margin:0 0 0.9rem;font-size:1.35rem;color:var(--ink-dark);">${escapeHtml(pkg.tier)}</h3>
                <ul style="list-style:none;padding:0;margin:0 0 1.4rem;display:flex;flex-direction:column;gap:0.55rem;font-size:0.88rem;color:var(--ink-muted);flex:1;">
                  ${pkg.items
                    .map(
                      (line) => `
                    <li style="display:flex;gap:0.5rem;align-items:flex-start;">
                      <span style="color:${pkg.accent};margin-top:2px;flex-shrink:0;">${ICONS.check}</span>
                      <span>${escapeHtml(line)}</span>
                    </li>`
                    )
                    .join("")}
                </ul>
                <a href="https://wa.me/${waKemitraanIntl}?text=${encodeURIComponent("Halo PT Master Mulia Mandiri, saya ingin memilih Kemitraan Trilova — " + pkg.tier)}" target="_blank" rel="noopener noreferrer" class="btn-blue-pill" style="width:100%;">
                  ${isId ? `Pilih ${pkg.tier}` : `Choose ${pkg.tier.replace(/^Paket\s+/i, "")} Package`} ${ICONS.arrowRight}
                </a>
              </div>`;
                }
              )
              .join("")}
          </div>

          <h2 class="section-title" style="color:var(--ink-dark);margin-bottom:1.75rem;">
            ${isId ? "5 Pilar Keuntungan Eksklusif Mitra" : "5 Exclusive Partner Advantages"}
          </h2>
          <div class="grid-2">
            ${DATA.partnershipPillars
              .map(
                (p) => `
              <div class="editorial-card pillar-card-trilova">
                <div class="pillar-num-trilova">
                  ${escapeHtml(p.num)}
                </div>
                <h3 style="margin:0;font-size:1.12rem;color:var(--ink-dark);line-height:1.35;">${escapeHtml(t(p.title))}</h3>
              </div>`
              )
              .join("")}
          </div>
        </div>
      </section>

      <section class="subpage-section-alt">
        <div class="container">
          <span class="eyebrow-label" style="color:var(--crimson-600);">${isId ? "Layanan Kolaborasi Strategis" : "Strategic Collaboration Services"}</span>
          <div class="slider-section-head" style="margin-bottom:0.75rem;">
            <h2 class="section-title" style="color:var(--ink-dark);margin:0;">
              ${isId ? "Terbuka untuk Berbagai Kolaborasi Event & Aktivasi" : "Open for Event & Brand Activation Collaborations"}
            </h2>
            <div class="slider-nav-group">
              <button type="button" class="slider-arrow-btn" data-carousel-prev="collab-carousel" aria-label="${isId ? "Geser kiri" : "Scroll left"}">${ICONS.arrowLeft}</button>
              <button type="button" class="slider-arrow-btn" data-carousel-next="collab-carousel" aria-label="${isId ? "Geser kanan" : "Scroll right"}">${ICONS.arrowRight}</button>
            </div>
          </div>
          <p style="color:var(--ink-muted);max-width:740px;margin:0 0 1.4rem;">
            ${isId
              ? "Selain kemitraan distribusi dan gerai, PT Master Mulia Mandiri juga melayani kolaborasi strategis bagi sekolah, komunitas, keluarga, maupun korporasi:"
              : "Beyond distribution and booth partnerships, PT Master Mulia Mandiri welcomes strategic collaborations for schools, communities, families, and corporations:"}
          </p>
          <div id="collab-carousel" class="slider-track" data-auto-carousel="0.6" style="margin-bottom:1.75rem;">
            ${(function () {
              const items = [
                { img: "images/collab-1.png", alt: "1. Product Sampling" },
                { img: "images/collab-2.png", alt: "2. Goodie Bag Event" },
                { img: "images/collab-3.png", alt: "3. Family Gathering" },
                { img: "images/collab-4.png", alt: "4. Community Event" },
                { img: "images/collab-5.png", alt: "5. School Event" },
                { img: "images/collab-6.png", alt: "6. Birthday Party Collaboration" },
                { img: "images/collab-7.png", alt: "7. Hampers & Gift Package" },
                { img: "images/collab-8.png", alt: "8. Social Media Collaboration" },
                { img: "images/collab-9.png", alt: "9. Brand Activation" },
                { img: "images/collab-10.png", alt: "10. Content Collaboration" }
              ];
              return items
                .concat(items)
                .map(
                  (c) => `
              <div class="collab-slide-card">
                <img src="${c.img}" alt="${escapeHtml(c.alt)}" loading="lazy" />
              </div>`
                )
                .join("");
            })()}
          </div>
          <a href="${waCollabUrl}" target="_blank" rel="noopener noreferrer" class="btn-whatsapp-pill">
            ${isId ? "Diskusikan Kolaborasi Event Anda" : "Discuss Your Event Collaboration"} ${ICONS.arrowRight}
          </a>
        </div>
      </section>
    `;
  }

  // ==========================================================================
  // PAGE 5: BERITA & ARTIKEL
  // ==========================================================================
  function renderNewsPage() {
    const DATA = getData();
    const isId = state.lang === "id";
    const q = state.newsQuery.trim().toLowerCase();
    const filtered = DATA.news.filter((n) => {
      const matchesText = !q || (t(n.title) + " " + t(n.excerpt) + " " + t(n.category)).toLowerCase().includes(q);
      const matchesCat = state.newsCategory === "all" || t(n.category) === state.newsCategory;
      return matchesText && matchesCat;
    });
    const uniqueCats = Array.from(new Set(DATA.news.map((n) => t(n.category))));

    return `
      <section class="subpage-hero">
        <div class="container">
          <div class="subpage-breadcrumb">
            <button type="button" data-nav="home">${isId ? "Beranda" : "Home"}</button>
            <span>/</span>
            <span>${t(DATA.ui.nav.news)}</span>
          </div>
          <h1 class="section-title" style="margin-bottom:0.65rem;">${isId ? "Ruang Berita & Artikel" : "Newsroom & Articles"}</h1>
          <p style="max-width:680px;color:rgba(255,241,242,0.92);margin:0;">
            ${isId
              ? "Berita terbaru seputar Mamuri, Trilova, tips gizi keluarga, dan perkembangan kemitraan PT Master Mulia Mandiri."
              : "Latest updates on Mamuri, Trilova, family nutrition tips, and PT Master Mulia Mandiri partnerships."}
          </p>
        </div>
      </section>

      <section class="subpage-section">
        <div class="container">
          <div style="display:flex;flex-wrap:wrap;gap:1rem;align-items:center;justify-content:space-between;margin-bottom:1.75rem;">
            <div class="filter-pill-row" style="margin-bottom:0;">
              <button type="button" class="filter-pill ${state.newsCategory === "all" ? "is-active" : ""}" data-news-cat="all">
                ${isId ? "Semua" : "All"}
              </button>
              ${uniqueCats
                .map(
                  (cat) => `
                <button type="button" class="filter-pill ${state.newsCategory === cat ? "is-active" : ""}" data-news-cat="${escapeHtml(cat)}">
                  ${escapeHtml(cat)}
                </button>`
                )
                .join("")}
            </div>
            <input
              id="news-filter-input"
              type="search"
              class="form-control"
              style="max-width:310px;"
              value="${escapeHtml(state.newsQuery)}"
              placeholder="${isId ? "Cari artikel..." : "Search articles..."}"
            />
          </div>

          <div class="grid-3">
            ${
              filtered.length
                ? filtered
                    .map(
                      (a) => `
                <article class="editorial-card" style="padding:0;overflow:hidden;display:flex;flex-direction:column;">
                  <div style="aspect-ratio:16/10;overflow:hidden;">
                    <img src="${a.image}" alt="${escapeHtml(t(a.title))}" style="width:100%;height:100%;object-fit:cover;" />
                  </div>
                  <div style="padding:1.5rem;display:flex;flex-direction:column;flex:1;">
                    <div style="display:flex;justify-content:space-between;font-size:0.78rem;font-weight:700;color:var(--crimson-600);margin-bottom:0.55rem;">
                      <span>${escapeHtml(t(a.category))}</span>
                      <span style="color:var(--ink-muted);">${escapeHtml(t(a.date))}</span>
                    </div>
                    <h2 style="margin:0 0 0.65rem;font-size:1.12rem;line-height:1.38;">${escapeHtml(t(a.title))}</h2>
                    <p style="margin:0 0 1.25rem;font-size:0.9rem;color:var(--ink-muted);flex:1;">${escapeHtml(t(a.excerpt))}</p>
                    <button type="button" class="btn-outline-pill" data-open-news="${escapeHtml(a.id)}">
                      ${isId ? "Baca Selengkapnya" : "Read Full Story"} ${ICONS.arrowRight}
                    </button>
                  </div>
                </article>`
                    )
                    .join("")
                : `<p style="color:var(--ink-muted);">${isId ? "Tidak ada artikel yang cocok dengan pencarian Anda." : "No articles match your search."}</p>`
            }
          </div>
        </div>
      </section>
    `;
  }

  // ==========================================================================
  // PAGE 6: TOKO KAMI (OFFICIAL E-COMMERCE STORES — MAMURI & TRILOVA)
  // ==========================================================================
  function renderCareersPage() {
    const isId = state.lang === "id";
    return `
      <section class="subpage-hero" style="text-align:center;">
        <div class="container">
          <div class="subpage-breadcrumb" style="justify-content:center;">
            <button type="button" data-nav="home">${isId ? "Beranda" : "Home"}</button>
            <span>/</span>
            <span>${isId ? "Toko" : "Store"}</span>
          </div>
          <h1 class="section-title" style="color:#facc15;letter-spacing:0.04em;text-transform:uppercase;">
            ${isId ? "TOKO KAMI" : "OUR OFFICIAL STORES"}
          </h1>
          <div class="store-intro-frame">
            ${isId
              ? "Kami dengan bangga mengumumkan kehadiran kami di platform e-commerce terkemuka, Shopee dan Tokopedia. Kami mengundang Anda untuk menjelajahi lebih lanjut dengan mengklik tautan di bawah ini. Terima kasih atas dukungan Anda."
              : "We are proud to announce our presence on Indonesia's leading e-commerce platforms, Shopee and Tokopedia. Explore our official Mamuri and Trilova stores by clicking the links below. Thank you for your support."}
          </div>
        </div>
      </section>

      <section class="subpage-section">
        <div class="container">
          <!-- Kelompok 1: Mamuri -->
          <div class="store-brand-block store-brand-block--mamuri">
            <div class="store-brand-header">
              <div style="display:flex;align-items:center;gap:1.15rem;flex-wrap:wrap;">
                <div class="store-brand-logo-box">
                  <img src="images/logo-mamuri-card.png" alt="Logo Mamuri" />
                </div>
                <div>
                  <span class="eyebrow-label" style="color:#fde68a;margin-bottom:0.2rem;">${isId ? "Official Store" : "Official Store"}</span>
                  <h2 style="margin:0;font-size:1.75rem;color:#ffffff;">Mamuri — Bumbu Ajaib Serbaguna</h2>
                </div>
              </div>
            </div>

            <div class="store-platform-grid">
              <div class="store-platform-card">
                ${ICONS.shopeeLogo}
                <h3 class="store-platform-wordmark store-platform-wordmark--shopee">Shopee</h3>
                <p style="margin:0;color:var(--ink-muted);font-size:0.9rem;">Mamuri Official Store — Shopee</p>
                <a
                  href="https://shopee.co.id/mamuri_store?entryPoint=ShopBySearch&searchKeyword=mamuri"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="store-buy-btn"
                >
                  ${isId ? "Beli Sekarang" : "Shop Now"} ${ICONS.arrowRight}
                </a>
              </div>

              <div class="store-platform-card">
                ${ICONS.tokopediaLogo}
                <h3 class="store-platform-wordmark store-platform-wordmark--tokopedia">tokopedia</h3>
                <p style="margin:0;color:var(--ink-muted);font-size:0.9rem;">Mamuri Official Store — Tokopedia</p>
                <a
                  href="https://www.tokopedia.com/mamuristore"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="store-buy-btn"
                >
                  ${isId ? "Beli Sekarang" : "Shop Now"} ${ICONS.arrowRight}
                </a>
              </div>
            </div>
          </div>

          <!-- Kelompok 2: Trilova -->
          <div class="store-brand-block store-brand-block--trilova" style="margin-bottom:0;">
            <div class="store-brand-header">
              <div style="display:flex;align-items:center;gap:1.15rem;flex-wrap:wrap;">
                <div class="store-brand-logo-box" style="border:2px solid #87d0fa;">
                  <img src="images/logo-trilova-card.jpg" alt="Logo Trilova" />
                </div>
                <div>
                  <span class="eyebrow-label" style="color:#0284c7;margin-bottom:0.2rem;">${isId ? "Official Store" : "Official Store"}</span>
                  <h2 style="margin:0;font-size:1.75rem;color:#1f4466;">Trilova — Nutrisi Cinta Untuk Ananda</h2>
                </div>
              </div>
            </div>

            <div class="store-platform-grid">
              <div class="store-platform-card">
                ${ICONS.shopeeLogo}
                <h3 class="store-platform-wordmark store-platform-wordmark--shopee">Shopee</h3>
                <p style="margin:0;color:var(--ink-muted);font-size:0.9rem;">Trilova Official Store — Shopee</p>
                <a
                  href="https://shopee.co.id/trilova.ofc?entryPoint=ShopBySearch&searchKeyword=trilova"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="store-buy-btn"
                >
                  ${isId ? "Beli Sekarang" : "Shop Now"} ${ICONS.arrowRight}
                </a>
              </div>

              <div class="store-platform-card">
                ${ICONS.tokopediaLogo}
                <h3 class="store-platform-wordmark store-platform-wordmark--tokopedia">tokopedia</h3>
                <p style="margin:0;color:var(--ink-muted);font-size:0.9rem;">Trilova Official Store — Tokopedia</p>
                <a
                  href="https://www.tokopedia.com/search?st=shop&q=trilova"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="store-buy-btn"
                >
                  ${isId ? "Beli Sekarang" : "Shop Now"} ${ICONS.arrowRight}
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  // ==========================================================================
  // PAGE 7: KONTAK KAMI (AUTHENTIC CANVA ADDRESS, WHATSAPP & SOCIALS)
  // ==========================================================================
  function renderContactPage() {
    const DATA = getData();
    const isId = state.lang === "id";
    const waKemitraanNum = DATA.company.whatsappKemitraanTrilova || "+62 877-2751-3335";
    const waKemitraanIntl = DATA.company.whatsappKemitraanTrilovaIntl || "6287727513335";
    const waMamuriNum = DATA.company.whatsappMamuri || "+62 822-2777-6521";
    const waMamuriIntl = DATA.company.whatsappMamuriIntl || "6282227776521";
    const waGeneralNum = DATA.company.whatsapp || "0821 7774 5857";
    const waGeneralIntl = DATA.company.whatsappIntl || "6282177745857";

    const tabs = [
      { id: "partnership", label: isId ? "Pendaftaran Kemitraan Trilova" : "Trilova Partnership" },
      { id: "order", label: isId ? "Pembelian Produk Mamuri" : "Buy Mamuri Products" },
      { id: "event", label: isId ? "Kolaborasi Event & Trilova" : "Event & Trilova Care" }
    ];

    const activeWaNum =
      state.contactTab === "partnership"
        ? waKemitraanNum
        : state.contactTab === "order"
        ? waMamuriNum
        : waGeneralNum;
    const activeWaIntl =
      state.contactTab === "partnership"
        ? waKemitraanIntl
        : state.contactTab === "order"
        ? waMamuriIntl
        : waGeneralIntl;
    const activeWaUrl = `https://wa.me/${activeWaIntl}`;

    return `
      <section class="subpage-hero">
        <div class="container">
          <div class="subpage-breadcrumb">
            <button type="button" data-nav="home">${isId ? "Beranda" : "Home"}</button>
            <span>/</span>
            <span>${t(DATA.ui.nav.contact)}</span>
          </div>
          <h1 class="section-title">${isId ? "Informasi Kontak & Layanan" : "Contact & Service Information"}</h1>
          <p style="max-width:720px;color:rgba(255,241,242,0.92);margin:0;">
            ${isId
              ? "Hubungi jalur WhatsApp khusus untuk Pendaftaran Kemitraan Trilova, Pembelian Produk Mamuri, maupun layanan umum & kolaborasi acara PT Master Mulia Mandiri."
              : "Reach our dedicated WhatsApp lines for Trilova Partnership Registration, Mamuri Product Orders, or general inquiries & event collaborations."}
          </p>
        </div>
      </section>

      <section class="subpage-section">
        <div class="container" style="max-width:760px;">
          <div class="editorial-card">
            <div class="filter-pill-row" style="margin-bottom:1.5rem;justify-content:center;">
              ${tabs
                .map(
                  (tb) => `
                <button type="button" class="filter-pill ${state.contactTab === tb.id ? "is-active" : ""}" data-contact-tab="${tb.id}">
                  ${tb.label}
                </button>`
                )
                .join("")}
            </div>

            ${
              state.contactSubmitted
                ? `
              <div style="background:var(--crimson-50);border:1.5px solid var(--crimson-300);border-radius:var(--radius-asym);padding:2rem;text-align:center;">
                <div style="width:52px;height:52px;margin:0 auto 1rem;border-radius:999px;background:var(--crimson-600);color:#fff;display:flex;align-items:center;justify-content:center;">
                  ${ICONS.check}
                </div>
                <h3 style="margin:0 0 0.5rem;color:var(--crimson-800);">${isId ? "Pesan Anda Siap Diproses!" : "Your Inquiry Is Ready!"}</h3>
                <p style="margin:0 0 1.4rem;color:var(--ink-muted);">
                  ${isId ? `Silakan lanjutkan langsung ke nomor WhatsApp tujuan (${activeWaNum}) agar tim terkait segera melayani Anda.` : `Continue directly to our dedicated WhatsApp line (${activeWaNum}) for immediate assistance.`}
                </p>
                <div style="display:flex;gap:0.75rem;justify-content:center;flex-wrap:wrap;">
                  <a href="${activeWaUrl}" target="_blank" rel="noopener noreferrer" class="btn-whatsapp-pill">
                    ${ICONS.whatsapp} WhatsApp ${escapeHtml(activeWaNum)}
                  </a>
                  <button type="button" class="btn-outline-pill" data-action="reset-contact">
                    ${isId ? "Kirim Pesan Lainnya" : "Send Another"}
                  </button>
                </div>
              </div>`
                : `
              <form id="contact-form">
                <div style="margin-bottom:1rem;padding:0.75rem 1rem;background:var(--surface-soft);border-radius:0.8rem;font-size:0.85rem;color:var(--crimson-800);font-weight:700;">
                  ${
                    state.contactTab === "partnership"
                      ? isId
                        ? `Jalur Khusus Pendaftaran Kemitraan Trilova → WhatsApp ${waKemitraanNum}`
                        : `Dedicated Trilova Partnership Line → WhatsApp ${waKemitraanNum}`
                      : state.contactTab === "order"
                      ? isId
                        ? `Jalur Khusus Pembelian Produk Mamuri → WhatsApp ${waMamuriNum}`
                        : `Dedicated Mamuri Product Order Line → WhatsApp ${waMamuriNum}`
                      : isId
                      ? `Layanan Umum & Kolaborasi Event → WhatsApp ${waGeneralNum}`
                      : `General Care & Event Collaboration → WhatsApp ${waGeneralNum}`
                  }
                </div>
                <div class="form-group">
                  <label class="form-label" for="c-name">${isId ? "Nama Lengkap" : "Full Name"} *</label>
                  <input id="c-name" type="text" required class="form-control" placeholder="${isId ? "Masukkan nama Anda" : "Enter your name"}" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="c-phone">${isId ? "Nomor WhatsApp" : "WhatsApp Number"} *</label>
                  <input id="c-phone" type="tel" required class="form-control" placeholder="08xx xxxx xxxx" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="c-city">${isId ? "Kota / Domisili" : "City / Location"}</label>
                  <input id="c-city" type="text" class="form-control" placeholder="${isId ? "Contoh: Jakarta Selatan, Bandung, Surabaya" : "e.g. South Jakarta, Bandung"}" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="c-msg">${isId ? "Pesan / Kebutuhan Anda" : "Your Message"} *</label>
                  <textarea id="c-msg" rows="4" required class="form-control" placeholder="${isId ? "Tuliskan rencana kemitraan Trilova, pesanan Mamuri, atau detail event Anda..." : "Share your Trilova partnership plans, Mamuri order, or event details..."}"></textarea>
                </div>
                <button type="submit" class="btn-crimson-pill" style="width:100%;">
                  ${isId ? `Kirim & Hubungi ${activeWaNum}` : `Submit & Connect ${activeWaNum}`} ${ICONS.arrowRight}
                </button>
              </form>`
            }
          </div>
        </div>
      </section>
    `;
  }

  // ==========================================================================
  // PAGE 8: BUILT-IN ADMIN CMS STUDIO (#admin — EDIT CONTENT & UPLOAD ARTICLES)
  // ==========================================================================
  function renderAdminPage() {
    const DATA = getData();
    const isId = state.lang === "id";

    if (!state.adminUnlocked) {
      return `
        <section class="subpage-hero" style="padding-bottom:3.5rem;">
          <div class="container">
            <div class="subpage-breadcrumb">
              <button type="button" data-nav="home">${isId ? "Beranda" : "Home"}</button>
              <span>/</span>
              <span>Panel Admin CMS</span>
            </div>
            <h1 class="section-title">Panel Admin &amp; Editor Konten</h1>
            <p style="max-width:680px;color:rgba(255,241,242,0.92);margin:0;">
              Ubah profil perusahaan, edit produk Mamuri &amp; Trilova, serta unggah artikel berita lengkap dengan foto langsung dari browser tanpa perlu menulis kode.
            </p>
          </div>
        </section>

        <section class="cms-shell">
          <div class="container" style="max-width:480px;">
            <div class="cms-card" style="text-align:center;">
              <div style="margin:0 auto 1rem;width:64px;">${ICONS.emblemSolid(64)}</div>
              <h2 style="margin:0 0 0.5rem;">Akses Terbatas Pengelola</h2>
              <p style="margin:0 0 1.4rem;color:var(--ink-muted);font-size:0.9rem;">
                Halaman ini khusus untuk pengelola resmi PT Master Mulia Mandiri. Masukkan kata sandi admin untuk melanjutkan.
              </p>
              <form id="admin-pin-form" style="display:flex;gap:0.65rem;max-width:340px;margin:0 auto;">
                <input id="admin-pin-input" type="password" class="form-control" placeholder="Kata sandi admin..." autocomplete="current-password" required />
                <button type="submit" class="btn-crimson-pill">Masuk</button>
              </form>
            </div>
          </div>
        </section>
      `;
    }

    const editingArticle = state.editingArticleId
      ? DATA.news.find((n) => n.id === state.editingArticleId)
      : null;
    const editingProduct = state.editingProductId
      ? DATA.brands.find((b) => b.id === state.editingProductId)
      : null;

    let tabBody = "";

    // TAB 1: UPLOAD & KELOLA ARTIKEL
    if (state.adminTab === "articles") {
      const previewImg = state.uploadedArticleImg || (editingArticle ? editingArticle.image : DATA.images.corporate);
      tabBody = `
        <div class="cms-card">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;margin-bottom:1.25rem;">
            <h2 style="margin:0;color:var(--crimson-800);">
              ${editingArticle ? "Edit Artikel / Berita" : "+ Upload Artikel / Berita Baru"}
            </h2>
            ${editingArticle ? `<button type="button" class="btn-outline-pill" data-cms-action="cancel-article-edit">Batal Edit</button>` : ""}
          </div>

          <form id="cms-article-form">
            <div class="grid-2">
              <div class="form-group">
                <label class="form-label" for="art-title-id">Judul Artikel (Bahasa Indonesia) *</label>
                <input id="art-title-id" type="text" required class="form-control" value="${escapeHtml(editingArticle ? editingArticle.title.id : "")}" placeholder="Contoh: Promo Grand Opening Gerai Trilova Terbaru" />
              </div>
              <div class="form-group">
                <label class="form-label" for="art-title-en">Judul Artikel (English — Opsional)</label>
                <input id="art-title-en" type="text" class="form-control" value="${escapeHtml(editingArticle ? editingArticle.title.en : "")}" placeholder="Otomatis mengikuti judul ID jika kosong" />
              </div>
            </div>

            <div class="grid-3">
              <div class="form-group">
                <label class="form-label" for="art-cat">Kategori *</label>
                <input id="art-cat" type="text" required class="form-control" value="${escapeHtml(editingArticle ? editingArticle.category.id : "Berita & Promo")}" placeholder="Korporasi / Nutrisi Anak / Kemitraan" />
              </div>
              <div class="form-group">
                <label class="form-label" for="art-date">Tanggal Tayang *</label>
                <input id="art-date" type="text" required class="form-control" value="${escapeHtml(editingArticle ? editingArticle.date.id : "25 November 2026")}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="art-read">Estimasi Baca</label>
                <input id="art-read" type="text" class="form-control" value="${escapeHtml(editingArticle ? editingArticle.readTime.id : "3 menit baca")}" />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="art-excerpt">Ringkasan Singkat *</label>
              <textarea id="art-excerpt" rows="2" required class="form-control" placeholder="Ringkasan 1-2 kalimat yang tampil di kartu berita...">${escapeHtml(editingArticle ? editingArticle.excerpt.id : "")}</textarea>
            </div>

            <div class="form-group">
              <label class="form-label" for="art-body">Isi Artikel Lengkap (Tekan Enter untuk paragraf baru) *</label>
              <textarea id="art-body" rows="6" required class="form-control" placeholder="Tulis isi lengkap artikel Anda di sini...">${escapeHtml(editingArticle ? editingArticle.body.map((p) => p.id).join("\n\n") : "")}</textarea>
            </div>

            <div class="form-group">
              <label class="form-label">Foto Sampul Artikel (Upload langsung dari komputer/HP)</label>
              <div class="cms-upload-drop">
                <img src="${previewImg}" alt="Pratinjau foto artikel" style="width:120px;height:78px;object-fit:cover;border-radius:0.65rem;" />
                <div style="flex:1;min-width:200px;">
                  <input id="art-img-file" type="file" accept="image/*" style="margin-bottom:0.4rem;max-width:100%;" />
                  <div style="font-size:0.8rem;color:var(--ink-muted);">Format JPG/PNG/WebP. Gambar otomatis dikompresi rapi agar website tetap cepat.</div>
                </div>
              </div>
            </div>

            <button type="submit" class="btn-crimson-pill">
              ${editingArticle ? "Simpan Perubahan Artikel" : "Terbitkan Artikel Sekarang"} ${ICONS.arrowRight}
            </button>
          </form>
        </div>

        <div class="cms-card">
          <h3 style="margin:0 0 1rem;color:var(--ink-dark);">Daftar Artikel Aktif (${DATA.news.length})</h3>
          ${DATA.news
            .map(
              (n) => `
            <div class="cms-item-row">
              <div style="display:flex;align-items:center;gap:1rem;flex:1;min-width:240px;">
                <img src="${n.image}" alt="" class="cms-item-thumb" />
                <div>
                  <strong style="display:block;font-size:0.96rem;">${escapeHtml(n.title.id)}</strong>
                  <span style="font-size:0.8rem;color:var(--ink-muted);">${escapeHtml(n.category.id)} • ${escapeHtml(n.date.id)}</span>
                </div>
              </div>
              <div style="display:flex;gap:0.5rem;">
                <button type="button" class="btn-outline-pill" style="padding:0.45rem 0.9rem;font-size:0.82rem;" data-cms-edit-article="${escapeHtml(n.id)}">${ICONS.edit} Edit</button>
                <button type="button" class="btn-outline-pill" style="padding:0.45rem 0.9rem;font-size:0.82rem;border-color:#dc2626;color:#dc2626;" data-cms-del-article="${escapeHtml(n.id)}">${ICONS.trash} Hapus</button>
              </div>
            </div>`
            )
            .join("")}
        </div>
      `;
    }

    // TAB 2: KELOLA PRODUK MAMURI & TRILOVA
    if (state.adminTab === "products") {
      const previewImg = state.uploadedProductImg || (editingProduct ? editingProduct.image : DATA.images.brandShowcase);
      tabBody = `
        <div class="cms-card">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;margin-bottom:1.25rem;">
            <h2 style="margin:0;color:var(--crimson-800);">
              ${editingProduct ? "Edit Produk" : "+ Tambah Produk Baru (Mamuri / Trilova)"}
            </h2>
            ${editingProduct ? `<button type="button" class="btn-outline-pill" data-cms-action="cancel-product-edit">Batal Edit</button>` : ""}
          </div>

          <form id="cms-product-form">
            <div class="grid-2">
              <div class="form-group">
                <label class="form-label" for="prod-name">Nama Produk *</label>
                <input id="prod-name" type="text" required class="form-control" value="${escapeHtml(editingProduct ? editingProduct.name : "")}" placeholder="Contoh: Trilova — Biskuit MPASI Organik" />
              </div>
              <div class="form-group">
                <label class="form-label" for="prod-cat">Pilar Merek *</label>
                <select id="prod-cat" class="form-control">
                  <option value="mamuri" ${editingProduct && editingProduct.category === "mamuri" ? "selected" : ""}>Mamuri (Bumbu Serbaguna)</option>
                  <option value="trilova" ${!editingProduct || editingProduct.category === "trilova" ? "selected" : ""}>Trilova (Nutrisi Anak &amp; MPASI)</option>
                </select>
              </div>
            </div>

            <div class="grid-2">
              <div class="form-group">
                <label class="form-label" for="prod-badge">Label / Netto / Sertifikasi *</label>
                <input id="prod-badge" type="text" required class="form-control" value="${escapeHtml(editingProduct ? editingProduct.badge.id : "Halal • Tanpa Pengawet")}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="prod-tagline">Tagline Singkat *</label>
                <input id="prod-tagline" type="text" required class="form-control" value="${escapeHtml(editingProduct ? editingProduct.tagline.id : "")}" />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="prod-desc">Deskripsi Produk *</label>
              <textarea id="prod-desc" rows="3" required class="form-control">${escapeHtml(editingProduct ? editingProduct.description.id : "")}</textarea>
            </div>

            <div class="form-group">
              <label class="form-label" for="prod-highlights">Keunggulan Utama (1 baris = 1 poin)</label>
              <textarea id="prod-highlights" rows="3" class="form-control" placeholder="Netto 150g&#10;Tanpa pengawet & pemanis buatan&#10;Halal Indonesia & BPOM">${escapeHtml(editingProduct ? editingProduct.highlights.map((h) => h.id).join("\n") : "")}</textarea>
            </div>

            <div class="form-group">
              <label class="form-label">Foto Produk (Upload langsung)</label>
              <div class="cms-upload-drop">
                <img src="${previewImg}" alt="Pratinjau produk" style="width:120px;height:78px;object-fit:cover;border-radius:0.65rem;" />
                <div style="flex:1;min-width:200px;">
                  <input id="prod-img-file" type="file" accept="image/*" style="max-width:100%;" />
                </div>
              </div>
            </div>

            <button type="submit" class="btn-crimson-pill">
              ${editingProduct ? "Simpan Perubahan Produk" : "Tambahkan Produk ke Katalog"} ${ICONS.arrowRight}
            </button>
          </form>
        </div>

        <div class="cms-card">
          <h3 style="margin:0 0 1rem;">Daftar Produk di Katalog (${DATA.brands.length})</h3>
          ${DATA.brands
            .map(
              (b) => `
            <div class="cms-item-row">
              <div style="display:flex;align-items:center;gap:1rem;flex:1;min-width:240px;">
                <img src="${b.image}" alt="" class="cms-item-thumb" />
                <div>
                  <strong style="display:block;font-size:0.96rem;">${escapeHtml(b.name)}</strong>
                  <span style="font-size:0.8rem;color:var(--ink-muted);">${escapeHtml(b.badge.id)}</span>
                </div>
              </div>
              <div style="display:flex;gap:0.5rem;">
                <button type="button" class="btn-outline-pill" style="padding:0.45rem 0.9rem;font-size:0.82rem;" data-cms-edit-product="${escapeHtml(b.id)}">${ICONS.edit} Edit</button>
                <button type="button" class="btn-outline-pill" style="padding:0.45rem 0.9rem;font-size:0.82rem;border-color:#dc2626;color:#dc2626;" data-cms-del-product="${escapeHtml(b.id)}">${ICONS.trash} Hapus</button>
              </div>
            </div>`
            )
            .join("")}
        </div>
      `;
    }

    // TAB 3: PROFIL PERUSAHAAN, HERO & KONTAK
    if (state.adminTab === "profile") {
      tabBody = `
        <div class="cms-card">
          <h2 style="margin:0 0 1.25rem;color:var(--crimson-800);">Edit Profil, Hero Beranda &amp; Kontak</h2>
          <form id="cms-profile-form">
            <div class="grid-2">
              <div class="form-group">
                <label class="form-label" for="prof-name">Nama Resmi Perusahaan</label>
                <input id="prof-name" type="text" class="form-control" value="${escapeHtml(DATA.company.name)}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="prof-wa">WhatsApp Layanan Umum</label>
                <input id="prof-wa" type="text" class="form-control" value="${escapeHtml(DATA.company.whatsapp)}" />
              </div>
            </div>

            <div class="grid-2">
              <div class="form-group">
                <label class="form-label" for="prof-wa-trilova">WhatsApp Khusus Pendaftaran Kemitraan Trilova</label>
                <input id="prof-wa-trilova" type="text" class="form-control" value="${escapeHtml(DATA.company.whatsappKemitraanTrilova || "+62 877-2751-3335")}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="prof-wa-mamuri">WhatsApp Khusus Pembelian Produk Mamuri</label>
                <input id="prof-wa-mamuri" type="text" class="form-control" value="${escapeHtml(DATA.company.whatsappMamuri || "+62 822-2777-6521")}" />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="prof-addr">Alamat Kantor Pusat</label>
              <input id="prof-addr" type="text" class="form-control" value="${escapeHtml(DATA.company.address.id)}" />
            </div>

            <div class="form-group">
              <label class="form-label" for="prof-hero-title">Judul Utama Hero Beranda</label>
              <input id="prof-hero-title" type="text" class="form-control" value="${escapeHtml(DATA.ui.home.welcomeTitle.id)}" />
            </div>

            <div class="form-group">
              <label class="form-label" for="prof-hero-lead">Deskripsi Singkat Hero Beranda</label>
              <textarea id="prof-hero-lead" rows="2" class="form-control">${escapeHtml(DATA.ui.home.welcomeLead.id)}</textarea>
            </div>

            <div class="form-group">
              <label class="form-label" for="prof-vision">Visi Perusahaan</label>
              <textarea id="prof-vision" rows="3" class="form-control">${escapeHtml(DATA.company.vision.id)}</textarea>
            </div>

            <h3 style="margin:1.5rem 0 0.9rem;font-size:1.05rem;">4 Kartu Angka KPI di Beranda</h3>
            <div class="grid-2">
              ${DATA.heroStats
                .map(
                  (s, i) => `
                <div style="padding:1rem;background:var(--surface-soft);border-radius:0.9rem;">
                  <div class="form-group" style="margin-bottom:0.6rem;">
                    <label class="form-label" for="kpi-val-${i}">Angka / Judul KPI #${i + 1}</label>
                    <input id="kpi-val-${i}" type="text" class="form-control" value="${escapeHtml(s.value.id)}" />
                  </div>
                  <div class="form-group" style="margin-bottom:0;">
                    <label class="form-label" for="kpi-lbl-${i}">Keterangan KPI #${i + 1}</label>
                    <input id="kpi-lbl-${i}" type="text" class="form-control" value="${escapeHtml(s.label.id)}" />
                  </div>
                </div>`
                )
                .join("")}
            </div>

            <div style="margin-top:1.5rem;">
              <button type="submit" class="btn-crimson-pill">Simpan Profil &amp; Beranda ${ICONS.check}</button>
            </div>
          </form>
        </div>
      `;
    }

    // TAB 4: PUBLIKASI & BACKUP
    if (state.adminTab === "publish") {
      tabBody = `
        <div class="cms-card">
          <h2 style="margin:0 0 0.75rem;color:var(--crimson-800);">Simpan Permanen &amp; Publikasikan Perubahan</h2>
          <p style="color:var(--ink-muted);margin:0 0 1.5rem;">
            Setiap editan atau artikel yang Anda buat di Panel Admin ini <strong>langsung tampil secara real-time</strong> di browser Anda saat ini.
            Agar perubahan tersebut juga tampil untuk <strong>semua pengunjung di komputer/HP lain</strong> saat website di-hosting, klik tombol <strong>Download <code>content.js</code></strong> di bawah lalu timpa file <code>js/content.js</code> di folder website Anda.
          </p>

          <div style="display:flex;flex-wrap:wrap;gap:0.9rem;margin-bottom:2rem;">
            <button type="button" class="btn-crimson-pill" data-cms-action="export-content-js">
              ${ICONS.download} Download content.js Terbaru (Siap Upload ke Hosting)
            </button>
            <button type="button" class="btn-outline-pill" data-cms-action="export-json">
              ${ICONS.download} Backup Data (.json)
            </button>
            <label class="btn-outline-pill" style="cursor:pointer;">
              Restore Backup (.json)
              <input id="cms-import-json" type="file" accept="application/json" style="display:none;" />
            </label>
          </div>

          <div style="padding:1.25rem;background:var(--surface-soft);border:1px solid var(--border-light);border-radius:1rem;margin-bottom:1.5rem;">
            <strong style="display:block;color:var(--crimson-800);margin-bottom:0.35rem;">Ubah Kata Sandi Admin</strong>
            <p style="margin:0 0 0.9rem;font-size:0.86rem;color:var(--ink-muted);">
              Kata sandi disimpan dalam bentuk hash terenkripsi. Setelah mengganti kata sandi, unduh ulang <code>content.js</code> agar berlaku permanen.
            </p>
            <form id="cms-password-form" style="display:flex;flex-wrap:wrap;gap:0.65rem;align-items:center;">
              <input id="cms-new-pass" type="password" minlength="6" required class="form-control" style="max-width:260px;" placeholder="Sandi baru (min. 6 karakter)" />
              <input id="cms-confirm-pass" type="password" minlength="6" required class="form-control" style="max-width:260px;" placeholder="Ulangi sandi baru" />
              <button type="submit" class="btn-crimson-pill" style="padding:0.75rem 1.35rem;font-size:0.86rem;">Simpan Sandi Baru</button>
            </form>
          </div>

          <div style="padding:1.25rem;background:var(--crimson-50);border:1px solid var(--crimson-200);border-radius:1rem;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:1rem;">
            <div>
              <strong style="color:var(--crimson-800);">Kembalikan ke Data Awal Company Profile Canva</strong>
              <div style="font-size:0.86rem;color:var(--ink-muted);">Menghapus seluruh perubahan lokal di browser dan kembali ke data standar Canva.</div>
            </div>
            <button type="button" class="btn-outline-pill" style="border-color:#dc2626;color:#dc2626;" data-cms-action="reset-default">
              Reset Data Standar
            </button>
          </div>
        </div>
      `;
    }

    return `
      <section class="subpage-hero" style="padding-bottom:3.25rem;">
        <div class="container">
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:1rem;">
            <div>
              <span class="cms-badge-live">● Mode Editor Aktif — Perubahan Tersimpan Otomatis</span>
              <h1 class="section-title" style="margin:0.75rem 0 0.4rem;">Panel Admin CMS — PT Master Mulia Mandiri</h1>
              <p style="margin:0;color:rgba(255,241,242,0.9);">Kelola artikel, katalog Mamuri &amp; Trilova, serta profil perusahaan dengan mudah.</p>
            </div>
            <div style="display:flex;gap:0.65rem;flex-wrap:wrap;">
              <button type="button" class="btn-white-pill" data-nav="home">Lihat Website Live ${ICONS.arrowRight}</button>
              <button type="button" class="btn-outline-pill" style="border-color:rgba(255,255,255,0.5);color:#fff;" data-cms-action="lock-admin">Kunci Admin</button>
            </div>
          </div>
        </div>
      </section>

      <section class="cms-shell">
        <div class="container">
          <div class="filter-pill-row">
            <button type="button" class="filter-pill ${state.adminTab === "articles" ? "is-active" : ""}" data-cms-tab="articles">
              1. Upload &amp; Kelola Artikel (${DATA.news.length})
            </button>
            <button type="button" class="filter-pill ${state.adminTab === "products" ? "is-active" : ""}" data-cms-tab="products">
              2. Kelola Produk (${DATA.brands.length})
            </button>
            <button type="button" class="filter-pill ${state.adminTab === "profile" ? "is-active" : ""}" data-cms-tab="profile">
              3. Edit Profil &amp; Beranda
            </button>
            <button type="button" class="filter-pill ${state.adminTab === "publish" ? "is-active" : ""}" data-cms-tab="publish">
              4. Export &amp; Publikasi (content.js)
            </button>
          </div>
          ${tabBody}
        </div>
      </section>
    `;
  }

  // ==========================================================================
  // DOWNLOAD HELPER FOR EXPORTING UPDATED js/content.js OR JSON BACKUP
  // ==========================================================================
  function triggerDownload(filename, text, mimeType) {
    const blob = new Blob([text], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function exportContentJsFile() {
    const serialized = JSON.stringify(getData(), null, 2);
    const fileCode =
      "/**\n" +
      " * File konten resmi PT Master Mulia Mandiri (Diekspor dari Panel Admin CMS)\n" +
      " * Gantikan file js/content.js di folder website Anda dengan file ini agar permanen.\n" +
      " */\n" +
      "window.MMM_DEFAULT_CONTENT = " + serialized + ";\n\n" +
      "(function () {\n" +
      "  try {\n" +
      "    var saved = localStorage.getItem('mmm_cms_content_v5');\n" +
      "    window.MMM_CONTENT = saved ? JSON.parse(saved) : JSON.parse(JSON.stringify(window.MMM_DEFAULT_CONTENT));\n" +
      "  } catch (e) {\n" +
      "    window.MMM_CONTENT = JSON.parse(JSON.stringify(window.MMM_DEFAULT_CONTENT));\n" +
      "  }\n" +
      "})();\n";
    triggerDownload("content.js", fileCode, "application/javascript;charset=utf-8");
    showToast("File content.js berhasil diunduh! Timpa ke folder js/content.js untuk publikasi permanen.");
  }

  // ==========================================================================
  // SEARCH RESULTS RENDERER
  // ==========================================================================
  function renderSearchResultsInto(containerId, query) {
    const box = document.getElementById(containerId);
    if (!box) return;
    const trimmed = (query || "").trim();
    if (!trimmed) {
      box.innerHTML = "";
      return;
    }

    const matches = performSiteSearch(trimmed);
    const isId = state.lang === "id";

    if (!matches.length) {
      box.innerHTML = `
        <div class="search-results-box">
          <p style="margin:0;color:var(--ink-muted);font-size:0.93rem;">
            ${isId ? `Tidak ditemukan hasil untuk "<strong>${escapeHtml(trimmed)}</strong>". Coba: Mamuri, Trilova, Non-MSG, Halal, atau Kemitraan.` : `No results found for "<strong>${escapeHtml(trimmed)}</strong>". Try: Mamuri, Trilova, Non-MSG, Halal, or Partnership.`}
          </p>
        </div>`;
      return;
    }

    box.innerHTML = `
      <div class="search-results-box">
        <div style="font-size:0.8rem;font-weight:700;color:var(--crimson-600);margin-bottom:0.5rem;text-transform:uppercase;">
          ${matches.length} ${isId ? "hasil ditemukan" : "results found"}
        </div>
        ${matches
          .map(
            (m, idx) => `
          <button type="button" class="search-result-item" data-search-pick="${containerId}:${idx}">
            <div>
              <span style="display:inline-block;font-size:0.72rem;font-weight:700;background:var(--crimson-50);color:var(--crimson-700);padding:0.15rem 0.55rem;border-radius:999px;margin-right:0.55rem;">${escapeHtml(m.type)}</span>
              <strong style="font-size:0.94rem;color:var(--ink-dark);">${escapeHtml(m.title)}</strong>
            </div>
            <span style="color:var(--crimson-600);">${ICONS.arrowRight}</span>
          </button>`
          )
          .join("")}
      </div>
    `;

    matches.forEach(function (m, idx) {
      const btn = box.querySelector(`[data-search-pick="${containerId}:${idx}"]`);
      if (btn) {
        btn.addEventListener("click", function () {
          state.headerSearchOpen = false;
          m.action();
        });
      }
    });
  }

  // ==========================================================================
  // MODALS (ARTICLES, BRANDS, JOB APPLICATION)
  // ==========================================================================
  function openModal(html) {
    const backdrop = document.getElementById("modal-backdrop");
    const panel = document.getElementById("modal-panel");
    panel.innerHTML = `
      <button type="button" class="modal-close-btn" data-action="close-modal" aria-label="Tutup">${ICONS.close}</button>
      ${html}
    `;
    backdrop.classList.add("is-open");
    backdrop.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    const backdrop = document.getElementById("modal-backdrop");
    backdrop.classList.remove("is-open");
    backdrop.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  function openNewsModal(articleId) {
    const a = getData().news.find((x) => x.id === articleId);
    if (!a) return;
    openModal(`
      <img src="${a.image}" alt="${escapeHtml(t(a.title))}" style="width:100%;max-height:330px;object-fit:cover;" />
      <div style="padding:2rem 2.25rem 2.5rem;">
        <div style="display:flex;gap:0.85rem;align-items:center;font-size:0.82rem;font-weight:700;color:var(--crimson-600);margin-bottom:0.75rem;flex-wrap:wrap;">
          <span style="background:var(--crimson-50);padding:0.25rem 0.75rem;border-radius:999px;">${escapeHtml(t(a.category))}</span>
          <span style="color:var(--ink-muted);">${escapeHtml(t(a.date))} • ${escapeHtml(t(a.readTime))}</span>
        </div>
        <h2 style="margin:0 0 1.25rem;font-size:1.6rem;line-height:1.28;color:var(--ink-dark);">${escapeHtml(t(a.title))}</h2>
        ${a.body.map((p) => `<p style="margin:0 0 1rem;color:var(--ink-muted);line-height:1.72;">${escapeHtml(t(p))}</p>`).join("")}
      </div>
    `);
  }

  function openBrandModal(brandId) {
    const DATA = getData();
    const b = DATA.brands.find((x) => x.id === brandId);
    if (!b) return;
    const isId = state.lang === "id";
    const isMamuri = b.category === "mamuri" || b.brandGroup === "mamuri";
    const waMamuriNum = DATA.company.whatsappMamuri || "+62 822-2777-6521";
    const waMamuriIntl = DATA.company.whatsappMamuriIntl || "6282227776521";
    const waKemitraanNum = DATA.company.whatsappKemitraanTrilova || "+62 877-2751-3335";
    const waKemitraanIntl = DATA.company.whatsappKemitraanTrilovaIntl || "6287727513335";

    const waOrderUrl = isMamuri
      ? `https://wa.me/${waMamuriIntl}?text=${encodeURIComponent("Halo Mamuri, saya ingin membeli produk: " + b.name)}`
      : `https://wa.me/${DATA.company.whatsappIntl}?text=${encodeURIComponent("Halo Trilova, saya ingin memesan produk: " + b.name)}`;

    const fallbackVariantsByBrand = {
      "trilova-silky-pudding": [
        { label: "Silky Pudding Vanila", image: "images/trilova-silky-pudding-vanila.jpg" },
        { label: "Silky Pudding Strawberry", image: "images/trilova-silky-pudding-strawberry.jpg" },
        { label: "Silky Pudding Chocolate", image: "images/trilova-silky-pudding-chocolate.jpg" }
      ],
      "trilova-oatmeal": [
        { label: "Oatmeal Milky", image: "images/trilova-oatmeal-milky.jpg" },
        { label: "Oatmeal Strawberry", image: "images/trilova-oatmeal-strawberry.jpg" },
        { label: "Oatmeal Chocolate", image: "images/trilova-oatmeal-chocolate.jpg" }
      ],
      "trilova-fat-oil": [
        { label: "Bahan Pilihan & Manfaat", image: "images/trilova-fat-oil-detail.jpg" }
      ],
      "trilova-kaldu-sehat": [
        { label: "Value Product", image: "images/trilova-kaldu-value.jpg" },
        { label: "Keunggulan Kaldu", image: "images/trilova-kaldu-keunggulan.jpg" }
      ],
      "trilova-smart-rice": [
        { label: "Chicken Mix Vegetable", image: "images/trilova-smart-rice-chicken.jpg" },
        { label: "Beef Mix Vegetable", image: "images/trilova-smart-rice-beef.jpg" },
        { label: "Salmon Mix Vegetable", image: "images/trilova-smart-rice-salmon.jpg" },
        { label: "Liwet Teri Mix Vegetable", image: "images/trilova-smart-rice-liwet.jpg" }
      ]
    };

    const rawVariants =
      Array.isArray(b.variants) && b.variants.length > 0
        ? b.variants
        : fallbackVariantsByBrand[b.id] || [];

    const slides = rawVariants.length
      ? [{ label: isId ? "Produk Utama" : "Main Product", image: b.image }].concat(rawVariants)
      : [];

    const accentColor = isMamuri ? "var(--crimson-600)" : "#0284c7";
    const taglineColor = isMamuri ? "var(--crimson-800)" : "#1e4b72";

    openModal(`
      ${
        slides.length
          ? `<div class="modal-variant-gallery">
              <div class="modal-variant-stage">
                <img id="modal-brand-main-img" src="${slides[0].image}" alt="${escapeHtml(b.name)}" />
              </div>
              <p id="modal-brand-img-caption" class="modal-variant-caption">${escapeHtml(slides[0].label)}</p>
              <div class="modal-variant-strip" role="tablist" aria-label="${isId ? "Pilihan Varian Produk" : "Product Variants"}">
                ${slides
                  .map(
                    (sl, i) => `
                  <button
                    type="button"
                    class="modal-variant-chip ${i === 0 ? "is-active" : ""}"
                    data-variant-src="${escapeHtml(sl.image)}"
                    data-variant-label="${escapeHtml(sl.label)}"
                  >
                    <img src="${escapeHtml(sl.image)}" alt="${escapeHtml(sl.label)}" />
                    <span>${escapeHtml(sl.label)}</span>
                  </button>`
                  )
                  .join("")}
              </div>
            </div>`
          : `<div style="background:#faf9f5;padding:1.25rem;display:flex;align-items:center;justify-content:center;border-bottom:1px solid var(--border-light);">
              <div style="width:100%;max-width:420px;aspect-ratio:1/1;display:flex;align-items:center;justify-content:center;background:#ffffff;border-radius:1.15rem;overflow:hidden;">
                <img src="${b.image}" alt="${escapeHtml(b.name)}" style="width:100%;height:100%;object-fit:contain;" />
              </div>
            </div>`
      }
      <div style="padding:2rem 2.25rem 2.5rem;">
        <span style="font-size:0.8rem;font-weight:700;color:${accentColor};text-transform:uppercase;letter-spacing:0.08em;">${escapeHtml(t(b.categoryLabel))} • ${escapeHtml(t(b.badge))}</span>
        <h2 style="margin:0.35rem 0 0.5rem;font-size:1.75rem;color:var(--ink-dark);">${escapeHtml(b.name)}</h2>
        <p style="font-weight:700;color:${taglineColor};margin:0 0 1rem;">${escapeHtml(t(b.tagline))}</p>
        <p style="color:var(--ink-muted);margin:0 0 1.5rem;">${escapeHtml(t(b.description))}</p>
        <h3 style="font-size:1rem;margin:0 0 0.75rem;">${isId ? "Keunggulan & Spesifikasi:" : "Key Highlights & Specs:"}</h3>
        <ul style="list-style:none;padding:0;margin:0 ${isMamuri ? "0 1.75rem" : "0 0"};display:flex;flex-direction:column;gap:0.65rem;">
          ${b.highlights
            .map(
              (hl) => `
            <li style="display:flex;gap:0.65rem;align-items:center;color:var(--ink-dark);font-size:0.94rem;">
              <span style="color:${accentColor};">${ICONS.check}</span>
              <span>${escapeHtml(t(hl))}</span>
            </li>`
            )
            .join("")}
        </ul>
        ${
          isMamuri
            ? `<div style="display:flex;flex-wrap:wrap;gap:0.75rem;">
                <a href="${waOrderUrl}" target="_blank" rel="noopener noreferrer" class="btn-whatsapp-pill">
                  ${ICONS.phone} ${isId ? `Beli Mamuri (${waMamuriNum})` : `Buy Mamuri (${waMamuriNum})`}
                </a>
                <button type="button" class="btn-outline-pill" data-action="brand-inquire">
                  ${isId ? "Hubungi Kami" : "Contact Us"}
                </button>
              </div>`
            : ""
        }
      </div>
    `);

    const panel = document.getElementById("modal-panel");
    if (panel && slides.length) {
      panel.querySelectorAll("[data-variant-src]").forEach(function (chip) {
        chip.addEventListener("click", function () {
          const mainImg = document.getElementById("modal-brand-main-img");
          const caption = document.getElementById("modal-brand-img-caption");
          if (mainImg) {
            mainImg.src = chip.getAttribute("data-variant-src");
            mainImg.alt = b.name + " — " + chip.getAttribute("data-variant-label");
          }
          if (caption) {
            caption.textContent = chip.getAttribute("data-variant-label");
          }
          panel.querySelectorAll("[data-variant-src]").forEach(function (c) {
            c.classList.remove("is-active");
          });
          chip.classList.add("is-active");
        });
      });
    }
  }

  function openJobModal(jobId) {
    const j = getData().jobs.find((x) => x.id === jobId);
    if (!j) return;
    const isId = state.lang === "id";
    openModal(`
      <div style="padding:2.25rem;">
        <span style="background:var(--crimson-50);color:var(--crimson-700);font-size:0.78rem;font-weight:700;padding:0.25rem 0.75rem;border-radius:999px;">
          ${escapeHtml(t(j.dept))} • ${escapeHtml(j.location)}
        </span>
        <h2 style="margin:0.75rem 0 0.5rem;font-size:1.55rem;">${escapeHtml(t(j.title))}</h2>
        <p style="margin:0 0 1.5rem;color:var(--ink-muted);">${escapeHtml(t(j.summary))}</p>
        <form id="job-apply-form">
          <div class="form-group">
            <label class="form-label" for="j-name">${isId ? "Nama Lengkap" : "Full Name"} *</label>
            <input id="j-name" type="text" required class="form-control" />
          </div>
          <div class="form-group">
            <label class="form-label" for="j-wa">WhatsApp *</label>
            <input id="j-wa" type="tel" required class="form-control" placeholder="08xx xxxx xxxx" />
          </div>
          <div class="form-group">
            <label class="form-label" for="j-link">${isId ? "Tautan CV / LinkedIn / Portofolio" : "CV / LinkedIn Link"} *</label>
            <input id="j-link" type="url" required class="form-control" placeholder="https://..." />
          </div>
          <button type="submit" class="btn-crimson-pill" style="width:100%;">
            ${isId ? "Kirim Lamaran" : "Submit Application"} ${ICONS.arrowRight}
          </button>
        </form>
      </div>
    `);

    const form = document.getElementById("job-apply-form");
    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        closeModal();
        showToast(isId ? `Lamaran untuk "${t(j.title)}" berhasil dikirim!` : `Application for "${t(j.title)}" submitted!`);
      });
    }
  }

  // ==========================================================================
  // BIND PAGE-SPECIFIC FORMS (HOME SEARCH, CONTACT, ADMIN CMS)
  // ==========================================================================
  function bindDynamicPageEvents() {
    const DATA = getData();

    const homeSearchForm = document.getElementById("home-search-form");
    const homeSearchInput = document.getElementById("home-search-input");
    if (homeSearchForm && homeSearchInput) {
      const runHomeSearch = function () {
        state.siteSearchQuery = homeSearchInput.value;
        renderSearchResultsInto("home-search-results", homeSearchInput.value);
      };
      homeSearchForm.addEventListener("submit", function (e) { e.preventDefault(); runHomeSearch(); });
      homeSearchInput.addEventListener("input", runHomeSearch);
      if (state.siteSearchQuery) renderSearchResultsInto("home-search-results", state.siteSearchQuery);
    }

    const newsFilterInput = document.getElementById("news-filter-input");
    if (newsFilterInput) {
      newsFilterInput.addEventListener("input", function (e) {
        state.newsQuery = e.target.value;
        renderMain();
        const fresh = document.getElementById("news-filter-input");
        if (fresh) {
          fresh.focus();
          fresh.setSelectionRange(fresh.value.length, fresh.value.length);
        }
      });
    }

    const contactForm = document.getElementById("contact-form");
    if (contactForm) {
      contactForm.addEventListener("submit", function (e) {
        e.preventDefault();
        state.contactSubmitted = true;
        renderMain();
        showToast(state.lang === "id" ? "Pesan dicatat! Silakan lanjut via WhatsApp untuk respons cepat." : "Message recorded!");
      });
    }

    // ADMIN PASSWORD LOGIN (Salted hash — tidak menampilkan petunjuk sandi)
    const pinForm = document.getElementById("admin-pin-form");
    if (pinForm) {
      pinForm.addEventListener("submit", function (e) {
        e.preventDefault();
        const entered = document.getElementById("admin-pin-input").value.trim();
        if (hashSecret(entered) === getActivePassHash()) {
          state.adminUnlocked = true;
          sessionStorage.setItem("mmm_admin_unlocked", "1");
          renderMain();
          showToast("Selamat datang di Panel Admin PT Master Mulia Mandiri!");
        } else {
          showToast("Kata sandi tidak valid.");
        }
      });
    }

    // ADMIN CHANGE PASSWORD FORM
    const passForm = document.getElementById("cms-password-form");
    if (passForm) {
      passForm.addEventListener("submit", function (e) {
        e.preventDefault();
        const p1 = document.getElementById("cms-new-pass").value.trim();
        const p2 = document.getElementById("cms-confirm-pass").value.trim();
        if (p1.length < 6) {
          showToast("Kata sandi minimal 6 karakter.");
          return;
        }
        if (p1 !== p2) {
          showToast("Konfirmasi kata sandi tidak cocok.");
          return;
        }
        if (!DATA.adminSecurity) DATA.adminSecurity = {};
        DATA.adminSecurity.passHash = hashSecret(p1);
        saveCmsData();
        passForm.reset();
        showToast("Kata sandi admin berhasil diperbarui! Jangan lupa Download content.js.");
      });
    }

    // ADMIN ARTICLE IMAGE UPLOAD
    const artFile = document.getElementById("art-img-file");
    if (artFile) {
      artFile.addEventListener("change", function (e) {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        compressImageFile(file, function (dataUrl) {
          state.uploadedArticleImg = dataUrl;
          renderMain();
          showToast("Foto artikel siap digunakan!");
        });
      });
    }

    // ADMIN ARTICLE SAVE FORM
    const artForm = document.getElementById("cms-article-form");
    if (artForm) {
      artForm.addEventListener("submit", function (e) {
        e.preventDefault();
        const titleId = document.getElementById("art-title-id").value.trim();
        const titleEn = document.getElementById("art-title-en").value.trim() || titleId;
        const cat = document.getElementById("art-cat").value.trim() || "Berita";
        const date = document.getElementById("art-date").value.trim() || "2026";
        const readTime = document.getElementById("art-read").value.trim() || "3 menit baca";
        const excerpt = document.getElementById("art-excerpt").value.trim();
        const bodyRaw = document.getElementById("art-body").value.trim();
        const paragraphs = bodyRaw
          .split(/\n+/)
          .map((p) => p.trim())
          .filter(Boolean)
          .map((p) => ({ id: p, en: p }));

        if (state.editingArticleId) {
          const idx = DATA.news.findIndex((x) => x.id === state.editingArticleId);
          if (idx > -1) {
            DATA.news[idx] = {
              id: state.editingArticleId,
              title: { id: titleId, en: titleEn },
              category: { id: cat, en: cat },
              date: { id: date, en: date },
              readTime: { id: readTime, en: readTime },
              excerpt: { id: excerpt, en: excerpt },
              body: paragraphs.length ? paragraphs : [{ id: excerpt, en: excerpt }],
              image: state.uploadedArticleImg || DATA.news[idx].image
            };
          }
          state.editingArticleId = null;
          state.uploadedArticleImg = "";
          saveCmsData();
          renderMain();
          showToast("Perubahan artikel berhasil disimpan!");
        } else {
          const newArticle = {
            id: "artikel-" + Date.now(),
            title: { id: titleId, en: titleEn },
            category: { id: cat, en: cat },
            date: { id: date, en: date },
            readTime: { id: readTime, en: readTime },
            excerpt: { id: excerpt, en: excerpt },
            body: paragraphs.length ? paragraphs : [{ id: excerpt, en: excerpt }],
            image: state.uploadedArticleImg || DATA.images.corporate
          };
          DATA.news.unshift(newArticle);
          state.uploadedArticleImg = "";
          saveCmsData();
          renderMain();
          showToast("Artikel baru berhasil diterbitkan ke Beranda & Ruang Berita!");
        }
      });
    }

    // ADMIN PRODUCT IMAGE UPLOAD
    const prodFile = document.getElementById("prod-img-file");
    if (prodFile) {
      prodFile.addEventListener("change", function (e) {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        compressImageFile(file, function (dataUrl) {
          state.uploadedProductImg = dataUrl;
          renderMain();
          showToast("Foto produk siap digunakan!");
        });
      });
    }

    // ADMIN PRODUCT SAVE FORM
    const prodForm = document.getElementById("cms-product-form");
    if (prodForm) {
      prodForm.addEventListener("submit", function (e) {
        e.preventDefault();
        const name = document.getElementById("prod-name").value.trim();
        const cat = document.getElementById("prod-cat").value;
        const badge = document.getElementById("prod-badge").value.trim();
        const tagline = document.getElementById("prod-tagline").value.trim();
        const desc = document.getElementById("prod-desc").value.trim();
        const hlRaw = document.getElementById("prod-highlights").value.trim();
        const highlights = hlRaw
          .split(/\n+/)
          .map((x) => x.trim())
          .filter(Boolean)
          .map((x) => ({ id: x, en: x }));
        const catLabel =
          cat === "mamuri"
            ? { id: "Mamuri • Bumbu Serbaguna", en: "Mamuri • Culinary Seasoning" }
            : { id: "Trilova • Nutrisi Anak & MPASI", en: "Trilova • Child Nutrition & MPASI" };

        if (state.editingProductId) {
          const idx = DATA.brands.findIndex((x) => x.id === state.editingProductId);
          if (idx > -1) {
            DATA.brands[idx] = {
              id: state.editingProductId,
              brandGroup: cat,
              name: name,
              category: cat,
              categoryLabel: catLabel,
              badge: { id: badge, en: badge },
              tagline: { id: tagline, en: tagline },
              description: { id: desc, en: desc },
              highlights: highlights.length ? highlights : [{ id: badge, en: badge }],
              image: state.uploadedProductImg || DATA.brands[idx].image
            };
          }
          state.editingProductId = null;
          state.uploadedProductImg = "";
          saveCmsData();
          renderMain();
          showToast("Perubahan produk berhasil disimpan!");
        } else {
          DATA.brands.push({
            id: "prod-" + Date.now(),
            brandGroup: cat,
            name: name,
            category: cat,
            categoryLabel: catLabel,
            badge: { id: badge, en: badge },
            tagline: { id: tagline, en: tagline },
            description: { id: desc, en: desc },
            highlights: highlights.length ? highlights : [{ id: badge, en: badge }],
            image: state.uploadedProductImg || (cat === "mamuri" ? DATA.images.brandShowcase : DATA.images.productStrip)
          });
          state.uploadedProductImg = "";
          saveCmsData();
          renderMain();
          showToast("Produk baru berhasil ditambahkan ke Katalog!");
        }
      });
    }

    // ADMIN PROFILE FORM
    const profForm = document.getElementById("cms-profile-form");
    if (profForm) {
      profForm.addEventListener("submit", function (e) {
        e.preventDefault();
        DATA.company.name = document.getElementById("prof-name").value.trim() || DATA.company.name;
        DATA.company.whatsapp = document.getElementById("prof-wa").value.trim() || DATA.company.whatsapp;
        const cleanDigits = DATA.company.whatsapp.replace(/\D/g, "");
        if (cleanDigits) {
          DATA.company.whatsappIntl = cleanDigits.startsWith("0") ? "62" + cleanDigits.slice(1) : cleanDigits;
        }
        const waTriEl = document.getElementById("prof-wa-trilova");
        if (waTriEl && waTriEl.value.trim()) {
          DATA.company.whatsappKemitraanTrilova = waTriEl.value.trim();
          const dTri = DATA.company.whatsappKemitraanTrilova.replace(/\D/g, "");
          if (dTri) DATA.company.whatsappKemitraanTrilovaIntl = dTri.startsWith("0") ? "62" + dTri.slice(1) : dTri;
        }
        const waMamEl = document.getElementById("prof-wa-mamuri");
        if (waMamEl && waMamEl.value.trim()) {
          DATA.company.whatsappMamuri = waMamEl.value.trim();
          const dMam = DATA.company.whatsappMamuri.replace(/\D/g, "");
          if (dMam) DATA.company.whatsappMamuriIntl = dMam.startsWith("0") ? "62" + dMam.slice(1) : dMam;
        }
        const addr = document.getElementById("prof-addr").value.trim();
        DATA.company.address.id = addr;
        DATA.company.address.en = addr;
        DATA.ui.home.welcomeTitle.id = document.getElementById("prof-hero-title").value.trim();
        DATA.ui.home.welcomeLead.id = document.getElementById("prof-hero-lead").value.trim();
        DATA.company.vision.id = document.getElementById("prof-vision").value.trim();

        DATA.heroStats.forEach(function (s, i) {
          const vEl = document.getElementById("kpi-val-" + i);
          const lEl = document.getElementById("kpi-lbl-" + i);
          if (vEl) s.value.id = vEl.value.trim();
          if (lEl) s.label.id = lEl.value.trim();
        });

        saveCmsData();
        renderAll();
        showToast("Profil perusahaan, KPI & kontak berhasil diperbarui!");
      });
    }

    // ADMIN JSON IMPORT
    const importJsonEl = document.getElementById("cms-import-json");
    if (importJsonEl) {
      importJsonEl.addEventListener("change", function (e) {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function (ev) {
          try {
            const parsed = JSON.parse(ev.target.result);
            if (!parsed.company || !parsed.news || !parsed.brands) {
              throw new Error("Format tidak valid");
            }
            window.MMM_CONTENT = parsed;
            saveCmsData();
            renderAll();
            showToast("Backup JSON berhasil dipulihkan!");
          } catch (err) {
            showToast("Gagal membaca file backup JSON.");
          }
        };
        reader.readAsText(file);
      });
    }
  }

  // ==========================================================================
  // MAIN RENDER & ROUTER
  // ==========================================================================
  function renderMain() {
    const main = document.getElementById("main-content");
    let html = "";
    switch (state.route) {
      case "company":
        html = renderCompanyPage();
        break;
      case "brands":
        html = renderBrandsPage();
        break;
      case "sustainability":
        html = renderPartnershipPage();
        break;
      case "news":
        html = renderNewsPage();
        break;
      case "careers":
      case "toko":
        html = renderCareersPage();
        break;
      case "contact":
        html = renderContactPage();
        break;
      case "kelola-mmm":
        html = renderAdminPage();
        break;
      default:
        html = renderHomePage();
        break;
    }
    main.innerHTML = html;
    bindDynamicPageEvents();
    initInteractiveEffects();
  }

  // ==========================================================================
  // 21ST.DEV INTERACTIVE EFFECTS ENGINE
  // (Pointer Spotlight Glow, Staggered Scroll Reveal, KPI Count-Up & 3D Tilt)
  // ==========================================================================
  let revealObserver = null;
  let kpiObserver = null;
  let autoCarouselRaf = null;

  function initAutoCarousels() {
    if (autoCarouselRaf) {
      cancelAnimationFrame(autoCarouselRaf);
      autoCarouselRaf = null;
    }
    const tracks = Array.from(document.querySelectorAll("[data-auto-carousel]"));
    if (!tracks.length) return;

    const states = tracks.map(function (el) {
      const speed = parseFloat(el.getAttribute("data-auto-carousel")) || 0.65;
      const st = { el: el, speed: speed, paused: false, resumeAt: 0, acc: el.scrollLeft };
      el.addEventListener("mouseenter", function () { st.paused = true; });
      el.addEventListener("mouseleave", function () { st.paused = false; st.acc = el.scrollLeft; });
      el.addEventListener("pointerdown", function () { st.paused = true; });
      el.addEventListener("pointerup", function () {
        st.paused = false;
        st.resumeAt = performance.now() + 1800;
        st.acc = el.scrollLeft;
      });
      el._carouselState = st;
      return st;
    });

    const step = function (now) {
      for (let i = 0; i < states.length; i++) {
        const st = states[i];
        const el = st.el;
        if (!document.body.contains(el)) continue;
        if (st.paused || now < st.resumeAt) continue;
        const half = el.scrollWidth / 2;
        if (half <= 0) continue;
        st.acc += st.speed;
        if (st.acc >= half) st.acc -= half;
        el.scrollLeft = st.acc;
      }
      autoCarouselRaf = requestAnimationFrame(step);
    };
    autoCarouselRaf = requestAnimationFrame(step);
  }

  function initInteractiveEffects() {
    initAutoCarousels();
    const prefersReduced =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // 1. 21st.dev Pointer-Tracking Spotlight Glow on Cards
    const spotSelector =
      ".kpi-card, .news-card, .pillar-card, .trilova-reason-card, .trilova-menu-card, .footer-main-card";
    document.querySelectorAll(spotSelector).forEach(function (card) {
      if (card.dataset.spotBound) return;
      card.dataset.spotBound = "1";
      card.addEventListener("pointermove", function (ev) {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--spot-x", (ev.clientX - rect.left).toFixed(1) + "px");
        card.style.setProperty("--spot-y", (ev.clientY - rect.top).toFixed(1) + "px");
        card.style.setProperty("--spot-opacity", "1");
      });
      card.addEventListener("pointerleave", function () {
        card.style.setProperty("--spot-opacity", "0");
      });
    });

    // 2. Subtle 3D Tilt on Featured Visual Frames
    if (!prefersReduced) {
      document.querySelectorAll(".showcase-photo-frame, .trilova-hero-visual").forEach(function (frame) {
        if (frame.dataset.tiltBound) return;
        frame.dataset.tiltBound = "1";
        frame.classList.add("tilt-frame");
        frame.addEventListener("pointermove", function (ev) {
          const r = frame.getBoundingClientRect();
          const px = (ev.clientX - r.left) / r.width - 0.5;
          const py = (ev.clientY - r.top) / r.height - 0.5;
          frame.style.transform = `perspective(950px) rotateX(${(-py * 5.5).toFixed(2)}deg) rotateY(${(px * 5.5).toFixed(2)}deg) scale(1.012)`;
        });
        frame.addEventListener("pointerleave", function () {
          frame.style.transform = "";
        });
      });
    }

    // 3. Staggered Scroll-Reveal Entrance
    const revealTargets = document.querySelectorAll(
      ".kpi-card, .news-card, .pillar-card, .trilova-reason-card, .trilova-menu-card, .editorial-card, .innovation-showcase-card"
    );
    if (revealObserver) revealObserver.disconnect();

    if (prefersReduced || typeof IntersectionObserver === "undefined") {
      revealTargets.forEach(function (el) { el.classList.add("is-revealed"); });
    } else {
      revealTargets.forEach(function (el, idx) {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.92) {
          el.classList.add("is-revealed");
        } else {
          el.classList.add("reveal-item");
          el.style.setProperty("--reveal-delay", ((idx % 5) * 65) + "ms");
        }
      });

      revealObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-revealed");
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.1, rootMargin: "0px 0px -30px 0px" }
      );

      revealTargets.forEach(function (el) {
        if (el.classList.contains("reveal-item") && !el.classList.contains("is-revealed")) {
          revealObserver.observe(el);
        }
      });
    }

    // 4. Smooth KPI Count-Up Animation
    if (!prefersReduced && typeof IntersectionObserver !== "undefined") {
      if (kpiObserver) kpiObserver.disconnect();
      const kpiEls = document.querySelectorAll(".kpi-value");
      kpiObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            const el = entry.target;
            if (el.dataset.counted) return;
            el.dataset.counted = "1";
            const original = el.textContent.trim();
            const match = original.match(/^(\d+)(.*)$/);
            if (match) {
              const targetNum = parseInt(match[1], 10);
              const suffix = match[2];
              const duration = 900;
              const start = performance.now();
              const tick = function (now) {
                const p = Math.min(1, (now - start) / duration);
                const eased = 1 - Math.pow(1 - p, 3);
                const current = Math.max(1, Math.round(targetNum * eased));
                el.textContent = (p >= 1 ? targetNum : current) + suffix;
                if (p < 1) requestAnimationFrame(tick);
              };
              requestAnimationFrame(tick);
            }
            kpiObserver.unobserve(el);
          });
        },
        { threshold: 0.35 }
      );
      kpiEls.forEach(function (el) { kpiObserver.observe(el); });
    }
  }

  function renderAll() {
    document.documentElement.lang = state.lang;
    renderHeader();
    renderMain();
    renderFooter();
  }

  function navigate(route, skipHash) {
    const valid = ["home", "company", "brands", "sustainability", "news", "toko", "careers", "contact", "kelola-mmm"];
    const target = valid.includes(route) ? route : "home";
    state.route = target;
    state.drawerOpen = false;
    setDrawerOpen(false);
    if (!skipHash && window.location.hash !== "#" + target) {
      window.location.hash = target;
    }
    renderAll();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function updateScrollHeaderState() {
    const header = document.getElementById("site-header");
    const backTop = document.getElementById("back-to-top");
    const progress = document.getElementById("scroll-progress-bar");
    const scrolled = window.scrollY > 90;
    const solid = scrolled || state.route !== "home" || state.headerSearchOpen;
    header.classList.toggle("is-scrolled", scrolled);
    header.classList.toggle("is-solid", solid);
    backTop.classList.toggle("is-visible", window.scrollY > 360);
    if (progress) {
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docH > 0 ? Math.min(100, Math.max(0, (window.scrollY / docH) * 100)) : 0;
      progress.style.width = pct.toFixed(1) + "%";
    }
  }

  // ==========================================================================
  // GLOBAL EVENT DELEGATION
  // ==========================================================================
  document.addEventListener("click", function (e) {
    const prevBtn = e.target.closest("[data-carousel-prev]");
    if (prevBtn) {
      const track = document.getElementById(prevBtn.getAttribute("data-carousel-prev"));
      if (track) {
        const step = Math.max(240, Math.round(track.clientWidth * 0.72));
        const half = track.scrollWidth / 2;
        if (track.scrollLeft - step < 0 && half > 0) {
          track.scrollLeft += half;
        }
        track.scrollBy({ left: -step, behavior: "smooth" });
        if (track._carouselState) {
          track._carouselState.resumeAt = performance.now() + 2000;
          setTimeout(function () {
            if (track._carouselState) track._carouselState.acc = track.scrollLeft;
          }, 450);
        }
      }
      return;
    }

    const nextBtn = e.target.closest("[data-carousel-next]");
    if (nextBtn) {
      const track = document.getElementById(nextBtn.getAttribute("data-carousel-next"));
      if (track) {
        const step = Math.max(240, Math.round(track.clientWidth * 0.72));
        const half = track.scrollWidth / 2;
        if (track.scrollLeft + step >= half && half > 0) {
          track.scrollLeft -= half;
        }
        track.scrollBy({ left: step, behavior: "smooth" });
        if (track._carouselState) {
          track._carouselState.resumeAt = performance.now() + 2000;
          setTimeout(function () {
            if (track._carouselState) track._carouselState.acc = track.scrollLeft;
          }, 450);
        }
      }
      return;
    }
    const brandJump = e.target.closest("[data-brand-jump]");
    if (brandJump) {
      state.brandCategory = brandJump.getAttribute("data-brand-jump");
      navigate("brands");
      return;
    }

    const navBtn = e.target.closest("[data-nav]");
    if (navBtn) {
      navigate(navBtn.getAttribute("data-nav"));
      return;
    }

    const actionEl = e.target.closest("[data-action]");
    if (actionEl) {
      const act = actionEl.getAttribute("data-action");
      if (act === "toggle-lang") {
        state.lang = state.lang === "id" ? "en" : "id";
        renderAll();
        showToast(state.lang === "id" ? "Bahasa diubah ke Bahasa Indonesia" : "Language switched to English");
      } else if (act === "toggle-header-search") {
        state.headerSearchOpen = !state.headerSearchOpen;
        renderHeader();
        if (state.headerSearchOpen) {
          const inp = document.getElementById("header-search-input");
          if (inp) inp.focus();
        }
      } else if (act === "open-drawer") {
        setDrawerOpen(true);
      } else if (act === "close-drawer") {
        setDrawerOpen(false);
      } else if (act === "toggle-hero-motion") {
        state.heroPaused = !state.heroPaused;
        renderMain();
      } else if (act === "toggle-marquee") {
        state.marqueePaused = !state.marqueePaused;
        renderMain();
      } else if (act === "close-modal") {
        closeModal();
      } else if (act === "brand-inquire") {
        closeModal();
        state.contactTab = "partnership";
        navigate("contact");
      } else if (act === "reset-contact") {
        state.contactSubmitted = false;
        renderMain();
      } else if (act === "copy-link") {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(window.location.href).catch(function () {});
        }
        showToast(state.lang === "id" ? "Tautan halaman disalin!" : "Page link copied!");
      } else if (act === "share-social" || act === "social-toast") {
        const plat = actionEl.getAttribute("data-platform");
        showToast(`${plat} — PT Master Mulia Mandiri`);
      }
      return;
    }

    // CMS Controls
    const cmsTab = e.target.closest("[data-cms-tab]");
    if (cmsTab) {
      state.adminTab = cmsTab.getAttribute("data-cms-tab");
      renderMain();
      return;
    }

    const cmsAct = e.target.closest("[data-cms-action]");
    if (cmsAct) {
      const a = cmsAct.getAttribute("data-cms-action");
      if (a === "cancel-article-edit") {
        state.editingArticleId = null;
        state.uploadedArticleImg = "";
        renderMain();
      } else if (a === "cancel-product-edit") {
        state.editingProductId = null;
        state.uploadedProductImg = "";
        renderMain();
      } else if (a === "export-content-js") {
        exportContentJsFile();
      } else if (a === "export-json") {
        triggerDownload("backup-master-mulia-mandiri.json", JSON.stringify(getData(), null, 2), "application/json");
        showToast("Backup JSON berhasil diunduh!");
      } else if (a === "reset-default") {
        localStorage.removeItem("mmm_cms_content_v5");
        window.MMM_CONTENT = JSON.parse(JSON.stringify(window.MMM_DEFAULT_CONTENT));
        window.MMM_HAS_LOCAL_EDITS = false;
        state.editingArticleId = null;
        state.editingProductId = null;
        renderAll();
        showToast("Data berhasil dikembalikan ke versi asli Company Profile Canva.");
      } else if (a === "lock-admin") {
        state.adminUnlocked = false;
        sessionStorage.removeItem("mmm_admin_unlocked");
        renderMain();
      }
      return;
    }

    const editArt = e.target.closest("[data-cms-edit-article]");
    if (editArt) {
      state.editingArticleId = editArt.getAttribute("data-cms-edit-article");
      state.uploadedArticleImg = "";
      renderMain();
      window.scrollTo({ top: 180, behavior: "smooth" });
      return;
    }

    const delArt = e.target.closest("[data-cms-del-article]");
    if (delArt) {
      const id = delArt.getAttribute("data-cms-del-article");
      const DATA = getData();
      DATA.news = DATA.news.filter((n) => n.id !== id);
      saveCmsData();
      renderMain();
      showToast("Artikel dihapus.");
      return;
    }

    const editProd = e.target.closest("[data-cms-edit-product]");
    if (editProd) {
      state.editingProductId = editProd.getAttribute("data-cms-edit-product");
      state.uploadedProductImg = "";
      renderMain();
      window.scrollTo({ top: 180, behavior: "smooth" });
      return;
    }

    const delProd = e.target.closest("[data-cms-del-product]");
    if (delProd) {
      const id = delProd.getAttribute("data-cms-del-product");
      const DATA = getData();
      DATA.brands = DATA.brands.filter((b) => b.id !== id);
      saveCmsData();
      renderMain();
      showToast("Produk dihapus dari katalog.");
      return;
    }

    const innovBtn = e.target.closest("[data-innovation-tab]");
    if (innovBtn) {
      state.activeInnovation = innovBtn.getAttribute("data-innovation-tab");
      renderMain();
      return;
    }

    const brandCatBtn = e.target.closest("[data-brand-cat]");
    if (brandCatBtn) {
      state.brandCategory = brandCatBtn.getAttribute("data-brand-cat");
      renderMain();
      return;
    }

    const newsCatBtn = e.target.closest("[data-news-cat]");
    if (newsCatBtn) {
      state.newsCategory = newsCatBtn.getAttribute("data-news-cat");
      renderMain();
      return;
    }

    const contactTabBtn = e.target.closest("[data-contact-tab]");
    if (contactTabBtn) {
      state.contactTab = contactTabBtn.getAttribute("data-contact-tab");
      state.contactSubmitted = false;
      renderMain();
      return;
    }

    const openNewsEl = e.target.closest("[data-open-news]");
    if (openNewsEl) {
      openNewsModal(openNewsEl.getAttribute("data-open-news"));
      return;
    }

    const openBrandEl = e.target.closest("[data-open-brand]");
    if (openBrandEl) {
      openBrandModal(openBrandEl.getAttribute("data-open-brand"));
      return;
    }

    const applyJobEl = e.target.closest("[data-apply-job]");
    if (applyJobEl) {
      openJobModal(applyJobEl.getAttribute("data-apply-job"));
      return;
    }
  });

  document.getElementById("drawer-backdrop").addEventListener("click", function () { setDrawerOpen(false); });
  document.getElementById("modal-backdrop").addEventListener("click", function (e) {
    if (e.target.id === "modal-backdrop") closeModal();
  });
  document.getElementById("back-to-top").addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  let secretClicks = 0;
  let secretTimer = null;
  document.addEventListener("click", function (e) {
    if (e.target && e.target.id === "secret-copyright-trigger") {
      secretClicks += 1;
      clearTimeout(secretTimer);
      secretTimer = setTimeout(function () { secretClicks = 0; }, 2000);
      if (secretClicks >= 5) {
        secretClicks = 0;
        navigate("kelola-mmm");
      }
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { closeModal(); setDrawerOpen(false); }
    // Pintasan rahasia pengelola: Ctrl + Shift + M
    if (e.ctrlKey && e.shiftKey && (e.key === "M" || e.key === "m")) {
      e.preventDefault();
      navigate("kelola-mmm");
    }
  });
  window.addEventListener("scroll", updateScrollHeaderState, { passive: true });
  window.addEventListener("hashchange", function () {
    const hash = window.location.hash.replace("#", "") || "home";
    if (hash !== state.route) navigate(hash, true);
  });

  const initialHash = window.location.hash.replace("#", "") || "home";
  navigate(initialHash, true);
})();
