// Copyright (c) 2026 Chandra Prakash Choudhary. All rights reserved.
/* ============================================================================
   viz.js — CANVAS VISUALIZATIONS  (v2 — bold & legible)
   ----------------------------------------------------------------------------
   Nine Canvas-2D pieces. No WebGL, no dependencies. Each is a small class with
   start()/stop()/resize(), DPR-aware, and degrades gracefully under reduced
   motion. Scroll-linked pieces (Soundscape) redraw on demand so they still
   respond to scrolling even when looping animation is disabled.

   window.NoiseViz.{ Hero, Soundscape, Wave, AWeighting, Gauge, Decay,
                     Pulse, Hypnogram, DoseResponse, REDUCED }
   ============================================================================ */
(function () {
  "use strict";

  const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const C = {
    bg: "#070B12", bg2: "#0B111A", panel: "#0F1620",
    text: "#E9EEF4", dim: "#AEB9C8", muted: "#6B7A8E",
    accent: "#FF2E4D", accent2: "#FF6076",
    wave: "#3A6EA5", wave2: "#6AA0DC", good: "#2FD3A0", amber: "#FFB454"
  };

  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const gauss = (x, mu, s) => Math.exp(-((x - mu) * (x - mu)) / (2 * s * s));
  const hexRgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n>>16)&255,(n>>8)&255,n&255]; };
  function mix(h1, h2, t){ const a=hexRgb(h1),b=hexRgb(h2);
    return `rgb(${Math.round(lerp(a[0],b[0],t))},${Math.round(lerp(a[1],b[1],t))},${Math.round(lerp(a[2],b[2],t))})`; }
  function mixA(h1, h2, t, al){ const a=hexRgb(h1),b=hexRgb(h2);
    return `rgba(${Math.round(lerp(a[0],b[0],t))},${Math.round(lerp(a[1],b[1],t))},${Math.round(lerp(a[2],b[2],t))},${al})`; }

  // dB heatmap colour ramp (35 dB → 85 dB): deep blue → blue → teal → amber → red
  const HEAT = [[20,40,90],[58,110,165],[47,211,160],[255,180,84],[255,46,77]];
  function heat(L) {
    const t = clamp((L - 35) / 50, 0, 1), p = t * (HEAT.length - 1), i = Math.floor(p), f = p - i;
    const a = HEAT[i], b = HEAT[Math.min(HEAT.length - 1, i + 1)];
    return [Math.round(a[0]+(b[0]-a[0])*f), Math.round(a[1]+(b[1]-a[1])*f), Math.round(a[2]+(b[2]-a[2])*f)];
  }
  function heatCss(L) { const c = heat(L); return `rgb(${c[0]},${c[1]},${c[2]})`; }

  class CanvasViz {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.running = false;
      this.frame = 0;
      // size only — do NOT draw here. Subclass fields aren't set until after
      // super() returns, so the first paint must wait until the instance is
      // fully constructed (main.js calls draw() once after `new`).
      this._size();
    }
    _size() {
      const r = this.canvas.getBoundingClientRect();
      this.w = Math.max(1, Math.round(r.width));
      this.h = Math.max(1, Math.round(r.height));
      this.canvas.width = Math.round(this.w * this.dpr);
      this.canvas.height = Math.round(this.h * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.onResize && this.onResize();
    }
    resize() { this._size(); this.draw(); }
    start() {
      if (this.running) return;
      if (REDUCED) { this.draw(); return; }
      this.running = true;
      const loop = () => { if (!this.running) return; this.frame++; this.draw(); this._raf = requestAnimationFrame(loop); };
      this._raf = requestAnimationFrame(loop);
    }
    stop() { this.running = false; if (this._raf) cancelAnimationFrame(this._raf); }
    draw() {}
  }

  /* ==========================================================================
     HERO — bold central waveform + radial pulse rings + EQ bars
     ========================================================================== */
  class Hero extends CanvasViz {
    onResize() {
      this.bars = Math.round(clamp(this.w / 16, 28, 90));
      this.motes = Array.from({ length: 60 }, () => ({
        x: Math.random()*this.w, y: Math.random()*this.h, r: Math.random()*1.8+0.5,
        s: Math.random()*0.3+0.08, a: Math.random()*0.5+0.15
      }));
      this.rings = [];
      this.level = this.level || 0; // mic-reactive energy (0..1)
    }
    setLevel(v) { this.level = clamp(v, 0, 1); }
    draw() {
      const { ctx, w, h } = this, t = this.frame;
      ctx.clearRect(0, 0, w, h);
      const cx = w/2, cy = h*0.5;
      const lvl = this.level || 0;

      // radial pulse rings from centre (faster when the room is louder)
      const every = Math.max(20, Math.round(70 - lvl * 48));
      if (!REDUCED && t % every === 0) this.rings.push({ r: 0, a: 0.5 + lvl * 0.4 });
      if (REDUCED && this.rings.length === 0) this.rings = [{r: w*0.2, a:0.3},{r:w*0.35,a:0.18}];
      this.rings = this.rings.filter(R => R.a > 0.01);
      this.rings.forEach(R => {
        R.r += 1.6; R.a *= 0.992;
        ctx.beginPath(); ctx.arc(cx, cy, R.r, 0, TAU);
        ctx.strokeStyle = `rgba(106,160,220,${R.a})`; ctx.lineWidth = 1.4; ctx.stroke();
      });

      // drifting motes
      this.motes.forEach(m => {
        if (!REDUCED) { m.y -= m.s; m.x += Math.sin((m.y+t)*0.01)*0.3; if (m.y<-4){m.y=h+4;m.x=Math.random()*w;} }
        ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, TAU);
        ctx.fillStyle = `rgba(106,160,220,${m.a})`; ctx.fill();
      });

      // bold central waveform (layered sines, glowing) — swells with room sound
      const span = h * 0.20 * (1 + lvl * 1.7);
      for (let layer = 0; layer < 2; layer++) {
        ctx.beginPath();
        for (let x = 0; x <= w; x += 4) {
          const p = x / w;
          const env = Math.sin(p*Math.PI);                       // taper at edges
          const y = cy + env*span*(
            0.6*Math.sin(p*TAU*2.0 + t*0.02 + layer*1.6) +
            0.3*Math.sin(p*TAU*5.0 - t*0.03) +
            0.15*Math.sin(p*TAU*9.0 + t*0.05));
          x === 0 ? ctx.moveTo(x,y) : ctx.lineTo(x,y);
        }
        ctx.strokeStyle = layer === 0 ? C.wave2 : mixA(C.wave,C.accent,0.4,0.5);
        ctx.lineWidth = layer === 0 ? 2.6 : 1.6;
        ctx.shadowColor = layer === 0 ? C.wave : C.accent;
        ctx.shadowBlur = 16; ctx.globalAlpha = layer === 0 ? 0.95 : 0.6;
        ctx.stroke();
      }
      ctx.shadowBlur = 0; ctx.globalAlpha = 1;

      // EQ bars along the bottom
      const bw = w / this.bars, baseY = h - 2;
      for (let i = 0; i < this.bars; i++) {
        const ph = i*0.35 + t*0.05;
        const amp = (0.5 + 0.5*Math.sin(ph)) * (0.4 + 0.6*Math.abs(Math.sin(i*0.2)));
        const bh = amp * h * 0.16 * (1 + lvl * 1.3) + 2;
        const g = ctx.createLinearGradient(0, baseY, 0, baseY-bh);
        g.addColorStop(0, mixA(C.wave, C.accent, amp, 0.0));
        g.addColorStop(1, mixA(C.wave, C.accent, amp, 0.55));
        ctx.fillStyle = g;
        ctx.fillRect(i*bw + bw*0.18, baseY-bh, bw*0.64, bh);
      }
    }
  }

  /* ==========================================================================
     SOUNDSCAPE — scroll-driven city noise: emitters, ripples, particles,
     a rising waveform floor. Redraws on demand (works under reduced motion).
     ========================================================================== */
  class Soundscape extends CanvasViz {
    constructor(c) {
      super(c);
      this.progress = 0;
      this.pool = [];
      this.maxPool = 420;
      this.spawnAcc = 0;
      this.rings = [];
      this.tick = 0;
    }
    onResize() {
      // fixed "city sound sources" scattered across the lower half
      this.emitters = [
        { x: this.w*0.16, y: this.h*0.74 },
        { x: this.w*0.40, y: this.h*0.62 },
        { x: this.w*0.62, y: this.h*0.78 },
        { x: this.w*0.83, y: this.h*0.66 },
        { x: this.w*0.50, y: this.h*0.86 }
      ];
    }
    setProgress(p) { this.progress = clamp(p, 0, 1); if (!this.running) this.draw(); }
    spawn() {
      const p = this.progress;
      this.pool.push({
        x: Math.random()*this.w, y: this.h + 6,
        vx: (Math.random()-0.5)*(0.5+p*2.6), vy: -(0.5+Math.random()*(0.7+p*3.2)),
        r: Math.random()*(1.6+p*3.0)+0.8, life: 1, decay: 0.004+Math.random()*0.006,
        heat: Math.random()*0.5 + p*0.5
      });
    }
    draw() {
      const { ctx, w, h } = this, p = this.progress;
      this.tick++;
      ctx.fillStyle = "rgba(7,11,18,0.26)"; ctx.fillRect(0, 0, w, h);

      // emitter ripples — frequency & reach scale with progress
      const emitEvery = Math.max(8, Math.round(46 - p*38));
      if (this.tick % emitEvery === 0 || (REDUCED && this.rings.length < 6)) {
        this.emitters.forEach((e, i) => {
          if (Math.random() < 0.35 + p*0.6) this.rings.push({ x: e.x, y: e.y, r: 4, a: 0.5+p*0.35, max: 60+p*220 });
        });
      }
      this.rings = this.rings.filter(R => R.a > 0.02 && R.r < R.max);
      this.rings.forEach(R => {
        R.r += 1.2 + p*2.4; R.a *= 0.975;
        const heat = clamp(R.r / R.max, 0, 1);
        ctx.beginPath(); ctx.arc(R.x, R.y, R.r, 0, TAU);
        ctx.strokeStyle = mixA(C.wave, C.accent, clamp(p*0.6 + 0.2, 0, 1), R.a*(1-heat*0.6));
        ctx.lineWidth = 1.6; ctx.stroke();
      });
      // emitter cores
      this.emitters.forEach(e => {
        ctx.beginPath(); ctx.arc(e.x, e.y, 2.5+p*2, 0, TAU);
        ctx.fillStyle = mixA(C.wave2, C.accent, p, 0.7); ctx.fill();
      });

      // rising particles
      this.spawnAcc += 0.5 + p*7;
      while (this.spawnAcc >= 1 && this.pool.length < this.maxPool) {
        this.spawnAcc -= 1; if (!REDUCED) this.spawn();
      }
      if (REDUCED && this.pool.length < 60) for (let i=0;i<60;i++) this.spawn();
      for (let i = this.pool.length-1; i >= 0; i--) {
        const m = this.pool[i];
        m.x += m.vx; m.y += m.vy; m.vy += 0.004; m.life -= m.decay;
        if (m.life <= 0 || m.y < -10) { this.pool.splice(i,1); continue; }
        ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, TAU);
        ctx.fillStyle = mixA(C.wave, C.accent, clamp(m.heat*(0.5+p),0,1), m.life*0.9); ctx.fill();
      }

      // the rising "sound floor" — a waveform whose amplitude grows with noise
      const floorY = h*0.94, amp = (4 + p*p*120);
      ctx.beginPath();
      for (let x = 0; x <= w; x += 4) {
        const pp = x / w;
        const y = floorY - Math.abs(
          0.6*Math.sin(pp*TAU*6 + this.tick*0.04) +
          0.4*Math.sin(pp*TAU*13 - this.tick*0.06) +
          0.25*Math.sin(pp*TAU*23 + this.tick*0.09)) * amp;
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath();
      const g = ctx.createLinearGradient(0, floorY-amp, 0, h);
      g.addColorStop(0, mixA(C.wave, C.accent, p, 0.0));
      g.addColorStop(1, mixA(C.wave, C.accent, p, 0.35+p*0.25));
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = mixA(C.wave2, C.accent, p, 0.5+p*0.4); ctx.lineWidth = 1.6;
      ctx.shadowColor = mix(C.wave, C.accent, p); ctx.shadowBlur = 10;
      // re-stroke just the top edge
      ctx.beginPath();
      for (let x = 0; x <= w; x += 4) {
        const pp = x / w;
        const y = floorY - Math.abs(
          0.6*Math.sin(pp*TAU*6 + this.tick*0.04) +
          0.4*Math.sin(pp*TAU*13 - this.tick*0.06) +
          0.25*Math.sin(pp*TAU*23 + this.tick*0.09)) * amp;
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke(); ctx.shadowBlur = 0;
    }
  }

  /* ==========================================================================
     WAVE — interactive: frequency (pitch) + amplitude (loudness)
     ========================================================================== */
  class Wave extends CanvasViz {
    constructor(c){ super(c); this.freq = 4; this.amp = 0.6; this.phase = 0; }
    setParams(o){ if(o.freq!=null)this.freq=o.freq; if(o.amp!=null)this.amp=o.amp; if(!this.running) this.draw(); }
    draw(){
      const { ctx, w, h } = this; ctx.clearRect(0,0,w,h);
      const cy = h/2; if (!REDUCED) this.phase += 0.04;
      // axis
      ctx.strokeStyle = "rgba(233,238,244,0.10)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0,cy); ctx.lineTo(w,cy); ctx.stroke();
      // wave
      const A = this.amp * h*0.4;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 2) {
        const y = cy - Math.sin(x/w*TAU*this.freq + this.phase) * A;
        x===0?ctx.moveTo(x,y):ctx.lineTo(x,y);
      }
      ctx.strokeStyle = C.wave2; ctx.lineWidth = 2.6;
      ctx.shadowColor = C.wave; ctx.shadowBlur = 14; ctx.stroke(); ctx.shadowBlur = 0;
      // amplitude markers (pressure swing)
      ctx.strokeStyle = "rgba(255,46,77,0.35)"; ctx.setLineDash([4,5]);
      ctx.beginPath(); ctx.moveTo(0,cy-A); ctx.lineTo(w,cy-A);
      ctx.moveTo(0,cy+A); ctx.lineTo(w,cy+A); ctx.stroke(); ctx.setLineDash([]);
    }
  }

  /* ==========================================================================
     A-WEIGHTING — the ear-shaped frequency filter (IEC 61672)
     ========================================================================== */
  class AWeighting extends CanvasViz {
    constructor(c){ super(c); this.curve = (window.NOISE_DATA && NOISE_DATA.aWeighting.curve) || []; this.reveal = 0; }
    draw(){
      const { ctx, w, h } = this; ctx.clearRect(0,0,w,h);
      const padL=42, padR=14, padT=16, padB=28;
      const pw=w-padL-padR, ph=h-padT-padB;
      const fmin=Math.log10(20), fmax=Math.log10(20000);
      const dbMin=-55, dbMax=6;
      const X=(f)=>padL+(Math.log10(f)-fmin)/(fmax-fmin)*pw;
      const Y=(db)=>padT+(dbMax-db)/(dbMax-dbMin)*ph;
      // sensitive band 1–4 kHz
      ctx.fillStyle="rgba(47,211,160,0.07)"; ctx.fillRect(X(1000),padT,X(4000)-X(1000),ph);
      // grid + labels
      ctx.font='10px "JetBrains Mono", monospace'; ctx.fillStyle=C.muted; ctx.textAlign="center";
      [20,100,1000,10000].forEach(f=>{ const x=X(f);
        ctx.strokeStyle="rgba(233,238,244,0.06)"; ctx.beginPath(); ctx.moveTo(x,padT); ctx.lineTo(x,h-padB); ctx.stroke();
        ctx.fillText(f>=1000?(f/1000)+"k":f, x, h-10); });
      // 0 dB line
      ctx.strokeStyle="rgba(233,238,244,0.18)"; ctx.beginPath(); ctx.moveTo(padL,Y(0)); ctx.lineTo(w-padR,Y(0)); ctx.stroke();
      ctx.textAlign="right"; ctx.fillText("0 dB", padL-6, Y(0)+3); ctx.fillText("-40", padL-6, Y(-40)+3);

      if (!REDUCED) this.reveal=Math.min(1,this.reveal+0.02); else this.reveal=1;
      const n=this.curve.length, shown=Math.max(2,Math.floor(n*this.reveal));
      // area fill
      ctx.beginPath(); ctx.moveTo(X(this.curve[0].f), Y(dbMin));
      for(let i=0;i<shown;i++) ctx.lineTo(X(this.curve[i].f), Y(this.curve[i].db));
      ctx.lineTo(X(this.curve[shown-1].f), Y(dbMin)); ctx.closePath();
      const g=ctx.createLinearGradient(0,padT,0,h-padB);
      g.addColorStop(0,"rgba(106,160,220,0.28)"); g.addColorStop(1,"rgba(106,160,220,0)");
      ctx.fillStyle=g; ctx.fill();
      // curve
      ctx.beginPath();
      for(let i=0;i<shown;i++){ const x=X(this.curve[i].f), y=Y(this.curve[i].db); i===0?ctx.moveTo(x,y):ctx.lineTo(x,y); }
      ctx.strokeStyle=C.wave2; ctx.lineWidth=2.6; ctx.shadowColor=C.wave; ctx.shadowBlur=10; ctx.stroke(); ctx.shadowBlur=0;
      // peak marker at 1 kHz
      if (this.reveal>0.9){ ctx.beginPath(); ctx.arc(X(1000),Y(0),4,0,TAU); ctx.fillStyle=C.good; ctx.fill(); }
    }
  }

  /* ==========================================================================
     GAUGE — circular dB meter (bold)
     ========================================================================== */
  class Gauge extends CanvasViz {
    constructor(c){ super(c); this.value=60; this.shown=60; this.min=10; this.max=140; }
    setValue(v){ this.value=clamp(v,this.min,this.max); if(REDUCED){this.shown=this.value; this.draw();} }
    colorFor(v){ return v<70 ? mix(C.wave2,C.amber,clamp((v-10)/60,0,1)) : mix(C.amber,C.accent,clamp((v-70)/50,0,1)); }
    draw(){
      const { ctx, w, h } = this; ctx.clearRect(0,0,w,h);
      this.shown = lerp(this.shown, this.value, REDUCED?1:0.18);
      const cx=w/2, cy=h*0.94, R=Math.min(w*0.44,h*0.86);
      const a0=Math.PI*0.84, a1=Math.PI*2.16, frac=(this.shown-this.min)/(this.max-this.min);
      ctx.lineCap="round"; ctx.lineWidth=Math.max(10,R*0.15);
      ctx.beginPath(); ctx.arc(cx,cy,R,a0,a1); ctx.strokeStyle="rgba(233,238,244,0.09)"; ctx.stroke();
      [40,70,85,100,120].forEach(tv=>{ const tf=(tv-this.min)/(this.max-this.min), ta=lerp(a0,a1,tf);
        ctx.beginPath(); ctx.moveTo(cx+Math.cos(ta)*(R+R*0.12),cy+Math.sin(ta)*(R+R*0.12));
        ctx.lineTo(cx+Math.cos(ta)*(R+R*0.22),cy+Math.sin(ta)*(R+R*0.22));
        ctx.strokeStyle="rgba(233,238,244,0.3)"; ctx.lineWidth=1.5; ctx.stroke(); });
      ctx.beginPath(); ctx.arc(cx,cy,R,a0,lerp(a0,a1,frac));
      ctx.strokeStyle=this.colorFor(this.shown); ctx.lineWidth=Math.max(10,R*0.15);
      ctx.shadowColor=this.colorFor(this.shown); ctx.shadowBlur=22; ctx.stroke(); ctx.shadowBlur=0;
      const na=lerp(a0,a1,frac);
      ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(cx+Math.cos(na)*R*0.92,cy+Math.sin(na)*R*0.92);
      ctx.strokeStyle=C.text; ctx.lineWidth=2.4; ctx.stroke();
      ctx.beginPath(); ctx.arc(cx,cy,6,0,TAU); ctx.fillStyle=C.text; ctx.fill();
    }
  }

  /* ==========================================================================
     DECAY — top-down propagation (bold rings + pressure field)
     ========================================================================== */
  class Decay extends CanvasViz {
    constructor(c){ super(c); this.distance=25; this.maxDist=400; this.barrier=false; this.phase=0; }
    setParams(o){ if(o.distance!=null)this.distance=o.distance; if(o.barrier!=null)this.barrier=o.barrier; if(!this.running) this.draw(); }
    xForDist(d){ const pad=48; return pad+(Math.log(d)/Math.log(this.maxDist))*(this.w-pad*2); }
    draw(){
      const { ctx, w, h } = this; ctx.clearRect(0,0,w,h);
      const cy=h/2, sx=48; this.phase += REDUCED?0:0.014;
      // soft pressure field near the source
      const rg=ctx.createRadialGradient(sx,cy,4,sx,cy,w*0.6);
      rg.addColorStop(0,"rgba(255,46,77,0.20)"); rg.addColorStop(0.5,"rgba(58,110,165,0.10)"); rg.addColorStop(1,"rgba(7,11,18,0)");
      ctx.fillStyle=rg; ctx.fillRect(0,0,w,h);
      // rings
      const maxR=w-72;
      for(let i=0;i<7;i++){ let prog=(this.phase+i/7)%1; const r=prog*maxR, fade=1-prog;
        const heat=clamp(1-r/(maxR*0.7),0,1);
        ctx.beginPath(); ctx.arc(sx,cy,r,-Math.PI/2.05,Math.PI/2.05);
        ctx.strokeStyle=mixA(C.wave,C.accent,heat,fade*0.7); ctx.lineWidth=2.4; ctx.stroke(); }
      // barrier
      const lx=this.xForDist(this.distance);
      if(this.barrier){ const bx=sx+(lx-sx)*0.55;
        ctx.fillStyle="rgba(233,238,244,0.2)"; ctx.fillRect(bx-3,cy-h*0.36,6,h*0.72);
        const g=ctx.createLinearGradient(bx,0,w,0); g.addColorStop(0,"rgba(7,11,18,0)"); g.addColorStop(1,"rgba(7,11,18,0.6)");
        ctx.fillStyle=g; ctx.fillRect(bx,cy-h*0.36,w-bx,h*0.72); }
      // source
      ctx.beginPath(); ctx.arc(sx,cy,8,0,TAU); ctx.fillStyle=C.accent; ctx.shadowColor=C.accent; ctx.shadowBlur=20; ctx.fill(); ctx.shadowBlur=0;
      ctx.fillStyle=C.muted; ctx.font='11px "JetBrains Mono", monospace'; ctx.textAlign="center"; ctx.fillText("SOURCE",sx,cy+28);
      // listener
      ctx.beginPath(); ctx.arc(lx,cy,7,0,TAU); ctx.fillStyle=C.text; ctx.fill();
      ctx.beginPath(); ctx.arc(lx,cy,13,0,TAU); ctx.strokeStyle="rgba(233,238,244,0.45)"; ctx.lineWidth=1.6; ctx.stroke();
      ctx.fillStyle=C.text; ctx.fillText("YOU · "+Math.round(this.distance)+" m",lx,cy-22); ctx.textAlign="start";
    }
  }

  /* ==========================================================================
     PULSE — bold scrolling ECG; noise events spike heart rate
     ========================================================================== */
  class Pulse extends CanvasViz {
    constructor(c){ super(c); this.buf=[]; this.beatPhase=0; this.interval=150; this.targetInterval=150; this.flash=0; this.eventTimer=180; }
    onResize(){ this.buf=new Array(this.w).fill(0); }
    beatWave(p){ return 0.10*gauss(p,0.12,0.03) -0.06*gauss(p,0.27,0.012) +1.0*gauss(p,0.30,0.012) -0.20*gauss(p,0.335,0.014) +0.24*gauss(p,0.60,0.05); }
    draw(){
      const { ctx, w, h } = this; ctx.clearRect(0,0,w,h); const cy=h*0.5;
      ctx.strokeStyle="rgba(58,110,165,0.08)"; ctx.lineWidth=1;
      for(let x=0;x<w;x+=44){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}
      for(let y=0;y<h;y+=44){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
      if(!REDUCED){ this.eventTimer--; if(this.eventTimer<=0){ this.flash=1; this.targetInterval=72; this.eventTimer=240+Math.random()*150; setTimeout(()=>{this.targetInterval=150;},1500);} }
      this.interval=lerp(this.interval,this.targetInterval,0.05); this.flash*=0.95;
      this.beatPhase+=1/this.interval; if(this.beatPhase>=1)this.beatPhase-=1;
      this.buf.push(this.beatWave(this.beatPhase)); while(this.buf.length>this.w)this.buf.shift();
      if(this.flash>0.02){ ctx.fillStyle=`rgba(255,46,77,${this.flash*0.12})`; ctx.fillRect(0,0,w,h); }
      ctx.beginPath(); const amp=h*0.34;
      for(let x=0;x<this.buf.length;x++){ const y=cy-this.buf[x]*amp; x===0?ctx.moveTo(x,y):ctx.lineTo(x,y); }
      ctx.strokeStyle=this.flash>0.1?C.accent:C.wave2; ctx.lineWidth=2.2;
      ctx.shadowColor=this.flash>0.1?C.accent:C.wave; ctx.shadowBlur=12; ctx.globalAlpha=0.92; ctx.stroke();
      ctx.shadowBlur=0; ctx.globalAlpha=1;
    }
  }

  /* ==========================================================================
     HYPNOGRAM — sleep architecture, quiet vs noisy (bold)
     ========================================================================== */
  class Hypnogram extends CanvasViz {
    constructor(c){ super(c); this.night="quiet"; this.reveal=0;
      this.data={ quiet:[0,2,3,3,3,2,2,1,2,3,3,2,1,1,2,3,3,2,1,1,1,2,2,1,1,2,1,0],
                  noisy:[0,2,2,0,2,2,3,0,2,2,1,0,2,2,2,0,1,2,0,2,1,1,0,2,1,0,1,0] };
      this.stageNames=["Awake","REM","Light","Deep"]; }
    setNight(n){ this.night=n; this.reveal=REDUCED?1:0; if(!this.running) this.draw(); }
    draw(){
      const { ctx, w, h } = this; ctx.clearRect(0,0,w,h);
      const padL=64,padR=16,padT=18,padB=28, plotW=w-padL-padR, plotH=h-padT-padB;
      const seq=this.data[this.night], n=seq.length;
      ctx.font='11px "JetBrains Mono", monospace'; ctx.textBaseline="middle";
      for(let s=0;s<4;s++){ const y=padT+(s/3)*plotH;
        ctx.strokeStyle="rgba(233,238,244,0.07)"; ctx.beginPath(); ctx.moveTo(padL,y); ctx.lineTo(w-padR,y); ctx.stroke();
        ctx.fillStyle=C.muted; ctx.textAlign="right"; ctx.fillText(this.stageNames[s],padL-10,y); }
      ctx.fillStyle=C.muted; ctx.textAlign="center";
      for(let hr=0;hr<=8;hr+=2){ ctx.fillText(hr+"h", padL+(hr/8)*plotW, h-10); }
      if(!REDUCED)this.reveal=Math.min(1,this.reveal+0.022);
      const shownN=Math.max(2,Math.floor(n*this.reveal));
      const xAt=i=>padL+(i/(n-1))*plotW, yAt=s=>padT+(s/3)*plotH;
      ctx.beginPath();
      for(let i=0;i<shownN;i++){ const x=xAt(i),y=yAt(seq[i]); if(i===0)ctx.moveTo(x,y); else{ctx.lineTo(xAt(i),yAt(seq[i-1]));ctx.lineTo(x,y);} }
      ctx.strokeStyle=this.night==="noisy"?C.accent:C.wave2; ctx.lineWidth=2.6;
      ctx.shadowColor=this.night==="noisy"?C.accent:C.wave; ctx.shadowBlur=10; ctx.stroke(); ctx.shadowBlur=0;
      if(this.night==="noisy"){ for(let i=1;i<shownN;i++){ if(seq[i]===0&&seq[i-1]!==0){ const x=xAt(i);
        ctx.strokeStyle="rgba(255,46,77,0.5)"; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(x,padT); ctx.lineTo(x,h-padB); ctx.stroke();
        ctx.beginPath(); ctx.arc(x,yAt(0),4,0,TAU); ctx.fillStyle=C.accent; ctx.fill(); } } }
      ctx.textBaseline="alphabetic";
    }
  }

  /* ==========================================================================
     DOSE-RESPONSE — % Highly Annoyed vs road-traffic Lden (WHO 2018)
     ========================================================================== */
  class DoseResponse extends CanvasViz {
    constructor(c){ super(c);
      const d=(window.NOISE_DATA&&NOISE_DATA.doseResponse.roadHA)||{a:78.927,b:-3.1162,c:0.0342,min:45,max:80};
      this.fn=d; this.lden=60; this.reveal=0; }
    ha(L){ return clamp(this.fn.a + this.fn.b*L + this.fn.c*L*L, 0, 100); }
    setLden(v){ this.lden=v; if(!this.running) this.draw(); }
    draw(){
      const { ctx, w, h } = this; ctx.clearRect(0,0,w,h);
      const padL=44,padR=16,padT=18,padB=30, pw=w-padL-padR, ph=h-padT-padB;
      const Lmin=this.fn.min, Lmax=this.fn.max, HAmax=60;
      const X=L=>padL+(L-Lmin)/(Lmax-Lmin)*pw, Y=ha=>padT+(1-ha/HAmax)*ph;
      // grid
      ctx.font='10px "JetBrains Mono", monospace'; ctx.fillStyle=C.muted; ctx.textAlign="center";
      for(let L=50;L<=80;L+=10){ const x=X(L);
        ctx.strokeStyle="rgba(233,238,244,0.06)"; ctx.beginPath(); ctx.moveTo(x,padT); ctx.lineTo(x,h-padB); ctx.stroke();
        ctx.fillText(L+" dB",x,h-10); }
      ctx.textAlign="right";
      for(let p=0;p<=60;p+=20){ const y=Y(p); ctx.fillStyle=C.muted; ctx.fillText(p+"%",padL-6,y+3); }
      // WHO road guideline 53
      const gx=X(53); ctx.strokeStyle="rgba(47,211,160,0.5)"; ctx.setLineDash([4,4]);
      ctx.beginPath(); ctx.moveTo(gx,padT); ctx.lineTo(gx,h-padB); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle=C.good; ctx.textAlign="center"; ctx.fillText("WHO 53",gx,padT+10);

      if(!REDUCED)this.reveal=Math.min(1,this.reveal+0.02); else this.reveal=1;
      const Lend=lerp(Lmin,Lmax,this.reveal);
      // area + curve
      ctx.beginPath(); ctx.moveTo(X(Lmin),Y(0));
      for(let L=Lmin;L<=Lend;L+=0.5) ctx.lineTo(X(L),Y(this.ha(L)));
      ctx.lineTo(X(Lend),Y(0)); ctx.closePath();
      const g=ctx.createLinearGradient(0,padT,0,h-padB);
      g.addColorStop(0,"rgba(255,46,77,0.28)"); g.addColorStop(1,"rgba(255,46,77,0)");
      ctx.fillStyle=g; ctx.fill();
      ctx.beginPath();
      for(let L=Lmin;L<=Lend;L+=0.5){ const x=X(L),y=Y(this.ha(L)); L===Lmin?ctx.moveTo(x,y):ctx.lineTo(x,y); }
      ctx.strokeStyle=C.accent; ctx.lineWidth=2.6; ctx.shadowColor=C.accent; ctx.shadowBlur=10; ctx.stroke(); ctx.shadowBlur=0;
      // marker
      if(this.reveal>0.98){ const mx=X(this.lden),my=Y(this.ha(this.lden));
        ctx.beginPath(); ctx.moveTo(mx,h-padB); ctx.lineTo(mx,my); ctx.strokeStyle="rgba(233,238,244,0.25)"; ctx.lineWidth=1; ctx.stroke();
        ctx.beginPath(); ctx.arc(mx,my,6,0,TAU); ctx.fillStyle="#fff"; ctx.strokeStyle=C.accent; ctx.lineWidth=3; ctx.fill(); ctx.stroke(); }
    }
  }

  /* ==========================================================================
     BLOCKSIM — "design a quieter block": real-time noise heatmap from a road,
     with optional barrier + tree buffer. Simplified line/point-source model
     with barrier insertion loss. Recomputes on change (no animation loop).
     ========================================================================== */
  class BlockSim extends CanvasViz {
    constructor(c) {
      super(c);
      this.cols = 132; this.rows = 84; this.maxM = 150;
      this.opts = { source: "road", barrier: false, trees: false, level: 80, hx: 0.5, hy: 0.84 };
      this.homeDb = 0; this.onUpdate = null; this.dirty = true;
    }
    start() { this.draw(); } // static — no rAF loop
    setOpts(o) { Object.assign(this.opts, o); this.dirty = true; this.draw(); }
    levelAt(cx, cy) {
      const o = this.opts, m = this.maxM;
      let L;
      if (o.source === "point") {
        const dx = (cx - 0.5), dy = cy; const dist = Math.sqrt(dx*dx + dy*dy) * m;
        L = o.level - 20 * Math.log10(Math.max(dist, 5) / 5);
      } else {
        const dist = Math.max(cy * m, 5);
        L = o.level - 10 * Math.log10(dist / 5);
      }
      if (o.barrier && cy > 0.45) L -= clamp(7 + (cy - 0.45) * 26, 7, 17);   // insertion loss
      if (o.trees && cy > 0.5)  L -= clamp((Math.min(cy, 0.82) - 0.5) * 22, 0, 7);
      return L;
    }
    compute() {
      const cols = this.cols, rows = this.rows;
      if (!this.off) { this.off = document.createElement("canvas"); this.off.width = cols; this.off.height = rows; this.offctx = this.off.getContext("2d"); this.img = this.offctx.createImageData(cols, rows); }
      const d = this.img.data;
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const c = heat(this.levelAt(x / (cols - 1), y / (rows - 1)));
        const i = (y * cols + x) * 4; d[i] = c[0]; d[i+1] = c[1]; d[i+2] = c[2]; d[i+3] = 255;
      }
      this.offctx.putImageData(this.img, 0, 0);
      this.homeDb = this.levelAt(this.opts.hx, this.opts.hy);
      this.dirty = false;
      if (this.onUpdate) this.onUpdate(this.homeDb);
    }
    draw() {
      const { ctx, w, h } = this;
      if (this.dirty || !this.off) this.compute();
      ctx.imageSmoothingEnabled = true;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(this.off, 0, 0, w, h);
      ctx.font = '11px "JetBrains Mono", monospace'; ctx.textAlign = "center";
      // source
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      if (this.opts.source === "point") { ctx.beginPath(); ctx.arc(w/2, 8, 6, 0, TAU); ctx.fillStyle = "#fff"; ctx.fill(); ctx.fillStyle = "rgba(255,255,255,0.9)"; ctx.fillText("SOURCE", w/2, 26); }
      else { ctx.fillRect(0, 0, w, 6); ctx.fillText("◀ ROAD ▶", w/2, 22); }
      // barrier
      if (this.opts.barrier) { const by = 0.45*h; ctx.strokeStyle = "#E9EEF4"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(w*0.08, by); ctx.lineTo(w*0.92, by); ctx.stroke(); ctx.fillStyle="#E9EEF4"; ctx.fillText("barrier", w*0.5, by - 8); }
      // trees
      if (this.opts.trees) { ctx.fillStyle = "rgba(47,211,160,0.16)"; ctx.fillRect(0, 0.5*h, w, 0.32*h); ctx.fillStyle="rgba(47,211,160,0.85)"; ctx.fillText("🌳 tree buffer", w*0.5, 0.5*h + 16); }
      // home
      const hx = this.opts.hx*w, hy = this.opts.hy*h;
      ctx.beginPath(); ctx.arc(hx, hy, 13, 0, TAU); ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(hx, hy, 5, 0, TAU); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.fillText(Math.round(this.homeDb) + " dB", hx, hy - 20);
      ctx.textAlign = "start";
    }
  }

  /* ==========================================================================
     EARZOOM — scroll-driven cinematic zoom: street → canal → cochlea → cilia.
     ========================================================================== */
  class EarZoom extends CanvasViz {
    constructor(c) { super(c); this.progress = 0; }
    setProgress(p) { this.progress = clamp(p, 0, 1); if (!this.running) this.draw(); }
    phaseAlpha(p, c, width) { return clamp(1 - Math.abs(p - c) / width, 0, 1); }
    draw() {
      const { ctx, w, h } = this, p = this.progress, cx = w/2, cy = h/2, t = this.frame;
      ctx.clearRect(0, 0, w, h);
      // receding tunnel rings give a constant zoom sensation
      for (let i = 0; i < 9; i++) {
        const rp = ((p * 3 + i / 9) % 1);
        const r = rp * Math.max(w, h) * 0.7 + 12;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU);
        ctx.strokeStyle = mixA(C.wave, C.accent, p, (1 - rp) * 0.25); ctx.lineWidth = 1.4; ctx.stroke();
      }
      // 1 · street
      let a = this.phaseAlpha(p, 0.08, 0.28);
      if (a > 0) { ctx.globalAlpha = a; ctx.fillStyle = C.wave2;
        for (let i = 0; i < 7; i++) { const bw = w*0.09, bh = (40 + (i*53 % 90)); ctx.fillRect(w*0.12 + i*bw*1.15, cy + h*0.18 - bh, bw, bh); }
        ctx.beginPath(); for (let x = 0; x <= w; x += 5) { const y = cy - h*0.1 + Math.sin(x*0.05 + t*0.06)*14; x===0?ctx.moveTo(x,y):ctx.lineTo(x,y); } ctx.strokeStyle = C.accent; ctx.lineWidth = 2; ctx.stroke(); ctx.globalAlpha = 1; }
      // 2 · ear canal (tube)
      a = this.phaseAlpha(p, 0.37, 0.22);
      if (a > 0) { ctx.globalAlpha = a; ctx.strokeStyle = C.wave2; ctx.lineWidth = 2;
        for (let i = 0; i < 10; i++) { const rr = (i/10)*Math.min(w,h)*0.45 + 20 + Math.sin(t*0.05+i)*4; ctx.beginPath(); ctx.ellipse(cx, cy, rr*1.4, rr, 0, 0, TAU); ctx.globalAlpha = a*(1 - i/12); ctx.stroke(); } ctx.globalAlpha = 1; }
      // 3 · cochlea spiral
      a = this.phaseAlpha(p, 0.63, 0.2);
      if (a > 0) { ctx.globalAlpha = a; ctx.strokeStyle = C.wave2; ctx.lineWidth = 3; ctx.beginPath();
        for (let th = 0; th < Math.PI*7; th += 0.12) { const rr = 6 + th*7; const x = cx + Math.cos(th + t*0.02)*rr, y = cy + Math.sin(th + t*0.02)*rr; th===0?ctx.moveTo(x,y):ctx.lineTo(x,y); } ctx.stroke(); ctx.globalAlpha = 1; }
      // 4 · hair cells (cilia bending; some shear at high progress)
      a = this.phaseAlpha(p, 0.92, 0.18);
      if (a > 0) { ctx.globalAlpha = a; const rows = 3, cols = 22, gx = w/(cols+1), gy = h*0.16;
        for (let r = 0; r < rows; r++) for (let c2 = 0; c2 < cols; c2++) {
          const x = gx*(c2+1), y = cy - gy + r*gy; const bend = Math.sin(t*0.08 + c2*0.4)*8*(1 + p);
          const broken = (p > 0.9) && ((c2*7 + r*3) % 5 === 0);
          ctx.strokeStyle = broken ? C.accent : C.wave2; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + bend, y - (broken ? 6 : 20)); ctx.stroke();
        } ctx.globalAlpha = 1; }
    }
  }

  /* ==========================================================================
     DALYDOTS — 1,000,000 healthy life-years as a field of dots.
     ========================================================================== */
  class DalyDots extends CanvasViz {
    constructor(c) { super(c); this.per = 2000; this.n = 500; this.shown = 0; this.onResize(); }
    onResize() { const n = this.n || 500; this.cols = Math.max(10, Math.round(Math.sqrt(n * (this.w / Math.max(this.h, 1))))); this.rows = Math.ceil(n / this.cols); if (REDUCED) this.shown = n; }
    draw() {
      const { ctx, w, h } = this;
      ctx.clearRect(0, 0, w, h);
      if (!REDUCED) this.shown = Math.min(this.n, this.shown + 6);
      const gx = w / (this.cols + 1), gy = h / (this.rows + 1), r = Math.max(1.5, Math.min(gx, gy) * 0.22);
      for (let i = 0; i < this.n; i++) {
        const col = i % this.cols, row = Math.floor(i / this.cols);
        const x = gx * (col + 1), y = gy * (row + 1);
        ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
        ctx.fillStyle = i < this.shown ? C.accent : "rgba(233,238,244,0.07)";
        ctx.fill();
      }
    }
  }

  /* ==========================================================================
     RADIALCLOCK — a neighbourhood's 24-hour noise as a ring; night/eve shaded.
     ========================================================================== */
  class RadialClock extends CanvasViz {
    constructor(c) { super(c); this.hours = null; this.reveal = 0; }
    setHours(arr) { this.hours = arr; if (!this.running) this.draw(); }
    draw() {
      const { ctx, w, h } = this; ctx.clearRect(0, 0, w, h);
      if (!this.hours) return;
      const cx = w/2, cy = h/2, R = Math.min(w, h) * 0.42, r0 = R * 0.42;
      const min = Math.min(...this.hours), max = Math.max(...this.hours);
      if (!REDUCED) this.reveal = Math.min(1, this.reveal + 0.03); else this.reveal = 1;
      // shaded penalty arcs: evening 19–23, night 23–07
      const arc = (h0, h1, col) => { ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R*1.06, (h0/24)*TAU - Math.PI/2, (h1/24)*TAU - Math.PI/2); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); };
      arc(19, 23, "rgba(255,180,84,0.07)");
      arc(23, 24, "rgba(255,46,77,0.08)"); arc(0, 7, "rgba(255,46,77,0.08)");
      // hour bars
      for (let hh = 0; hh < 24; hh++) {
        const a0 = (hh/24)*TAU - Math.PI/2, a1 = ((hh+1)/24)*TAU - Math.PI/2, am = (a0+a1)/2;
        const lvl = this.hours[hh], f = (max > min ? (lvl - min)/(max - min) : 0) * this.reveal;
        const rr = r0 + (R - r0) * f;
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(a0)*r0, cy + Math.sin(a0)*r0);
        ctx.arc(cx, cy, rr, a0, a1); ctx.lineTo(cx + Math.cos(a1)*r0, cy + Math.sin(a1)*r0);
        ctx.arc(cx, cy, r0, a1, a0, true); ctx.closePath();
        ctx.fillStyle = heatCss(lvl); ctx.globalAlpha = 0.9; ctx.fill(); ctx.globalAlpha = 1;
      }
      // hour labels
      ctx.fillStyle = C.muted; ctx.font = '10px "JetBrains Mono", monospace'; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      [0,6,12,18].forEach(hh => { const a = (hh/24)*TAU - Math.PI/2; ctx.fillText(hh+"h", cx + Math.cos(a)*(R*1.18), cy + Math.sin(a)*(R*1.18)); });
      ctx.fillStyle = C.text; ctx.font = '600 13px "JetBrains Mono", monospace'; ctx.fillText("24 h", cx, cy);
      ctx.textBaseline = "alphabetic"; ctx.textAlign = "start";
    }
  }

  window.NoiseViz = { Hero, Soundscape, Wave, AWeighting, Gauge, Decay, Pulse, Hypnogram, DoseResponse, BlockSim, EarZoom, DalyDots, RadialClock, REDUCED };
})();
