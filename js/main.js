// Copyright (c) 2026 Chandra Prakash Choudhary. All rights reserved.
/* ============================================================================
   main.js — ORCHESTRATION (v2)
   Populates data-driven DOM, runs the canvas viz, wires the interactive tools,
   drives the scroll-linked soundscape, reveals, and reduced-motion handling.
   GSAP is an optional enhancement; the site works fully without it.
   ============================================================================ */
(async function () {
  "use strict";

  const D = window.NOISE_DATA;

  /* =====================================================================
     0. LIVE DATA — merge the real CHARMED snapshot (data-live.json) BEFORE
     anything renders, so every "hasRealData" branch below lights up with
     measured values. Fails silently to the built-in placeholders if the
     file is absent (e.g. opened via file://) or marked not-yet-real.
     ===================================================================== */
  await (async function loadLiveData() {
    try {
      const res = await fetch("data-live.json", { cache: "no-store" });
      if (!res.ok) return;
      const live = await res.json();
      const b = D.baltimore;
      // Always record provenance, even in placeholder mode.
      b.generatedAt = live.generatedAt || null;
      b.liveNotes = live.notes || "";
      if (live.center) b.center = live.center;
      if (Array.isArray(live.diurnal) && live.diurnal.length === 24) b.diurnal = live.diurnal;
      if (Array.isArray(live.sites) && live.sites.length) {
        b.sites = live.sites.map((s) => ({
          name: s.name, lat: s.lat, lng: s.lng,
          lnight: s.lnight, lden: s.lden,
          pm25: s.pm25 != null ? s.pm25 : null,
          diurnal: s.diurnal || null,
          placeholder: !!s.placeholder
        }));
      }
      if (live.hasRealData) {
        b.hasRealData = true;
        b.nightOf = live.nightOf || null;
        b.realSiteCount = live.realSiteCount || b.sites.filter((s) => !s.placeholder).length;
        b.instrument = live.instrument || "";
      }
    } catch (e) { /* keep placeholders */ }
  })();

  const V = window.NoiseViz;
  const REDUCED = V.REDUCED;
  const hasGSAP = !!(window.gsap && window.ScrollTrigger);
  if (hasGSAP) gsap.registerPlugin(ScrollTrigger);

  const $  = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp  = (a, b, t) => a + (b - a) * t;
  const commas = (n) => Math.round(n).toLocaleString("en-US");
  const COL = { text:"#E9EEF4", amber:"#FFB454", accent:"#FF2E4D" };
  // per-chapter ambient tint (subtle, behind everything)
  const THEME = {
    soundscape: "#13233f", anatomy: "#0f2b33", measuring: "#142544",
    body: "#2a1018", vulnerability: "#231228", cumulative: "#2a1414",
    forward: "#0f2a22", about: "#0c1424", _default: "#13233f"
  };

  /* =====================================================================
     1. POPULATE CONTENT
     ===================================================================== */
  // decibel ladder ticks
  (function () { const el = $("#dbLadder"); if (el) [10,40,70,100,140].forEach(v => { const s=document.createElement("span"); s.textContent=v; el.appendChild(s); }); })();

  // anatomy: decibel rules + energy bars + notes
  (function () {
    const el = $("#energyBars");
    if (el) {
      const widths = [15, 50, 100];
      el.innerHTML = D.decibelRules.rules.map((r, i) =>
        `<div class="energy__row">
          <span class="energy__delta">${r.delta}</span>
          <div class="energy__track"><div class="energy__fill" data-w="${widths[i]}"></div></div>
          <span class="energy__mult">${r.energy} energy</span>
        </div>`).join("");
    }
    if ($("#dbRuleNote")) $("#dbRuleNote").textContent = D.decibelRules.note;
    if ($("#aweightNote")) $("#aweightNote").textContent = D.aWeighting.note;
    if ($("#doseNote")) $("#doseNote").textContent = D.doseResponse.note;
    if ($("#doseSrc")) $("#doseSrc").textContent = D.doseResponse.source;
    if ($("#hairCellsText")) $("#hairCellsText").textContent = D.auditory.hairCells;
    if ($("#nihlText")) $("#nihlText").textContent = D.auditory.nihl;
  })();

  // NIOSH exposure table
  (function () {
    const el = $("#exposureTable");
    if (el) el.innerHTML = D.auditory.exposureTable.map(e =>
      `<li><span class="exposure__db">${e.db} dB</span><span class="exposure__time">${e.time}</span></li>`).join("");
  })();

  // metrics
  (function () {
    const el = $("#metricsList");
    if (el) el.innerHTML = D.metrics.map(m =>
      `<div class="metric"><dt><span class="metric__abbr">${m.abbr}</span> ${m.name}</dt><dd>${m.desc}</dd></div>`).join("");
  })();

  // cascade
  (function () { const el = $("#cascadeList"); if (el) el.innerHTML = D.body.cascade.map(c => `<li><span class="stage">${c.stage}</span><p>${c.text}</p></li>`).join(""); })();

  // vulnerability cards
  const SIL = {
    "Children": `<svg viewBox="0 0 100 150"><circle cx="50" cy="50" r="12"/><path d="M40 64 Q50 60 60 64 L58 104 Q50 108 42 104 Z"/><path d="M44 104 L42 140 L49 140 L49 106 Z"/><path d="M56 104 L58 140 L51 140 L51 106 Z"/></svg>`,
    "Adults": `<svg viewBox="0 0 100 150"><circle cx="50" cy="22" r="13"/><path d="M37 38 Q50 33 63 38 L61 88 Q50 92 39 88 Z"/><path d="M42 88 L40 145 L48 145 L49 90 Z"/><path d="M58 88 L60 145 L52 145 L51 90 Z"/></svg>`,
    "Older adults": `<svg viewBox="0 0 100 150"><circle cx="45" cy="24" r="12"/><path d="M33 40 Q45 35 58 41 L62 88 Q50 92 40 88 Z"/><path d="M42 88 L38 145 L46 145 L48 90 Z"/><path d="M58 88 L60 145 L52 145 L51 90 Z"/><path d="M68 56 L71 56 L73 146 L70 146 Z"/></svg>`,
    "Pregnancy": `<svg viewBox="0 0 100 150"><circle cx="48" cy="22" r="13"/><path d="M36 38 Q48 33 60 38 L61 64 Q74 78 60 98 Q48 102 39 92 L37 64 Z"/><path d="M42 96 L40 145 L48 145 L49 98 Z"/><path d="M58 92 L60 145 L52 145 L51 96 Z"/></svg>`
  };
  (function () {
    const el = $("#vulnGrid"); if (!el) return;
    el.innerHTML = D.vulnerability.map((v, i) =>
      `<article class="vuln-card reveal" style="transition-delay:${i*90}ms">
        <div class="vuln-card__fig">${SIL[v.group] || SIL["Adults"]}</div>
        <div>
          <span class="vuln-card__group">${v.group}</span>
          <h3>${v.headline}</h3>
          <div class="vuln-card__stat">${v.stat}</div>
          <div class="vuln-card__statlabel">${v.statLabel}</div>
          <p class="vuln-card__detail">${v.detail}</p>
          <span class="vuln-card__src">${v.source}</span>
        </div>
      </article>`).join("");
  })();

  // justice
  if ($("#justiceText")) $("#justiceText").textContent = D.justice.finding;
  if ($("#justiceSource")) $("#justiceSource").textContent = D.justice.source;

  // stressor bars
  const STRESS_COLORS = ["#FF2E4D", "#FFB454", "#FF7A3D", "#6AA0DC"];
  (function () {
    const el = $("#stressorChart"); if (!el) return;
    const maxSum = D.justice.stressors.length * 100;
    const rows = D.justice.neighborhoods.map(nb =>
      `<div class="nb reveal"><div class="nb__name">${nb.name}</div><div class="nb__bar">
        ${nb.values.map((v,i)=>`<div class="nb__seg" data-w="${(v/maxSum)*100}" style="background:${STRESS_COLORS[i]}"></div>`).join("")}
      </div></div>`).join("");
    const legend = `<div class="nb__legend">${D.justice.stressors.map((s,i)=>`<span><i style="background:${STRESS_COLORS[i]}"></i>${s}</span>`).join("")}</div>`;
    el.innerHTML = rows + legend;
  })();

  // DALY breakdown
  (function () {
    const el = $("#dalyBreakdown"); if (!el) return;
    const max = Math.max(...D.burden.breakdown.map(b => b.dalys));
    el.innerHTML = D.burden.breakdown.map(b =>
      `<div class="daly-row reveal"><div class="daly-row__cause">${b.cause}</div>
        <div class="daly-row__track"><div class="daly-row__fill" data-w="${(b.dalys/max)*100}"></div></div>
        <div class="daly-row__val" data-count="${b.dalys}">0</div></div>`).join("");
  })();

  // solutions (with source→path→receiver framing)
  (function () {
    const el = $("#solutionsGrid"); if (!el) return;
    el.innerHTML = D.solutions.map((s,i) =>
      `<article class="solution reveal" style="transition-delay:${i*100}ms">
        <div class="solution__scale">${s.scale}</div>
        <div class="solution__framing">${s.framing}</div>
        <ul>${s.items.map(it=>`<li>${it}</li>`).join("")}</ul>
      </article>`).join("");
  })();

  // CHARMED
  (function () {
    const el = $("#charmedChart"); if (!el) return;
    const b = D.baltimore, scaleMax = 80, whoLeft = (45/scaleMax)*100;
    el.innerHTML = b.sites.map(s =>
      `<div class="charmed-row reveal"><div class="charmed-row__name">${s.name}</div>
        <div class="charmed-row__track"><div class="charmed-row__fill" data-w="${(s.lnight/scaleMax)*100}">${s.lnight} dB</div>
        <div class="charmed-row__who" style="left:${whoLeft}%"></div></div></div>`).join("");
    if ($("#charmedTitle")) $("#charmedTitle").textContent = "Measured on the street.";
    if ($("#charmedBlurb")) $("#charmedBlurb").innerHTML = b.hasRealData
      ? `Measured night-time levels (L<sub>night</sub>) from the author's co-located noise + air network across Howard County, Maryland. Locations are approximate to protect residents.`
      : `The author's own co-located deployment across Howard County, Maryland — an NSRT WM4k noise meter beside a PurpleAir air sensor at each of five homes (the same network mapped on the “Where they meet” site). Locations are approximate (offset to protect residents) and the night-time levels below are <em>representative placeholders</em> until the live export is plugged in; the WHO night-noise guideline of 45&nbsp;dB is marked for reference.`;
    if ($("#charmedDisclaimer")) $("#charmedDisclaimer").textContent = b.hasRealData ? "· approximate locations · measured field data" : "· approximate locations · illustrative values, awaiting live export";

    // provenance stamp (real "last updated" date + measured night + instrument)
    const head = document.querySelector(".charmed__head");
    if (head && b.generatedAt) {
      const when = new Date(b.generatedAt);
      const fmt = (d) => d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
      const night = b.nightOf ? new Date(b.nightOf + "T00:00:00") : null;
      const bits = [];
      if (b.hasRealData) {
        bits.push(`<strong>Live field data</strong>`);
        if (night) bits.push(`night of ${fmt(night)}`);
        bits.push(`${b.realSiteCount || b.sites.length}/${b.sites.length} sensors reporting`);
        if (b.instrument) bits.push(b.instrument);
      } else {
        bits.push(`Illustrative — awaiting live export`);
      }
      bits.push(`generated ${fmt(when)}`);
      const stamp = document.createElement("p");
      stamp.className = "charmed__provenance" + (b.hasRealData ? " is-live" : "");
      stamp.innerHTML = `<span class="charmed__provdot" aria-hidden="true"></span>` + bits.join(" · ");
      head.appendChild(stamp);
    }
  })();

  // WHO table
  (function () {
    const tb = $("#whoTable tbody"); if (!tb) return;
    tb.innerHTML = D.whoGuidelines.map(g => `<tr><td>${g.source}</td><td>${g.lden}</td><td>${g.lnight!=null?g.lnight:"—"}</td></tr>`).join("");
  })();

  // references (DOI → clickable)
  (function () {
    const el = $("#refList"); if (!el) return;
    el.innerHTML = D.references.map(r => {
      const tag = r.doi
        ? `<a class="tag" href="https://doi.org/${r.doi}" target="_blank" rel="noopener">${r.tag} ↗</a>`
        : `<span class="tag">${r.tag}</span>`;
      return `<li>${tag}<span>${r.text}</span></li>`;
    }).join("");
  })();

  // methods & limitations
  (function () { const el = $("#methodsList"); if (el && D.methods) el.innerHTML = D.methods.map(m => `<li>${m}</li>`).join(""); })();

  // field-data provenance line in the Sources block
  (function () {
    const host = document.querySelector(".about__sources"); const b = D.baltimore;
    if (!host || !b.generatedAt) return;
    const fmt = (d) => d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
    const when = fmt(new Date(b.generatedAt));
    const p = document.createElement("p");
    p.className = "muted-note about__datanote";
    p.innerHTML = b.hasRealData
      ? `<strong style="color:var(--good)">●</strong> Field measurements (${b.instrument || "NSRT WM4k"}) from the author's CHARMED deployment${b.nightOf ? `, night of ${fmt(new Date(b.nightOf + "T00:00:00"))}` : ""}. Snapshot generated ${when}.`
      : `Field-sensor figures shown here are illustrative placeholders pending the live CHARMED export (snapshot generated ${when}).`;
    host.appendChild(p);
  })();

  // recurring field notes (evidence-anchored; each cites a source in the references)
  (function () {
    if (!D.fieldNotes) return;
    D.fieldNotes.beats.forEach(b => {
      const el = document.querySelector(`[data-thread="${b.at}"]`);
      if (!el) return;
      const label = `Field note${b.src ? ` <span class="thread__src">${b.src}</span>` : ""}`;
      el.innerHTML = `<span class="thread__label">${label}</span><p>${b.text}</p>` +
        (b.at === "soundscape" ? `<p class="thread__note">${D.fieldNotes.intro}</p>` : "");
    });
  })();

  // glossary tooltips
  (function () {
    if (!D.glossary) return;
    $$("[data-term]").forEach(el => {
      const def = D.glossary[el.dataset.term];
      if (!def) return;
      el.setAttribute("data-def", def);
      el.setAttribute("tabindex", "0");
      el.setAttribute("role", "note");
    });
  })();

  // author
  (function () {
    const a = D.author;
    if ($("#authorLine")) $("#authorLine").textContent = `${a.name} — ${a.role}`;
    if ($("#authorBio")) {
      const aff = a.affiliation + (a.school ? " · " + a.school : "");
      let html = `${aff}. This piece accompanies ${a.project} — currently ${a.bio}`;
      if (a.pi) html += ` Advised by ${a.pi}.`;
      if (a.contact) { const href = a.contact.includes("@") ? `mailto:${a.contact}` : a.contact; html += ` <a href="${href}">${a.contact}</a>`; }
      $("#authorBio").innerHTML = html;
    }
    const host = document.querySelector(".about__author");
    if (host && !host.querySelector(".sisters")) host.insertAdjacentHTML("beforeend",
      `<p class="sisters">One project, three ways in — <strong>Noise</strong> · <a href="air/index.html">Air</a> · <a href="combined/index.html">Where they meet</a> · <a href="index.html">Start here →</a></p>`);
  })();

  if ($("#ihdStat")) $("#ihdStat").textContent = "+" + D.body.ihdRiskPer10db;

  /* =====================================================================
     2. CANVAS VISUALIZATIONS
     ===================================================================== */
  const vizMap = new Map();
  function makeViz(sel, Cls) { const c = $(sel); if (!c) return null; const inst = new Cls(c); inst.draw(); vizMap.set(c, inst); return inst; }
  const heroViz       = makeViz('[data-viz="hero"]', V.Hero);
  const soundscapeViz = makeViz('[data-viz="soundscape"]', V.Soundscape);
  const waveViz       = makeViz('[data-viz="wave"]', V.Wave);
  const awViz         = makeViz('[data-viz="aweight"]', V.AWeighting);
  const gaugeViz      = makeViz('[data-viz="gauge"]', V.Gauge);
  const decayViz      = makeViz('[data-viz="decay"]', V.Decay);
  const pulseViz      = makeViz('[data-viz="pulse"]', V.Pulse);
  const hypnoViz      = makeViz('[data-viz="hypnogram"]', V.Hypnogram);
  const doseViz       = makeViz('[data-viz="dose"]', V.DoseResponse);
  const blockViz      = makeViz('[data-viz="block"]', V.BlockSim);
  const earViz        = makeViz('[data-viz="ear"]', V.EarZoom);
  const dotsViz       = makeViz('[data-viz="dots"]', V.DalyDots);

  const vizObserver = new IntersectionObserver((entries) => {
    entries.forEach(e => { const inst = vizMap.get(e.target); if (!inst) return; e.isIntersecting ? inst.start() : inst.stop(); });
  }, { threshold: 0.01 });
  vizMap.forEach((_, el) => vizObserver.observe(el));

  /* =====================================================================
     3. INTERACTIVE TOOLS
     ===================================================================== */
  // NIOSH safe-exposure time (3-dB exchange rate)
  function safeTime(db) {
    if (db < D.auditory.relLevel) return null;
    const hours = D.auditory.relHours / Math.pow(2, (db - D.auditory.relLevel) / D.auditory.exchangeRate);
    if (hours >= 1) return (hours >= 2 ? Math.round(hours) : hours.toFixed(1)) + " hours";
    const min = hours * 60;
    if (min >= 1) return (min >= 10 ? Math.round(min) : min.toFixed(1)) + " min";
    return Math.max(1, Math.round(min * 60)) + " seconds";
  }

  // 3a. decibel gauge
  (function () {
    const slider = $("#dbSlider"); if (!slider || !gaugeViz) return;
    const valEl = $("#dbValue"), labEl = $("#dbLabel"), noteEl = $("#dbNote");
    const nearest = v => D.decibelScale.reduce((best, e) => Math.abs(e.db - v) < Math.abs(best.db - v) ? e : best);
    function update() {
      const v = +slider.value, e = nearest(v);
      valEl.textContent = v; labEl.textContent = e.label;
      const st = safeTime(v);
      noteEl.innerHTML = e.note + (st ? ` <strong style="color:var(--accent)">Safe for ~${st}.</strong>` : "");
      valEl.style.color = v < 55 ? COL.text : v < 85 ? COL.amber : COL.accent;
      gaugeViz.setValue(v);
    }
    slider.addEventListener("input", update); update();
  })();

  // 3b. interactive sound wave
  (function () {
    const f = $("#waveFreq"), a = $("#waveAmp"); if (!f || !waveViz) return;
    const fOut = $("#waveFreqOut"), aOut = $("#waveAmpOut");
    function update() {
      const fv = +f.value, av = +a.value;
      waveViz.setParams({ freq: fv, amp: av / 100 });
      fOut.textContent = fv <= 5 ? "low pitch" : fv <= 11 ? "mid pitch" : "high pitch";
      aOut.textContent = av <= 30 ? "faint" : av <= 70 ? "moderate" : "loud";
    }
    f.addEventListener("input", update); a.addEventListener("input", update); update();
  })();

  // 3c. distance-decay
  (function () {
    const slider = $("#distSlider"); if (!slider || !decayViz) return;
    const out = $("#distOut"), dbEl = $("#decayDb"), cmpEl = $("#decayCmp");
    const segBtns = $$('[data-source]'), barrier = $("#barrierToggle"), ph = D.physics, WHO = 53;
    let source = "line";
    function compute() {
      const d = +slider.value, factor = source === "point" ? 20 : 10;
      let db = ph.referenceLevel - factor * Math.log10(d / ph.referenceDistance);
      if (barrier.checked) db -= ph.barrierAttenuation;
      db = Math.max(0, db);
      out.textContent = d + " m"; dbEl.textContent = Math.round(db);
      decayViz.setParams({ distance: d, barrier: barrier.checked });
      const diff = db - WHO;
      if (diff > 0.5) { cmpEl.textContent = `${Math.round(diff)} dB over the WHO road-traffic guideline (53 dB Lden)`; cmpEl.className = "decay-result__cmp over"; }
      else { cmpEl.textContent = `within the WHO road-traffic guideline (53 dB Lden)`; cmpEl.className = "decay-result__cmp under"; }
    }
    slider.addEventListener("input", compute);
    barrier.addEventListener("change", compute);
    segBtns.forEach(b => b.addEventListener("click", () => { segBtns.forEach(x => x.classList.remove("is-active")); b.classList.add("is-active"); source = b.dataset.source; compute(); }));
    compute();
  })();

  // 3d. dose-response
  (function () {
    const slider = $("#doseSlider"); if (!slider || !doseViz) return;
    const out = $("#doseOut"), haEl = $("#doseHA"), fn = D.doseResponse.roadHA;
    const ha = L => clamp(fn.a + fn.b * L + fn.c * L * L, 0, 100);
    function update() { const v = +slider.value; out.textContent = v + " dB"; haEl.textContent = Math.round(ha(v)); doseViz.setLden(v); }
    slider.addEventListener("input", update); update();
  })();

  // 3e. sleep / hypnogram
  (function () {
    if (!hypnoViz) return;
    const btns = $$('[data-night]'), cap = $("#sleepCaption");
    const captions = {
      quiet: "A protected night: the body descends into deep, slow-wave sleep and cycles smoothly through REM. This is when memory consolidates, hormones reset, and the cardiovascular system recovers.",
      noisy: "The same body under city noise. Passing traffic triggers repeated arousals — brief jumps toward waking (marked in red). Deep and REM sleep are cut short. You may not remember a single waking, yet the restorative architecture of the night is shredded."
    };
    function set(n) { btns.forEach(x => x.classList.toggle("is-active", x.dataset.night === n)); hypnoViz.setNight(n); hypnoViz.start(); cap.textContent = captions[n]; }
    btns.forEach(b => b.addEventListener("click", () => set(b.dataset.night)));
    set("quiet");
  })();

  /* =====================================================================
     4. REVEAL + count-ups + chart fills
     ===================================================================== */
  function countUp(el, to, dur) {
    if (REDUCED) { el.textContent = commas(to); return; }
    const start = performance.now();
    (function tick(now) {
      const t = clamp((now - start) / dur, 0, 1), e = 1 - Math.pow(1 - t, 3);
      el.textContent = commas(to * e);
      if (t < 1) requestAnimationFrame(tick);
    })(performance.now());
  }

  $$(".step, .feature, .minicard, .charmed, .closing, .justice-quote, .stressors, .burden, .organ, .about__author, .about__guidelines, .about__sources")
    .forEach(el => el.classList.add("reveal"));

  const revealObs = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add("is-in");
      revealObs.unobserve(e.target);
      $$("[data-w]", e.target).forEach((bar, i) => { const w = bar.getAttribute("data-w") + "%"; if (REDUCED) bar.style.width = w; else setTimeout(() => bar.style.width = w, 120 + i * 80); });
      $$("[data-count]", e.target).forEach((n, i) => setTimeout(() => countUp(n, +n.getAttribute("data-count"), 1300), 150 + i * 60));
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });

  $$(".reveal, .vuln-card, .solution, .nb, .daly-row, .charmed-row").forEach(el => { el.classList.add("reveal"); revealObs.observe(el); });

  /* =====================================================================
     5. SCROLL-DRIVEN: progress, chapter nav, soundscape intensity
     ===================================================================== */
  const progressBar = $("#progressBar");
  const navLinks = $$("#chapterNav a");
  const chapters = navLinks.map(a => $("#" + a.dataset.target)).filter(Boolean);
  const soundSection = $("#soundscape");
  const earSection = $("#ear");
  const labelFor = db => db < 35 ? "a quiet night" : db < 45 ? "a calm street" : db < 55 ? "a waking suburb" : db < 65 ? "morning traffic" : db < 75 ? "a passing bus" : "the roar of rush hour";

  let ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      const scrollY = window.scrollY || window.pageYOffset;
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      if (progressBar) progressBar.style.width = clamp(scrollY / docH, 0, 1) * 100 + "%";

      const mid = scrollY + window.innerHeight * 0.4;
      let active = -1;
      chapters.forEach((c, i) => { if (c.offsetTop <= mid) active = i; });
      navLinks.forEach((a, i) => a.classList.toggle("is-active", i === active));

      // ambient per-chapter colour shift (seamless theme transition)
      const cid = active >= 0 ? chapters[active].id : "soundscape";
      if (document.body.dataset.chapter !== cid) {
        document.body.dataset.chapter = cid;
        document.documentElement.style.setProperty("--amb", THEME[cid] || THEME._default);
      }

      if (soundSection && soundscapeViz) {
        const rect = soundSection.getBoundingClientRect();
        const prog = clamp(-rect.top / (rect.height - window.innerHeight), 0, 1);
        soundscapeViz.setProgress(prog);
        const db = Math.round(lerp(28, 90, prog));
        const dbEl = $("#ambientDb"), labEl = $("#ambientLabel"), meter = $(".soundscape__meter");
        if (dbEl) dbEl.textContent = db;
        if (labEl) labEl.textContent = labelFor(db);
        if (meter) { const valEl = $(".soundscape__meter-val", meter); if (valEl) valEl.style.color = db < 50 ? COL.text : db < 70 ? COL.amber : COL.accent; }
      }

      if (earSection && earViz) {
        const r = earSection.getBoundingClientRect();
        earViz.setProgress(clamp(-r.top / (r.height - window.innerHeight), 0, 1));
      }
      ticking = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* =====================================================================
     6. RESIZE
     ===================================================================== */
  let rT;
  window.addEventListener("resize", () => {
    clearTimeout(rT);
    rT = setTimeout(() => { vizMap.forEach(inst => inst.resize()); if (hasGSAP) ScrollTrigger.refresh(); onScroll(); }, 160);
  });

  /* =====================================================================
     7. GSAP enhancement — hero parallax
     ===================================================================== */
  if (hasGSAP && !REDUCED) {
    gsap.to(".hero__inner", { yPercent: 18, opacity: 0.2, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    // gentle parallax on the inline tool/visual panels for depth (scrub:true = no lag)
    $$(".feature__viz").forEach(el => gsap.fromTo(el, { yPercent: 4 }, { yPercent: -4, ease: "none", scrollTrigger: { trigger: el.closest(".feature") || el, start: "top bottom", end: "bottom top", scrub: true } }));
  }

  /* =====================================================================
     8. Reduced-motion notice
     ===================================================================== */
  if (REDUCED) { const n = $("#rmNote"); if (n) { n.hidden = false; setTimeout(() => n.hidden = true, 6000); } }

  /* =====================================================================
     9. AUDIO DEMOS (user-initiated)
     ===================================================================== */
  (function audioUI() {
    const A = window.NoiseAudio;
    const stopBtn = $("#audioStop");
    if (!A || !A.supported) { $$("[data-audio]").forEach(el => el.style.display = "none"); return; }
    let playingBtn = null;
    function clearPlaying() {
      if (playingBtn) { playingBtn.classList.remove("is-playing"); if (playingBtn.dataset.label) playingBtn.textContent = playingBtn.dataset.label; playingBtn = null; }
    }
    A.onState(playing => { if (stopBtn) stopBtn.hidden = !playing; if (!playing) clearPlaying(); });
    if (stopBtn) stopBtn.addEventListener("click", () => A.stopAll());

    $$('[data-act]').forEach(btn => {
      if (!btn.dataset.label) btn.dataset.label = btn.textContent;
      btn.addEventListener("click", () => {
        const act = btn.dataset.act;
        if (act === "tinnitus") {
          const on = A.toggleTinnitus(); clearPlaying();
          if (on) { btn.classList.add("is-playing"); btn.textContent = "■ Stop tinnitus"; playingBtn = btn; }
          return;
        }
        if (act === "tone") { const f = $("#waveFreq") ? +$("#waveFreq").value : 6; A.playTone(Math.round(150 * Math.pow(2, (f - 1) / 2.4)), 2.2); }
        else if (act === "sweep") { const hint = $("#sweepHz"); A.playSweep(120, 15000, 7, hz => { if (hint) hint.textContent = hz ? hz + " Hz" : "click to play · uses sound"; }); }
        else if (act === "loud") { A.playLoudness(+btn.dataset.db, 2.6); }
        else if (act === "mask") { A.playMasking(7); }
        else if (act === "truck") { A.playTruckPass(4.6); }
        clearPlaying(); btn.classList.add("is-playing"); playingBtn = btn;
      });
    });
  })();

  /* =====================================================================
     10. LIVE SOUND-LEVEL METER — IEC 61672-informed:
        · A / C / Z frequency weighting (analytic transfer functions)
        · Fast / Slow exponential time-weighting (τ = 125 ms / 1 s)
        · Leq (energy time-average), Lmax (time-weighted), L10/L50/L90 (statistics)
        · true one-third-octave band spectrum (IEC 61260) + spectrogram
        · one-tap calibration to a known reference. All local; nothing sent.
     ===================================================================== */
  (function micUI() {
    const A = window.NoiseAudio;
    const tool = $(".mic-tool"); if (!tool || !A) return;
    const btn = $("#micBtn"), stop = $("#micStop"), reset = $("#micReset"), bar = $("#micBar"), val = $("#micVal");
    const cvs = $("#micSpectro"), oct = $("#micOctave");
    const leqEl = $("#slmLeq"), maxEl = $("#slmMax"), l10El = $("#slmL10"), l50El = $("#slmL50"), l90El = $("#slmL90");
    const wtLabel = $("#slmWtLabel"), twLabel = $("#slmTwLabel"), overloadEl = $("#slmOverload");
    if (!A.micSupported) { if (btn) { btn.textContent = "Microphone not available"; btn.disabled = true; } return; }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    // IEC 61260 one-third-octave nominal centre frequencies (25 Hz … 16 kHz)
    const THIRDS = [25,31.5,40,50,63,80,100,125,160,200,250,315,400,500,630,800,1000,1250,1600,2000,2500,3150,4000,5000,6300,8000,10000,12500,16000];
    const TAU = { F: 0.125, S: 1.0 };                    // Fast / Slow time constants (s)
    const LFLOOR = 15;                                   // meter's lower usable limit (dB) — clamps digital silence
    // IEC 61672 analytic frequency-weighting gains (dB) at frequency f
    const wA = (f) => { const f2=f*f; const r=(12194*12194*f2*f2)/((f2+20.6*20.6)*Math.sqrt((f2+107.7*107.7)*(f2+737.9*737.9))*(f2+12194*12194)); return 20*Math.log10(r)+2.00; };
    const wC = (f) => { const f2=f*f; const r=(12194*12194*f2)/((f2+20.6*20.6)*(f2+12194*12194)); return 20*Math.log10(r)+0.06; };
    const WT = { A: wA, C: wC, Z: () => 0 };
    const TWLABEL = { F: "Fast", S: "Slow" };

    let analyser = null, raf3 = null, sctx = null, octx = null;
    let weighting = "A", timeW = "F";
    let Ptw = 0, leqSum = 0, leqTime = 0, lmax = 0, hist = [], metricTick = 0, lastT = 0;

    function resetStats() { Ptw = 0; leqSum = 0; leqTime = 0; lmax = 0; hist = []; }
    function sizeC(c) { const r = c.getBoundingClientRect(); c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr); const x = c.getContext("2d"); x.setTransform(1,0,0,1,0,0); x.fillStyle = "#0B111A"; x.fillRect(0,0,c.width,c.height); return x; }
    function specColor(v) {
      if (v < 0.02) return "#0B111A";
      const s = [[11,17,26],[58,110,165],[106,160,220],[255,180,84],[255,46,77]];
      const t = clamp(v,0,1)*(s.length-1), i = Math.floor(t), f = t-i, a = s[i], b = s[Math.min(s.length-1,i+1)];
      return `rgb(${Math.round(a[0]+(b[0]-a[0])*f)},${Math.round(a[1]+(b[1]-a[1])*f)},${Math.round(a[2]+(b[2]-a[2])*f)})`;
    }
    // Ln = level exceeded n% of the time → sorted ascending, take the (1 − n)-fractile
    function levelExceeded(arr, n) { if (!arr.length) return 0; const s = [...arr].sort((a,b)=>a-b); return s[clamp(Math.round((1-n)*(s.length-1)),0,s.length-1)]; }

    // calibration offset (dBFS → dB SPL), persisted; one-tap calibrate-to-reference
    const calEl = $("#micCal"), calOut = $("#micCalOut"), refEl = $("#micRef"), calBtn = $("#micCalBtn");
    let calOffset = 96;
    try { const sv = localStorage.getItem("noiseCal"); if (sv != null) calOffset = +sv; } catch (e) {}
    function setCal(v) { calOffset = clamp(v, 40, 130); if (calEl) calEl.value = calOffset; if (calOut) calOut.textContent = calOffset.toFixed(1); try { localStorage.setItem("noiseCal", String(calOffset)); } catch (e) {} }
    setCal(calOffset);
    if (calEl) calEl.addEventListener("input", () => setCal(+calEl.value));
    if (calBtn) calBtn.addEventListener("click", () => { const ref = parseFloat(refEl && refEl.value); const cur = parseFloat(val.textContent); if (isFinite(ref) && isFinite(cur)) { setCal(calOffset + (ref - cur)); if (refEl) refEl.value = ""; } });

    // weighting / time-weighting selectors
    $$('[data-wt]').forEach(b => b.addEventListener("click", () => { $$('[data-wt]').forEach(x => x.classList.remove("is-active")); b.classList.add("is-active"); weighting = b.dataset.wt; if (wtLabel) wtLabel.textContent = weighting; resetStats(); }));
    $$('[data-tw]').forEach(b => b.addEventListener("click", () => { $$('[data-tw]').forEach(x => x.classList.remove("is-active")); b.classList.add("is-active"); timeW = b.dataset.tw; if (twLabel) twLabel.textContent = TWLABEL[timeW]; }));

    async function start() {
      try {
        analyser = await A.startMic();
        tool.classList.add("is-live"); stop.hidden = false; if (reset) reset.hidden = false;
        sctx = sizeC(cvs); octx = sizeC(oct);
        const bins = analyser.frequencyBinCount;
        const fbins = new Float32Array(bins);
        const sr = analyser.context.sampleRate, binHz = sr / analyser.fftSize;
        const Wc = cvs.width, Hc = cvs.height, col = Math.max(2, Math.round(2*dpr));
        const Wo = oct.width, Ho = oct.height;
        // precompute the FFT-bin span of each one-third-octave band (edges = fc·2^±1/6)
        const bands = THIRDS.map(fc => ({ fc, lo: Math.max(1, Math.floor((fc/Math.pow(2,1/6))/binHz)), hi: Math.min(bins-1, Math.ceil((fc*Math.pow(2,1/6))/binHz)) }));
        resetStats(); lastT = performance.now(); metricTick = 0;

        const loop = () => {
          raf3 = requestAnimationFrame(loop);
          const now = performance.now(); let dt = (now - lastT) / 1000; lastT = now; if (!(dt > 0) || dt > 0.5) dt = 1/60;
          analyser.getFloatFrequencyData(fbins);
          const wf = WT[weighting];
          // ---- broadband frequency-weighted level (linear power domain) ----
          let pw = 0, peak = -Infinity;
          for (let k = 1; k < bins; k++) {
            const f = k * binHz; if (f < 10 || f > 20000) continue;
            const db = fbins[k]; if (!isFinite(db)) continue;
            if (db > peak) peak = db;
            pw += Math.pow(10, (db + wf(f)) / 10);
          }
          let Linst = 10 * Math.log10(pw + 1e-20) + calOffset;
          if (!(Linst >= LFLOOR)) Linst = LFLOOR;        // clamp silence / under-range (NaN-safe)
          // ---- exponential Fast/Slow time-weighting (in the power domain) ----
          const Pinst = Math.pow(10, Linst / 10);
          const a = 1 - Math.exp(-dt / TAU[timeW]);
          Ptw = Ptw > 0 ? Ptw + a * (Pinst - Ptw) : Pinst;
          const Ltw = 10 * Math.log10(Ptw + 1e-20);
          // ---- Leq (linear energy time-average) + Lmax + statistics ----
          leqSum += Pinst * dt; leqTime += dt;
          if (Ltw > lmax) lmax = Ltw;
          hist.push(Ltw); if (hist.length > 4000) hist.shift();
          val.textContent = Ltw.toFixed(1);
          bar.style.width = clamp((Ltw - 20) / 90 * 100, 0, 100) + "%";
          val.style.color = Ltw < 55 ? COL.text : Ltw < 85 ? COL.amber : COL.accent;
          if (overloadEl) overloadEl.hidden = !(peak > -1.0);   // clipping near 0 dBFS
          if ((metricTick++ % 10) === 0) {
            const Leq = 10 * Math.log10(leqSum / Math.max(1e-6, leqTime));
            leqEl.textContent = Leq.toFixed(1); maxEl.textContent = lmax.toFixed(1);
            l10El.textContent = levelExceeded(hist, 0.10).toFixed(1);
            l50El.textContent = levelExceeded(hist, 0.50).toFixed(1);
            l90El.textContent = levelExceeded(hist, 0.90).toFixed(1);
          }
          // ---- true one-third-octave band levels ----
          octx.fillStyle = "#0B111A"; octx.fillRect(0,0,Wo,Ho);
          const bw = Wo / bands.length;
          bands.forEach((band, bi) => {
            let acc = 0; for (let k = band.lo; k <= band.hi; k++) { const db = fbins[k]; if (isFinite(db)) acc += Math.pow(10, (db + wf(k*binHz)) / 10); }
            const bl = 10 * Math.log10(acc + 1e-20) + calOffset;
            const v = clamp((bl - 15) / 90, 0, 1);         // map ~15..105 dB → 0..1
            const bh = v * Ho * 0.9;
            octx.fillStyle = specColor(v);
            octx.fillRect(bi*bw + bw*0.14, Ho - bh, bw*0.72, bh);
          });
          // ---- spectrogram (scroll left, new float-dB column on the right) ----
          sctx.globalCompositeOperation = "copy"; sctx.drawImage(cvs, -col, 0); sctx.globalCompositeOperation = "source-over";
          for (let y = 0; y < Hc; y += 2) { const frac = 1 - y/Hc; const bin = Math.min(bins-1, Math.floor(Math.pow(frac,1.7)*bins*0.9)); const db = fbins[bin]; const v = clamp((db + 90) / 90, 0, 1); sctx.fillStyle = specColor(v); sctx.fillRect(Wc-col, y, col, 2); }
        };
        loop();
      } catch (e) { tool.classList.remove("is-live"); btn.disabled = false; btn.textContent = "🎙 Microphone blocked — click to retry"; }
    }
    function end() { if (raf3) cancelAnimationFrame(raf3); raf3 = null; A.stopMic(); tool.classList.remove("is-live"); stop.hidden = true; if (reset) reset.hidden = true; }
    btn.addEventListener("click", start);
    stop.addEventListener("click", end);
    if (reset) reset.addEventListener("click", resetStats);
  })();

  /* =====================================================================
     11. AMBIENT layer (per-chapter colour, set in onScroll)
     ===================================================================== */
  (function ambient() {
    const a = document.createElement("div"); a.id = "ambient"; a.setAttribute("aria-hidden", "true");
    document.body.insertBefore(a, document.body.firstChild);
    document.documentElement.style.setProperty("--amb", THEME.soundscape);
  })();

  /* =====================================================================
     12. NATIVE SCROLL + smooth anchor jumps
     Smooth-scroll libraries (Lenis) were removed — they hijack the wheel and
     feel heavy/"sticky". Scrolling is now fully native; only anchor-link jumps
     are eased (via scrollIntoView). ScrollTrigger runs on native scroll.
     ===================================================================== */
  const lenis = null;
  $$('a[href^="#"]').forEach(a => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href"); if (id.length < 2) return;
      const t = document.querySelector(id); if (!t) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(t);
      else t.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth" });
    });
  });

  /* =====================================================================
     13. Scrubbed cascade sequence + preloader
     ===================================================================== */
  if (hasGSAP && !REDUCED) {
    const items = $$("#cascadeList li");
    if (items.length) {
      gsap.set(items, { opacity: 0.22 });
      items.forEach(li => gsap.to(li, { opacity: 1, ease: "none", scrollTrigger: { trigger: li, start: "top 80%", end: "top 48%", scrub: true } }));
    }
  }

  (function preloader() {
    const pre = $("#preloader"); if (!pre) return;
    const cvs = $("#preloaderWave");
    let raf2 = null, done = false;
    function hide() { if (done) return; done = true; if (raf2) cancelAnimationFrame(raf2); pre.classList.add("is-done"); setTimeout(() => pre.remove(), 900); }
    if (REDUCED) { hide(); return; }
    if (cvs) {
      const ctx = cvs.getContext("2d"), dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = cvs.getBoundingClientRect(); cvs.width = r.width * dpr; cvs.height = r.height * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      let f = 0;
      (function loop() {
        raf2 = requestAnimationFrame(loop); f++;
        ctx.clearRect(0, 0, r.width, r.height);
        const cy = r.height / 2, span = r.height * 0.10;
        ctx.beginPath();
        for (let x = 0; x <= r.width; x += 4) { const p = x / r.width; const y = cy + Math.sin(p * Math.PI) * span * Math.sin(p * Math.PI * 6 + f * 0.06); x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
        ctx.strokeStyle = "rgba(106,160,220,0.45)"; ctx.lineWidth = 1.5; ctx.stroke();
      })();
    }
    window.addEventListener("load", () => setTimeout(hide, 600));
    setTimeout(hide, 2000);
  })();

  /* =====================================================================
     14. BLOCK SIMULATOR
     ===================================================================== */
  (function blockSim() {
    const sim = blockViz; if (!sim) return;
    const homeEl = $("#bsHome"), cmpEl = $("#bsCmp"), lvlOut = $("#bsLevelOut"), cvs = $("#blockCanvas");
    sim.onUpdate = (db) => {
      homeEl.textContent = Math.round(db);
      const diff = db - 53;
      if (diff > 0.5) { cmpEl.textContent = `${Math.round(diff)} dB over the WHO road guideline (53)`; cmpEl.className = "decay-result__cmp over"; }
      else { cmpEl.textContent = "within the WHO road guideline (53)"; cmpEl.className = "decay-result__cmp under"; }
    };
    $$('[data-bsrc]').forEach(b => b.addEventListener("click", () => { $$('[data-bsrc]').forEach(x => x.classList.remove("is-active")); b.classList.add("is-active"); sim.setOpts({ source: b.dataset.bsrc }); }));
    const lvl = $("#bsLevel"); if (lvl) lvl.addEventListener("input", () => { lvlOut.textContent = lvl.value + " dB"; sim.setOpts({ level: +lvl.value }); });
    const bb = $("#bsBarrier"); if (bb) bb.addEventListener("change", e => sim.setOpts({ barrier: e.target.checked }));
    const bt = $("#bsTrees"); if (bt) bt.addEventListener("change", e => sim.setOpts({ trees: e.target.checked }));
    if (cvs) cvs.addEventListener("click", (e) => { const r = cvs.getBoundingClientRect(); sim.setOpts({ hx: clamp((e.clientX - r.left) / r.width, 0, 1), hy: clamp((e.clientY - r.top) / r.height, 0, 1) }); });
    sim.setOpts({}); // recompute so onUpdate fires for the initial readout
  })();

  /* =====================================================================
     15. MIC-REACTIVE HERO ("the site listens to your room")
     ===================================================================== */
  (function heroReactive() {
    const A = window.NoiseAudio, btn = $("#heroMic");
    if (!btn) return;
    if (!A || !A.micSupported || !heroViz) { btn.style.display = "none"; return; }
    let analyser = null, raf = null, on = false, data = null;
    async function turnOn() {
      try {
        analyser = await A.startMic(); data = new Uint8Array(analyser.fftSize); on = true;
        btn.textContent = "🎙 Listening — click to stop"; btn.classList.add("is-playing");
        const title = $(".hero__title");
        let smooth = 0;
        const loop = () => { raf = requestAnimationFrame(loop); analyser.getByteTimeDomainData(data);
          let s = 0; for (let i = 0; i < data.length; i++) { const v = (data[i] - 128) / 128; s += v * v; }
          const lvl = clamp(Math.sqrt(s / data.length) * 6, 0, 1);
          heroViz.setLevel(lvl);
          smooth += (lvl - smooth) * 0.35;
          // the title physically trembles with the room — the thesis, made literal
          if (title && !REDUCED) {
            const j = smooth * 3.4;
            title.style.transform = `translate(${(Math.random()-0.5)*j}px, ${(Math.random()-0.5)*j}px)`;
            title.style.textShadow = `0 0 ${6 + smooth*26}px rgba(255,46,77,${0.12 + smooth*0.5})`;
          } };
        loop();
      } catch (e) { btn.textContent = "🎙 Microphone blocked"; }
    }
    function turnOff() { if (raf) cancelAnimationFrame(raf); raf = null; on = false; A.stopMic(); heroViz.setLevel(0); const title = $(".hero__title"); if (title) { title.style.transform = ""; title.style.textShadow = ""; } btn.textContent = "🎙 Let the site listen to your room"; btn.classList.remove("is-playing"); }
    btn.addEventListener("click", () => on ? turnOff() : turnOn());
  })();

  /* =====================================================================
     16. "YOUR NIGHT" personal estimator + share card
     ===================================================================== */
  (function yourNight() {
    const sel = $("#ynStreet"); if (!sel || !D.exposureModel) return;
    const M = D.exposureModel, dist = $("#ynDist"), distOut = $("#ynDistOut"), card = $("#ynCard"), note = $("#ynNote");
    let win = "closed";
    sel.innerHTML = M.streets.map(s => `<option value="${s.id}">${s.label}</option>`).join("");
    if (note) note.textContent = M.note;
    function estimate() {
      const st = M.streets.find(s => s.id === sel.value) || M.streets[0];
      const d = +dist.value;
      let L = st.base - 10 * Math.log10(Math.max(d, M.refDistance) / M.refDistance);
      L -= (win === "closed" ? M.windowClosed : M.windowOpen);
      return Math.max(20, L);
    }
    function colorFor(L) { return L < 45 ? "#2FD3A0" : L < 55 ? "#FFB454" : "#FF2E4D"; }
    function drawCard(L) {
      const x = card.getContext("2d"), W = card.width, H = card.height;
      x.clearRect(0, 0, W, H);
      x.fillStyle = "#0B111A"; x.fillRect(0, 0, W, H);
      x.strokeStyle = "rgba(255,255,255,0.10)"; x.lineWidth = 2; x.strokeRect(10, 10, W - 20, H - 20);
      x.textAlign = "left";
      x.fillStyle = "#FF2E4D"; x.font = '600 13px "JetBrains Mono", monospace'; x.fillText("YOUR ESTIMATED NIGHT", 40, 60);
      const c = colorFor(L);
      x.fillStyle = c; x.font = '300 104px Fraunces, Georgia, serif';
      const num = String(Math.round(L)); x.fillText(num, 38, 168);
      const nw = x.measureText(num).width;
      x.fillStyle = "#AEB9C8"; x.font = '400 22px Fraunces, Georgia, serif'; x.fillText("dB  L night (est.)", 50 + nw, 168);
      // scale bar 30..75
      const bx = 40, by = 218, bw = W - 80, bh = 16, lo = 30, hi = 75;
      const g = x.createLinearGradient(bx, 0, bx + bw, 0);
      g.addColorStop(0, "#3A6EA5"); g.addColorStop(0.5, "#FFB454"); g.addColorStop(1, "#FF2E4D");
      x.fillStyle = g; x.fillRect(bx, by, bw, bh);
      const whoX = bx + bw * clamp((45 - lo) / (hi - lo), 0, 1);
      x.strokeStyle = "#E9EEF4"; x.lineWidth = 2; x.beginPath(); x.moveTo(whoX, by - 6); x.lineTo(whoX, by + bh + 6); x.stroke();
      x.fillStyle = "#E9EEF4"; x.font = '10px "JetBrains Mono", monospace'; x.fillText("WHO 45", whoX - 18, by - 10);
      // real CHARMED sensors plotted as reference ticks on the same scale
      const B = D.baltimore;
      if (B && B.sites) {
        B.sites.forEach(s => {
          const sx = bx + bw * clamp((s.lnight - lo) / (hi - lo), 0, 1);
          x.strokeStyle = "rgba(233,238,244,0.5)"; x.lineWidth = 1;
          x.beginPath(); x.moveTo(sx, by + bh + 2); x.lineTo(sx, by + bh + 9); x.stroke();
        });
        x.fillStyle = "#6B7A8E"; x.font = '9px "JetBrains Mono", monospace'; x.textAlign = "center";
        x.fillText(B.hasRealData ? "│ measured CHARMED sensors" : "│ CHARMED sensors (illustrative)", bx + bw * 0.5, by + bh + 24);
        x.textAlign = "left";
      }
      const yourX = bx + bw * clamp((L - lo) / (hi - lo), 0, 1);
      x.fillStyle = "#fff"; x.beginPath(); x.arc(yourX, by + bh / 2, 9, 0, Math.PI * 2); x.fill();
      x.strokeStyle = c; x.lineWidth = 3; x.beginPath(); x.arc(yourX, by + bh / 2, 9, 0, Math.PI * 2); x.stroke();
      // verdict
      const diff = L - 45;
      x.textAlign = "left"; x.fillStyle = "#E9EEF4"; x.font = '400 20px Fraunces, Georgia, serif';
      const verdict = diff > 0.5 ? `${Math.round(diff)} dB above the WHO night guideline` : "within the WHO night guideline";
      x.fillText(verdict, 40, 290);
      x.fillStyle = "#6B7A8E"; x.font = '12px "JetBrains Mono", monospace';
      x.fillText(L >= 55 ? "Sleep-disturbance risk: high" : L >= 45 ? "Sleep-disturbance risk: elevated" : "Sleep-disturbance risk: low", 40, 318);
      x.fillText("STILL LISTENING · environmental noise & health · illustrative estimate", 40, H - 28);
    }
    // compare the reader's estimate to the real sensor network
    const cmpEl = document.createElement("p");
    cmpEl.className = "yournight__compare";
    const resultHost = document.querySelector(".yournight__result");
    if (resultHost) resultHost.appendChild(cmpEl);
    function compareToSensors(L) {
      const B = D.baltimore; if (!B || !B.sites || !B.sites.length) return "";
      const ns = B.sites.map(s => s.lnight).sort((a, b) => a - b);
      const lo = ns[0], hi = ns[ns.length - 1];
      const quieter = B.sites.filter(s => s.lnight < L).length;
      const tag = B.hasRealData ? "the author's measured CHARMED sensors" : "the CHARMED sensor network";
      let where;
      if (L <= lo) where = `quieter than all ${B.sites.length} of ${tag}`;
      else if (L >= hi) where = `louder than every one of ${tag}`;
      else where = `louder than ${quieter} of ${B.sites.length} of ${tag}`;
      return `Your estimated night sits <strong>${where}</strong>, which run ${Math.round(lo)}–${Math.round(hi)} dB at night.`;
    }
    // uncertainty-aware personal risk translation (WHO 2018 exposure–response)
    const RM = D.riskModel, ynRisk = $("#ynRisk");
    const hsd = (L) => RM ? clamp(RM.roadHSD.a + RM.roadHSD.b * L + RM.roadHSD.c * L * L, 0, 100) : 0;
    const ihdExcess = (L, rr) => Math.max(0, (Math.pow(rr, Math.max(0, (L - RM.ihdRR.ref)) / RM.ihdRR.per) - 1) * 100);
    function riskRow(label, c, lo, hi, scaleMax) {
      const P = (v) => clamp(v / scaleMax * 100, 0, 100), f = (v) => v.toFixed(v < 10 ? 1 : 0);
      return `<div class="risk-row">
        <div class="risk-row__top"><span>${label}</span><span class="risk-row__val">${f(c)}<small>%</small></span></div>
        <div class="risk-row__track"><i class="risk-row__band" style="left:${P(lo)}%;width:${Math.max(1.5, P(hi) - P(lo))}%"></i><i class="risk-row__mark" style="left:${P(c)}%"></i></div>
        <div class="risk-row__range">plausible range ${f(lo)}–${f(hi)} %</div>
      </div>`;
    }
    function renderRisk(L) {
      if (!ynRisk || !RM) return;
      const s = RM.exposureSigma;
      const hsdC = hsd(L), hsdLo = hsd(L - s), hsdHi = hsd(L + s);
      const ihdC = ihdExcess(L, RM.ihdRR.central), ihdLo = ihdExcess(L, RM.ihdRR.low), ihdHi = ihdExcess(L, RM.ihdRR.high);
      ynRisk.innerHTML =
        `<p class="risk-head">What a lifetime of this night does to a body</p>` +
        riskRow("Chance you're highly sleep-disturbed", hsdC, hsdLo, hsdHi, 30) +
        riskRow("Excess heart-disease risk vs a quiet 40 dB night", ihdC, ihdLo, ihdHi, 30) +
        `<p class="risk-src">Population exposure–response applied to an estimate — not a diagnosis. ${RM.sources}.</p>`;
    }
    function render() { const L = estimate(); drawCard(L); if (cmpEl) cmpEl.innerHTML = compareToSensors(L); renderRisk(L); }
    $$('[data-win]').forEach(b => b.addEventListener("click", () => { $$('[data-win]').forEach(z => z.classList.remove("is-active")); b.classList.add("is-active"); win = b.dataset.win; render(); }));
    sel.addEventListener("change", render);
    dist.addEventListener("input", () => { distOut.textContent = dist.value + " m"; render(); });
    const dl = $("#ynDownload"); if (dl) dl.addEventListener("click", () => { const a = document.createElement("a"); a.download = "my-night-noise.png"; a.href = card.toDataURL("image/png"); a.click(); });
    const sh = $("#ynShare");
    if (sh && navigator.share) { sh.hidden = false; sh.addEventListener("click", async () => { try { const blob = await new Promise(r => card.toBlob(r)); const file = new File([blob], "my-night-noise.png", { type: "image/png" }); if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], title: "How loud is my night?" }); else await navigator.share({ title: "Still Listening", text: "How loud is your night?" }); } catch (e) {} }); }
    render();
  })();

  /* =====================================================================
     17. CHARMED Leaflet map + 24-hour time-slider
     ===================================================================== */
  (function charmedMap() {
    const el = $("#charmedMap"); if (!el || !window.L || !D.baltimore) { if (el) el.style.display = "none"; return; }
    const B = D.baltimore, dr = B.diurnal;
    const map = L.map(el, { scrollWheelZoom: false, attributionControl: true }).setView(B.center, 12);
    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", { maxZoom: 18, attribution: "© OpenStreetMap, © CARTO" }).addTo(map);
    const colorFor = (Lv) => { const s = [[58,110,165],[47,211,160],[255,180,84],[255,46,77]]; const t = clamp((Lv - 45) / 30, 0, 1) * (s.length - 1), i = Math.floor(t), f = t - i, a = s[i], b = s[Math.min(s.length - 1, i + 1)]; return `rgb(${Math.round(a[0]+(b[0]-a[0])*f)},${Math.round(a[1]+(b[1]-a[1])*f)},${Math.round(a[2]+(b[2]-a[2])*f)})`; };
    const markers = B.sites.map(s => { const m = L.circleMarker([s.lat, s.lng], { radius: 10, weight: 2, color: "#fff", fillOpacity: 0.85 }).addTo(map); m._site = s; m.bindPopup(""); return m; });
    const hourEl = $("#mapHour"), hourOut = $("#mapHourOut"), mapNote = $("#mapNote");
    function update() {
      const h = +hourEl.value, hh = String(h).padStart(2, "0");
      hourOut.textContent = hh + ":00";
      markers.forEach(m => { const off = (m._site.diurnal && m._site.diurnal.length === 24) ? m._site.diurnal[h] : dr[h]; const Lv = m._site.lnight + off; const air = (m._site.pm25 != null) ? `<br>${Math.round(m._site.pm25)} µg/m³ PM2.5 (24h)` : ""; m.setStyle({ fillColor: colorFor(Lv), radius: 7 + clamp((Lv - 48) * 0.5, 0, 14) }); m.setPopupContent(`<b>${m._site.name}</b><br>${Math.round(Lv)} dB at ${hh}:00${air}`); });
    }
    if (mapNote) mapNote.textContent = B.hasRealData ? "" : "Real deployment sites at approximate (offset ~0.7 km) locations + a typical urban diurnal curve; night-levels are illustrative until the live export is added.";
    hourEl.addEventListener("input", update); update();
    setTimeout(() => map.invalidateSize(), 400);
    new IntersectionObserver((es) => es.forEach(e => { if (e.isIntersecting) map.invalidateSize(); })).observe(el);
  })();

})();
