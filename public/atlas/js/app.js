/* ==========================================================================
   Europe on a Plate — Twenty Countries, One Table
   Interactive globe: countries of the book, their dishes, links to the book.
   Created by Christian Coandă
   ========================================================================== */
(function () {
  "use strict";
  const CFG = window.ATLAS_CONFIG;
  const BOOK = (window.BOOK || []).slice().sort((a, b) => a.country.localeCompare(b.country, "en"));
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const mobile = () => innerWidth <= 720;
  const AMAZON = CFG.amazonUrl;

  /* ---- Small, discreet flags (simplified, 30×20) */
  const tri = (a, b, c, vertical = true) => vertical
    ? `<rect width="10" height="20" fill="${a}"/><rect x="10" width="10" height="20" fill="${b}"/><rect x="20" width="10" height="20" fill="${c}"/>`
    : `<rect width="30" height="7" fill="${a}"/><rect y="6.67" width="30" height="7" fill="${b}"/><rect y="13.33" width="30" height="6.67" fill="${c}"/>`;
  const nordic = (bg, cross, inner) => `<rect width="30" height="20" fill="${bg}"/><rect x="8" width="${inner ? 6 : 4}" height="20" fill="${cross}"/><rect y="${inner ? 7 : 8}" width="30" height="${inner ? 6 : 4}" fill="${cross}"/>` +
    (inner ? `<rect x="9.5" width="3" height="20" fill="${inner}"/><rect y="8.5" width="30" height="3" fill="${inner}"/>` : "");
  const FLAGS = {
    "Romania": tri("#002B7F", "#FCD116", "#CE1126"),
    "Bulgaria": tri("#fff", "#00966E", "#D62612", false),
    "Greece": Array.from({ length: 9 }, (_, i) => `<rect y="${i * 20 / 9}" width="30" height="${20 / 9 + .05}" fill="${i % 2 ? "#fff" : "#0D5EAF"}"/>`).join("") + `<rect width="11.1" height="11.1" fill="#0D5EAF"/><rect x="4.44" width="2.22" height="11.1" fill="#fff"/><rect y="4.44" width="11.1" height="2.22" fill="#fff"/>`,
    "Italy": tri("#009246", "#fff", "#CE2B37"),
    "Spain": `<rect width="30" height="20" fill="#AA151B"/><rect y="5" width="30" height="10" fill="#F1BF00"/>`,
    "Portugal": `<rect width="30" height="20" fill="#FF0000"/><rect width="12" height="20" fill="#006600"/><circle cx="12" cy="10" r="4" fill="#FFCC00"/><circle cx="12" cy="10" r="2.4" fill="#fff" stroke="#FF0000" stroke-width="1"/>`,
    "France": tri("#0055A4", "#fff", "#EF4135"),
    "Belgium": tri("#000", "#FDDA24", "#EF3340"),
    "Netherlands": tri("#AE1C28", "#fff", "#21468B", false),
    "United Kingdom": `<rect width="30" height="20" fill="#012169"/><path d="M0,0 30,20M30,0 0,20" stroke="#fff" stroke-width="4"/><path d="M0,0 30,20M30,0 0,20" stroke="#C8102E" stroke-width="1.6"/><path d="M15,0v20M0,10h30" stroke="#fff" stroke-width="6"/><path d="M15,0v20M0,10h30" stroke="#C8102E" stroke-width="3.4"/>`,
    "Switzerland": `<rect width="30" height="20" fill="#DA291C"/><rect x="13" y="4" width="4" height="12" fill="#fff"/><rect x="9" y="8" width="12" height="4" fill="#fff"/>`,
    "Austria": tri("#C8102E", "#fff", "#C8102E", false),
    "Germany": tri("#000", "#DD0000", "#FFCE00", false),
    "Czechia": `<rect width="30" height="10" fill="#fff"/><rect y="10" width="30" height="10" fill="#D7141A"/><path d="M0,0 15,10 0,20Z" fill="#11457E"/>`,
    "Hungary": tri("#CE2939", "#fff", "#477050", false),
    "Poland": `<rect width="30" height="10" fill="#fff"/><rect y="10" width="30" height="10" fill="#DC143C"/>`,
    "Denmark": nordic("#C8102E", "#fff"),
    "Norway": nordic("#BA0C2F", "#fff", "#00205B"),
    "Sweden": nordic("#006AA7", "#FECC02"),
    "Finland": nordic("#fff", "#002F6C")
  };
  const flag = (c) => `<svg class="flag" viewBox="0 0 30 20" aria-hidden="true">${FLAGS[c] || ""}</svg>`;

  const state = { country: null, open: null };
  let markerHit = 0;   // a click on a marker must not also count as a click on the globe   // country = selected in panel; open = photos shown

  /* ---- Globe (unchanged look and motion) */
  let globe, idleTimer;
  function initGlobe() {
    const g = CFG.globe;
    globe = Globe({ animateIn: true })($("#globe"))
      .globeImageUrl(g.texture)
      .bumpImageUrl(g.bump)
      .backgroundImageUrl(g.stars)
      .showAtmosphere(true)
      .atmosphereColor(g.atmosphereColor)
      .atmosphereAltitude(g.atmosphereAltitude)
      .htmlLat("lat").htmlLng("lng").htmlAltitude(0.005)
      .htmlElement(marker)
      .htmlTransitionDuration(0)
      .onGlobeClick(() => { if (performance.now() - markerHit > 700) closeRing(); })
      .pointOfView(g.startView, 0);

    const ctl = globe.controls();
    ctl.autoRotate = true;
    ctl.autoRotateSpeed = g.autoRotateSpeed;
    ctl.enableZoom = true;
    ctl.zoomSpeed = 0.9;
    ctl.minDistance = 101.5;
    ctl.maxDistance = 600;
    ctl.addEventListener("start", pauseRotation);

    const size = () => globe.width(innerWidth).height(innerHeight);
    size(); addEventListener("resize", () => { size(); if (state.open) layoutRing(); });
    renderMarkers();
    globe.onGlobeReady(() => { $("#loader").classList.add("gone"); sharpen(); setTimeout(fromHash, 600); });
    setTimeout(() => $("#loader").classList.add("gone"), 6000);
    requestAnimationFrame(frame);
  }

  /* Crisper texture: maximum anisotropic filtering + trilinear mipmaps */
  function sharpen(tries = 0) {
    const m = globe.globeMaterial && globe.globeMaterial();
    const r = globe.renderer && globe.renderer();
    if (!m || !m.map || !m.map.image || !r) { if (tries < 50) setTimeout(() => sharpen(tries + 1), 200); return; }
    const aniso = r.capabilities.getMaxAnisotropy();
    [m.map, m.bumpMap].forEach((t) => { if (t) { t.anisotropy = aniso; t.generateMipmaps = true; t.needsUpdate = true; } });
    m.needsUpdate = true;
  }

  function pauseRotation() {
    globe.controls().autoRotate = false;
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => { if (!state.country && !state.open) globe.controls().autoRotate = true; }, CFG.globe.idleSeconds * 1000);
  }

  /* ---- Country markers: a pulsing gold point, flag and name */
  function marker(d) {
    const el = document.createElement("div");
    const single = state.country === d.country;
    el.className = "mk" + (single ? " sel" : " small") + (state.open && state.open.country === d.country ? " open" : "");
    el.innerHTML = `<div class="mk-dot" role="button" tabindex="0" aria-label="${esc(d.country)}: show the dishes"></div>
      <div class="mk-label">${flag(d.country)}${esc(d.country)}</div>
      ${single ? `<div class="mk-hint">Click to see the dishes</div>` : ""}`;
    const go = (e) => { e.stopPropagation(); markerHit = performance.now(); openRing(d); };
    el.addEventListener("pointerdown", () => { markerHit = performance.now(); });
    el.querySelector(".mk-dot").addEventListener("click", go);
    el.querySelector(".mk-label").addEventListener("click", go);
    el.querySelector(".mk-dot").addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") go(e); });
    return el;
  }
  function renderMarkers() {
    globe.htmlElementsData((state.country ? BOOK.filter((c) => c.country === state.country) : BOOK).map((c) => Object.assign({}, c)));   // fresh objects → markers redrawn
  }

  /* ---- Panel: All Countries + one button per country */
  function buildCountries() {
    $("#countryList").innerHTML =
      `<li><button class="all ${state.country ? "" : "on"}" data-country="">
        <svg class="globe-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>
        All Countries<span class="n">${BOOK.length}</span></button></li>` +
      BOOK.map((c) => `<li><button data-country="${esc(c.country)}" class="${state.country === c.country ? "on" : ""}">${flag(c.country)}${esc(c.country)}<span class="n">${c.dishes.length}</span></button></li>`).join("");
  }
  $("#countryList").addEventListener("click", (e) => {
    const b = e.target.closest("[data-country]"); if (!b) return;
    const name = b.dataset.country || null;
    closeRing(true);
    state.country = name;
    buildCountries(); renderMarkers();
    if (name) {
      const c = BOOK.find((x) => x.country === name);
      pauseRotation();
      globe.pointOfView({ lat: c.lat, lng: c.lng, altitude: mobile() ? 1.5 : 1.15 }, 1400);
      if (mobile()) $("#panel").classList.add("collapsed");
    } else {
      globe.pointOfView(CFG.globe.startView, 1400);
      pauseRotation();
    }
  });

  /* ---- Photos around the country, joined to its point by fine gold lines */
  let ringEls = [];
  function openRing(c) {
    state.open = c;
    if (state.country !== c.country) { state.country = c.country; buildCountries(); }
    renderMarkers();
    pauseRotation();
    globe.pointOfView({ lat: c.lat, lng: c.lng, altitude: mobile() ? 1.5 : 1.15 }, 1000);
    if (mobile()) $("#panel").classList.add("collapsed");

    $("#photos").innerHTML = c.dishes.map((d, i) => `
      <button class="ph" type="button" data-i="${i}" style="animation-delay:${0.25 + i * 0.09}s" aria-label="${esc(d.name)}: view larger">
        <img src="assets/dishes/${esc(d.img)}-sm.jpg" alt="${esc(d.name)}" loading="eager" />
        <span>${esc(d.name)}</span>
      </button>`).join("");
    $("#lines").innerHTML = c.dishes.map((_, i) => `<line style="animation-delay:${0.15 + i * 0.09}s"/>`).join("");
    ringEls = [...$("#photos").children];
    $("#ring").hidden = false;
    layoutRing();

    $("#cap").innerHTML = `${flag(c.country)}<b>${esc(c.country)}</b><i>${esc(c.chapter)}</i><button type="button" aria-label="Close the dishes">×</button>`;
    $("#cap").hidden = false;
    $("#cap button").onclick = () => closeRing();
  }
  function closeRing(silent) {
    if (!state.open) return;
    state.open = null;
    $("#ring").hidden = true; $("#cap").hidden = true;
    $("#photos").innerHTML = ""; $("#lines").innerHTML = ""; ringEls = [];
    if (!silent) { renderMarkers(); pauseRotation(); }
  }
  $("#photos").addEventListener("click", (e) => {
    const b = e.target.closest(".ph"); if (!b || !state.open) return;
    openLightbox(state.open, +b.dataset.i);
  });

  /* place photos on an ellipse around the point's screen position */
  let slots = [];
  function layoutRing() {
    const c = state.open; if (!c) return;
    const n = c.dishes.length, m = mobile();
    const pw = m ? Math.min(104, innerWidth / 3.6) : Math.min(168, innerWidth / 8);
    $("#ring").style.setProperty("--pw", pw + "px");
    const rx = m ? innerWidth * 0.34 : Math.min(300, innerWidth * 0.2);
    const ry = m ? Math.min(170, innerHeight * 0.2) : Math.min(215, innerHeight * 0.27);
    const step = 360 / n, start = -90 + step / 2;
    slots = c.dishes.map((_, i) => {
      const a = (start + i * step) * Math.PI / 180;
      return { dx: rx * Math.cos(a), dy: ry * Math.sin(a) };
    });
  }
  function frame() {
    requestAnimationFrame(frame);
    const c = state.open; if (!c || !ringEls.length) return;
    const p = globe.getScreenCoords(c.lat, c.lng, 0.005);
    // is the point on the visible side of the globe?
    const cam = globe.camera().position, q = globe.getCoords(c.lat, c.lng, 0);
    const front = q.x * (cam.x - q.x) + q.y * (cam.y - q.y) + q.z * (cam.z - q.z) > 0;
    const m = mobile();
    const pw = parseFloat(getComputedStyle($("#ring")).getPropertyValue("--pw")) || 150;
    const ph = pw * 0.75 + 22;
    const panel = $("#panel"), pr = panel.getBoundingClientRect();
    const leftEdge = !m && !panel.classList.contains("collapsed") ? pr.right + 14 : 8;
    const minX = leftEdge + pw / 2, maxX = innerWidth - pw / 2 - 8;
    const minY = (m ? 150 : 140) + ph / 2, maxY = innerHeight - ph / 2 - (m ? 60 : 110);
    const lines = $("#lines").children;
    ringEls.forEach((el, i) => {
      const s = slots[i]; if (!s) return;
      const x = Math.max(minX, Math.min(maxX, p.x + s.dx));
      const y = Math.max(minY, Math.min(maxY, p.y + s.dy));
      el.style.transform = `translate(${(x - pw / 2).toFixed(1)}px, ${(y - ph / 2).toFixed(1)}px)`;
      el.classList.toggle("behind", !front);
      const ln = lines[i];
      if (ln) {
        // line runs from the point to the nearest edge of the photo
        const iy = y - 11;   // centre of the image (caption below)
        ln.setAttribute("x1", p.x); ln.setAttribute("y1", p.y);
        const hw = pw / 2, hh = pw * 0.375, dx = p.x - x, dy = p.y - iy;
        const k = Math.min(hw / Math.abs(dx || 1e-6), hh / Math.abs(dy || 1e-6), 1);
        ln.setAttribute("x2", (x + dx * k).toFixed(1)); ln.setAttribute("y2", (iy + dy * k).toFixed(1));
        ln.style.visibility = front ? "visible" : "hidden";
      }
    });
  }

  /* ---- Lightbox: bigger photo, link to the book */
  const lb = $("#lb");
  let lbC = null, lbI = 0;
  function showLb() {
    const d = lbC.dishes[lbI];
    const img = $("#lbImg img");
    img.src = `assets/dishes/${d.img}-sm.jpg`;            // instant, then sharp
    const big = new Image(); big.onload = () => { if (lbC && lbC.dishes[lbI] === d) img.src = big.src; }; big.src = `assets/dishes/${d.img}.jpg`;
    img.alt = d.name;
    $("#lbName").textContent = d.name;
    $("#lbCountry").innerHTML = `${esc(lbC.country)} · ${esc(lbC.chapter)}`;
    $("#lbCount").textContent = `${lbI + 1} / ${lbC.dishes.length}`;
  }
  function openLightbox(c, i) {
    lbC = c; lbI = i; showLb();
    lb.hidden = false;
    requestAnimationFrame(() => lb.classList.add("open"));
    lb.querySelector(".lb-close").focus();
  }
  function closeLightbox() {
    if (lb.hidden) return;
    lb.classList.remove("open");
    setTimeout(() => { lb.hidden = true; }, 300);
  }
  const lbMove = (k) => { lbI = (lbI + k + lbC.dishes.length) % lbC.dishes.length; showLb(); };
  $("#lbImg").href = AMAZON; $("#lbBuy").href = AMAZON;
  lb.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) closeLightbox(); });
  lb.querySelector(".lb-prev").onclick = () => lbMove(-1);
  lb.querySelector(".lb-next").onclick = () => lbMove(1);

  addEventListener("keydown", (e) => {
    if (!$("#eopModal").hidden) return;
    if (!lb.hidden) {
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowLeft") lbMove(-1);
      else if (e.key === "ArrowRight") lbMove(1);
      return;
    }
    if (e.key === "Escape") closeRing();
  });

  /* ---- Panel collapse, links */
  $("#panelToggle").onclick = () => $("#panel").classList.toggle("collapsed");
  $("#brand").href = CFG.links.logo;
  $("#getBook").href = AMAZON;

  /* ---- Europe on a Plate panel */
  const eop = $("#eopModal"), eopBtn = $("#eopBtn");
  $("#eopBuy").href = AMAZON;
  const eopVideo = $("#eopVideo");
  function openEop() {
    if (eopVideo && !eopVideo.src) eopVideo.src = eopVideo.dataset.src;   // load the teaser only when the panel opens
    eop.hidden = false;
    requestAnimationFrame(() => eop.classList.add("open"));
    document.body.classList.add("eop-lock");
    eop.querySelector(".eop-close").focus();
  }
  function closeEop() {
    if (eop.hidden) return;
    eop.classList.remove("open");
    document.body.classList.remove("eop-lock");
    setTimeout(() => { eop.hidden = true; if (eopVideo) eopVideo.removeAttribute("src"); }, 320);   // stops the video
    eopBtn.focus();
  }
  eopBtn.onclick = openEop;
  eop.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) closeEop(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !eop.hidden) { e.stopImmediatePropagation(); closeEop(); } }, true);

  /* ---- Visitor counter: real visitors + starting number (works on the live site) */
  (async () => {
    let seen = false;
    try { seen = localStorage.getItem("ccd-atlas-vizitat") === "1"; } catch (e) {}
    try {
      const r = await fetch("/api/vizitatori" + (seen ? "" : "?nou=1"));
      if (!r.ok) return;
      const j = await r.json();
      const n = Number(j.vizitatori);
      if (!isFinite(n)) return;
      const v = $("#visitors");
      v.textContent = (n + (CFG.visitorsStart || 0)).toLocaleString("en-US");
      v.hidden = false;
      try { localStorage.setItem("ccd-atlas-vizitat", "1"); } catch (e) {}
    } catch (e) { /* no counter */ }
  })();

  /* ---- Direct links to a country, e.g. /atlas#romania (used by the Pinterest pins) */
  const slug = (t) => t.normalize("NFKD").replace(/[^\x00-\x7f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  function fromHash() {
    const h = decodeURIComponent(location.hash.slice(1)).toLowerCase();
    if (!h) return;
    // a country (#romania) opens its dishes; a dish (#sarmale) also opens that photo large
    let c = BOOK.find((x) => slug(x.country) === h), di = -1;
    if (!c) for (const x of BOOK) { const i = x.dishes.findIndex((d) => slug(d.name) === h); if (i >= 0) { c = x; di = i; break; } }
    if (!c) return;
    if (!state.open || state.open.country !== c.country) openRing(c);
    if (di >= 0) setTimeout(() => openLightbox(c, di), 1300);
  }
  addEventListener("hashchange", fromHash);

  buildCountries();
  initGlobe();
})();
