/* ============================================================================
   combined/js/main.js — ORCHESTRATION for the Convergence project.
   ============================================================================ */
(function () {
  "use strict";
  const D = window.BOTH_DATA, V = window.BothViz;
  const REDUCED = V.REDUCED;
  const hasGSAP = !!(window.gsap && window.ScrollTrigger);
  if (hasGSAP) gsap.registerPlugin(ScrollTrigger);
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- POPULATE ---------- */
  (function sources() {
    const el = $("#sourceCards"); if (!el) return;
    el.innerHTML = D.sources.map(s => `<article class="scard reveal"><h4>${s.name}</h4><div class="scard__gives">${s.gives}</div><p>${s.note}</p></article>`).join("");
  })();

  (function pathways() {
    const el = $("#pathways"); if (el) el.innerHTML = D.pathways.map(p => `<li><span class="stp">${p.step}</span><p>${p.text}</p></li>`).join("");
    if ($("#pathwaySrc")) $("#pathwaySrc").textContent = D.pathwaySource;
  })();

  if ($("#nightText")) $("#nightText").textContent = D.night;

  const STRESS = ["#FF2E4D", "#E8A33D", "#9B6BFF", "#46E0B0"];
  (function justice() {
    const el = $("#stressorChart");
    if (el) {
      const maxSum = D.justice.stressors.length * 100;
      const rows = D.justice.neighborhoods.map(nb =>
        `<div class="nb reveal"><div class="nb__name">${nb.name}</div><div class="nb__bar">
          ${nb.values.map((v, i) => `<div class="nb__seg" data-w="${(v / maxSum) * 100}" style="background:${STRESS[i]}"></div>`).join("")}
        </div></div>`).join("");
      el.innerHTML = rows + `<div class="nb__legend">${D.justice.stressors.map((s, i) => `<span><i style="background:${STRESS[i]}"></i>${s}</span>`).join("")}</div>`;
    }
    if ($("#justiceText")) $("#justiceText").textContent = D.justice.finding;
    if ($("#justiceSource")) $("#justiceSource").textContent = D.justice.source;
  })();

  (function solutions() {
    const el = $("#solutionsGrid"); if (!el) return;
    el.innerHTML = D.solutions.map((s, i) => `<article class="sol reveal" style="transition-delay:${(i % 2) * 90}ms"><div class="sol__both">${s.both}</div><h4>${s.title}</h4><p>${s.text}</p></article>`).join("");
  })();

  (function refs() {
    const el = $("#refList"); if (el) el.innerHTML = D.references.map(r => {
      const tag = r.doi ? `<a class="tag" href="https://doi.org/${r.doi}" target="_blank" rel="noopener">${r.tag} ↗</a>` : `<span class="tag">${r.tag}</span>`;
      return `<li>${tag}<span>${r.text}</span></li>`;
    }).join("");
    const m = $("#methodsList"); if (m && D.methods) m.innerHTML = D.methods.map(x => `<li>${x}</li>`).join("");
  })();

  (function author() {
    const a = D.author;
    if ($("#authorLine")) $("#authorLine").textContent = `${a.name} — ${a.role}`;
    if ($("#authorBio")) {
      let html = `${a.affiliation} · ${a.school}. Currently ${a.bio}`;
      if (a.pi) html += ` Advised by ${a.pi}.`;
      $("#authorBio").innerHTML = html;
    }
    const host = document.querySelector(".about__author");
    if (host && !host.querySelector(".sisters")) host.insertAdjacentHTML("beforeend",
      `<p class="sisters">One project, three ways in — <a href="../noise.html">Noise</a> · <a href="../air/index.html">Air</a> · <strong>Where they meet</strong> · <a href="../index.html">Start here →</a></p>`);
  })();

  /* ---------- VISUALIZATIONS ---------- */
  const vizMap = new Map();
  function makeViz(sel, Cls) { const c = $(sel); if (!c) return null; const inst = new Cls(c); inst.draw(); vizMap.set(c, inst); return inst; }
  const heroViz = makeViz('[data-viz="hero"]', V.HeroConverge);
  const sourceViz = makeViz('[data-viz="source"]', V.SharedSource);
  const converge = makeViz('[data-viz="converge"]', V.Converge);
  const diurnal = makeViz('[data-viz="diurnal"]', V.DiurnalDual);
  const recoveryViz = makeViz('[data-viz="recovery"]', V.RecoveryClock);
  const dayShape = makeViz('[data-viz="dayshape"]', V.DayShape);
  if ($("#diurnalNote") && D.diurnal) $("#diurnalNote").textContent = D.diurnal.note;

  /* ---------- DAY SHAPE — co-exposure phase portrait ---------- */
  (function dayShapeCtl() {
    if (!dayShape || !D.diurnal) return;
    dayShape.setData(D.diurnal.noise, D.diurnal.air);
    dayShape.setStage(0);
    const slider = $("#dayShapeSlider"), out = $("#dayShapeOut"), stat = $("#dayShapeStat"), inline = $("#shapeStatInline");
    function label(v) { return v <= -8 ? "leafy side street" : v < -2 ? "quiet street" : v <= 2 ? "typical street" : v < 10 ? "busy road" : "arterial / highway"; }
    function update() {
      const v = slider ? +slider.value : 0;
      dayShape.setShift(v);
      if (out) out.textContent = label(v);
      const pct = Math.round(dayShape.harmFraction() * 100), hrs = Math.round(dayShape.harmFraction() * 24);
      if (stat) stat.innerHTML = `<strong style="color:#FF4D9D">${pct}% of the day</strong> — about ${hrs} hour${hrs === 1 ? "" : "s"} — sits in the loud-and-dirty corner.`;
      if (inline) inline.textContent = `here, ${pct}% of the day.`;
    }
    if (slider) slider.addEventListener("input", update);
    update();
    // guided reveal: each step advances the portrait's stage as it reaches centre
    const steps = $$("#shape .step[data-shape]");
    if (steps.length) {
      const so = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) dayShape.setStage(+e.target.dataset.shape); }),
        { rootMargin: "-45% 0px -45% 0px", threshold: 0 });
      steps.forEach(s => so.observe(s));
    }
  })();
  const vizObs = new IntersectionObserver(es => es.forEach(e => { const i = vizMap.get(e.target); if (!i) return; e.isIntersecting ? i.start() : i.stop(); }), { threshold: 0.01 });
  vizMap.forEach((_, el) => vizObs.observe(el));

  /* ---------- CAR PASS-BY: a subtle whoosh as the Ch.01 car crosses (opt-in) ---------- */
  (function carAudio() {
    if (!sourceViz) return;
    const host = $("#source .chapter__viz"); if (!host) return;
    const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const btn = document.createElement("button");
    btn.type = "button"; btn.className = "src-audio"; btn.setAttribute("aria-pressed", "false");
    btn.innerHTML = "<span>♪</span> hear the traffic";
    host.appendChild(btn);
    let ctx = null, on = false;
    btn.addEventListener("click", async () => {
      on = !on; btn.setAttribute("aria-pressed", on ? "true" : "false"); btn.classList.toggle("is-on", on);
      btn.innerHTML = on ? "<span>♪</span> traffic on" : "<span>♪</span> hear the traffic";
      if (on) { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === "suspended") await ctx.resume(); }
    });
    sourceViz.onPass = function () {
      if (!on || !ctx || REDUCED) return;
      const t = ctx.currentTime, dur = 0.55, sr = ctx.sampleRate;
      const buf = ctx.createBuffer(1, Math.floor(sr * dur), sr), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource(); src.buffer = buf;
      const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 0.8;
      bp.frequency.setValueAtTime(320, t); bp.frequency.exponentialRampToValueAtTime(1700, t + 0.16); bp.frequency.exponentialRampToValueAtTime(520, t + dur);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.11, t + 0.1); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      src.connect(bp); bp.connect(g);
      if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); g.connect(p); p.connect(ctx.destination); p.pan.setValueAtTime(-0.6, t); p.pan.linearRampToValueAtTime(0.6, t + dur); }
      else g.connect(ctx.destination);
      src.start(t); src.stop(t + dur);
    };
  })();

  /* ---------- COMBINED-EXPOSURE SIMULATOR (multi-outcome + scenarios) ---------- */
  (function combo() {
    const ns = $("#noiseSlider"), as = $("#airSlider"); if (!ns || !as) return;
    const R = D.outcomeRef, nOut = $("#noiseOut"), aOut = $("#airOut"), list = $("#outcomeList"), chips = $("#scenarioChips"), MAXEX = 0.9;
    if ($("#comboNote")) $("#comboNote").textContent = D.riskModel.note;
    if (chips) chips.innerHTML = D.scenarios.map((s, i) => `<button type="button" class="chip" data-i="${i}">${s.name}</button>`).join("");
    if (list) list.innerHTML = D.outcomes.map(o => `<div class="outcome" data-k="${o.key}"><div class="outcome__top"><span class="outcome__name">${o.name} <small>${o.sub}</small></span><span class="outcome__val">+0%</span></div><div class="outcome__bar"><i class="b-noise"></i><i class="b-air"></i></div></div>`).join("");
    function update() {
      const Ld = +ns.value, pm = +as.value; nOut.textContent = Ld + " dB"; aOut.textContent = pm + " µg/m³";
      let agg = 0;
      D.outcomes.forEach(o => {
        const exN = Math.max(0, (Ld - R.noiseBase) / 10) * o.noise, exA = Math.max(0, (pm - R.airBase) / 10) * o.air, tot = exN + exA;
        const row = list && list.querySelector(`[data-k="${o.key}"]`); if (!row) return;
        row.querySelector(".outcome__val").textContent = "+" + Math.round(tot * 100) + "%";
        row.querySelector(".b-noise").style.width = clamp(exN / MAXEX * 100, 0, 100) + "%";
        row.querySelector(".b-air").style.width = clamp(exA / MAXEX * 100, 0, 100) + "%";
        agg += tot;
      });
      if (converge) converge.setLoad(clamp((agg / D.outcomes.length) / 0.6, 0, 1));
    }
    ns.addEventListener("input", update); as.addEventListener("input", update);
    if (chips) chips.addEventListener("click", e => { const btn = e.target.closest(".chip"); if (!btn) return; const s = D.scenarios[+btn.dataset.i]; ns.value = s.noise; as.value = s.pm; chips.querySelectorAll(".chip").forEach(c => c.classList.remove("is-active")); btn.classList.add("is-active"); update(); });
    update();
  })();

  /* ---------- THE RECOVERY WINDOW (signature, time facet) ---------- */
  (function recovery() {
    const R = D.recovery; if (!R || !recoveryViz) return;
    const mean = a => a.reduce((s, v) => s + v, 0) / a.length;
    // normalize a profile's arrays to a common 24-h mean by additive level-shift,
    // so ONLY the temporal shape differs between profiles.
    function norm(arr, target) { const o = target - mean(arr); return arr.map(v => Math.max(0, v + o)); }
    function metrics(p) {
      const n = norm(p.noise, R.targetNoise), pm = norm(p.pm, R.targetPM);
      let rw = 0; for (let i = 0; i < 24; i++) if (n[i] < R.noiseThr && pm[i] < R.pmThr) rw++;
      let lostNight = 0; R.repairWindow.forEach(h => { if (!(n[h] < R.noiseThr && pm[h] < R.pmThr)) lostNight++; });
      return { n, pm, rw, debt: lostNight * 365 };
    }
    const chips = $("#profileChips"), rwEl = $("#rwHours"), debtEl = $("#rDebt"),
      meansEl = $("#rMeans"), noteEl = $("#profileNote"), srcEl = $("#recoverySrc");
    if (chips) chips.innerHTML = R.profiles.map((p, i) => `<button type="button" class="chip${i === 0 ? " is-active" : ""}" data-i="${i}">${p.name}</button>`).join("");
    if (meansEl) meansEl.innerHTML = `<span>NOISE <b>${R.targetNoise} dB</b></span><span>PM2.5 <b>${R.targetPM} µg/m³</b></span><span class="rmeans__tag">identical 24-h average · both streets</span>`;
    if (srcEl) srcEl.textContent = R.source;
    function show(i) {
      const p = R.profiles[i], m = metrics(p);
      recoveryViz.setData({ noise: m.n, pm: m.pm, noiseThr: R.noiseThr, pmThr: R.pmThr, repair: R.repairWindow });
      if (rwEl) { rwEl.textContent = m.rw; rwEl.style.color = m.rw >= 8 ? "var(--good)" : m.rw >= 4 ? "var(--air)" : "var(--harm)"; }
      if (debtEl) { debtEl.textContent = m.debt.toLocaleString(); debtEl.style.color = m.debt > 0 ? "var(--harm)" : "var(--good)"; }
      if (noteEl) noteEl.textContent = p.note + " " + R.caption;
    }
    if (chips) chips.addEventListener("click", e => { const b = e.target.closest(".chip"); if (!b) return; chips.querySelectorAll(".chip").forEach(c => c.classList.remove("is-active")); b.classList.add("is-active"); show(+b.dataset.i); });
    show(0);

    // --- TWO LIVES: two RecoveryClocks side by side (reuses the tested viz) ---
    const lifeMap = [["#lifeA", "#lifeArw", "#lifeAdebt", 0], ["#lifeB", "#lifeBrw", "#lifeBdebt", 1]];
    lifeMap.forEach(([cv, rwId, dbId, pi]) => {
      const p = R.profiles[pi]; if (!p) return;
      const viz = makeViz(cv, V.RecoveryClock); if (!viz) return;
      const m = metrics(p);
      viz.setData({ noise: m.n, pm: m.pm, noiseThr: R.noiseThr, pmThr: R.pmThr, repair: R.repairWindow });
      const rw = $(rwId), db = $(dbId);
      if (rw) { rw.textContent = m.rw; rw.style.color = m.rw >= 8 ? "var(--good)" : m.rw >= 4 ? "var(--air)" : "var(--harm)"; }
      if (db) { db.textContent = m.debt.toLocaleString(); db.style.color = m.debt > 1000 ? "var(--harm)" : "var(--text)"; }
      vizObs.observe($(cv));
    });
  })();

  /* ---------- THESIS INTERSTITIAL ---------- */
  (function thesis() {
    const T = D.thesis; if (!T) return;
    const set = (id, v) => { const el = $(id); if (el) el.textContent = v; };
    set("#thesisKicker", T.kicker); set("#thesisTitle", T.title); set("#thesisBody", T.body);
    set("#thesisFacet", T.facet); set("#thesisDirection", T.direction);
    const cross = $("#thesisCross"); if (cross) { cross.textContent = T.crossLabel; cross.href = T.crossHref; }
  })();

  /* ---------- MUTUAL ADJUSTMENT (disentangling) ---------- */
  (function disentangle() {
    const DZ = D.disentangle; if (!DZ) return;
    if ($("#disentangleNote")) $("#disentangleNote").textContent = DZ.note;
    if ($("#disentangleSrc")) $("#disentangleSrc").textContent = DZ.source;
    const el = $("#disentangle"); if (!el) return;
    el.innerHTML = DZ.bars.map(b => `
      <div class="dz">
        <div class="dz__lab">${b.label}</div>
        <div class="dz__row"><span class="dz__tag">measured alone</span><div class="dz__track"><i class="dz__fill" data-w="${b.alone}" style="background:${b.color}"></i></div><b>${b.alone}%</b></div>
        <div class="dz__row"><span class="dz__tag">adjusted for the other</span><div class="dz__track"><i class="dz__fill" data-w="${b.adjusted}" style="background:${b.color};opacity:.7"></i></div><b>${b.adjusted}%</b></div>
      </div>`).join("") + `<p class="muted-note" style="margin-top:.8rem">${DZ.caption}</p>`;
  })();

  /* ---------- THE EVIDENCE (cohort study cards) ---------- */
  (function evidence() {
    const el = $("#evidenceGrid"); if (!el || !D.evidence) return;
    el.innerHTML = D.evidence.map(s => `<article class="ecard reveal"><div class="ecard__tag">${s.tag}</div><h4>${s.study}</h4><div class="ecard__who">${s.who}</div><p>${s.finding}</p></article>`).join("");
  })();

  /* ---------- shared helpers for the live-data features ---------- */
  function aqiBandUS(v) {
    const B = [[50, "Good", "#46E0B0"], [100, "Moderate", "#E6C12E"], [150, "Unhealthy (sensitive)", "#F2913D"], [200, "Unhealthy", "#FF4D6D"], [300, "Very Unhealthy", "#A56CC1"], [1e9, "Hazardous", "#8B4A52"]];
    if (v == null || isNaN(v)) return { name: "—", color: "var(--muted)" };
    for (const b of B) if (v <= b[0]) return { name: b[1], color: b[2] };
    return { name: "—", color: "var(--muted)" };
  }
  function haversine(la1, lo1, la2, lo2) { const R = 6371000, t = Math.PI / 180, dLa = (la2 - la1) * t, dLo = (lo2 - lo1) * t, a = Math.sin(dLa / 2) ** 2 + Math.cos(la1 * t) * Math.cos(la2 * t) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(a)); }
  function mixHex2(h1, h2, t) { const p = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; const a = p(h1), b = p(h2); return `rgb(${Math.round(a[0] + (b[0] - a[0]) * t)},${Math.round(a[1] + (b[1] - a[1]) * t)},${Math.round(a[2] + (b[2] - a[2]) * t)})`; }
  // US AQI is the WORST sub-index — report which pollutant is actually driving it,
  // so a high number on a clean-PM2.5 day reads correctly (often ozone).
  const AQ_FIELDS = "us_aqi,us_aqi_pm2_5,us_aqi_ozone,us_aqi_nitrogen_dioxide,us_aqi_pm10,pm2_5,nitrogen_dioxide,ozone";
  function dominantPollutant(c) {
    const m = { "PM2.5": c.us_aqi_pm2_5, "Ozone": c.us_aqi_ozone, "NO₂": c.us_aqi_nitrogen_dioxide, "PM10": c.us_aqi_pm10 };
    let label = "—", best = -1; for (const k in m) if (m[k] != null && m[k] > best) { best = m[k]; label = k; }
    return label;
  }

  /* ---------- ON THE GROUND: real co-located sensor map (Leaflet + live air) ---------- */
  let sensorMapObj = null;
  (function sensorMap() {
    const N = D.sensorNetwork; if (!N) return;
    if ($("#groundIntro")) $("#groundIntro").textContent = N.intro;
    if ($("#sensorNote")) $("#sensorNote").textContent = N.note;
    if ($("#sensorLegend")) $("#sensorLegend").innerHTML =
      `<span><i style="background:var(--noise)"></i>${N.sensors.noise}</span><span><i style="background:var(--air)"></i>${N.sensors.air}</span><span><i style="background:var(--fuse)"></i>co-located</span>`;
    const sitesEl = $("#sensorSites");
    if (sitesEl) sitesEl.innerHTML = N.sites.map(s =>
      `<div class="gsite"><div class="gsite__h"><b>${s.label}</b><span>${s.setting}</span></div><div class="gsite__r" id="gs-${s.id}"><span class="gsite__pending">live air…</span></div></div>`).join("");
    const mapEl = $("#sensorMap"); if (!mapEl || !window.L) return;
    const map = L.map(mapEl, { scrollWheelZoom: false, zoomControl: true }); sensorMapObj = map;
    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", { maxZoom: 19, attribution: "© OpenStreetMap © CARTO" }).addTo(map);
    map.fitBounds(N.sites.map(s => [s.lat, s.lng]), { padding: [44, 44], maxZoom: 14 });
    const markers = [];
    N.sites.forEach(s => {
      // uncertainty circle (privacy: the real site is somewhere in here, not at the centre)
      if (N.approxRadius) L.circle([s.lat, s.lng], { radius: N.approxRadius, color: "#9B6BFF", weight: 1, opacity: .35, fillColor: "#9B6BFF", fillOpacity: .07, interactive: false }).addTo(map);
      const m = L.circleMarker([s.lat, s.lng], { radius: 7, color: "#9B6BFF", weight: 2, fillColor: "#9B6BFF", fillOpacity: .55 }).addTo(map);
      m.bindPopup(`<b>${s.label}</b> <small>(approx.)</small><br>${s.setting}<br><span id="pp-${s.id}">loading live air…</span><br><small>noise: ${N.sensors.noise} · air: ${N.sensors.air}</small>`);
      markers.push(m);
    });
    // --- time-scrubber: pulse markers by the typical daily traffic rhythm ---
    (function timeScrub() {
      const slider = $("#sensorHour"), out = $("#sensorHourOut"), note = $("#sensorTimeNote"), dr = D.diurnal;
      if (!slider || !dr) return;
      const nrm = a => { const mn = Math.min(...a), mx = Math.max(...a); return a.map(v => (v - mn) / (mx - mn || 1)); };
      const nn = nrm(dr.noise), na = nrm(dr.air);
      const label = h => h < 5 ? "deep night — both ebb" : h < 7 ? "pre-dawn — rising" : h < 10 ? "morning rush — both peak" : h < 16 ? "midday — moderate" : h < 19 ? "evening rush — both peak" : h < 22 ? "evening — easing" : "night — quieting";
      function upd() {
        const h = +slider.value, load = (nn[h] + na[h]) / 2, col = mixHex2("#46E0B0", "#FF2E4D", load);
        markers.forEach(m => m.setStyle({ radius: 6 + load * 9, fillColor: col, color: col, fillOpacity: .4 + load * .4 }));
        if (out) out.textContent = String(h).padStart(2, "0") + ":00";
        if (note) note.innerHTML = `<b style="color:${col}">${label(h)}</b> · the same traffic drives both — illustrative daily pattern until per-site hourly export.`;
      }
      slider.addEventListener("input", upd); upd();
    })();
    // ensure tiles lay out once the section is on screen
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { map.invalidateSize(); io.disconnect(); } }), { threshold: .05 });
    io.observe(mapEl);
    if (N.liveAir) N.sites.forEach(s => {
      fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${s.lat}&longitude=${s.lng}&current=${AQ_FIELDS}&timezone=auto`)
        .then(r => r.json()).then(j => {
          const c = j.current || {}, b = aqiBandUS(c.us_aqi), dom = dominantPollutant(c);
          const noiseTxt = s.lden != null ? `<b>${s.lden} dB</b> Lden` : `<span class="gsite__pending">noise: export pending</span>`;
          const el = $("#gs-" + s.id);
          if (el) el.innerHTML = `air <b style="color:${b.color}">AQI ${c.us_aqi ?? "—"}</b> <span class="gsite__src">${b.name.split(" ")[0]} · ${dom}</span> · ${noiseTxt}`;
          const ppEl = document.getElementById("pp-" + s.id);
          if (ppEl) ppEl.innerHTML = `air now (modeled): <b style="color:${b.color}">AQI ${c.us_aqi ?? "—"}</b> — ${b.name}, driven by <b>${dom}</b><br><small>PM2.5 ${c.pm2_5 ?? "—"} µg/m³ · O₃ ${c.ozone != null ? Math.round(c.ozone) : "—"} · NO₂ ${c.nitrogen_dioxide != null ? Math.round(c.nitrogen_dioxide) : "—"} µg/m³</small>`;
        }).catch(() => { const el = $("#gs-" + s.id); if (el) el.innerHTML = `<span class="gsite__pending">air unavailable right now</span>`; });
    });
  })();

  /* ---------- YOUR EXPOSURE SHAPE (personalizer) ---------- */
  (function personalize() {
    const P = D.personalize; if (!P) return;
    if ($("#expoConsent")) $("#expoConsent").textContent = P.consent;
    if ($("#expoInput")) $("#expoInput").placeholder = P.placeholder || "Type a city or address";
    const form = $("#expoForm"), input = $("#expoInput"), statusEl = $("#expoStatus"), resultEl = $("#expoResult"), geoBtn = $("#expoGeo"), shareBtn = $("#expoShare");
    if (!form) return;
    function status(msg, err) { if (!statusEl) return; statusEl.hidden = !msg; statusEl.textContent = msg || ""; statusEl.classList.toggle("is-err", !!err); }
    const no2At = d => P.no2Bg + (P.no2Curb - P.no2Bg) * Math.exp(-d / P.no2L);
    async function nearestRoadDist(lat, lng) {
      const q = `[out:json][timeout:12];way(around:700,${lat},${lng})[highway~"motorway|trunk|primary|secondary"];out geom 80;`;
      try {
        const j = await fetch("https://overpass-api.de/api/interpreter?data=" + encodeURIComponent(q)).then(r => r.json());
        let best = Infinity; (j.elements || []).forEach(w => (w.geometry || []).forEach(p => { const d = haversine(lat, lng, p.lat, p.lon); if (d < best) best = d; }));
        return isFinite(best) ? best : null;
      } catch (e) { return null; }
    }
    async function run(lat, lng, label) {
      status("Reading the air and the roads near you…"); if (shareBtn) shareBtn.disabled = true;
      try {
        const air = await fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lng}&current=${AQ_FIELDS}&hourly=pm2_5,nitrogen_dioxide&forecast_days=1&timezone=auto`).then(r => r.json());
        const c = air.current || {}, hp = air.hourly || {};
        const roadD = await nearestRoadDist(lat, lng);
        let popSum = 0, k = 0; for (let d = P.resBand[0]; d <= P.resBand[1]; d += 10) { popSum += no2At(d); k++; }
        const popExp = popSum / k, atYou = roadD != null ? no2At(Math.max(5, roadD)) : null;
        const monRead = no2At(280), miss = popExp / monRead;
        let rec = 0, hn = Math.min(24, (hp.pm2_5 || []).length);
        for (let i = 0; i < hn; i++) if (hp.pm2_5[i] < P.pmThr && (hp.nitrogen_dioxide[i] || 0) < P.no2Thr) rec++;
        renderCard({ label, aqi: c.us_aqi, dom: dominantPollutant(c), pm: c.pm2_5, no2: c.nitrogen_dioxide, o3: c.ozone, roadD, atYou, miss, rec, hn });
        if (resultEl) resultEl.hidden = false; if (shareBtn) shareBtn.disabled = false;
        status("");
      } catch (e) { status("Couldn't reach the air service just now — try again, or a broader place name.", true); }
    }
    form.addEventListener("submit", async e => {
      e.preventDefault(); const q = input.value.trim(); if (!q) return; status("Finding that place…");
      try {
        const g = await fetch("https://nominatim.openstreetmap.org/search?format=json&limit=1&q=" + encodeURIComponent(q)).then(r => r.json());
        if (!g.length) { status("No match — try a city, ZIP, or a fuller address.", true); return; }
        run(+g[0].lat, +g[0].lon, g[0].display_name.split(",").slice(0, 2).join(",").trim());
      } catch (e) { status("Lookup failed — check your connection and retry.", true); }
    });
    if (geoBtn) geoBtn.addEventListener("click", () => {
      if (!navigator.geolocation) { status("Geolocation isn't available in this browser.", true); return; }
      status("Locating you…");
      navigator.geolocation.getCurrentPosition(p => run(p.coords.latitude, p.coords.longitude, "Your location"), () => status("Location permission was denied — type a place instead.", true), { timeout: 10000 });
    });
    function renderCard(o) {
      const cv = $("#expoCard"); if (!cv) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2), r = cv.getBoundingClientRect();
      const W = r.width || 460, H = Math.max(300, r.width * 0.78);
      cv.width = W * dpr; cv.height = H * dpr; cv.style.height = H + "px";
      const x = cv.getContext("2d"); x.setTransform(dpr, 0, 0, dpr, 0, 0);
      const b = aqiBandUS(o.aqi);
      x.fillStyle = "#110E1C"; x.fillRect(0, 0, W, H);
      const g = x.createRadialGradient(W * 0.5, H * 0.2, 10, W * 0.5, H * 0.2, H); g.addColorStop(0, "rgba(155,107,255,.16)"); g.addColorStop(1, "rgba(155,107,255,0)"); x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.fillStyle = "#9B6BFF"; x.font = '600 11px "JetBrains Mono",monospace'; x.fillText("YOUR EXPOSURE SHAPE", 22, 30);
      x.fillStyle = "#ECEAF4"; x.font = '700 18px "Syne",system-ui,sans-serif';
      x.fillText((o.label || "Your location").slice(0, 36), 22, 56);
      // big AQI
      x.fillStyle = b.color; x.font = '500 64px "JetBrains Mono",monospace'; x.fillText(o.aqi != null ? o.aqi : "—", 22, 130);
      x.font = '500 13px "JetBrains Mono",monospace'; x.fillText("US AQI · " + b.name + (o.dom ? " · " + o.dom : ""), 24, 150);
      // rows
      const rows = [
        ["PM2.5 now", (o.pm != null ? o.pm + " µg/m³" : "—")],
        ["NO₂ now", (o.no2 != null ? Math.round(o.no2) + " µg/m³" : "—")],
        ["Nearest big road", (o.roadD != null ? Math.round(o.roadD) + " m" : "no major road within 700 m")],
        ["Monitor under-reads", (o.miss ? "×" + o.miss.toFixed(1) + " (near-road NO₂)" : "—")],
        ["Recovery window", o.rec + " / " + o.hn + " hrs today"]
      ];
      let yy = 188; x.textBaseline = "alphabetic";
      rows.forEach(rw => {
        x.fillStyle = "#6B6786"; x.font = '500 11px "JetBrains Mono",monospace'; x.fillText(rw[0].toUpperCase(), 22, yy);
        x.fillStyle = "#ECEAF4"; x.font = '500 16px "JetBrains Mono",monospace'; x.fillText(rw[1], 22, yy + 20);
        x.strokeStyle = "rgba(236,234,244,.08)"; x.beginPath(); x.moveTo(22, yy + 34); x.lineTo(W - 22, yy + 34); x.stroke();
        yy += 50;
      });
      x.fillStyle = "#6B6786"; x.font = '400 10px "JetBrains Mono",monospace';
      x.fillText("air: Open-Meteo model (not a monitor) · roads: OpenStreetMap · illustrative", 22, H - 16);
    }
    if (shareBtn) shareBtn.addEventListener("click", () => {
      const cv = $("#expoCard"); if (!cv || !cv.toBlob) return;
      cv.toBlob(async blob => {
        if (!blob) return; const file = new File([blob], "exposure-shape.png", { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: "My exposure shape" }); return; } catch (e) {} }
        const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "exposure-shape.png"; a.click(); URL.revokeObjectURL(a.href);
      });
    });
  })();

  /* ---------- EXPLORE THE DATA — client-side CSV export ---------- */
  (function dataExport() {
    const btn = $("#dlCsv"); if (!btn) return;
    btn.addEventListener("click", () => {
      const L = [];
      L.push("# Where They Meet — open data export (illustrative + modeled values; see Methods on the page)");
      L.push("# Generated " + new Date().toISOString());
      L.push("");
      if (D.diurnal) { L.push("## 24h co-variation (typical urban day; both traffic-driven)"); L.push("hour,noise_dB_Leq,NO2_ugm3"); for (let h = 0; h < 24; h++) L.push(`${h},${D.diurnal.noise[h]},${D.diurnal.air[h]}`); L.push(""); }
      if (D.recovery) { L.push("## Recovery-window profiles (raw shapes; normalized to an equal 24h mean in-app)"); L.push("profile,hour,noise_dB,pm25_ugm3"); D.recovery.profiles.forEach(p => { for (let h = 0; h < 24; h++) L.push(`${p.key},${h},${p.noise[h]},${p.pm[h]}`); }); L.push(""); }
      if (D.outcomes) { L.push("## Combined excess-risk coefficients (per 10 units above reference)"); L.push("outcome,noise_per_10dB,air_per_10ugm3"); D.outcomes.forEach(o => L.push(`${o.name},${o.noise},${o.air}`)); L.push(""); }
      if (D.sensorNetwork) { L.push("## Sensor network — APPROXIMATE coordinates (privacy-protected, not exact addresses)"); L.push("site,setting,lat_approx,lng_approx,lden_dB,pm25_ugm3"); D.sensorNetwork.sites.forEach(s => L.push(`${s.label},${s.setting},${s.lat},${s.lng},${s.lden ?? ""},${s.pm25 ?? ""}`)); }
      const blob = new Blob([L.join("\n")], { type: "text/csv" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "where-they-meet-data.csv"; a.click(); URL.revokeObjectURL(a.href);
    });
  })();

  /* ---------- SONIFICATION — hear a day of traffic (Web Audio, user-initiated) ---------- */
  (function sonify() {
    const btn = $("#sonifyBtn"); if (!btn || !D.diurnal) return;
    const norm = a => { const mn = Math.min(...a), mx = Math.max(...a); return a.map(v => (v - mn) / (mx - mn || 1)); };
    const air = norm(D.diurnal.air), noise = norm(D.diurnal.noise);
    let ctx, master, playing = false, endT;
    function stop() { playing = false; btn.textContent = "▶ Hear a day of traffic"; btn.setAttribute("aria-pressed", "false"); clearTimeout(endT); if (master && ctx) master.gain.setTargetAtTime(0, ctx.currentTime, 0.05); }
    btn.addEventListener("click", () => {
      if (playing) { stop(); return; }
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === "suspended") ctx.resume();
      playing = true; btn.textContent = "■ Stop"; btn.setAttribute("aria-pressed", "true");
      master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
      const t0 = ctx.currentTime, dur = 12, step = dur / 24;
      const drone = ctx.createOscillator(); drone.type = "sawtooth"; drone.frequency.value = 64;
      const filt = ctx.createBiquadFilter(); filt.type = "lowpass";
      const dg = ctx.createGain(); dg.gain.value = 0; drone.connect(filt); filt.connect(dg); dg.connect(master); drone.start(t0);
      for (let i = 0; i < 24; i++) {
        const t = t0 + i * step;
        dg.gain.setTargetAtTime(0.015 + air[i] * 0.10, t, 0.06); filt.frequency.setTargetAtTime(280 + air[i] * 1500, t, 0.06);
        const o = ctx.createOscillator(); o.type = "triangle"; o.frequency.value = 150 + noise[i] * 140;
        const g = ctx.createGain(); g.gain.value = 0; o.connect(g); g.connect(master);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05 + noise[i] * 0.16, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0008, t + step * 0.92);
        o.start(t); o.stop(t + step);
      }
      drone.stop(t0 + dur + 0.1);
      endT = setTimeout(stop, dur * 1000 + 200);
    });
  })();

  /* ---------- POINTER GLOW over interactive zones (desktop only) ---------- */
  (function cursorGlow() {
    if (window.matchMedia("(hover:none)").matches || REDUCED) return;
    const el = document.createElement("div"); el.className = "cursor-glow"; document.body.appendChild(el);
    window.addEventListener("pointermove", e => {
      el.style.transform = `translate(${e.clientX}px,${e.clientY}px) translate(-50%,-50%)`;
      const hot = e.target.closest && e.target.closest("canvas,button,input,a,.chip,#sensorMap,.street3d,.recovery,.feature__viz,.life");
      el.classList.toggle("is-on", !!hot);
    }, { passive: true });
    window.addEventListener("blur", () => el.classList.remove("is-on"));
  })();

  /* ---------- REVEALS ---------- */
  $$(".step, .feature, .standfirst, .closing, .justice-quote, .about__author, .about__sources, .nb").forEach(el => el.classList.add("reveal"));
  const revObs = new IntersectionObserver((es) => { es.forEach(e => {
    if (!e.isIntersecting) return; e.target.classList.add("is-in"); revObs.unobserve(e.target);
    $$("[data-w]", e.target).forEach((bar, i) => { const w = bar.getAttribute("data-w") + "%"; if (REDUCED) bar.style.width = w; else setTimeout(() => bar.style.width = w, 120 + i * 80); });
  }); }, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });
  $$(".reveal, .scard, .sol, .dz-wrap, .ecard, .recovery, .thesis__inner").forEach(el => { el.classList.add("reveal"); revObs.observe(el); });

  /* ---------- SCROLL: progress + nav + sticky-source intensity ---------- */
  const progressBar = $("#progressBar"), navLinks = $$("#chapterNav a");
  const chapters = navLinks.map(a => $("#" + a.dataset.target)).filter(Boolean);
  const srcSection = $("#source");
  let ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY || window.pageYOffset, docH = document.documentElement.scrollHeight - window.innerHeight;
      if (progressBar) progressBar.style.width = clamp(y / docH, 0, 1) * 100 + "%";
      // drive the Ch.01 car across the street with scroll position through the section
      if (srcSection && sourceViz && sourceViz.setProgress) {
        const rect = srcSection.getBoundingClientRect(), span = srcSection.offsetHeight - window.innerHeight;
        sourceViz.setProgress(span > 0 ? clamp(-rect.top / span, 0, 1) : 0);
      }
      const mid = y + window.innerHeight * 0.4; let active = -1;
      chapters.forEach((c, i) => { if (c.offsetTop <= mid) active = i; });
      navLinks.forEach((a, i) => a.classList.toggle("is-active", i === active));
      ticking = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  let rt; window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { vizMap.forEach(i => i.resize()); if (sensorMapObj) sensorMapObj.invalidateSize(); if (hasGSAP) ScrollTrigger.refresh(); onScroll(); }, 160); });
  if (hasGSAP && !REDUCED) {
    gsap.to(".hero__inner", { yPercent: 16, opacity: 0.25, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
  }
})();
