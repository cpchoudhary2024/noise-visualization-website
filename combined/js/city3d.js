/* ============================================================================
   combined/js/city3d.js — "Design the Street": an interactive 3-D street where
   noise (sound rings) and air pollution (a particle plume) both reach a home,
   and the visitor cuts BOTH by electrifying, slowing, screening and greening
   the traffic. Three.js (UMD r128) + OrbitControls; Web Audio for "hear it".
   Fully graceful: if WebGL/THREE is missing the controls + numbers still work.
   ============================================================================ */
(function () {
  "use strict";
  const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const host = $("#cityCanvas"); if (!host) return;

  /* ---------- state + the engineering model ---------- */
  const STATUS_QUO = { traffic: 0.6, speed: 50, ev: 0, barrier: 0, trees: false };
  const QUIET_CLEAN = { traffic: 0.3, speed: 30, ev: 80, barrier: 2.5, trees: true };
  const state = Object.assign({}, STATUS_QUO);

  function model(s) {
    const T = s.traffic, S = s.speed, E = s.ev / 100, B = s.barrier, Tr = s.trees ? 1 : 0;
    // NOISE (dB Lden): louder with traffic & speed; EVs help most at low speed (tyre
    // noise dominates above ~50 km/h); barrier insertion loss up to ~10 dB; trees ~2 dB.
    const base = 55 + 18 * T + (S - 30) * 0.14;
    const evCut = E * 4 * (1 - clamp((S - 30) / 40, 0, 1));
    const barCut = Math.min(10, B * 3.4);
    const treeCut = Tr * 2;
    const noise = clamp(base - evCut - barCut - treeCut, 38, 86);
    // AIR: NO2 is mostly tailpipe (EVs cut it hard); PM2.5 keeps a tyre/brake floor.
    const disp = 1 - Math.min(0.26, B * 0.05) - (Tr ? 0.08 : 0);
    const no2 = Math.max(6, (20 + 42 * T) * (1 - E * 0.7) * disp);
    const pm = Math.max(5, (8 + 12 * T) * (1 - E * 0.35) * disp);
    return { noise: Math.round(noise), no2: Math.round(no2), pm: +pm.toFixed(1) };
  }
  const BASE = model(STATUS_QUO);

  /* ---------- HUD + controls wiring (works with or without 3D) ---------- */
  const els = {
    noise: $("#s3noise"), no2: $("#s3no2"), pm: $("#s3pm"), bar: $("#s3barFill"), verdict: $("#s3verdict"),
    speed: $("#s3speed"), speedOut: $("#s3speedOut"), ev: $("#s3ev"), evOut: $("#s3evOut"),
    barrier: $("#s3bar"), barOut: $("#s3barOut"), trees: $("#s3trees"), traffic: $("#s3traffic")
  };
  let scene3d = null; // set later if WebGL available

  function paint() {
    const m = model(state);
    if (els.noise) { els.noise.textContent = m.noise; els.noise.style.color = m.noise < 50 ? "var(--good)" : m.noise < 60 ? "var(--air)" : "var(--noise)"; }
    if (els.no2) { els.no2.textContent = m.no2; els.no2.style.color = m.no2 < 20 ? "var(--good)" : m.no2 < 35 ? "var(--air)" : "var(--noise)"; }
    if (els.pm) { els.pm.textContent = m.pm; els.pm.style.color = m.pm < 10 ? "var(--good)" : m.pm < 15 ? "var(--air)" : "var(--noise)"; }
    if (els.bar) els.bar.style.width = clamp((m.noise - 38) / (86 - 38) * 100, 2, 100) + "%";
    if (els.verdict) {
      const dN = Math.round(BASE.noise - m.noise), dA = Math.round((1 - m.no2 / BASE.no2) * 100);
      els.verdict.innerHTML = (dN <= 0 && dA <= 0)
        ? `This is the status-quo street. Now change it.`
        : `vs the status quo: <b style="color:var(--good)">−${Math.max(0, dN)} dB</b> noise and <b style="color:var(--good)">−${Math.max(0, dA)}%</b> NO₂ at the home — one set of fixes, both exposures.`;
    }
    if (scene3d) scene3d.apply(m, state);
    if (audio.on) audio.set(m.noise);
  }

  function syncInputs() {
    if (els.speed) els.speed.value = state.speed; if (els.speedOut) els.speedOut.textContent = state.speed + " km/h";
    if (els.ev) els.ev.value = state.ev; if (els.evOut) els.evOut.textContent = state.ev + "%";
    if (els.barrier) els.barrier.value = state.barrier; if (els.barOut) els.barOut.textContent = state.barrier + " m";
    if (els.trees) els.trees.checked = state.trees;
    if (els.traffic) els.traffic.querySelectorAll(".chip").forEach(c => c.classList.toggle("is-active", +c.dataset.v === state.traffic));
  }
  els.speed && els.speed.addEventListener("input", () => { state.speed = +els.speed.value; els.speedOut.textContent = state.speed + " km/h"; paint(); });
  els.ev && els.ev.addEventListener("input", () => { state.ev = +els.ev.value; els.evOut.textContent = state.ev + "%"; paint(); });
  els.barrier && els.barrier.addEventListener("input", () => { state.barrier = +els.barrier.value; els.barOut.textContent = state.barrier + " m"; paint(); });
  els.trees && els.trees.addEventListener("change", () => { state.trees = els.trees.checked; paint(); });
  els.traffic && els.traffic.addEventListener("click", e => { const b = e.target.closest(".chip"); if (!b) return; state.traffic = +b.dataset.v; syncInputs(); paint(); });
  $("#s3preset") && $("#s3preset").addEventListener("click", () => { Object.assign(state, QUIET_CLEAN); syncInputs(); paint(); });
  $("#s3reset") && $("#s3reset").addEventListener("click", () => { Object.assign(state, STATUS_QUO); syncInputs(); paint(); });

  /* ---------- Web Audio: a layered traffic bed tied to the modelled noise ---------- */
  const audio = {
    ctx: null, on: false, master: null, nodes: [], hiss: null,
    async toggle() {
      const btn = $("#s3sound"); if (!btn) return;
      if (this.on) { this.stop(); btn.textContent = "🔊 Hear it"; btn.setAttribute("aria-pressed", "false"); return; }
      try { this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { btn.textContent = "🔇 audio n/a"; return; }
      const ctx = this.ctx;
      try { await ctx.resume(); } catch (e) {}
      this.master = ctx.createGain(); this.master.gain.value = 0.0001; this.master.connect(ctx.destination);
      // FULL-SPECTRUM white noise so the audible MID band (≈1–2 kHz, the part any
      // laptop/phone speaker can actually reproduce) carries the traffic sound.
      const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = (gain, fType, freq, q) => { const n = ctx.createBufferSource(); n.buffer = buf; n.loop = true; const f = ctx.createBiquadFilter(); f.type = fType; f.frequency.value = freq; if (q != null) f.Q.value = q; const g = ctx.createGain(); g.gain.value = gain; n.connect(f); f.connect(g); g.connect(this.master); n.start(); this.nodes.push(n); return f; };
      src(0.45, "lowpass", 240);                    // low body / rumble
      this.hiss = src(0.9, "bandpass", 1200, 0.5);  // tyre roar — the audible core (moves with level)
      src(0.18, "highpass", 3500);                  // air whoosh / sparkle on top
      const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = 120; const og = ctx.createGain(); og.gain.value = 0.10; const of = ctx.createBiquadFilter(); of.type = "lowpass"; of.frequency.value = 900; o.connect(of); of.connect(og); og.connect(this.master); o.start(); this.nodes.push(o);
      this.on = true; btn.textContent = "🔇 Mute"; btn.setAttribute("aria-pressed", "true");
      this.set(model(state).noise);
    },
    set(noise) {
      if (!this.on || !this.ctx) return;
      const g = clamp((noise - 38) / 48, 0, 1);
      this.master.gain.setTargetAtTime(0.14 + g * 0.7, this.ctx.currentTime, 0.1);
      if (this.hiss) this.hiss.frequency.setTargetAtTime(900 + g * 1700, this.ctx.currentTime, 0.1);
    },
    stop() { this.on = false; this.nodes.forEach(n => { try { n.stop(); } catch (e) {} }); this.nodes = []; try { this.master.disconnect(); } catch (e) {} }
  };
  $("#s3sound") && $("#s3sound").addEventListener("click", () => audio.toggle());

  /* ---------- the 3-D scene (optional layer) ---------- */
  function buildScene() {
    if (!window.THREE) return null;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return null; }
    const W = host.clientWidth || 600, H = host.clientHeight || 420;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(W, H); host.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 200);
    camera.position.set(16, 14, 20); camera.lookAt(0, 0, 4);
    scene.add(new THREE.AmbientLight(0x8888aa, 0.9));
    const dir = new THREE.DirectionalLight(0xffffff, 0.7); dir.position.set(10, 20, 8); scene.add(dir);

    let controls = null;
    if (THREE.OrbitControls) {
      controls = new THREE.OrbitControls(camera, renderer.domElement);
      controls.target.set(0, 1, 5); controls.enablePan = false; controls.enableZoom = true;
      controls.minDistance = 14; controls.maxDistance = 46; controls.maxPolarAngle = Math.PI * 0.49;
      controls.enableDamping = !REDUCED; controls.dampingFactor = 0.08; controls.autoRotate = false;
    }

    const M = THREE.MeshStandardMaterial, B = THREE.BoxGeometry;
    // ground
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new M({ color: 0x14121f, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.01; scene.add(ground);
    // road (along X) + dashes
    const road = new THREE.Mesh(new B(60, 0.1, 6), new M({ color: 0x05050a, roughness: 1 })); scene.add(road);
    for (let x = -28; x <= 28; x += 5) { const d = new THREE.Mesh(new B(2, 0.12, 0.18), new M({ color: 0x999, emissive: 0x333333 })); d.position.set(x, 0.06, 0); scene.add(d); }
    // home (the receiver) set back on +z
    const homeZ = 9;
    const home = new THREE.Mesh(new B(4, 4, 4), new M({ color: 0x2a2740, emissive: 0x140f24, roughness: .8 })); home.position.set(0, 2, homeZ); scene.add(home);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 2, 4), new M({ color: 0x9B6BFF, emissive: 0x3a2470 })); roof.position.set(0, 5, homeZ); roof.rotation.y = Math.PI / 4; scene.add(roof);
    // distant buildings on the far side
    for (let i = 0; i < 7; i++) { const h = 4 + Math.random() * 9; const b = new THREE.Mesh(new B(3, h, 3), new M({ color: 0x1a1830, roughness: 1 })); b.position.set(-24 + i * 8, h / 2, -10 - Math.random() * 4); scene.add(b); }
    // cars
    const cars = [];
    const carMat = () => new M({ color: 0xE8A33D, emissive: 0x000000, roughness: .5, metalness: .2 });
    for (let i = 0; i < 12; i++) { const c = new THREE.Mesh(new B(2, 1, 1.2), carMat()); c.position.set(-30 + i * 5, 0.6, i % 2 ? 1.4 : -1.4); c.userData.dir = i % 2 ? 1 : -1; scene.add(c); cars.push(c); }
    // barrier wall
    const barrier = new THREE.Mesh(new B(60, 1, 0.4), new M({ color: 0x3b3552, roughness: 1 })); barrier.position.set(0, 0.5, 4); barrier.visible = false; scene.add(barrier);
    // trees
    const trees = new THREE.Group();
    for (let x = -26; x <= 26; x += 6.5) { const t = new THREE.Group();
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.4), new M({ color: 0x5a4a3a })); tr.position.y = 0.7;
      const cr = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 8), new M({ color: 0x2f9e6f, emissive: 0x0d3a28 })); cr.position.y = 2;
      t.add(tr); t.add(cr); t.position.set(x, 0, 5.6); trees.add(t); }
    trees.visible = false; scene.add(trees);
    // sound rings (noise) — flat expanding rings from the road
    const rings = []; const RING_MAX = 14;
    function spawnRing(strength) {
      let r = rings.find(x => !x.alive);
      if (!r) { if (rings.length >= RING_MAX) return; const mesh = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.9, 40), new THREE.MeshBasicMaterial({ color: 0xFF2E4D, transparent: true, opacity: 0.5, side: THREE.DoubleSide })); mesh.rotation.x = -Math.PI / 2; mesh.position.y = 0.1; scene.add(mesh); r = { mesh, alive: false }; rings.push(r); }
      r.alive = true; r.t = 0; r.strength = strength; r.mesh.visible = true; r.mesh.scale.setScalar(1);
    }
    // pollution plume — points drifting from road toward the home
    const PCOUNT = 600; const pg = new THREE.BufferGeometry();
    const pos = new Float32Array(PCOUNT * 3), seed = [];
    for (let i = 0; i < PCOUNT; i++) { pos[i * 3] = (Math.random() - .5) * 56; pos[i * 3 + 1] = Math.random() * 6; pos[i * 3 + 2] = Math.random() * 9; seed.push({ s: Math.random() * .5 + .2 }); }
    pg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const pmat = new THREE.PointsMaterial({ color: 0xE8A33D, size: 0.42, transparent: true, opacity: 0.5, depthWrite: false });
    const plume = new THREE.Points(pg, pmat); scene.add(plume);

    let cur = { noise: BASE.noise, no2: BASE.no2, pm: BASE.pm, speed: 50, ev: 0 };
    function apply(m, s) {
      cur.noise = m.noise; cur.no2 = m.no2; cur.pm = m.pm; cur.speed = s.speed; cur.ev = s.ev;
      barrier.visible = s.barrier > 0; barrier.scale.y = Math.max(0.0001, s.barrier); barrier.position.y = s.barrier / 2;
      trees.visible = s.trees;
      const evF = s.ev / 100;
      cars.forEach((c, i) => { const isEV = (i / cars.length) < evF; c.material.color.setHex(isEV ? 0x46E0B0 : 0xE8A33D); c.visible = (i / cars.length) < (0.25 + s.traffic * 0.75); });
      pmat.opacity = 0.12 + clamp((m.no2) / 70, 0, 1) * 0.6; pmat.size = 0.3 + clamp(m.pm / 25, 0, 1) * 0.5;
    }

    let frame = 0, raf = null, ringAcc = 0;
    function tick() {
      frame++;
      // cars move
      const spd = 0.05 + cur.speed / 70 * 0.32;
      cars.forEach(c => { if (!c.visible) return; c.position.x += spd * c.userData.dir; if (c.position.x > 30) c.position.x = -30; if (c.position.x < -30) c.position.x = 30; });
      // emit rings ~ noise
      ringAcc += (cur.noise - 40) / 40; if (ringAcc >= 1) { ringAcc = 0; spawnRing((cur.noise - 38) / 48); }
      rings.forEach(r => { if (!r.alive) return; r.t += 0.02; const R = 1 + r.t * 16; r.mesh.scale.setScalar(R); r.mesh.material.opacity = Math.max(0, (0.5 * r.strength) * (1 - r.t)); if (r.t >= 1) { r.alive = false; r.mesh.visible = false; } });
      // plume drift toward home + up; recycle
      const arr = pg.attributes.position.array, reach = 0.4 + clamp(cur.no2 / 70, 0, 1) * 0.9;
      for (let i = 0; i < PCOUNT; i++) { arr[i * 3 + 2] += seed[i].s * 0.06 * reach; arr[i * 3 + 1] += seed[i].s * 0.02; if (arr[i * 3 + 2] > 11 || arr[i * 3 + 1] > 7) { arr[i * 3] = (Math.random() - .5) * 56; arr[i * 3 + 1] = 0.2; arr[i * 3 + 2] = 0; } }
      pg.attributes.position.needsUpdate = true;
      if (controls) controls.update();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    }
    function start() { if (!raf) tick(); }
    function stop() { if (raf) { cancelAnimationFrame(raf); raf = null; } }
    function resize() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h); }
    window.addEventListener("resize", resize);
    // run only while visible (perf)
    new IntersectionObserver(es => es.forEach(e => { e.isIntersecting ? start() : stop(); }), { threshold: 0.05 }).observe(host);
    if (REDUCED) { renderer.render(scene, camera); }
    return { apply, start, resize };
  }

  /* ---------- boot ---------- */
  scene3d = buildScene();
  if (!scene3d) {
    host.classList.add("street3d__canvas--fallback");
    host.innerHTML = `<div class="street3d__fallback">3-D view needs WebGL — the controls and the live numbers still work. Try a desktop browser for the full scene.</div>`;
  }
  syncInputs(); paint();
})();
