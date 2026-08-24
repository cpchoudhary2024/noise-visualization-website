/* ============================================================================
   combined/js/viz.js — Canvas viz for the Convergence project.
   HeroConverge, SharedSource, Converge (two streams → heart), CombinedGauge.
   DPR-aware, reduced-motion safe; construction never draws (main calls draw()).
   ============================================================================ */
(function () {
  "use strict";
  const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const C = { bg:"#0B0A12", text:"#ECEAF4", dim:"#A6A2BC", muted:"#6B6786",
    noise:"#FF2E4D", air:"#E8A33D", fuse:"#9B6BFF", harm:"#FF4D9D", good:"#46E0B0" };
  const TAU=Math.PI*2, clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t;
  const hexA=(h,a)=>{const n=parseInt(h.slice(1),16);return `rgba(${(n>>16)&255},${(n>>8)&255},${n&255},${a})`;};
  const RGB=h=>{const n=parseInt(h.slice(1),16);return[(n>>16)&255,(n>>8)&255,n&255];};
  const mixRGB=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
  const rgba=(c,a)=>`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a})`;
  const mixHex=(h1,h2,t)=>rgba(mixRGB(RGB(h1),RGB(h2),t),1);

  class CanvasViz{
    constructor(c){ this.canvas=c; this.ctx=c.getContext("2d"); this.dpr=Math.min(window.devicePixelRatio||1,2); this.running=false; this.frame=0; this._size(); }
    _size(){ const r=this.canvas.getBoundingClientRect(); this.w=Math.max(1,Math.round(r.width)); this.h=Math.max(1,Math.round(r.height)); this.canvas.width=Math.round(this.w*this.dpr); this.canvas.height=Math.round(this.h*this.dpr); this.ctx.setTransform(this.dpr,0,0,this.dpr,0,0); this.onResize&&this.onResize(); }
    resize(){ this._size(); this.draw(); }
    start(){ if(this.running)return; if(REDUCED){this.draw();return;} this.running=true; const loop=()=>{ if(!this.running)return; this.frame++; this.draw(); this._raf=requestAnimationFrame(loop); }; this._raf=requestAnimationFrame(loop); }
    stop(){ this.running=false; if(this._raf)cancelAnimationFrame(this._raf); }
    draw(){}
  }

  function heartPath(cx,cy,s){ const p=new Path2D();
    p.moveTo(cx,cy+s*0.75);
    p.bezierCurveTo(cx-s*1.1,cy-s*0.1, cx-s*0.55,cy-s*0.95, cx,cy-s*0.35);
    p.bezierCurveTo(cx+s*0.55,cy-s*0.95, cx+s*1.1,cy-s*0.1, cx,cy+s*0.75);
    p.closePath(); return p; }

  const easeInOut=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
  function rr(ctx,x,y,w,h,r){ r=Math.min(r,h/2,w/2); ctx.beginPath();
    ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r);
    ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }

  // A side-on car, nose pointing RIGHT, wheels resting on baseY. col = body colour.
  function drawCar(ctx,x,baseY,s,col,spin,blur){
    const W=s*72, H=s*20, wheelR=s*8.5, bodyTop=baseY-wheelR-H*0.6;
    ctx.save();
    // ground shadow
    ctx.fillStyle="rgba(0,0,0,0.34)";
    ctx.beginPath(); ctx.ellipse(x+W/2,baseY+wheelR*0.55,W*0.52,wheelR*0.45,0,0,TAU); ctx.fill();
    // speed streaks behind (cinematic motion blur)
    if(blur>0.02){ ctx.strokeStyle=hexA(col,0.18*blur); ctx.lineWidth=s*1.2;
      for(let i=0;i<5;i++){ const yy=bodyTop+H*(0.25+i*0.13); ctx.beginPath();
        ctx.moveTo(x-s*(6+i*5),yy); ctx.lineTo(x-s*1,yy); ctx.stroke(); } }
    // cabin / roof (slanted windshield to the right)
    const cx0=x+W*0.26, cx1=x+W*0.72, roofTop=bodyTop-H*0.78;
    ctx.beginPath();
    ctx.moveTo(cx0-W*0.05,bodyTop+1);
    ctx.lineTo(cx0+W*0.05,roofTop+H*0.1);
    ctx.lineTo(cx1-W*0.05,roofTop+H*0.1);
    ctx.lineTo(cx1+W*0.1,bodyTop+1);
    ctx.closePath();
    ctx.fillStyle=hexA(col,0.92); ctx.fill();
    // windows
    ctx.fillStyle="rgba(214,222,255,0.6)";
    rr(ctx,cx0+W*0.01,roofTop+H*0.22,(cx1-cx0)*0.42,H*0.62,H*0.16); ctx.fill();           // rear pane
    ctx.beginPath();                                                                        // windshield
    ctx.moveTo(cx0+(cx1-cx0)*0.5,roofTop+H*0.22); ctx.lineTo(cx1-W*0.02,roofTop+H*0.22);
    ctx.lineTo(cx1+W*0.06,bodyTop-H*0.12); ctx.lineTo(cx0+(cx1-cx0)*0.5,bodyTop-H*0.12);
    ctx.closePath(); ctx.fill();
    // lower body
    const bg=ctx.createLinearGradient(0,bodyTop,0,bodyTop+H);
    bg.addColorStop(0,hexA(col,1)); bg.addColorStop(1,rgba(mixRGB(RGB(col),[10,8,18],0.45),1));
    rr(ctx,x,bodyTop,W,H,H*0.5); ctx.fillStyle=bg;
    ctx.shadowColor=col; ctx.shadowBlur=s*7; ctx.fill(); ctx.shadowBlur=0;
    // headlight (front, right) + beam
    const hx=x+W-s*1.5, hy=bodyTop+H*0.5;
    const beam=ctx.createLinearGradient(hx,hy,hx+s*14,hy); beam.addColorStop(0,"rgba(255,244,210,0.5)"); beam.addColorStop(1,"rgba(255,244,210,0)");
    ctx.fillStyle=beam; ctx.beginPath(); ctx.moveTo(hx,hy-s*2); ctx.lineTo(hx+s*16,hy-s*6); ctx.lineTo(hx+s*16,hy+s*6); ctx.lineTo(hx,hy+s*2); ctx.closePath(); ctx.fill();
    ctx.fillStyle="rgba(255,246,214,1)"; ctx.shadowColor="rgba(255,240,190,1)"; ctx.shadowBlur=s*7;
    ctx.beginPath(); ctx.arc(hx,hy,s*2.1,0,TAU); ctx.fill(); ctx.shadowBlur=0;
    // taillight (rear, left)
    ctx.fillStyle=hexA(C.noise,0.95); ctx.shadowColor=C.noise; ctx.shadowBlur=s*5;
    ctx.beginPath(); ctx.arc(x+s*1.6,bodyTop+H*0.55,s*1.7,0,TAU); ctx.fill(); ctx.shadowBlur=0;
    // wheels
    [x+W*0.24,x+W*0.78].forEach(wx=>{
      ctx.fillStyle="#0c0b14"; ctx.beginPath(); ctx.arc(wx,baseY,wheelR,0,TAU); ctx.fill();
      ctx.fillStyle="rgba(180,184,210,0.85)"; ctx.beginPath(); ctx.arc(wx,baseY,wheelR*0.42,0,TAU); ctx.fill();
      ctx.strokeStyle="rgba(120,124,150,0.9)"; ctx.lineWidth=s*1.1;
      for(let k=0;k<5;k++){ const a=spin+k*TAU/5; ctx.beginPath(); ctx.moveTo(wx,baseY); ctx.lineTo(wx+Math.cos(a)*wheelR*0.38,baseY+Math.sin(a)*wheelR*0.38); ctx.stroke(); }
    });
    ctx.restore();
    return {x:x+W*0.2,y:bodyTop+H*0.4}; // exhaust/source point (rear)
  }

  // A tiny walking pedestrian; phase animates the gait.
  function drawPed(ctx,x,baseY,s,phase,col){
    const sw=Math.sin(phase), h=s*14;
    ctx.save(); ctx.strokeStyle=col; ctx.fillStyle=col; ctx.lineWidth=s*1.6; ctx.lineCap="round";
    const hipY=baseY-h*0.42, headR=s*2.3, headY=baseY-h+headR;
    ctx.beginPath(); ctx.moveTo(x,baseY-h*0.95); ctx.lineTo(x,hipY); ctx.stroke();              // torso
    ctx.beginPath(); ctx.arc(x,headY,headR,0,TAU); ctx.fill();                                   // head
    ctx.beginPath(); ctx.moveTo(x,hipY); ctx.lineTo(x+sw*s*3,baseY); ctx.stroke();               // leg 1
    ctx.beginPath(); ctx.moveTo(x,hipY); ctx.lineTo(x-sw*s*3,baseY); ctx.stroke();               // leg 2
    ctx.beginPath(); ctx.moveTo(x,baseY-h*0.78); ctx.lineTo(x-sw*s*2.4,baseY-h*0.5); ctx.stroke(); // arm
    ctx.restore();
  }

  /* ===== HERO — a red waveform and an amber particle stream converge into a violet core ===== */
  class HeroConverge extends CanvasViz{
    onResize(){ this.motes=Array.from({length:60},()=>({x:Math.random()*this.w,y:Math.random()*this.h,r:Math.random()*1.8+.4,a:Math.random()*.4+.1})); this.rings=[]; }
    draw(){ const {ctx,w,h}=this,t=this.frame,cx=w/2,cy=h/2; ctx.clearRect(0,0,w,h);
      // left → waveform (noise)
      ctx.beginPath();
      for(let x=0;x<=cx;x+=5){ const p=x/cx, env=Math.sin(p*Math.PI*0.5);
        const y=cy+Math.sin(p*14+t*0.05)*h*0.13*env+Math.sin(p*30-t*0.03)*h*0.05*env; x===0?ctx.moveTo(x,y):ctx.lineTo(x,y); }
      ctx.strokeStyle=hexA(C.noise,.8); ctx.lineWidth=2.2; ctx.shadowColor=C.noise; ctx.shadowBlur=14; ctx.stroke(); ctx.shadowBlur=0;
      // right → particles (air) drifting toward centre
      this.motes.forEach(m=>{ if(!REDUCED){ const dir=m.x>cx?-1:1; m.x+=dir*(0.2+Math.abs(m.x-cx)/w*0.6)* (m.x>cx?1:0.3); if(m.x>cx) m.x-=0.6; m.y+=Math.sin((m.x+t)*0.01)*0.2; if(m.x<cx-20||m.x<0){ m.x=cx+Math.random()*(w-cx); m.y=Math.random()*h; } }
        if(m.x>cx-10){ ctx.beginPath(); ctx.arc(m.x,m.y,m.r,0,TAU); ctx.fillStyle=hexA(C.air,m.a); ctx.fill(); } });
      // convergence rings + violet core
      if(!REDUCED && t%26===0) this.rings.push({r:6,a:.5});
      if(REDUCED&&!this.rings.length) this.rings=[{r:40,a:.3},{r:80,a:.16}];
      this.rings=this.rings.filter(R=>R.a>.02);
      this.rings.forEach(R=>{ R.r+=1.4; R.a*=.985; ctx.beginPath(); ctx.arc(cx,cy,R.r,0,TAU); ctx.strokeStyle=hexA(C.fuse,R.a); ctx.lineWidth=1.4; ctx.stroke(); });
      const pulse=0.5+0.5*Math.sin(t*0.08), cr=16+pulse*6;
      const g=ctx.createRadialGradient(cx,cy,2,cx,cy,cr*2.2); g.addColorStop(0,hexA(C.fuse,.95)); g.addColorStop(1,hexA(C.fuse,0));
      ctx.fillStyle=g; ctx.beginPath(); ctx.arc(cx,cy,cr*2.2,0,TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(cx,cy,cr,0,TAU); ctx.fillStyle="#fff"; ctx.shadowColor=C.fuse; ctx.shadowBlur=24; ctx.fill(); ctx.shadowBlur=0;
    }
  }

  /* ===== SHARED SOURCE — a scroll-driven car crosses the street, emitting
     sound rings AND a particle plume from the same engine. Pedestrians walk the
     kerb and faint traffic passes the far lane to keep the street alive. ===== */
  class SharedSource extends CanvasViz{
    constructor(c){ super(c); this.rings=[]; this.parts=[]; this.tick=0; this.progress=0; this.carX=null; this.lastSrc=null; this.peds=null; this.bgCars=null; }
    setProgress(p){ this.progress=clamp(p,0,1); if(!this.running)this.draw(); }
    onResize(){ this.peds=null; this.bgCars=null; }
    _seed(){ const {w,h}=this;
      this.peds=Array.from({length:5},(_, i)=>({ x:(i+0.5)/5*w+(Math.random()-.5)*40, sp:(0.15+Math.random()*0.2)*(Math.random()<.5?1:-1), ph:Math.random()*TAU, sc:0.85+Math.random()*0.4 }));
      this.bgCars=Array.from({length:2},(_, i)=>({ x:Math.random()*w, sp:-(0.6+Math.random()*0.5) }));
    }
    draw(){ const {ctx,w,h}=this,t=this.frame; if(!this.peds)this._seed(); ctx.clearRect(0,0,w,h); this.tick++;
      const scale=clamp(Math.min(w,h)/520,0.62,1.25);
      const roadY=h*0.60, roadH=h*0.20, nearLane=roadY+roadH*0.68, farLane=roadY+roadH*0.30, kerbY=roadY-h*0.012;
      // road surface
      const rg=ctx.createLinearGradient(0,roadY,0,roadY+roadH); rg.addColorStop(0,"rgba(236,234,244,0.10)"); rg.addColorStop(1,"rgba(236,234,244,0.03)");
      ctx.fillStyle=rg; ctx.fillRect(0,roadY,w,roadH);
      ctx.strokeStyle="rgba(236,234,244,0.30)"; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(0,kerbY); ctx.lineTo(w,kerbY); ctx.stroke();
      // centre lane dashes (parallax with car progress)
      const off=(this.carX||0)*0.4; ctx.setLineDash([20,18]); ctx.lineDashOffset=-off;
      ctx.strokeStyle="rgba(236,234,244,0.22)"; ctx.beginPath(); ctx.moveTo(0,roadY+roadH*0.5); ctx.lineTo(w,roadY+roadH*0.5); ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset=0;
      // pedestrians on the kerb
      this.peds.forEach(p=>{ if(!REDUCED){ p.x+=p.sp; p.ph+=Math.abs(p.sp)*0.5; if(p.x<-10)p.x=w+10; if(p.x>w+10)p.x=-10; }
        drawPed(ctx,p.x,kerbY,scale*p.sc,p.ph,"rgba(166,162,188,0.7)"); });
      // faint far-lane traffic (opposite direction)
      this.bgCars.forEach(b=>{ if(!REDUCED){ b.x+=b.sp; if(b.x<-90)b.x=w+30; } ctx.globalAlpha=0.4; drawCar(ctx,b.x,farLane,scale*0.72,"#5a5470",0,0); ctx.globalAlpha=1; });

      // HERO car — position driven by SCROLL progress, eased & smoothed
      const span=w+260, target=-180+easeInOut(this.progress)*span;
      const prev=this._prevX==null?this.carX:this._prevX;
      this.carX=this.carX==null?target:lerp(this.carX,target,REDUCED?1:0.16);
      const speed=Math.abs(this.carX-(prev==null?this.carX:prev)); this._prevX=this.carX;
      const cx2=w*0.5; if(this.onPass && speed>0.4 && prev<cx2 && this.carX>=cx2) this.onPass();
      const blur=clamp(speed/6,0,1), spin=this.carX*0.12;
      const src=drawCar(ctx,this.carX,nearLane,scale,C.fuse,spin,blur);

      // the car CAUSES the wave + plume — emit from its engine as it moves
      const moving=speed>0.15;
      if(!REDUCED && this.tick%5===0 && moving){ this.rings.push({x:src.x,y:src.y,r:4,a:.55});
        for(let i=0;i<3;i++)this.parts.push({x:src.x+(Math.random()-.5)*22,y:src.y,vy:-(Math.random()*.7+.3),vx:(Math.random()-.5)*.5,a:.7,r:Math.random()*2+1}); }
      if(REDUCED){ this.rings=[]; this.parts=[]; for(let i=0;i<4;i++)this.rings.push({x:src.x,y:src.y,r:20+i*40,a:.4-i*.08}); for(let i=0;i<26;i++)this.parts.push({x:src.x+(Math.random()-.5)*60,y:src.y-Math.random()*h*0.35,vy:0,vx:0,a:.5,r:2}); }
      // sound rings (noise)
      this.rings=this.rings.filter(R=>R.a>.02&&R.r<h*0.7);
      this.rings.forEach(R=>{ if(!REDUCED){R.r+=2.4; R.a*=.984;} ctx.beginPath(); ctx.arc(R.x,R.y,R.r,Math.PI*1.04,Math.PI*1.96); ctx.strokeStyle=hexA(C.noise,R.a); ctx.lineWidth=2; ctx.stroke(); });
      // particles (air)
      for(let i=this.parts.length-1;i>=0;i--){ const m=this.parts[i]; if(!REDUCED){m.x+=m.vx;m.y+=m.vy;m.a-=.004;} if(m.a<=0||m.y<0){this.parts.splice(i,1);continue;} ctx.beginPath(); ctx.arc(m.x,m.y,m.r,0,TAU); ctx.fillStyle=hexA(C.air,m.a); ctx.fill(); }

      // labels
      ctx.font='600 12px "JetBrains Mono",monospace'; ctx.textAlign="left";
      ctx.fillStyle=hexA(C.noise,.85); ctx.fillText("◗ NOISE",14,24);
      ctx.fillStyle=hexA(C.air,.85); ctx.fillText("• PARTICLES",14,42);
      ctx.fillStyle=C.muted; ctx.fillText("one source",14,h-14); ctx.textAlign="start";
    }
  }

  /* ===== CONVERGE — two streams flow into a heart; load drives the stress ===== */
  class Converge extends CanvasViz{
    constructor(c){ super(c); this.load=0; }
    setLoad(v){ this.load=clamp(v,0,1); if(!this.running)this.draw(); }
    draw(){ const {ctx,w,h}=this,t=this.frame,cx=w/2,cy=h/2,L=this.load; ctx.clearRect(0,0,w,h);
      const pulse=0.5+0.5*Math.sin(t*(0.06+L*0.12));
      // left stream: red wave segments flowing right
      ctx.lineWidth=2;
      for(let i=0;i<3;i++){ ctx.beginPath();
        for(let x=10;x<=cx-30;x+=5){ const p=(x-10)/(cx-40); const y=cy-40+i*40+Math.sin(x*0.08 + t*0.08 + i)*8*(0.5+p); x===10?ctx.moveTo(x,y):ctx.lineTo(x,y); }
        ctx.strokeStyle=hexA(C.noise,.35+L*0.3); ctx.stroke(); }
      // right stream: amber particles flowing left
      if(!this.ap){ this.ap=Array.from({length:36},()=>({x:cx+Math.random()*(cx-20),y:cy-50+Math.random()*100,s:Math.random()*0.6+0.3})); }
      this.ap.forEach(m=>{ if(!REDUCED){ m.x-=m.s*(1+L); if(m.x<cx+10){m.x=w-10;m.y=cy-50+Math.random()*100;} } ctx.beginPath(); ctx.arc(m.x,m.y,1.8,0,TAU); ctx.fillStyle=hexA(C.air,.6+L*0.3); ctx.fill(); });
      // converging funnels into heart
      ctx.strokeStyle=hexA(C.fuse,.25); ctx.beginPath(); ctx.moveTo(cx-30,cy-40); ctx.lineTo(cx,cy); ctx.moveTo(cx-30,cy+40); ctx.lineTo(cx,cy); ctx.moveTo(cx+30,cy-40); ctx.lineTo(cx,cy); ctx.moveTo(cx+30,cy+40); ctx.lineTo(cx,cy); ctx.stroke();
      // heart (stress rises with load)
      const s=Math.min(w,h)*0.16*(1+pulse*0.04*(1+L)); const col=mixRGB(RGB(C.fuse),RGB(C.harm),L);
      const hp=heartPath(cx,cy,s);
      const g=ctx.createRadialGradient(cx-s*0.3,cy-s*0.3,s*0.1,cx,cy,s); g.addColorStop(0,rgba(mixRGB([255,255,255],col,0.4),0.95)); g.addColorStop(1,rgba(col,0.85));
      ctx.fillStyle=g; ctx.shadowColor=rgba(col,1); ctx.shadowBlur=12+L*pulse*34; ctx.fill(hp); ctx.shadowBlur=0;
      ctx.strokeStyle=rgba(col,0.9); ctx.lineWidth=1.5; ctx.stroke(hp);
      ctx.font='10px "JetBrains Mono",monospace'; ctx.textAlign="center"; ctx.fillStyle=C.dim; ctx.fillText("cardiovascular system",cx,cy+s*1.5); ctx.textAlign="start";
    }
  }

  /* ===== COMBINED GAUGE — combined excess cardiovascular risk dial ===== */
  class CombinedGauge extends CanvasViz{
    constructor(c){ super(c); this.value=0; this.shown=0; this.max=1.2; }
    setValue(v){ this.value=clamp(v,0,this.max); if(REDUCED){this.shown=this.value;this.draw();} }
    draw(){ const {ctx,w,h}=this; ctx.clearRect(0,0,w,h);
      this.shown=lerp(this.shown,this.value,REDUCED?1:0.16);
      const cx=w/2,cy=h*0.9,R=Math.min(w*0.42,h*0.8),a0=Math.PI*0.84,a1=Math.PI*2.16,frac=this.shown/this.max;
      const col=this.shown<0.4?mixHex(C.good,C.fuse,this.shown/0.4):mixHex(C.fuse,C.harm,(this.shown-0.4)/0.8);
      ctx.lineCap="round"; ctx.lineWidth=Math.max(9,R*0.14);
      ctx.beginPath(); ctx.arc(cx,cy,R,a0,a1); ctx.strokeStyle="rgba(236,234,244,.08)"; ctx.stroke();
      ctx.beginPath(); ctx.arc(cx,cy,R,a0,lerp(a0,a1,frac)); ctx.strokeStyle=col; ctx.shadowColor=col; ctx.shadowBlur=20; ctx.stroke(); ctx.shadowBlur=0;
      const na=lerp(a0,a1,frac);
      ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(cx+Math.cos(na)*R*0.9,cy+Math.sin(na)*R*0.9); ctx.strokeStyle=C.text; ctx.lineWidth=2.2; ctx.stroke();
      ctx.beginPath(); ctx.arc(cx,cy,5,0,TAU); ctx.fillStyle=C.text; ctx.fill();
    }
  }

  /* ===== DIURNAL DUAL — noise & air rise and fall together over 24h ===== */
  class DiurnalDual extends CanvasViz{
    constructor(c){ super(c); const d=(window.BOTH_DATA&&BOTH_DATA.diurnal)||{noise:[],air:[]}; this.noise=d.noise; this.air=d.air; this.reveal=0; }
    norm(arr){ const mn=Math.min(...arr),mx=Math.max(...arr); return arr.map(v=>(v-mn)/(mx-mn||1)); }
    draw(){ const {ctx,w,h}=this; ctx.clearRect(0,0,w,h);
      const padL=34,padR=14,padT=18,padB=28, pw=w-padL-padR, ph=h-padT-padB, n=this.noise.length;
      const X=i=>padL+(i/(n-1))*pw, Y=v=>padT+(1-v)*ph;
      // rush-hour shading
      ctx.fillStyle="rgba(155,107,255,0.06)";
      [[6,9],[16,19]].forEach(([a,b])=>ctx.fillRect(X(a),padT,X(b)-X(a),ph));
      ctx.font='9px "JetBrains Mono",monospace'; ctx.fillStyle=C.muted; ctx.textAlign="center";
      [0,6,12,18].forEach(hh=>ctx.fillText(hh+"h",X(hh),h-9));
      ctx.fillStyle=hexA(C.fuse,.7); ctx.fillText("RUSH",X(7.5),padT+10); ctx.fillText("RUSH",X(17.5),padT+10);
      if(!REDUCED)this.reveal=Math.min(1,this.reveal+0.02); else this.reveal=1;
      const upto=1+this.reveal*(n-1);
      const series=(arr,col)=>{ const nm=this.norm(arr);
        ctx.beginPath(); ctx.moveTo(X(0),Y(0));
        for(let i=0;i<n&&i<=upto;i++) ctx.lineTo(X(i),Y(nm[i])); ctx.lineTo(X(Math.min(upto,n-1)),Y(0)); ctx.closePath();
        const g=ctx.createLinearGradient(0,padT,0,h-padB); g.addColorStop(0,hexA(col,.22)); g.addColorStop(1,hexA(col,0)); ctx.fillStyle=g; ctx.fill();
        ctx.beginPath(); for(let i=0;i<n&&i<=upto;i++){ const x=X(i),y=Y(nm[i]); i===0?ctx.moveTo(x,y):ctx.lineTo(x,y); }
        ctx.strokeStyle=col; ctx.lineWidth=2.2; ctx.shadowColor=col; ctx.shadowBlur=8; ctx.stroke(); ctx.shadowBlur=0; };
      series(this.air,C.air); series(this.noise,C.noise);
      // legend
      ctx.textAlign="left"; ctx.font='600 11px "JetBrains Mono",monospace';
      ctx.fillStyle=C.noise; ctx.fillText("— noise",padL,padT-4); ctx.fillStyle=C.air; ctx.fillText("— NO₂",padL+74,padT-4);
      ctx.textAlign="start";
    }
  }

  /* ===== RECOVERY CLOCK — the signature TIME viz =============================
     A 24-hour timeline with two lanes (noise, air). Each lane shades the hours
     ABOVE its repair threshold (harm) and leaves the rest clear. A "recovery
     corridor" beneath lights GREEN only where BOTH sit below threshold — the
     hours the body can actually repair. The night repair window is shaded.
     setData() takes already-normalized hourly arrays (same mean across profiles).
     ========================================================================== */
  class RecoveryClock extends CanvasViz{
    constructor(c){ super(c); this.noise=null; this.pm=null; this.shownN=null; this.shownP=null;
      this.noiseThr=45; this.pmThr=12; this.repair=[]; this.reveal=0;
      this.nRange=[34,70]; this.pRange=[4,30]; }
    setData(d){ this.noise=d.noise.slice(); this.pm=d.pm.slice(); this.noiseThr=d.noiseThr; this.pmThr=d.pmThr; this.repair=d.repair||[];
      if(!this.shownN||this.shownN.length!==24){ this.shownN=this.noise.slice(); this.shownP=this.pm.slice(); }
      if(REDUCED){ this.shownN=this.noise.slice(); this.shownP=this.pm.slice(); }
      if(!this.running) this.draw(); }
    _lane(arr,shown,range,thr,col,x0,laneY,laneH,pw,label){
      const ctx=this.ctx, n=24, [mn,mx]=range, X=i=>x0+(i/(n-1))*pw, Y=v=>laneY+laneH-((clamp(v,mn,mx)-mn)/(mx-mn))*laneH;
      // baseline
      ctx.fillStyle="rgba(236,234,244,0.025)"; ctx.fillRect(x0,laneY,pw,laneH);
      const thrY=Y(thr);
      // area under curve, split into safe (below thr) and harm (above thr)
      const upto=this.reveal*(n-1);
      // harm fill (the part of the area sitting above the threshold line)
      ctx.save(); ctx.beginPath(); ctx.rect(x0,laneY,pw,thrY-laneY); ctx.clip();
      ctx.beginPath(); ctx.moveTo(X(0),Y(shown[0]));
      for(let i=1;i<n;i++){ if(i>upto+1)break; ctx.lineTo(X(Math.min(i,upto)),Y(shown[Math.min(i,Math.floor(upto+.999))])); }
      ctx.lineTo(X(Math.min(upto,n-1)),laneY+laneH); ctx.lineTo(X(0),laneY+laneH); ctx.closePath();
      const hg=ctx.createLinearGradient(0,laneY,0,laneY+laneH); hg.addColorStop(0,hexA(C.harm,0.42)); hg.addColorStop(1,hexA(col,0.05));
      ctx.fillStyle=hg; ctx.fill(); ctx.restore();
      // safe fill (below threshold)
      ctx.save(); ctx.beginPath(); ctx.rect(x0,thrY,pw,laneY+laneH-thrY); ctx.clip();
      ctx.beginPath(); ctx.moveTo(X(0),Y(shown[0]));
      for(let i=1;i<n;i++){ if(i>upto+1)break; ctx.lineTo(X(Math.min(i,upto)),Y(shown[Math.min(i,Math.floor(upto+.999))])); }
      ctx.lineTo(X(Math.min(upto,n-1)),laneY+laneH); ctx.lineTo(X(0),laneY+laneH); ctx.closePath();
      ctx.fillStyle=hexA(col,0.12); ctx.fill(); ctx.restore();
      // threshold line
      ctx.setLineDash([4,5]); ctx.strokeStyle=hexA(C.good,0.55); ctx.lineWidth=1;
      ctx.beginPath(); ctx.moveTo(x0,thrY); ctx.lineTo(x0+pw,thrY); ctx.stroke(); ctx.setLineDash([]);
      // curve
      ctx.beginPath(); for(let i=0;i<n;i++){ if(i>upto+1)break; const x=X(Math.min(i,upto)),y=Y(shown[Math.min(i,Math.floor(upto+.999))]); i===0?ctx.moveTo(x,y):ctx.lineTo(x,y); }
      ctx.strokeStyle=col; ctx.lineWidth=2.2; ctx.shadowColor=col; ctx.shadowBlur=8; ctx.stroke(); ctx.shadowBlur=0;
      // labels
      ctx.font='600 10px "JetBrains Mono",monospace'; ctx.fillStyle=hexA(col,.85); ctx.textAlign="left"; ctx.fillText(label,x0+4,laneY+12);
      ctx.fillStyle=hexA(C.good,.7); ctx.textAlign="right"; ctx.fillText("repair line",x0+pw-4,thrY-4); ctx.textAlign="start";
    }
    draw(){ const {ctx,w,h}=this; ctx.clearRect(0,0,w,h); if(!this.noise) return;
      // tween toward target profile
      if(!REDUCED){ for(let i=0;i<24;i++){ this.shownN[i]=lerp(this.shownN[i],this.noise[i],0.12); this.shownP[i]=lerp(this.shownP[i],this.pm[i],0.12); } this.reveal=Math.min(1,this.reveal+0.03); }
      else this.reveal=1;
      const padL=46,padR=16,padT=18,padB=42, pw=w-padL-padR;
      const laneH=(h-padT-padB-44)/2, gap=14, corridorY=h-padB-26, corridorH=18;
      // night repair-window backdrop
      const n=24, X=i=>padL+(i/(n-1))*pw;
      ctx.fillStyle="rgba(120,140,255,0.05)";
      // repair window is 23..6 → draw two bands (23-24 and 0-7)
      ctx.fillRect(X(0),padT,X(7)-X(0),h-padT-padB);
      ctx.fillRect(X(23),padT,pw-(X(23)-padL),h-padT-padB);
      ctx.font='9px "JetBrains Mono",monospace'; ctx.fillStyle=hexA(C.fuse,.55); ctx.textAlign="center";
      ctx.fillText("◗ night · the repair window",X(3.2),padT+11); ctx.textAlign="start";
      // lanes
      this._lane(this.noise,this.shownN,this.nRange,this.noiseThr,C.noise,padL,padT,laneH,pw,"NOISE  dB");
      this._lane(this.pm,this.shownP,this.pRange,this.pmThr,C.air,padL,padT+laneH+gap,laneH,pw,"AIR  PM2.5");
      // recovery corridor — green where BOTH below threshold
      ctx.font='9px "JetBrains Mono",monospace'; ctx.fillStyle=C.muted; ctx.textAlign="left";
      ctx.fillText("RECOVERY WINDOW",padL,corridorY-6); ctx.textAlign="start";
      const cellW=pw/n, upto=this.reveal*(n-1);
      for(let i=0;i<n;i++){ if(i>upto+0.5)break;
        const restorative=this.shownN[i]<this.noiseThr && this.shownP[i]<this.pmThr;
        const x=padL+(i/(n-1))*pw - cellW/2;
        if(restorative){ ctx.fillStyle=hexA(C.good,.8); ctx.shadowColor=C.good; ctx.shadowBlur=10; }
        else { ctx.fillStyle="rgba(255,77,157,0.16)"; ctx.shadowBlur=0; }
        ctx.fillRect(Math.max(padL,x),corridorY,cellW-1.5,corridorH); ctx.shadowBlur=0;
      }
      // hour axis
      ctx.font='9px "JetBrains Mono",monospace'; ctx.fillStyle=C.muted; ctx.textAlign="center";
      [0,6,12,18,24].forEach(hh=>ctx.fillText((hh===24?"24":hh)+"h",X(Math.min(hh,23)),h-padB+30));
      [7.5,17.5].forEach(rh=>{ ctx.fillStyle=hexA(C.fuse,.5); ctx.fillText("rush",X(rh),padT+laneH-3); });
      ctx.textAlign="start";
    }
  }

  /* ===== DAY SHAPE — a co-exposure PHASE PORTRAIT. Noise (x) vs air (y) over
     24h becomes a closed loop; the top-right "harm corner" is loud AND dirty at
     once — the joint risk an annual average erases. ===== */
  class DayShape extends CanvasViz{
    constructor(c){ super(c); this.noise=[]; this.air=[]; this.shift=0; this.stage=3; this._loopAmt=0; this._harmAmt=0;
      this.NMIN=42; this.NMAX=76; this.AMIN=10; this.AMAX=88; this.NH=60; this.AH=46; }
    setData(noise,air){ this.noise=noise.slice(); this.air=air.slice(); if(!this.running)this.draw(); }
    setShift(v){ this.shift=v; if(!this.running)this.draw(); }
    setStage(s){ this.stage=clamp(s,0,3); if(REDUCED){ this._loopAmt=s>=1?1:0; this._harmAmt=s>=2?1:0; } if(!this.running)this.draw(); }
    // hourly value with the traffic-intensity shift applied (air reacts a bit more)
    _n(h){ return this.noise[h]+this.shift; }
    _a(h){ return this.air[h]+this.shift*1.6; }
    harmFraction(){ if(!this.noise.length)return 0; let c=0; for(let h=0;h<24;h++){ if(this._n(h)>=this.NH&&this._a(h)>=this.AH)c++; } return c/24; }
    draw(){ const {ctx,w,h}=this,t=this.frame; ctx.clearRect(0,0,w,h); if(!this.noise.length)return;
      // ease the staged reveals toward their targets
      const loopT=this.stage>=1?1:0, harmT=this.stage>=2?1:0;
      this._loopAmt+=(loopT-this._loopAmt)*0.08; this._harmAmt+=(harmT-this._harmAmt)*0.08;
      const LA=this._loopAmt, HA=this._harmAmt;
      const padL=46,padR=16,padT=14,padB=34, pw=w-padL-padR, ph=h-padT-padB;
      const X=v=>padL+clamp((v-this.NMIN)/(this.NMAX-this.NMIN),0,1)*pw;
      const Y=v=>padT+ph-clamp((v-this.AMIN)/(this.AMAX-this.AMIN),0,1)*ph;
      // harm corner (top-right): noise>=NH & air>=AH — fades in at stage 2
      const hx=X(this.NH), hy=Y(this.AH);
      if(HA>0.01){
        const hg=ctx.createLinearGradient(hx,hy,w,padT); hg.addColorStop(0,hexA(C.harm,.05*HA)); hg.addColorStop(1,hexA(C.harm,.20*HA));
        ctx.fillStyle=hg; ctx.fillRect(hx,padT,w-padR-hx,hy-padT);
        ctx.strokeStyle=hexA(C.harm,.35*HA); ctx.setLineDash([4,5]); ctx.lineWidth=1;
        ctx.beginPath(); ctx.moveTo(hx,padT); ctx.lineTo(hx,padT+ph); ctx.moveTo(padL,hy); ctx.lineTo(padL+pw,hy); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle=hexA(C.harm,.7*HA); ctx.font='600 10px "JetBrains Mono",monospace'; ctx.textAlign="right"; ctx.fillText("loud + dirty",padL+pw-6,padT+12);
      }
      // axes
      ctx.strokeStyle=hexA(C.text,.16); ctx.lineWidth=1; ctx.strokeRect(padL,padT,pw,ph);
      ctx.font='600 10px "JetBrains Mono",monospace'; ctx.fillStyle=hexA(C.text,.5);
      ctx.textAlign="center"; ctx.fillText("NOISE  (dB) →",padL+pw/2,h-9);
      ctx.save(); ctx.translate(13,padT+ph/2); ctx.rotate(-Math.PI/2); ctx.fillText("AIR  (PM₂.₅) →",0,0); ctx.restore();
      const pts=[]; for(let hh=0;hh<24;hh++) pts.push([X(this._n(hh)),Y(this._a(hh))]);
      // the loop — drawn proportional to LA (so it "grows" in)
      if(LA>0.01){
        const seg=23*LA;
        ctx.beginPath(); pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1])); ctx.closePath();
        ctx.fillStyle=hexA(C.fuse,.07*LA); ctx.fill();
        for(let i=0;i<24;i++){ if(i>seg)break; const a=pts[i], b=pts[(i+1)%24];
          const hA=this._n(i)>=this.NH&&this._a(i)>=this.AH;
          ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]);
          ctx.strokeStyle=(hA?hexA(C.harm,.9):hexA(C.fuse,.55*Math.max(LA,.5))); ctx.lineWidth=hA?2.6:1.6; ctx.stroke(); }
      }
      // hour nodes — always visible (the raw scatter at stage 0)
      pts.forEach((p,i)=>{ ctx.beginPath(); ctx.arc(p[0],p[1],2,0,TAU); ctx.fillStyle=hexA(C.dim,.75); ctx.fill();
        if(i%6===0){ ctx.fillStyle=hexA(C.text,.55); ctx.font='600 9px "JetBrains Mono",monospace'; ctx.textAlign="left"; ctx.fillText((i<10?"0"+i:i)+":00",p[0]+4,p[1]-4); } });
      // moving "now" dot tracing the day — once the loop exists
      if(LA>0.5){
        const speed=0.18, pos=REDUCED?15.5:(t*speed/24)%24, i0=Math.floor(pos)%24, i1=(i0+1)%24, f=pos-Math.floor(pos);
        const cx=lerp(pts[i0][0],pts[i1][0],f), cy=lerp(pts[i0][1],pts[i1][1],f);
        const inHarm=lerp(this._n(i0),this._n(i1),f)>=this.NH&&lerp(this._a(i0),this._a(i1),f)>=this.AH;
        const col=(inHarm?C.harm:C.fuse);
        ctx.globalAlpha=LA; ctx.beginPath(); ctx.arc(cx,cy,5,0,TAU); ctx.fillStyle="#fff"; ctx.shadowColor=col; ctx.shadowBlur=16; ctx.fill(); ctx.shadowBlur=0;
        const hr=Math.floor(pos); ctx.fillStyle=hexA(C.text,.85); ctx.font='600 11px "JetBrains Mono",monospace'; ctx.textAlign="left";
        ctx.fillText((hr<10?"0"+hr:hr)+":00",cx+8,cy+4); ctx.globalAlpha=1;
      }
    }
  }

  window.BothViz = { HeroConverge, SharedSource, Converge, CombinedGauge, DiurnalDual, RecoveryClock, DayShape, REDUCED };
})();
