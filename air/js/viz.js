/* ============================================================================
   air/js/viz.js — Canvas-2D visualizations for the Air project.
   HazeField (atmospheric smog), AqiGauge, ParticleSize, BodyJourney.
   DPR-aware; reduced-motion safe. Construction never draws (fields set after
   super) — main.js calls draw() once after `new`.
   ============================================================================ */
(function () {
  "use strict";
  const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const C = { bg:"#0E1112", text:"#ECEFEF", dim:"#A7B2B5", muted:"#6E797C",
    haze:"#E8A33D", haze2:"#C98A3C", clean:"#34D6C2", hazard:"#FF6A3D", harm:"#FF4D6D" };
  const TAU = Math.PI*2;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const lerp=(a,b,t)=>a+(b-a)*t;

  function aqiColor(v){ const bands=(window.AIR_DATA&&AIR_DATA.aqi)||[]; for(const b of bands){ if(v<=b.max) return b.color; } return "#8B4A52"; }

  class CanvasViz{
    constructor(c){ this.canvas=c; this.ctx=c.getContext("2d"); this.dpr=Math.min(window.devicePixelRatio||1,2); this.running=false; this.frame=0; this._size(); }
    _size(){ const r=this.canvas.getBoundingClientRect(); this.w=Math.max(1,Math.round(r.width)); this.h=Math.max(1,Math.round(r.height)); this.canvas.width=Math.round(this.w*this.dpr); this.canvas.height=Math.round(this.h*this.dpr); this.ctx.setTransform(this.dpr,0,0,this.dpr,0,0); this.onResize&&this.onResize(); }
    resize(){ this._size(); this.draw(); }
    start(){ if(this.running)return; if(REDUCED){this.draw();return;} this.running=true; const loop=()=>{ if(!this.running)return; this.frame++; this.draw(); this._raf=requestAnimationFrame(loop); }; this._raf=requestAnimationFrame(loop); }
    stop(){ this.running=false; if(this._raf)cancelAnimationFrame(this._raf); }
    draw(){}
  }

  /* ===== HAZE FIELD — particulate smog; density driven by progress ===== */
  class HazeField extends CanvasViz{
    constructor(c){ super(c); this.progress=0.0; this.pool=[]; this.max=520; this.acc=0; }
    onResize(){ this.skyline=this._skyline(); }
    _skyline(){ const a=[]; let x=0; const base=this.h*0.92; while(x<this.w){ const w=20+Math.random()*60, hh=this.h*(0.12+Math.random()*0.32); a.push({x,w,y:base-hh,h:hh}); x+=w+4+Math.random()*10; } return a; }
    setProgress(p){ this.progress=clamp(p,0,1); if(!this.running)this.draw(); }
    spawn(){ const p=this.progress; this.pool.push({ x:Math.random()*this.w, y:Math.random()*this.h, r:Math.random()*(1.4+p*2.6)+.6, vx:(Math.random()-.5)*.4, vy:-(Math.random()*.3+.05), a:Math.random()*.4+.1, heat:Math.random() }); }
    draw(){ const {ctx,w,h}=this, p=this.progress;
      ctx.clearRect(0,0,w,h);
      // skyline silhouette (clear when clean, swallowed by smog when dirty)
      if(this.skyline){ ctx.fillStyle="rgba(33,42,45,"+(0.9-p*0.5)+")"; this.skyline.forEach(b=>ctx.fillRect(b.x,b.y,b.w,b.h)); }
      // haze veil grows with pollution
      const g=ctx.createLinearGradient(0,0,0,h);
      g.addColorStop(0,"rgba("+(232)+","+(163)+","+(61)+","+(p*0.10)+")");
      g.addColorStop(1,"rgba(201,138,60,"+(p*0.26)+")");
      ctx.fillStyle=g; ctx.fillRect(0,0,w,h);
      // particulate
      this.acc+= .5 + p*7;
      while(this.acc>=1 && this.pool.length<this.max){ this.acc--; if(!REDUCED)this.spawn(); }
      if(REDUCED && this.pool.length<120) for(let i=0;i<120;i++)this.spawn();
      for(let i=this.pool.length-1;i>=0;i--){ const m=this.pool[i]; m.x+=m.vx+Math.sin((m.y+this.frame)*0.01)*.2; m.y+=m.vy; if(m.y<-4){m.y=h+4;m.x=Math.random()*w;} if(m.x<-4)m.x=w+4; if(m.x>w+4)m.x=-4;
        const col = m.heat < 0.7 ? C.haze : C.hazard;
        ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, TAU);
        ctx.fillStyle = hexA(col, m.a * (0.5 + p * 0.6)); ctx.fill();
      }
    }
  }
  function hexA(hex,a){ const n=parseInt(hex.slice(1),16); return `rgba(${(n>>16)&255},${(n>>8)&255},${n&255},${a})`; }
  function mixHex(h1,h2,t){ const a=parseInt(h1.slice(1),16),b=parseInt(h2.slice(1),16);
    const ar=(a>>16)&255,ag=(a>>8)&255,ab=a&255,br=(b>>16)&255,bg=(b>>8)&255,bb=b&255;
    return `rgb(${Math.round(ar+(br-ar)*t)},${Math.round(ag+(bg-ag)*t)},${Math.round(ab+(bb-ab)*t)})`; }
  const RGB = h => { const n = parseInt(h.slice(1),16); return [(n>>16)&255,(n>>8)&255,n&255]; };
  const mixRGB = (a,b,t) => [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t];
  const scaleRGB = (c,k) => [Math.min(255,c[0]*k), Math.min(255,c[1]*k), Math.min(255,c[2]*k)];
  const rgba = (c,a) => `rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a})`;

  /* ===== AQI GAUGE — 0..500, EPA colour bands ===== */
  class AqiGauge extends CanvasViz{
    constructor(c){ super(c); this.value=42; this.shown=42; this.min=0; this.max=300; }
    setValue(v){ this.value=clamp(v,0,500); if(REDUCED){this.shown=this.value;this.draw();} }
    draw(){ const {ctx,w,h}=this; ctx.clearRect(0,0,w,h);
      this.shown=lerp(this.shown,this.value,REDUCED?1:0.16);
      const cx=w/2, cy=h*0.92, R=Math.min(w*0.42,h*0.82);
      const a0=Math.PI*0.84, a1=Math.PI*2.16;
      const disp=Math.min(this.shown,this.max), frac=disp/this.max;
      ctx.lineCap="round"; ctx.lineWidth=Math.max(9,R*0.14);
      // band track
      const bands=(window.AIR_DATA&&AIR_DATA.aqi)||[];
      bands.forEach(b=>{ if(b.max>this.max && (b.max-b.max)) {} });
      ctx.beginPath(); ctx.arc(cx,cy,R,a0,a1); ctx.strokeStyle="rgba(236,239,239,.08)"; ctx.stroke();
      // value arc, coloured by AQI category
      ctx.beginPath(); ctx.arc(cx,cy,R,a0,lerp(a0,a1,frac));
      ctx.strokeStyle=aqiColor(this.shown); ctx.shadowColor=aqiColor(this.shown); ctx.shadowBlur=20; ctx.stroke(); ctx.shadowBlur=0;
      // ticks at 50/100/150/200/300
      [50,100,150,200,300].forEach(tv=>{ const tf=tv/this.max; if(tf>1)return; const ta=lerp(a0,a1,tf);
        ctx.beginPath(); ctx.moveTo(cx+Math.cos(ta)*(R+R*.12),cy+Math.sin(ta)*(R+R*.12)); ctx.lineTo(cx+Math.cos(ta)*(R+R*.2),cy+Math.sin(ta)*(R+R*.2)); ctx.strokeStyle="rgba(236,239,239,.3)"; ctx.lineWidth=1.5; ctx.stroke(); });
      const na=lerp(a0,a1,frac);
      ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(cx+Math.cos(na)*R*0.9,cy+Math.sin(na)*R*0.9); ctx.strokeStyle=C.text; ctx.lineWidth=2.4; ctx.stroke();
      ctx.beginPath(); ctx.arc(cx,cy,6,0,TAU); ctx.fillStyle=C.text; ctx.fill();
    }
  }

  /* ===== PARTICLE SIZE — hair vs PM10 vs PM2.5 to scale ===== */
  class ParticleSize extends CanvasViz{
    draw(){ const {ctx,w,h}=this, t=this.frame*0.02; ctx.clearRect(0,0,w,h);
      const cy=h*0.5;
      const hairPx = Math.min(w*0.34, h*0.7); // = 60 µm
      const scale = hairPx/60;
      function jitter(i){ return REDUCED?0:Math.sin(t+i)*2; }
      // hair (left) as a thick strand
      const hx=w*0.22;
      ctx.strokeStyle=hexA(C.dim,.5); ctx.lineWidth=hairPx; ctx.lineCap="round";
      ctx.beginPath(); ctx.moveTo(hx,cy-hairPx*0.5); ctx.lineTo(hx,cy+hairPx*0.5); ctx.stroke();
      ctx.fillStyle=C.dim; ctx.font='12px "JetBrains Mono",monospace'; ctx.textAlign="center";
      ctx.fillText("HUMAN HAIR · 60 µm", hx, cy+hairPx*0.5+22);
      // PM10 (middle)
      const p10=10*scale, mx=w*0.55;
      ctx.beginPath(); ctx.arc(mx,cy+jitter(1),p10/2,0,TAU); ctx.fillStyle=hexA(C.haze,.85); ctx.fill();
      ctx.fillStyle=C.haze; ctx.fillText("PM10 · 10 µm", mx, cy+40);
      // PM2.5 (right)
      const p25=2.5*scale, rx=w*0.78;
      ctx.beginPath(); ctx.arc(rx,cy+jitter(2),Math.max(2,p25/2),0,TAU); ctx.fillStyle=hexA(C.hazard,.95); ctx.shadowColor=C.hazard; ctx.shadowBlur=10; ctx.fill(); ctx.shadowBlur=0;
      ctx.fillStyle=C.hazard; ctx.fillText("PM2.5 · 2.5 µm", rx, cy+40);
      // connector note
      ctx.fillStyle=C.muted; ctx.font='11px "JetBrains Mono",monospace';
      ctx.fillText("≈ 1/25 the width of a hair", rx, cy-p25-14);
      ctx.textAlign="start";
    }
  }

  /* ===== BODY JOURNEY — a particle from air to organs (scroll-driven) ===== */
  class BodyJourney extends CanvasViz{
    constructor(c){ super(c); this.progress=0; }
    onResize(){ const w=this.w,h=this.h; // normalized path → pixel path
      this.path=[[.5,.05],[.5,.2],[.42,.34],[.58,.42],[.5,.55],[.5,.66],[.32,.78],[.68,.8]].map(p=>[p[0]*w,p[1]*h]);
      this.organs=[[.2,.9],[.42,.92],[.6,.92],[.82,.9]].map(p=>[p[0]*w,p[1]*h]);
      this.organLabels=["Lungs","Heart","Brain","Womb"]; }
    setProgress(p){ this.progress=clamp(p,0,1); if(!this.running)this.draw(); }
    ptAt(f){ const pa=this.path, n=pa.length-1, s=clamp(f,0,1)*n, i=Math.floor(s), t=s-i; const a=pa[Math.min(i,n)], b=pa[Math.min(i+1,n)]; return [lerp(a[0],b[0],t),lerp(a[1],b[1],t)]; }
    draw(){ const {ctx,w,h}=this, p=this.progress; if(!this.path)this.onResize();
      ctx.clearRect(0,0,w,h);
      // full path faint
      ctx.beginPath(); this.path.forEach((pt,i)=>i?ctx.lineTo(pt[0],pt[1]):ctx.moveTo(pt[0],pt[1])); ctx.strokeStyle="rgba(236,239,239,.12)"; ctx.lineWidth=2; ctx.stroke();
      // traveled path glowing
      const steps=Math.max(2,Math.floor(60*p));
      ctx.beginPath(); for(let s=0;s<=steps;s++){ const pt=this.ptAt(s/60); s?ctx.lineTo(pt[0],pt[1]):ctx.moveTo(pt[0],pt[1]); }
      ctx.strokeStyle=C.haze; ctx.lineWidth=2.4; ctx.shadowColor=C.haze; ctx.shadowBlur=12; ctx.stroke(); ctx.shadowBlur=0;
      // the particle
      const cur=this.ptAt(p);
      ctx.beginPath(); ctx.arc(cur[0],cur[1],6,0,TAU); ctx.fillStyle="#fff"; ctx.shadowColor=C.hazard; ctx.shadowBlur=18; ctx.fill(); ctx.shadowBlur=0;
      // organs light up near the end (inflammation pulse)
      const pulse=0.5+0.5*Math.sin(this.frame*0.1);
      this.organs.forEach((o,i)=>{ const lit=p>0.7; const r=10+(lit?pulse*5:0);
        ctx.beginPath(); ctx.arc(o[0],o[1],r,0,TAU); ctx.fillStyle=lit?hexA(C.harm,.6+pulse*0.3):"rgba(236,239,239,.12)"; ctx.fill();
        ctx.fillStyle=lit?C.harm:C.muted; ctx.font='11px "JetBrains Mono",monospace'; ctx.textAlign="center"; ctx.fillText(this.organLabels[i].toUpperCase(),o[0],o[1]+r+16); });
      ctx.textAlign="start";
      // stage label
      const stages=["AIR","AIRWAYS","ALVEOLI","BLOODSTREAM"]; const si=Math.min(3,Math.floor(p*4));
      ctx.fillStyle=C.clean; ctx.font='600 12px "JetBrains Mono",monospace'; ctx.fillText(stages[si], 20, 28);
    }
  }

  /* ===== BODY ORGANS — glossy realistic organs inside a glass body ===== */
  const HEALTHY = [150, 186, 182], HOT = [255, 77, 109];
  class BodyOrgans extends CanvasViz{
    constructor(c){ super(c); this.progress=0; this.amb=[]; this.stream=[]; this._sa=0; }
    setProgress(p){ this.progress=clamp(p,0,1); if(!this.running)this.draw(); }
    sev(on,ramp){ return clamp((this.progress-on)/ramp,0,1); }
    _smooth(pts){ const path=new Path2D(), n=pts.length, mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
      const m0=mid(pts[n-1],pts[0]); path.moveTo(m0[0],m0[1]);
      for(let i=0;i<n;i++){ const c=pts[i], nx=pts[(i+1)%n], m=mid(c,nx); path.quadraticCurveTo(c[0],c[1],m[0],m[1]); }
      path.closePath(); return path; }
    _human(cx,top,H){ // right-half landmarks (x offset, y) as fractions of H, crown→crotch
      const Rf=[[0,0],[0.045,0.022],[0.052,0.060],[0.045,0.092],[0.030,0.110],[0.028,0.125],[0.090,0.140],[0.160,0.160],[0.178,0.210],[0.165,0.300],[0.150,0.395],[0.150,0.450],[0.132,0.478],[0.104,0.470],[0.110,0.395],[0.122,0.300],[0.135,0.215],[0.122,0.185],[0.140,0.235],[0.100,0.345],[0.148,0.430],[0.132,0.560],[0.098,0.700],[0.090,0.820],[0.058,0.945],[0.098,0.995],[0.020,1.000],[0.032,0.948],[0.054,0.820],[0.060,0.700],[0.062,0.560],[0.013,0.505]];
      const R=Rf.map(p=>[cx+p[0]*H, top+p[1]*H]);
      const L=[]; for(let i=Rf.length-2;i>=1;i--) L.push([cx-Rf[i][0]*H, top+Rf[i][1]*H]);
      return this._smooth(R.concat(L)); }
    flesh(path, cx, cy, r, sev){
      const ctx=this.ctx, base=mixRGB(HEALTHY,HOT,clamp(sev,0,1));
      const g=ctx.createRadialGradient(cx-r*0.35,cy-r*0.42,r*0.1,cx,cy,r*1.12);
      g.addColorStop(0, rgba(scaleRGB(base,1.5),0.97));
      g.addColorStop(0.55, rgba(base,0.93));
      g.addColorStop(1, rgba(scaleRGB(base,0.5),0.95));
      if(sev>0.03){ ctx.shadowColor=C.harm; ctx.shadowBlur=8+sev*this._pulse*30; }
      ctx.fillStyle=g; ctx.fill(path); ctx.shadowBlur=0;
      ctx.lineWidth=1.2; ctx.strokeStyle=rgba(scaleRGB(base,0.55),0.85); ctx.stroke(path);
      ctx.save(); ctx.clip(path); ctx.beginPath();
      ctx.ellipse(cx-r*0.3,cy-r*0.45,r*0.55,r*0.3,-0.5,0,TAU);
      ctx.fillStyle="rgba(255,255,255,0.13)"; ctx.fill(); ctx.restore();
    }
    label(text, ox, oy, tx, ty, sev){
      if(sev<0.12)return; const ctx=this.ctx, a=clamp((sev-0.12)/0.3,0,1)*0.95, cx=this.w*0.5;
      ctx.strokeStyle=`rgba(255,255,255,${a*0.35})`; ctx.lineWidth=1;
      ctx.beginPath(); ctx.moveTo(ox,oy); ctx.lineTo(tx,ty); ctx.stroke();
      ctx.beginPath(); ctx.arc(ox,oy,2.2,0,TAU); ctx.fillStyle=rgba(HOT,a); ctx.fill();
      ctx.font='600 11px "JetBrains Mono",monospace'; ctx.fillStyle=`rgba(236,239,239,${a})`;
      ctx.textAlign = tx<cx?"end":"start"; ctx.fillText(text, tx+(tx<cx?-7:7), ty+3.5); ctx.textAlign="start";
    }
    organAt(mx,my){ if(!this.regions)return null; let best=null,bd=1e9; for(const r of this.regions){ const d=Math.hypot(mx-r.x,my-r.y); if(d<r.r&&d<bd){bd=d;best=r.k;} } return best; }
    draw(){
      const {ctx,w,h}=this, p=this.progress, f=this.frame;
      ctx.clearRect(0,0,w,h);
      this._pulse=0.5+0.5*Math.sin(f*0.09);
      const cx=w*0.5, H=h*0.86, top=h*0.07;
      const systemic=this.sev(.82,.18), breath=Math.sin(f*(0.045+p*0.05));

      // background glow (cool → toxic)
      const glow=mixRGB(RGB(C.clean),RGB(C.hazard),p);
      let bg=ctx.createRadialGradient(cx,h*0.46,8,cx,h*0.46,h*0.62);
      bg.addColorStop(0,rgba(glow,0.12+p*0.10)); bg.addColorStop(1,rgba(glow,0));
      ctx.fillStyle=bg; ctx.fillRect(0,0,w,h);

      // ambient particulate
      const target=Math.round(16+p*220);
      while(this.amb.length<target) this.amb.push({x:Math.random()*w,y:Math.random()*h,r:Math.random()*2+0.5,vx:(Math.random()-.5)*.3,vy:-(Math.random()*.25+.04),a:Math.random()*.4+.1,heat:Math.random()});
      while(this.amb.length>target) this.amb.pop();
      for(const m of this.amb){ if(!REDUCED){ m.x+=m.vx+Math.sin((m.y+f)*0.01)*.15; m.y+=m.vy; if(m.y<-4){m.y=h+4;m.x=Math.random()*w;} if(m.x<-4)m.x=w+4; if(m.x>w+4)m.x=-4; }
        ctx.beginPath(); ctx.arc(m.x,m.y,m.r,0,TAU); ctx.fillStyle=hexA(m.heat<.62?C.haze:C.hazard,m.a*(0.4+p*0.6)); ctx.fill(); }

      // geometry (proportional to a realistic standing figure)
      const hr=H*0.05, headCy=top+H*0.058;
      const chestY=top+H*0.235, pelvisY=top+H*0.45;
      const u=H*0.058, sw=H*0.16;
      const rim=mixRGB(RGB(C.clean),RGB(C.harm),systemic);

      // ---- GLASS BODY (realistic silhouette) ----
      ctx.lineJoin="round"; ctx.lineCap="round";
      const body=this._human(cx,top,H);
      const bgrad=ctx.createLinearGradient(cx-sw,top,cx+sw,top+H);
      bgrad.addColorStop(0,rgba(scaleRGB(RGB(C.clean),1.5),0.20));
      bgrad.addColorStop(0.5,rgba(scaleRGB(RGB(C.clean),1.2),0.12));
      bgrad.addColorStop(1,rgba(rim,0.06+systemic*0.08));
      ctx.fillStyle=bgrad; ctx.fill(body);
      ctx.lineWidth=1.8; ctx.strokeStyle=rgba(scaleRGB(rim,1.2),0.6); ctx.stroke(body);
      // specular sheen down the left
      ctx.save(); ctx.clip(body); ctx.beginPath();
      ctx.moveTo(cx-H*0.055,top+H*0.16); ctx.quadraticCurveTo(cx-H*0.05,top+H*0.40,cx-H*0.03,top+H*0.62);
      ctx.lineWidth=H*0.018; ctx.strokeStyle="rgba(255,255,255,0.10)"; ctx.stroke(); ctx.restore();

      // ---- ORGANS ----
      const sLung=Math.max(this.sev(.12,.2),systemic*0.6);
      const sHeart=Math.max(this.sev(.32,.2),systemic*0.7);
      const sBrain=Math.max(this.sev(.52,.2),systemic*0.55);
      const sWomb=Math.max(this.sev(.7,.18),systemic*0.5);
      this.regions=[];

      // trachea + bronchi
      ctx.strokeStyle=rgba(scaleRGB(mixRGB(HEALTHY,HOT,sLung),0.7),0.6); ctx.lineWidth=Math.max(2,u*0.16);
      ctx.beginPath(); ctx.moveTo(cx,headCy+hr*0.7); ctx.lineTo(cx,chestY-u*0.9);
      ctx.moveTo(cx,chestY-u*0.9); ctx.lineTo(cx-u*0.5,chestY-u*0.2);
      ctx.moveTo(cx,chestY-u*0.9); ctx.lineTo(cx+u*0.5,chestY-u*0.2); ctx.stroke();

      // lungs (breathing)
      const bs=1+breath*0.05;
      [-1,1].forEach(side=>{
        const lx=cx+side*u*0.78, ly=chestY+u*0.15;
        const lung=new Path2D();
        lung.moveTo(cx+side*u*0.18, chestY-u*1.0);
        lung.bezierCurveTo(cx+side*u*1.35, chestY-u*0.9, cx+side*u*1.5, chestY+u*0.4, cx+side*u*1.2*bs, chestY+u*1.3*bs);
        lung.bezierCurveTo(cx+side*u*1.0, chestY+u*1.9*bs, cx+side*u*0.45, chestY+u*1.75*bs, cx+side*u*0.32, chestY+u*1.15);
        // medial (with cardiac notch on left lung = side -1)
        if(side<0) lung.bezierCurveTo(cx-u*0.28, chestY+u*0.5, cx-u*0.05, chestY+u*0.1, cx-u*0.3, chestY-u*0.3);
        else lung.bezierCurveTo(cx+u*0.3, chestY+u*0.4, cx+u*0.34, chestY-u*0.3, cx+u*0.28, chestY-u*0.5);
        lung.bezierCurveTo(cx+side*u*0.34, chestY-u*0.7, cx+side*u*0.26, chestY-u*0.95, cx+side*u*0.18, chestY-u*1.0);
        lung.closePath();
        this.flesh(lung, lx, ly, u*1.3, sLung);
        this.regions.push({k:"lungs",x:lx,y:ly,r:u*1.05});
      });

      // heart (anatomical, between lungs, tilted left)
      const hx=cx-u*0.15, hy=chestY+u*0.55, s=u*0.78;
      const heart=new Path2D();
      heart.moveTo(hx, hy-s*0.7);
      heart.bezierCurveTo(hx+s*1.0, hy-s*1.05, hx+s*1.15, hy+s*0.25, hx+s*0.5, hy+s*0.8);
      heart.bezierCurveTo(hx+s*0.2, hy+s*1.15, hx-s*0.25, hy+s*1.25, hx-s*0.62, hy+s*0.7);
      heart.bezierCurveTo(hx-s*1.05, hy+s*0.15, hx-s*0.8, hy-s*0.85, hx, hy-s*0.7);
      heart.closePath();
      this.flesh(heart, hx, hy, s*1.2, sHeart);
      this.regions.push({k:"heart",x:hx,y:hy,r:s*1.1});
      // aorta arch
      ctx.strokeStyle=rgba(mixRGB(HEALTHY,HOT,sHeart),0.8); ctx.lineWidth=Math.max(2,u*0.18);
      ctx.beginPath(); ctx.moveTo(hx, hy-s*0.6); ctx.bezierCurveTo(hx, hy-s*1.6, hx+s*0.9, hy-s*1.5, hx+s*0.7, hy-s*0.6); ctx.stroke();

      // brain (gyri)
      const bx=cx, by=headCy-hr*0.04, bw=hr*0.92, bh=hr*0.78;
      const brain=new Path2D(); brain.ellipse(bx,by,bw,bh,0,Math.PI*0.05,Math.PI*1.95);
      this.flesh(brain, bx, by, bw, sBrain);
      this.regions.push({k:"brain",x:bx,y:by,r:bw});
      ctx.save(); ctx.clip(brain);
      ctx.strokeStyle=rgba(scaleRGB(mixRGB(HEALTHY,HOT,sBrain),0.55),0.55); ctx.lineWidth=1;
      for(let i=-2;i<=2;i++){ ctx.beginPath(); for(let x=-bw;x<=bw;x+=4){ const yy=by+i*bh*0.32+Math.sin(x*0.28+i)*2.4; (x===-bw)?ctx.moveTo(bx+x,yy):ctx.lineTo(bx+x,yy);} ctx.stroke(); }
      ctx.restore();

      // uterus + tubes + ovaries
      const ux=cx, uy=pelvisY, us=u*0.62;
      const womb=new Path2D();
      womb.moveTo(ux, uy-us*1.05);
      womb.bezierCurveTo(ux+us*1.15, uy-us*0.95, ux+us*0.75, uy+us*1.25, ux, uy+us*1.5);
      womb.bezierCurveTo(ux-us*0.75, uy+us*1.25, ux-us*1.15, uy-us*0.95, ux, uy-us*1.05);
      womb.closePath();
      this.flesh(womb, ux, uy, us*1.4, sWomb);
      this.regions.push({k:"womb",x:ux,y:uy,r:us*1.3});
      ctx.strokeStyle=rgba(mixRGB(HEALTHY,HOT,sWomb),0.75); ctx.lineWidth=Math.max(1.5,us*0.16);
      [-1,1].forEach(side=>{ ctx.beginPath(); ctx.moveTo(ux+side*us*0.7,uy-us*0.7); ctx.quadraticCurveTo(ux+side*us*1.8,uy-us*1.4,ux+side*us*1.6,uy-us*0.4); ctx.stroke();
        ctx.beginPath(); ctx.arc(ux+side*us*1.6,uy-us*0.25,us*0.28,0,TAU); ctx.fillStyle=rgba(mixRGB(HEALTHY,HOT,sWomb),0.85); ctx.fill(); });

      // systemic: liver + kidneys fade in
      if(systemic>0.02){
        const liver=new Path2D(); const lvy=top+H*0.34;
        liver.moveTo(cx-u*1.2,lvy); liver.bezierCurveTo(cx+u*0.6,lvy-u*0.5,cx+u*1.1,lvy+u*0.2,cx+u*0.2,lvy+u*0.9);
        liver.bezierCurveTo(cx-u*0.6,lvy+u*1.0,cx-u*1.2,lvy+u*0.6,cx-u*1.2,lvy); liver.closePath();
        this.flesh(liver, cx-u*0.4, lvy+u*0.3, u*1.4, systemic*0.85);
        this.regions.push({k:"liver",x:cx-u*0.4,y:lvy+u*0.3,r:u*1.1});
        [-1,1].forEach(side=>{ const kp=new Path2D(); const kx=cx+side*u*1.0, ky=top+H*0.40;
          kp.ellipse(kx,ky,u*0.32,u*0.55,side*0.3,0,TAU); this.flesh(kp,kx,ky,u*0.55,systemic*0.8); this.regions.push({k:"kidneys",x:kx,y:ky,r:u*0.55}); });
      }

      // ---- ORGAN LABELS (appear as each inflames) ----
      this.label("BRAIN", bx+bw*0.7, by-bh*0.4, cx+sw*1.5, top+H*0.07, sBrain);
      this.label("LUNGS", cx-u*1.2, chestY+u*0.2, cx-sw*1.6, chestY-u*0.2, sLung);
      this.label("HEART", hx+s*0.7, hy, cx+sw*1.6, chestY+u*0.8, sHeart);
      this.label("REPRODUCTIVE", ux-us*0.9, uy+us*0.6, cx-sw*1.5, pelvisY+u*0.6, sWomb);

      // ---- inhalation stream ----
      if(!REDUCED){ this._sa+=p*1.6; while(this._sa>=1){ this._sa--; this.stream.push({x:cx+(Math.random()-.5)*w*0.5,y:top-10,t:0}); } }
      const mouth={x:cx,y:headCy+hr}, lungTgt={x:cx,y:chestY};
      for(let i=this.stream.length-1;i>=0;i--){ const sObj=this.stream[i]; sObj.t+=0.012+p*0.01;
        var pos; if(sObj.t<0.55){ const v=sObj.t/0.55; pos={x:lerp(sObj.x,mouth.x,v),y:lerp(sObj.y,mouth.y,v)}; } else { const v=(sObj.t-0.55)/0.45; pos={x:lerp(mouth.x,lungTgt.x,v),y:lerp(mouth.y,lungTgt.y,v)}; }
        if(sObj.t>=1){ this.stream.splice(i,1); continue; }
        ctx.beginPath(); ctx.arc(pos.x,pos.y,1.7,0,TAU); ctx.fillStyle=hexA(C.hazard,0.85*(1-sObj.t)); ctx.fill(); }
    }
  }

  /* ===== POLLUTANT FIELD — clickable molecules drifting like contaminants ===== */
  class PollutantField extends CanvasViz{
    constructor(c){ super(c); this.parts=null; this.hover=-1; this.sel=null; this.onPick=null; this.mx=-1; this.my=-1; }
    setData(list){ this.list=list; this.parts=list.map(d=>({ sym:d.sym, color:d.color, r:d.r,
      x:d.r+Math.random()*(this.w-d.r*2), y:d.r+Math.random()*(this.h-d.r*2),
      vx:(Math.random()-.5)*.5, vy:(Math.random()-.5)*.5, ph:Math.random()*TAU })); if(!this.running)this.draw(); }
    onResize(){ if(this.parts) this.parts.forEach(p=>{ p.x=clamp(p.x,p.r,this.w-p.r); p.y=clamp(p.y,p.r,this.h-p.r); }); }
    _idxAt(mx,my){ if(!this.parts)return -1; for(let i=this.parts.length-1;i>=0;i--){ const p=this.parts[i]; if(Math.hypot(mx-p.x,my-p.y)<=p.r+5) return i; } return -1; }
    pointer(mx,my){ this.mx=mx; this.my=my; this.hover=this._idxAt(mx,my); this.canvas.style.cursor=this.hover>=0?"pointer":"default"; if(!this.running)this.draw(); }
    pick(mx,my){ const i=this._idxAt(mx,my); if(i>=0){ this.sel=this.parts[i].sym; if(this.onPick)this.onPick(this.sel); if(!this.running)this.draw(); return true; } return false; }
    draw(){ const {ctx,w,h}=this; ctx.clearRect(0,0,w,h); if(!this.parts)return;
      this.parts.forEach((p,i)=>{
        if(!REDUCED){ p.x+=p.vx; p.y+=p.vy; p.ph+=0.02;
          if(p.x<p.r){p.x=p.r;p.vx=Math.abs(p.vx);} if(p.x>w-p.r){p.x=w-p.r;p.vx=-Math.abs(p.vx);}
          if(p.y<p.r){p.y=p.r;p.vy=Math.abs(p.vy);} if(p.y>h-p.r){p.y=h-p.r;p.vy=-Math.abs(p.vy);}
          p.vx=clamp(p.vx+(Math.random()-.5)*0.03,-.55,.55); p.vy=clamp(p.vy+(Math.random()-.5)*0.03,-.55,.55); }
        const hov=(i===this.hover), sel=(p.sym===this.sel);
        const rr=p.r*(1+(hov?0.14:0))+Math.sin(p.ph)*1.5;
        const g=ctx.createRadialGradient(p.x-rr*0.35,p.y-rr*0.35,rr*0.2,p.x,p.y,rr);
        g.addColorStop(0,hexA(p.color,0.95)); g.addColorStop(1,hexA(p.color,0.32));
        ctx.beginPath(); ctx.arc(p.x,p.y,rr,0,TAU); ctx.fillStyle=g;
        ctx.shadowColor=p.color; ctx.shadowBlur=(hov||sel)?28:13; ctx.fill(); ctx.shadowBlur=0;
        ctx.lineWidth=sel?2.6:1.2; ctx.strokeStyle=hexA(p.color,sel?1:0.55); ctx.stroke();
        ctx.fillStyle="#0E1112"; ctx.font=`600 ${Math.max(11,rr*0.46)}px "Space Grotesk",system-ui,sans-serif`;
        ctx.textAlign="center"; ctx.textBaseline="middle"; ctx.fillText(p.sym,p.x,p.y);
      });
      ctx.textAlign="start"; ctx.textBaseline="alphabetic";
    }
  }

  /* ===== CELL ZOOM — dive into a cell; PM2.5 → oxidative stress → inflammation ===== */
  class CellZoom extends CanvasViz{
    constructor(c){ super(c); this.progress=0; this.ros=[]; }
    setProgress(p){ this.progress=clamp(p,0,1); if(!this.running)this.draw(); }
    draw(){ const {ctx,w,h}=this,p=this.progress,f=this.frame,cx=w/2,cy=h/2; ctx.clearRect(0,0,w,h);
      const inflam=clamp((p-0.6)/0.4,0,1);
      const R=Math.min(w,h)*0.42*lerp(0.55,1.2,clamp(p/0.3,0,1));
      const mem=mixRGB([90,180,168],HOT,inflam);
      // membrane
      const g=ctx.createRadialGradient(cx,cy,R*0.55,cx,cy,R);
      g.addColorStop(0,rgba(mem,0.05)); g.addColorStop(0.85,rgba(mem,0.12)); g.addColorStop(1,rgba(mem,0));
      ctx.beginPath(); ctx.arc(cx,cy,R,0,TAU); ctx.fillStyle=g; ctx.fill();
      ctx.lineWidth=3; ctx.strokeStyle=rgba(mem,0.75); if(inflam>0){ctx.shadowColor=C.harm;ctx.shadowBlur=inflam*30;} ctx.stroke(); ctx.shadowBlur=0;
      // nucleus
      ctx.beginPath(); ctx.arc(cx+R*0.12,cy+R*0.06,R*0.27,0,TAU); ctx.fillStyle=rgba(mixRGB([120,150,205],[210,80,120],inflam),0.45); ctx.fill();
      ctx.strokeStyle=rgba(mixRGB([150,180,220],[230,90,120],inflam),0.6); ctx.lineWidth=1.5; ctx.stroke();
      // mitochondria (stress → red)
      for(let i=0;i<5;i++){ const a=i/5*TAU+f*0.004; const mx=cx+Math.cos(a)*R*0.58, my=cy+Math.sin(a)*R*0.58;
        ctx.save(); ctx.translate(mx,my); ctx.rotate(a); ctx.beginPath(); ctx.ellipse(0,0,R*0.12,R*0.055,0,0,TAU);
        ctx.fillStyle=rgba(mixRGB([120,205,175],[255,95,85],inflam),0.7); ctx.fill(); ctx.restore(); }
      // PM2.5 particle pierces membrane
      if(p>0.26){ const u=clamp((p-0.26)/0.26,0,1); const px=lerp(cx-R*1.25,cx-R*0.15,u), py=cy-R*0.12;
        ctx.beginPath(); ctx.arc(px,py,6,0,TAU); ctx.fillStyle="#fff"; ctx.shadowColor=C.hazard; ctx.shadowBlur=18; ctx.fill(); ctx.shadowBlur=0;
        ctx.fillStyle=C.haze; ctx.font='10px "JetBrains Mono",monospace'; ctx.textAlign="center"; ctx.fillText("PM2.5",px,py-12); ctx.textAlign="start"; }
      // ROS sparks
      if(p>0.5){ if(!REDUCED && this.ros.length<46 && f%2===0){ const a=Math.random()*TAU,r=Math.random()*R*0.7; this.ros.push({x:cx+Math.cos(a)*r,y:cy+Math.sin(a)*r,life:1}); }
        if(REDUCED && this.ros.length<30){ for(let i=0;i<30;i++){const a=Math.random()*TAU,r=Math.random()*R*0.7;this.ros.push({x:cx+Math.cos(a)*r,y:cy+Math.sin(a)*r,life:1});} } }
      for(let i=this.ros.length-1;i>=0;i--){ const s=this.ros[i]; if(!REDUCED)s.life-=0.02; if(s.life<=0){this.ros.splice(i,1);continue;}
        ctx.beginPath(); ctx.arc(s.x,s.y,2,0,TAU); ctx.fillStyle=hexA(C.harm,s.life); ctx.fill();
        ctx.beginPath(); ctx.arc(s.x,s.y,4*s.life,0,TAU); ctx.strokeStyle=hexA(C.harm,s.life*0.4); ctx.lineWidth=1; ctx.stroke(); }
      // cytokines emit outward
      if(inflam>0.55){ for(let i=0;i<10;i++){ const a=i/10*TAU+f*0.02; const rr=R*(1+((f*0.008+i*0.1)%1)*0.45); ctx.beginPath(); ctx.arc(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr,2.5,0,TAU); ctx.fillStyle=hexA(C.harm,0.5*(1-((f*0.008+i*0.1)%1))); ctx.fill(); } }
    }
  }

  /* ===== REDLINE MAP — 1930s HOLC grades morph into today's pollution ===== */
  class RedlineMap extends CanvasViz{
    constructor(c){ super(c); this.grades=(window.AIR_DATA&&AIR_DATA.redline.grades)||[]; this.t=0; this.target=0; this.cells=null; }
    setMode(toPollution){ this.target=toPollution?1:0; if(!this.running){ this.t=this.target; this.draw(); } }
    onResize(){ this._build(); }
    _build(){ const cols=8, rows=6; this.cols=cols; this.rows=rows; this.cells=[];
      for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){ const d=Math.abs(c-cols*0.42)/cols+Math.abs(r-rows*0.55)/rows+(Math.random()*0.22-0.11);
        let gi=d<0.2?3:d<0.4?2:d<0.62?1:0; this.cells.push({r,c,gi:clamp(gi,0,3)}); } }
    draw(){ const {ctx,w,h}=this; ctx.clearRect(0,0,w,h); if(!this.cells)this._build();
      this.t += (this.target-this.t)*0.12;
      const pad=6, gw=(w-pad*2)/this.cols, gh=(h-pad*2)/this.rows;
      this.cells.forEach(cell=>{ const gr=this.grades[cell.gi]; const x=pad+cell.c*gw, y=pad+cell.r*gh;
        const redC=RGB(gr.color), pollC=mixRGB(RGB(C.clean),RGB(C.hazard),gr.exposure);
        const col=mixRGB(redC,pollC,this.t);
        if(this.t>0.4 && gr.exposure>0.6){ ctx.shadowColor=C.hazard; ctx.shadowBlur=gr.exposure*16*this.t; } else ctx.shadowBlur=0;
        ctx.fillStyle=rgba(col,0.88); ctx.fillRect(x+1.5,y+1.5,gw-3,gh-3); ctx.shadowBlur=0;
        if(this.t<0.5){ ctx.fillStyle=rgba([10,12,12],0.55+0.4*(1-this.t)); ctx.font=`600 ${Math.min(gw,gh)*0.4}px "Space Grotesk",sans-serif`; ctx.textAlign="center"; ctx.textBaseline="middle"; ctx.globalAlpha=1-this.t; ctx.fillText(gr.g,x+gw/2,y+gh/2); ctx.globalAlpha=1; } });
      ctx.textAlign="start"; ctx.textBaseline="alphabetic";
    }
  }

  /* ===== WILDFIRE WEEK — acute AQI spike over 7 days (animated) ===== */
  class WildfireWeek extends CanvasViz{
    constructor(c){ super(c); this.d=(window.AIR_DATA&&AIR_DATA.wildfire)||{days:[],aqi:[]}; this.play=1; this.playing=false; this.onTick=null; }
    replay(){ this.play=0; this.playing=true; this.start(); }
    draw(){ const {ctx,w,h}=this, d=this.d, n=d.aqi.length; ctx.clearRect(0,0,w,h);
      const padL=40,padR=16,padT=16,padB=28, pw=w-padL-padR, ph=h-padT-padB, max=500;
      const X=i=>padL+(i/(n-1))*pw, Y=v=>padT+(1-Math.min(v,max)/max)*ph;
      [50,100,150,200,300].forEach(tv=>{ const y=Y(tv); ctx.strokeStyle="rgba(236,239,239,.07)"; ctx.beginPath(); ctx.moveTo(padL,y); ctx.lineTo(w-padR,y); ctx.stroke(); ctx.fillStyle=C.muted; ctx.font='9px "JetBrains Mono",monospace'; ctx.textAlign="right"; ctx.fillText(tv,padL-5,y+3); });
      if(this.playing){ this.play=Math.min(1,this.play+0.007); if(this.play>=1)this.playing=false; }
      const shown=REDUCED?1:this.play, upto=shown*(n-1);
      // area under curve
      ctx.beginPath(); ctx.moveTo(X(0),Y(0));
      for(let i=0;i<n;i++){ if(i>upto+1)break; ctx.lineTo(X(Math.min(i,upto)),Y(d.aqi[Math.min(i,Math.floor(upto))])); }
      ctx.lineTo(X(Math.min(upto,n-1)),Y(0)); ctx.closePath();
      const ag=ctx.createLinearGradient(0,padT,0,h-padB); ag.addColorStop(0,"rgba(255,106,61,0.28)"); ag.addColorStop(1,"rgba(255,106,61,0)"); ctx.fillStyle=ag; ctx.fill();
      // line
      ctx.beginPath(); for(let i=0;i<n;i++){ if(i>upto+1)break; const x=X(Math.min(i,upto)),y=Y(d.aqi[Math.min(i,Math.floor(upto+0.999))]); i===0?ctx.moveTo(x,y):ctx.lineTo(x,y); }
      ctx.strokeStyle=C.hazard; ctx.lineWidth=2.4; ctx.shadowColor=C.hazard; ctx.shadowBlur=10; ctx.stroke(); ctx.shadowBlur=0;
      // dots + day labels
      ctx.font='10px "JetBrains Mono",monospace'; ctx.textAlign="center";
      for(let i=0;i<n;i++){ const x=X(i); if(i<=upto+0.001){ ctx.beginPath(); ctx.arc(x,Y(d.aqi[i]),4,0,TAU); ctx.fillStyle=aqiColor(d.aqi[i]); ctx.fill(); }
        ctx.fillStyle=C.muted; ctx.fillText(d.days[i],x,h-9); }
      ctx.textAlign="start";
      const idx=clamp(Math.round(upto),0,n-1); if(this.onTick) this.onTick(idx,d.aqi[idx]);
    }
  }

  /* ===== ROAD GRADIENT — the signature SPACE viz ============================
     A cross-section from the curb (left) outward. Three pollutants decay at
     DIFFERENT rates; a setback monitor reads only its own spot. A scroll-driven
     "walker" moves out from the road. setData(gradient) + setProgress(p).
     ========================================================================== */
  function roadConc(p, d){ return p.bg + (p.curb - p.bg) * Math.exp(-d / p.L); }
  class RoadGradient extends CanvasViz{
    constructor(c){ super(c); this.progress=0; this.polls=null; this.maxDist=500; this.monitorDist=280; this.resBand=[20,160]; this.parts=[]; }
    setData(g){ this.polls=g.pollutants; this.maxDist=g.maxDist; this.monitorDist=g.monitorDefault; this.resBand=g.resBand||[20,160]; if(!this.running)this.draw(); }
    setProgress(p){ this.progress=clamp(p,0,1); if(!this.running)this.draw(); }
    setMonitor(d){ this.monitorDist=clamp(d,10,this.maxDist); if(!this.running)this.draw(); }
    _no2(){ return this.polls && this.polls.find(p=>p.sym==="NO₂"); }
    draw(){ const {ctx,w,h}=this,f=this.frame; ctx.clearRect(0,0,w,h); if(!this.polls)return;
      const padL=46,padR=20,padT=16, pw=w-padL-padR;
      const curveTop=padT+14, curveBot=h*0.44, sceneTop=h*0.50, groundY=h*0.84;
      const X=d=>padL+(d/this.maxDist)*pw;
      const walkD=this.progress*this.maxDist, no2=this._no2();
      const enrich=(p,d)=>(roadConc(p,d)-p.bg)/(p.curb-p.bg);

      // residential band (where most road-side people live)
      ctx.fillStyle=hexA(C.clean,0.05); ctx.fillRect(X(this.resBand[0]),sceneTop,X(this.resBand[1])-X(this.resBand[0]),groundY-sceneTop+2);
      ctx.font='9px "JetBrains Mono",monospace'; ctx.fillStyle=hexA(C.clean,.5); ctx.textAlign="center";
      ctx.fillText("where most people live",X((this.resBand[0]+this.resBand[1])/2),sceneTop+12); ctx.textAlign="start";

      // near-road tint
      const sg=ctx.createLinearGradient(padL,0,padL+pw,0);
      sg.addColorStop(0,hexA(C.hazard,0.12)); sg.addColorStop(0.35,hexA(C.haze,0.05)); sg.addColorStop(1,hexA(C.clean,0.015));
      ctx.fillStyle=sg; ctx.fillRect(padL,sceneTop,pw,groundY-sceneTop);

      // particulate haze — dense at curb, thinning with NO₂-like decay
      const target=REDUCED?90:180;
      while(this.parts.length<target){ const d=this.maxDist*Math.pow(Math.random(),2.2); this.parts.push({d,y:sceneTop+Math.random()*(groundY-sceneTop-4),r:Math.random()*2+0.6,vy:(Math.random()-.5)*.2,heat:Math.random()}); }
      while(this.parts.length>target)this.parts.pop();
      for(const m of this.parts){ if(!REDUCED){ m.y+=m.vy; m.d+=Math.sin((m.y+f)*0.02)*0.2; if(m.y<sceneTop){m.y=groundY;} if(m.y>groundY)m.y=sceneTop; }
        const a=enrich(no2,m.d)*0.8+0.05; ctx.beginPath(); ctx.arc(X(m.d),m.y,m.r,0,TAU); ctx.fillStyle=hexA(m.heat<.5?C.hazard:C.haze,a*0.7); ctx.fill(); }

      // ground line
      ctx.strokeStyle="rgba(236,239,239,.2)"; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(padL,groundY); ctx.lineTo(padL+pw,groundY); ctx.stroke();

      // road + car at the curb
      const roadW=X(14)-padL;
      ctx.fillStyle="rgba(236,239,239,.10)"; ctx.fillRect(padL,groundY,roadW,h*0.045);
      ctx.strokeStyle="rgba(236,239,239,.3)"; ctx.setLineDash([5,5]); ctx.lineWidth=1.5; ctx.beginPath(); ctx.moveTo(padL,groundY+h*0.022); ctx.lineTo(padL+roadW,groundY+h*0.022); ctx.stroke(); ctx.setLineDash([]);
      const carX=REDUCED?padL+roadW*0.3:padL+(f*1.2)%(roadW+30)-15;
      ctx.fillStyle=hexA(C.hazard,.9); ctx.fillRect(carX,groundY-9,20,8); ctx.fillStyle=hexA(C.hazard,.6); ctx.fillRect(carX+4,groundY-13,10,5);

      // house (50 m) + tree (150 m) + park (far)
      const house=(d)=>{ const x=X(d),s=h*0.05; ctx.fillStyle="rgba(236,239,239,.14)"; ctx.fillRect(x-s*0.5,groundY-s,s,s); ctx.beginPath(); ctx.moveTo(x-s*0.6,groundY-s); ctx.lineTo(x,groundY-s*1.5); ctx.lineTo(x+s*0.6,groundY-s); ctx.closePath(); ctx.fill(); };
      const tree=(d,sc)=>{ const x=X(d),s=h*0.04*sc; ctx.fillStyle="rgba(70,224,176,.14)"; ctx.beginPath(); ctx.arc(x,groundY-s,s*0.8,0,TAU); ctx.fill(); ctx.fillStyle="rgba(236,239,239,.12)"; ctx.fillRect(x-1.5,groundY-s*0.9,3,s*0.9); };
      house(52); tree(150,1.1); tree(this.maxDist*0.82,1.4); tree(this.maxDist*0.93,1.1);

      // monitor pole
      const mx=X(this.monitorDist);
      ctx.strokeStyle=hexA(C.clean,.85); ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(mx,groundY); ctx.lineTo(mx,groundY-h*0.10); ctx.stroke();
      ctx.fillStyle=hexA(C.clean,.9); ctx.fillRect(mx-7,groundY-h*0.13,14,h*0.035);
      ctx.font='8px "JetBrains Mono",monospace'; ctx.fillStyle=C.clean; ctx.textAlign="center"; ctx.fillText("MONITOR",mx,groundY-h*0.135-4); ctx.textAlign="start";
      // dashed sample line from monitor up into the curve field
      ctx.setLineDash([3,4]); ctx.strokeStyle=hexA(C.clean,.35); ctx.beginPath(); ctx.moveTo(mx,groundY-h*0.13); ctx.lineTo(mx,curveBot); ctx.stroke(); ctx.setLineDash([]);

      // decay curves (each as % of its own near-road excess)
      this.polls.forEach(p=>{ ctx.beginPath();
        for(let d=0;d<=this.maxDist;d+=5){ const y=curveBot-clamp(enrich(p,d),0,1)*(curveBot-curveTop); const x=X(d); d===0?ctx.moveTo(x,y):ctx.lineTo(x,y); }
        ctx.strokeStyle=p.color; ctx.lineWidth=2.3; ctx.shadowColor=p.color; ctx.shadowBlur=7; ctx.stroke(); ctx.shadowBlur=0;
        // dot + label at curb
        ctx.beginPath(); ctx.arc(X(0),curveTop,3,0,TAU); ctx.fillStyle=p.color; ctx.fill();
        ctx.font='600 11px "JetBrains Mono",monospace'; ctx.fillStyle=p.color; ctx.fillText(p.sym,X(0)+7,curveTop+ (p.sym==="UFP"?-4:p.sym==="NO₂"?10:24)); });
      // curve axis label
      ctx.font='9px "JetBrains Mono",monospace'; ctx.fillStyle=C.muted; ctx.save(); ctx.translate(padL-30,(curveTop+curveBot)/2); ctx.rotate(-Math.PI/2); ctx.textAlign="center"; ctx.fillText("% of curb peak",0,0); ctx.restore(); ctx.textAlign="start";

      // walker "you are here"
      const wx=X(walkD);
      ctx.strokeStyle=hexA(C.text,.5); ctx.setLineDash([2,4]); ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(wx,curveTop); ctx.lineTo(wx,groundY); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(wx,groundY-5,4,0,TAU); ctx.fillStyle="#fff"; ctx.shadowColor=C.haze; ctx.shadowBlur=12; ctx.fill(); ctx.shadowBlur=0;
      ctx.font='600 10px "JetBrains Mono",monospace'; ctx.fillStyle=C.text; ctx.textAlign="center";
      ctx.fillText("you · "+Math.round(walkD)+" m",wx,groundY+18); ctx.textAlign="start";
      // markers on curves at walker
      this.polls.forEach(p=>{ const y=curveBot-clamp(enrich(p,walkD),0,1)*(curveBot-curveTop); ctx.beginPath(); ctx.arc(wx,y,3.2,0,TAU); ctx.fillStyle=p.color; ctx.fill(); ctx.strokeStyle="#0E1112"; ctx.lineWidth=1; ctx.stroke(); });

      // distance axis ticks
      ctx.font='9px "JetBrains Mono",monospace'; ctx.fillStyle=C.muted; ctx.textAlign="center";
      [0,150,300,500].forEach(d=>{ if(d>this.maxDist)return; ctx.fillText(d+" m",X(d),h-6); });
      ctx.textAlign="start";
    }
  }

  window.AirViz = { HazeField, AqiGauge, ParticleSize, BodyJourney, BodyOrgans, PollutantField, CellZoom, RedlineMap, WildfireWeek, RoadGradient, roadConc, REDUCED };
})();
