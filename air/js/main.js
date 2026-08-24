/* ============================================================================
   air/js/main.js — ORCHESTRATION for the Air project.
   Populates content, runs the canvas viz, wires the AQI explorer, drives the
   scroll-linked haze + body-journey, reveals, reduced motion.
   ============================================================================ */
(function () {
  "use strict";
  const D = window.AIR_DATA, V = window.AirViz;
  const REDUCED = V.REDUCED;
  const hasGSAP = !!(window.gsap && window.ScrollTrigger);
  if (hasGSAP) gsap.registerPlugin(ScrollTrigger);
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  function aqiBand(v) { for (const b of D.aqi) { if (v <= b.max) return b; } return D.aqi[D.aqi.length - 1]; }
  // AQLI: ~0.098 life-years lost per µg/m³ of ANNUAL PM2.5 above the WHO
  // guideline (5). We map scroll → a realistic year-round PM2.5 (5–110 µg/m³,
  // clean air → among the worst real-world cities) → years of life lost.
  function lifeLost(annualPM){ return Math.max(0, (annualPM - 5)) * 0.098; }
  function fmtYears(y){ return y < 10 ? y.toFixed(1) : Math.round(y); }
  // US EPA PM2.5 → AQI breakpoints, so AQI & PM2.5 stay mutually consistent
  function aqiFromPM(c){ const B=[[0,12,0,50],[12.1,35.4,51,100],[35.5,55.4,101,150],[55.5,150.4,151,200],[150.5,250.4,201,300],[250.5,500.4,301,500]];
    for(const s of B){ if(c<=s[1]) return Math.round((s[3]-s[2])/(s[1]-s[0])*(c-s[0])+s[2]); } return 500; }

  /* ---------- 1. POPULATE ---------- */
  if ($("#breatheStat")) $("#breatheStat").textContent = D.headline.breatheBadAir + "%";
  if ($("#deathStat")) $("#deathStat").textContent = D.headline.deathsAmbient;
  if ($("#bodyStat")) $("#bodyStat").textContent = "4.2M";

  // (pollutants are now the interactive floating field — wired in section 3b)

  (function methods() { const el = $("#methodsList"); if (el && D.methods) el.innerHTML = D.methods.map(m => `<li>${m}</li>`).join(""); })();

  (function cellSteps() {
    const el = $("#cellSteps"); if (!el) return;
    const stages = [
      { n: "01 · the cell", t: "A single cell, in balance", d: "Its membrane, nucleus and mitochondria working together — the unit every organ is built from." },
      { n: "02 · intrusion", t: "A particle breaks in", d: "A PM2.5 particle, far too small to stop, crosses the membrane and enters the cell." },
      { n: "03 · oxidative stress", t: "Free radicals ignite", d: "It spawns reactive oxygen species that attack proteins, membranes and DNA. The mitochondria strain and leak." },
      { n: "04 · inflammation", t: "The cell sounds the alarm", d: "It releases cytokines — inflammatory signals. Meant to heal, but sustained for years they become the slow fire behind disease." }
    ];
    el.innerHTML = stages.map(s => `<div class="bstep reveal"><div class="bstep__num">${s.n}</div><div class="bstep__title">${s.t}</div><p>${s.d}</p></div>`).join("");
  })();

  (function measure() {
    const el = $("#measureCards"); if (!el) return;
    el.innerHTML = D.measurement.map(m => `<div class="mcard reveal"><h4>${m.h}</h4><p>${m.p}</p></div>`).join("");
  })();

  (function bodySteps() {
    const el = $("#bodySteps"); if (!el || !D.bodyStages) return;
    el.innerHTML = D.bodyStages.map((s, i) => {
      const tag = s.organ === "none" ? "baseline" : s.organ === "all" ? "systemic" : s.organ;
      return `<div class="bstep reveal"><div class="bstep__num">${String(i + 1).padStart(2, "0")} · ${tag}</div><div class="bstep__title">${s.title}</div><p>${s.text}</p></div>`;
    }).join("");
  })();

  (function aqiComponents() {
    const el = $("#aqiComponents"); if (!el || !D.aqiComponents) return;
    el.innerHTML = D.aqiComponents.map(c => `<span class="aqi-chip"><b>${c.sym}</b> ${c.name}</span>`).join("");
  })();

  (function organs() {
    const el = $("#organGrid"); if (!el) return;
    el.innerHTML = D.organs.map(o => `<div class="organ-card reveal"><h4>${o.organ}</h4><p>${o.harm}</p></div>`).join("");
    if ($("#processNote")) $("#processNote").innerHTML = `<strong>${D.process.oxidative}</strong> &amp; <strong>${D.process.inflammation}</strong> — ${D.process.note}`;
  })();

  (function vulnerable() {
    const el = $("#vulnGrid"); if (!el) return;
    el.innerHTML = D.vulnerable.map((v, i) =>
      `<article class="vcard reveal" style="transition-delay:${(i % 2) * 90}ms">
        <span class="vcard__group">${v.group}</span>
        <div class="vcard__stat">${v.stat}</div>
        <p>${v.detail}</p>
      </article>`).join("");
  })();

  (function timeline() {
    const el = $("#timeline"); if (!el) return;
    el.innerHTML = D.history.map(e => `<div class="tl reveal"><div class="tl__year">${e.year}</div><div class="tl__title">${e.title}</div><p class="tl__text">${e.text}</p></div>`).join("");
  })();

  const STRESS_COLORS = ["#FF6A3D", "#E8A33D", "#A56CC1", "#34D6C2"];
  (function justice() {
    const el = $("#stressorChart"); if (el) {
      const maxSum = D.justice.stressors.length * 100;
      const rows = D.justice.neighborhoods.map(nb =>
        `<div class="nb reveal"><div class="nb__name">${nb.name}</div><div class="nb__bar">
          ${nb.values.map((v, i) => `<div class="nb__seg" data-w="${(v / maxSum) * 100}" style="background:${STRESS_COLORS[i]}"></div>`).join("")}
        </div></div>`).join("");
      const legend = `<div class="nb__legend">${D.justice.stressors.map((s, i) => `<span><i style="background:${STRESS_COLORS[i]}"></i>${s}</span>`).join("")}</div>`;
      el.innerHTML = rows + legend;
    }
    if ($("#justiceText")) $("#justiceText").textContent = D.justice.finding;
    if ($("#justiceSource")) $("#justiceSource").textContent = D.justice.source;
  })();

  (function solutions() {
    const el = $("#solutionsGrid"); if (!el) return;
    el.innerHTML = D.solutions.map((s, i) =>
      `<article class="solution reveal" style="transition-delay:${(i % 4) * 80}ms">
        <div class="solution__scale">${s.scale}</div>
        <ul>${s.items.map(it => `<li>${it}</li>`).join("")}</ul>
      </article>`).join("");
  })();

  (function refs() {
    const el = $("#refList"); if (!el) return;
    el.innerHTML = D.references.map(r => {
      const tag = r.doi ? `<a class="tag" href="https://doi.org/${r.doi}" target="_blank" rel="noopener">${r.tag} ↗</a>` : `<span class="tag">${r.tag}</span>`;
      return `<li>${tag}<span>${r.text}</span></li>`;
    }).join("");
  })();

  (function author() {
    const a = D.author;
    if ($("#authorLine")) $("#authorLine").textContent = `${a.name} — ${a.role}`;
    if ($("#authorBio")) {
      const aff = a.affiliation + (a.school ? " · " + a.school : "");
      let html = `${aff}. This piece accompanies the author's research — currently ${a.bio}`;
      if (a.pi) html += ` Advised by ${a.pi}.`;
      if (a.contact) { const href = a.contact.includes("@") ? `mailto:${a.contact}` : a.contact; html += ` <a href="${href}">${a.contact}</a>`; }
      $("#authorBio").innerHTML = html;
    }
    const host = document.querySelector(".about__author");
    if (host && !host.querySelector(".sisters")) host.insertAdjacentHTML("beforeend",
      `<p class="sisters">One project, three ways in — <a href="../noise.html">Noise</a> · <strong>Air</strong> · <a href="../combined/index.html">Where they meet</a> · <a href="../index.html">Start here →</a></p>`);
  })();

  /* ---------- 2. VISUALIZATIONS ---------- */
  const vizMap = new Map();
  function makeViz(sel, Cls) { const c = $(sel); if (!c) return null; const inst = new Cls(c); inst.draw(); vizMap.set(c, inst); return inst; }
  const heroHaze = makeViz('[data-viz="herohaze"]', V.HazeField);
  const haze = makeViz('[data-viz="haze"]', V.HazeField);
  const aqi = makeViz('[data-viz="aqi"]', V.AqiGauge);
  const psize = makeViz('[data-viz="psize"]', V.ParticleSize);
  const bodyOrg = makeViz('[data-viz="bodyorgans"]', V.BodyOrgans);
  const pollField = makeViz('[data-viz="pollutants"]', V.PollutantField);
  const cellViz = makeViz('[data-viz="cell"]', V.CellZoom);
  const roadGradient = makeViz('[data-viz="roadgradient"]', V.RoadGradient);
  const redlineViz = makeViz('[data-viz="redline"]', V.RedlineMap);
  const wildfireViz = makeViz('[data-viz="wildfire"]', V.WildfireWeek);
  if (heroHaze) heroHaze.setProgress(0.5);

  const vizObs = new IntersectionObserver((es) => es.forEach(e => { const i = vizMap.get(e.target); if (!i) return; e.isIntersecting ? i.start() : i.stop(); }), { threshold: 0.01 });
  vizMap.forEach((_, el) => vizObs.observe(el));

  /* ---------- 3b. POLLUTANT LAB (floating clickable molecules) ---------- */
  (function pollutantLab() {
    if (!pollField) return;
    const COLORS = { "PM2.5":"#FF6A3D","PM10":"#E8A33D","NO₂":"#A56CC1","O₃":"#34D6C2","CO":"#9AA6B4","SO₂":"#E6C12E","VOCs":"#6FCF97","Pb":"#C98A3C" };
    const SIZE = { "PM2.5":30,"PM10":40,"NO₂":26,"O₃":26,"CO":24,"SO₂":24,"VOCs":24,"Pb":20 };
    pollField.setData(D.pollutants.map(p => ({ sym: p.sym, color: COLORS[p.sym] || "#E8A33D", r: SIZE[p.sym] || 26 })));
    const cvs = $("#pollutantCanvas"), panel = $("#pollutantDetail");
    const rel = e => { const r = cvs.getBoundingClientRect(), t = e.touches && e.touches[0]; return { x: (t ? t.clientX : e.clientX) - r.left, y: (t ? t.clientY : e.clientY) - r.top }; };
    cvs.addEventListener("mousemove", e => { const p = rel(e); pollField.pointer(p.x, p.y); });
    cvs.addEventListener("mouseleave", () => pollField.pointer(-1, -1));
    cvs.addEventListener("click", e => { const p = rel(e); pollField.pick(p.x, p.y); });
    pollField.onPick = sym => {
      const p = D.pollutants.find(x => x.sym === sym), ex = (D.pollutantExtra && D.pollutantExtra[sym]) || {};
      panel.hidden = false;
      panel.innerHTML = `<button class="pollutant-detail__close" aria-label="Close">×</button>
        <div class="pollutant-detail__sym" style="color:${COLORS[sym]}">${sym}</div>
        <div class="pollutant-detail__name">${p.name}</div>
        <h5>Where it comes from</h5><p>${ex.forms || p.origin}</p>
        <h5>What it does to you</h5><p>${p.effect}</p>
        <canvas class="pollutant-spark"></canvas><div class="pollutant-detail__cap">${ex.cap || ""}</div>
        <span class="pollutant-detail__who">WHO guideline: ${p.who}</span>`;
      panel.querySelector(".pollutant-detail__close").addEventListener("click", () => { panel.hidden = true; pollField.sel = null; });
      if (ex.curve) {
        const c = panel.querySelector(".pollutant-spark"), dpr = Math.min(window.devicePixelRatio || 1, 2), r = c.getBoundingClientRect();
        c.width = r.width * dpr; c.height = r.height * dpr; const x = c.getContext("2d"); x.scale(dpr, dpr);
        const W = r.width, H = r.height, n = ex.curve.length, X = i => 6 + (i / (n - 1)) * (W - 12), Y = v => H - 6 - v * (H - 14);
        x.beginPath(); x.moveTo(X(0), Y(0)); ex.curve.forEach((v, i) => x.lineTo(X(i), Y(v))); x.lineTo(X(n - 1), Y(0)); x.closePath();
        const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, COLORS[sym] + "55"); g.addColorStop(1, COLORS[sym] + "00"); x.fillStyle = g; x.fill();
        x.beginPath(); ex.curve.forEach((v, i) => i ? x.lineTo(X(i), Y(v)) : x.moveTo(X(i), Y(v))); x.strokeStyle = COLORS[sym]; x.lineWidth = 2; x.stroke();
      }
    };
  })();

  /* ---------- 3c. THE BREATHED CITY (signature, space facet) ---------- */
  let gradMonitorDist = (D.gradient && D.gradient.monitorDefault) || 280;
  let gradWalkD = 0;
  function updateGradHUD() {
    const G = D.gradient; if (!G || !V.roadConc) return;
    const no2 = G.pollutants.find(p => p.sym === "NO₂"); if (!no2) return;
    const atYou = V.roadConc(no2, gradWalkD);
    const atMon = V.roadConc(no2, gradMonitorDist);
    // population-weighted exposure across the residential band
    let sum = 0, k = 0; for (let d = G.resBand[0]; d <= G.resBand[1]; d += 5) { sum += V.roadConc(no2, d); k++; }
    const pop = sum / k, ratio = pop / atMon;
    const set = (id, v, c) => { const el = $(id); if (el) { el.textContent = v; if (c) el.style.color = c; } };
    set("#gradAtYou", Math.round(atYou), atYou > 35 ? "var(--hazard)" : "var(--haze)");
    set("#gradMonitor", Math.round(atMon), "var(--clean)");
    set("#gradPop", Math.round(pop), "var(--hazard)");
    set("#gradMiss", "×" + ratio.toFixed(1), ratio > 1.4 ? "var(--harm)" : "var(--text)");
    const foot = $("#gradFoot");
    if (foot) foot.innerHTML = ratio > 1.2
      ? `the monitor under-reads what road-side residents breathe by <strong>${ratio.toFixed(1)}×</strong>.`
      : `move the monitor toward the curb and the gap closes.`;
  }
  (function breathedCity() {
    const G = D.gradient; if (!G || !roadGradient) return;
    roadGradient.setData(G);
    const stepsEl = $("#breathedSteps");
    if (stepsEl) stepsEl.innerHTML = G.steps.map((s, i) =>
      `<div class="bstep reveal"><div class="bstep__num">${s.n}</div><div class="bstep__title">${s.t}</div><p>${s.d}</p></div>`).join("");
    if ($("#gradientCite")) $("#gradientCite").textContent = G.caption + " " + G.source;
    const slider = $("#monitorSlider"), out = $("#monOut");
    if (slider) {
      slider.value = gradMonitorDist;
      slider.addEventListener("input", () => { gradMonitorDist = +slider.value; if (out) out.textContent = gradMonitorDist + " m"; roadGradient.setMonitor(gradMonitorDist); updateGradHUD(); });
      if (out) out.textContent = gradMonitorDist + " m";
    }
    updateGradHUD();
  })();

  /* ---------- 3d. THESIS INTERSTITIAL ---------- */
  (function thesis() {
    const T = D.thesis; if (!T) return;
    const set = (id, v) => { const el = $(id); if (el) el.textContent = v; };
    set("#thesisKicker", T.kicker); set("#thesisTitle", T.title); set("#thesisBody", T.body);
    set("#thesisFacet", T.facet); set("#thesisDirection", T.direction);
    const cross = $("#thesisCross"); if (cross) { cross.textContent = T.crossLabel; cross.href = T.crossHref; }
  })();

  /* ---------- 3. AQI EXPLORER ---------- */
  (function aqiTool() {
    const slider = $("#aqiSlider"); if (!slider || !aqi) return;
    const valEl = $("#aqiVal"), catEl = $("#aqiCat"), textEl = $("#aqiText");
    function update() {
      const v = +slider.value, b = aqiBand(v);
      valEl.textContent = v; valEl.style.color = b.color;
      catEl.textContent = b.name; catEl.style.color = b.color;
      textEl.textContent = b.text;
      aqi.setValue(v);
    }
    slider.addEventListener("input", update); update();
  })();

  /* ---------- 4. REVEALS ---------- */
  $$(".step, .feature, .standfirst, .closing, .justice-quote, .about__author, .about__sources, .process-note, .nb")
    .forEach(el => el.classList.add("reveal"));
  const revObs = new IntersectionObserver((es) => {
    es.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add("is-in");
      revObs.unobserve(e.target);
      $$("[data-w]", e.target).forEach((bar, i) => { const w = bar.getAttribute("data-w") + "%"; if (REDUCED) bar.style.width = w; else setTimeout(() => bar.style.width = w, 120 + i * 80); });
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });
  $$(".reveal, .poll, .mcard, .vcard, .tl, .solution, .organ-card, .thesis__inner").forEach(el => { el.classList.add("reveal"); revObs.observe(el); });

  /* ---------- 5. SCROLL-DRIVEN ---------- */
  const progressBar = $("#progressBar");
  const navLinks = $$("#chapterNav a");
  const chapters = navLinks.map(a => $("#" + a.dataset.target)).filter(Boolean);
  const airSection = $("#air"), bodyScroll = $("#body .bodyscroll"), cellScroll = $("#cell .bodyscroll"), breathedScroll = $("#breathed .bodyscroll");
  const ORGAN_ONSET = { lungs: 0.12, heart: 0.32, brain: 0.52, womb: 0.70 };
  let curPM = 5;            // current annual PM2.5 in the body section (for the dose counter)
  let ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY || window.pageYOffset;
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      if (progressBar) progressBar.style.width = clamp(y / docH, 0, 1) * 100 + "%";
      const mid = y + window.innerHeight * 0.4;
      let active = -1; chapters.forEach((c, i) => { if (c.offsetTop <= mid) active = i; });
      navLinks.forEach((a, i) => a.classList.toggle("is-active", i === active));

      if (airSection && haze) {
        const r = airSection.getBoundingClientRect();
        const p = clamp(-r.top / (r.height - window.innerHeight), 0, 1);
        haze.setProgress(p);
        const av = Math.round(lerp(8, 280, p)), b = aqiBand(av);
        const vEl = $("#aqiLiveVal"), cEl = $("#aqiLiveCat");
        if (vEl) { vEl.textContent = av; vEl.style.color = b.color; }
        if (cEl) { cEl.textContent = b.name.toLowerCase(); cEl.style.color = b.color; }
      }
      if (bodyScroll && bodyOrg) {
        const r = bodyScroll.getBoundingClientRect();
        const p = clamp(-r.top / (r.height - window.innerHeight), 0, 1);
        bodyOrg.setProgress(p);
        const annualPM = lerp(5, 110, p);          // year-round PM2.5 (clean → worst real cities)
        const av = aqiFromPM(annualPM), b = aqiBand(av);
        const aEl = $("#bodyAqi"), cEl = $("#bodyAqiCat"), pmEl = $("#bodyPM"), eEl = $("#bodyExposure");
        if (aEl) { aEl.textContent = av; aEl.style.color = b.color; }
        if (cEl) { cEl.textContent = b.name === "Unhealthy for Sensitive Groups" ? "Sensitive" : b.name; cEl.style.color = b.color; }
        if (pmEl) pmEl.textContent = Math.round(annualPM);
        const yl = lifeLost(annualPM); curPM = annualPM;
        if (eEl) { eEl.textContent = "−" + fmtYears(yl) + " yrs"; eEl.style.color = yl > 0.5 ? b.color : "var(--text)"; }
        $$(".body-hud__legend li").forEach(li => li.classList.toggle("is-hit", p >= (ORGAN_ONSET[li.dataset.organ] || 2)));
      }
      if (cellScroll && cellViz) {
        const r = cellScroll.getBoundingClientRect();
        cellViz.setProgress(clamp(-r.top / (r.height - window.innerHeight), 0, 1));
      }
      if (breathedScroll && roadGradient) {
        const r = breathedScroll.getBoundingClientRect();
        const p = clamp(-r.top / (r.height - window.innerHeight), 0, 1);
        roadGradient.setProgress(p);
        gradWalkD = p * ((D.gradient && D.gradient.maxDist) || 500);
        updateGradHUD();
      }
      ticking = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- 6. RESIZE + GSAP polish ---------- */
  let rt; window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { vizMap.forEach(i => i.resize()); if (hasGSAP) ScrollTrigger.refresh(); onScroll(); }, 160); });
  if (hasGSAP && !REDUCED) {
    gsap.to(".hero__inner", { yPercent: 16, opacity: 0.25, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    $$(".feature__viz").forEach(el => gsap.fromTo(el, { yPercent: 5 }, { yPercent: -5, ease: "none", scrollTrigger: { trigger: el.closest(".feature") || el, start: "top bottom", end: "bottom top", scrub: 0.6 } }));
  }

  /* ---------- 7. INTERACTIVE ORGANS (hover/tap the body) ---------- */
  (function organHover() {
    if (!bodyOrg) return;
    const cvs = $("#bodyCanvas"), tip = $("#organTip"), stick = cvs && cvs.closest(".bodyscroll__sticky");
    if (!cvs || !tip || !stick) return;
    function move(e) {
      const cr = cvs.getBoundingClientRect(), sr = stick.getBoundingClientRect(), t = e.touches && e.touches[0];
      const cxp = (t ? t.clientX : e.clientX), cyp = (t ? t.clientY : e.clientY);
      const k = bodyOrg.organAt(cxp - cr.left, cyp - cr.top), o = k && D.organDetails[k];
      if (o) { tip.hidden = false; tip.style.left = (cxp - sr.left) + "px"; tip.style.top = (cyp - sr.top) + "px"; tip.innerHTML = `<h5>${o.title}</h5><p>${o.path}</p><cite>${o.src}</cite>`; cvs.style.cursor = "pointer"; }
      else { tip.hidden = true; cvs.style.cursor = "default"; }
    }
    cvs.addEventListener("mousemove", move);
    cvs.addEventListener("mouseleave", () => { tip.hidden = true; });
    cvs.addEventListener("click", move);
  })();

  /* ---------- 8. REDLINE MAP toggle ---------- */
  (function redlineUI() {
    if (!redlineViz) return;
    if ($("#redlineNote")) $("#redlineNote").textContent = D.redline.note;
    const leg = $("#redlineLegend");
    if (leg) leg.innerHTML = D.redline.grades.map(g => `<span><i style="background:${g.color}"></i>${g.g} · ${g.label}</span>`).join("");
    $$('[data-redmode]').forEach(b => b.addEventListener("click", () => {
      $$('[data-redmode]').forEach(x => x.classList.remove("is-active")); b.classList.add("is-active");
      redlineViz.setMode(b.dataset.redmode === "pollution");
    }));
  })();

  /* ---------- 9. WILDFIRE WEEK ---------- */
  (function wildfireUI() {
    if (!wildfireViz) return;
    if ($("#wildfireNote")) $("#wildfireNote").textContent = D.wildfire.note;
    if ($("#wildfireCite")) $("#wildfireCite").textContent = D.wildfire.cite;
    const dEl = $("#wfDay"), aEl = $("#wfAqi"), cEl = $("#wfCat");
    wildfireViz.onTick = (i, v) => { const b = aqiBand(v); if (dEl) dEl.textContent = D.wildfire.days[i]; if (aEl) { aEl.textContent = v; aEl.style.color = b.color; } if (cEl) { cEl.textContent = b.name; cEl.style.color = b.color; } };
    if ($("#wfPlay")) $("#wfPlay").addEventListener("click", () => wildfireViz.replay());
  })();

  /* ---------- 10. BREATHS + DOSE counter (since you arrived) ---------- */
  (function doseCounter() {
    const bEl = $("#bodyBreaths"), iEl = $("#bodyInhaled");
    if (!bEl && !iEl) return;
    const arrived = Date.now();
    setInterval(() => {
      const secs = (Date.now() - arrived) / 1000;
      const breaths = secs * (22000 / 86400);               // ~22,000 breaths/day
      const litres = breaths * 0.5;                          // ~0.5 L tidal volume
      const ugInhaled = (litres / 1000) * curPM;             // µg PM2.5 = m³ × µg/m³
      if (bEl) bEl.textContent = Math.floor(breaths).toLocaleString();
      if (iEl) iEl.textContent = ugInhaled.toFixed(ugInhaled < 10 ? 2 : 0);
    }, 250);
  })();
})();
