// Copyright (c) 2026 Chandra Prakash Choudhary. All rights reserved.
/* ============================================================================
   audio.js — THE WEB AUDIO ENGINE  (everything here is USER-INITIATED)
   ----------------------------------------------------------------------------
   No autoplay, no audio files: every sound is synthesized in-browser from a
   single AudioContext created on the first user gesture, routed through a
   master gain + compressor so nothing ever clips or sounds harsh.
   Demos: tone, frequency sweep, loudness A/B, tinnitus, speech-masking,
   binaural truck pass. Plus a shared live microphone analyser.
   Nothing is recorded or sent.

   window.NoiseAudio.{ supported, micSupported, onState, stopAll,
                       playTone, playSweep, playLoudness, toggleTinnitus,
                       playMasking, playTruckPass, startMic, stopMic }
   ============================================================================ */
(function () {
  "use strict";

  const AC = window.AudioContext || window.webkitAudioContext;
  const supported = !!AC;
  const micSupported = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);

  let ctx = null, master = null, noiseBuf = null;
  let active = [], token = 0, autoStop = null, looping = false;
  const listeners = [];

  function onState(cb) { listeners.push(cb); }
  function emit(p) { listeners.forEach(f => { try { f(p); } catch (e) {} }); }

  function ensure() {
    if (!ctx) {
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0.62;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 26; comp.ratio.value = 4;
      comp.attack.value = 0.004; comp.release.value = 0.2;
      master.connect(comp); comp.connect(ctx.destination);
      noiseBuf = makePink();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  // long pink-noise buffer (smoother / warmer than white)
  function makePink() {
    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0=0.99886*b0+w*0.0555179; b1=0.99332*b1+w*0.0750759; b2=0.96900*b2+w*0.1538520;
      b3=0.86650*b3+w*0.3104856; b4=0.55000*b4+w*0.5329522; b5=-0.7616*b5-w*0.0168980;
      d[i] = (b0+b1+b2+b3+b4+b5+b6 + w*0.5362) * 0.11; b6 = w*0.115926;
    }
    return buf;
  }

  function track(src, gain) { active.push({ src, gain }); }
  function noiseSrc() { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; return s; }

  function stopAll() {
    token++; looping = false;
    if (autoStop) { clearTimeout(autoStop); autoStop = null; }
    if (ctx) {
      const t = ctx.currentTime;
      active.forEach(n => {
        try { if (n.gain) { n.gain.gain.cancelScheduledValues(t); n.gain.gain.setTargetAtTime(0.0001, t, 0.05); } } catch (e) {}
        try { if (n.src && n.src.stop) n.src.stop(t + 0.25); } catch (e) {}
      });
    }
    active = [];
    try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {}
    emit(false);
  }
  function scheduleEnd(dur) { const my = token; autoStop = setTimeout(() => { if (my === token) { active = []; emit(false); } }, dur * 1000 + 250); }

  /* ---- DEMOS ---- */

  // pure tone (softened with a gentle lowpass)
  function playTone(freq, dur = 2.6) {
    if (!supported) return; ensure(); stopAll(); ++token;
    const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter(), t = ctx.currentTime;
    o.type = "sine"; o.frequency.value = freq;
    lp.type = "lowpass"; lp.frequency.value = Math.max(2000, freq * 3);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.26, t + 0.05);
    g.gain.setValueAtTime(0.26, t + dur - 0.18);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(lp); lp.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.05);
    track(o, g); emit(true); scheduleEnd(dur);
  }

  // rising sweep across the audible range; onTick(freq) for the UI
  function playSweep(f0 = 120, f1 = 15000, dur = 7, onTick) {
    if (!supported) return; ensure(); stopAll(); ++token;
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = "sine";
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.2, t + 0.12);
    g.gain.setValueAtTime(0.2, t + dur - 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.05);
    track(o, g); emit(true); scheduleEnd(dur);
    if (onTick) {
      const start = performance.now();
      const tick = () => { const p = (performance.now() - start) / (dur * 1000); if (p >= 1 || active.length === 0) { onTick(null); return; } onTick(Math.round(f0 * Math.pow(f1 / f0, p))); requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }
  }

  // relative loudness — warm, traffic-like filtered noise (illustrative, not calibrated)
  function playLoudness(db, dur = 2.8) {
    if (!supported) return; ensure(); stopAll(); ++token;
    const src = noiseSrc(), g = ctx.createGain(), lp = ctx.createBiquadFilter(), t = ctx.currentTime;
    lp.type = "lowpass"; lp.frequency.value = 1800; lp.Q.value = 0.4;
    const gain = Math.min(0.85, 0.66 * Math.pow(10, (db - 75) / 20));
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + 0.08);
    g.gain.setValueAtTime(gain, t + dur - 0.2);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(lp); lp.connect(g); g.connect(master);
    src.start(t); src.stop(t + dur + 0.05);
    track(src, g); emit(true); scheduleEnd(dur);
  }

  // tinnitus — a soft ~4 kHz ring (two detuned tones) with a slow shimmer
  function toggleTinnitus() {
    if (!supported) return false;
    if (looping) { stopAll(); return false; }
    ensure(); stopAll(); ++token; looping = true;
    const t = ctx.currentTime, g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.10, t + 0.4);
    // slow amplitude shimmer
    const lfo = ctx.createOscillator(), lg = ctx.createGain();
    lfo.frequency.value = 0.25; lg.gain.value = 0.025; lfo.connect(lg); lg.connect(g.gain); lfo.start(t);
    [3960, 4060].forEach(f => { const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = f; o.connect(g); o.start(t); track(o, g); });
    g.connect(master); track(lfo, null); emit(true);
    return true;
  }

  // speech-masking — spoken sentence while traffic-like noise floods in
  function playMasking(dur = 7) {
    if (!supported) return; ensure(); stopAll(); ++token;
    const src = noiseSrc(), g = ctx.createGain(), lp = ctx.createBiquadFilter(), t = ctx.currentTime;
    lp.type = "lowpass"; lp.frequency.value = 1400;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.02, t + 1.2);
    g.gain.linearRampToValueAtTime(0.55, t + dur - 1.2);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    src.connect(lp); lp.connect(g); g.connect(master);
    src.start(t); src.stop(t + dur + 0.05);
    track(src, g); emit(true); scheduleEnd(dur);
    try {
      if (window.speechSynthesis) {
        const u = new SpeechSynthesisUtterance("Can you still hear what I am saying as the traffic grows louder?");
        u.rate = 0.92;
        speechSynthesis.cancel(); setTimeout(() => speechSynthesis.speak(u), 600);
      }
    } catch (e) {}
  }

  // binaural truck pass — engine rumble + tyre noise, HRTF panned L→R with Doppler
  function playTruckPass(dur = 5) {
    if (!supported) return; ensure(); stopAll(); ++token;
    const t = ctx.currentTime;
    const out = ctx.createGain();
    const panner = ctx.createPanner();
    panner.panningModel = "HRTF"; panner.distanceModel = "inverse";
    panner.refDistance = 2; panner.maxDistance = 80; panner.rolloffFactor = 1.5;
    out.connect(panner); panner.connect(master);
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(0.85, t + dur * 0.5);
    out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    // engine: sawtooth through a lowpass, with vibrato + a Doppler-ish pitch drop
    const eng = ctx.createOscillator(), engG = ctx.createGain(), engLP = ctx.createBiquadFilter();
    eng.type = "sawtooth";
    eng.frequency.setValueAtTime(112, t); eng.frequency.linearRampToValueAtTime(78, t + dur);
    engLP.type = "lowpass";
    engLP.frequency.setValueAtTime(150, t); engLP.frequency.linearRampToValueAtTime(330, t + dur * 0.5); engLP.frequency.linearRampToValueAtTime(130, t + dur);
    engG.gain.value = 0.5;
    const lfo = ctx.createOscillator(), lfoG = ctx.createGain();
    lfo.type = "sine"; lfo.frequency.value = 11; lfoG.gain.value = 7; lfo.connect(lfoG); lfoG.connect(eng.frequency);
    eng.connect(engLP); engLP.connect(engG); engG.connect(out);
    // tyre/road noise: bandpass
    const tyre = noiseSrc(), bp = ctx.createBiquadFilter(), tyreG = ctx.createGain();
    bp.type = "bandpass"; bp.frequency.value = 1100; bp.Q.value = 0.7; tyreG.gain.value = 0.35;
    tyre.connect(bp); bp.connect(tyreG); tyreG.connect(out);
    // spatial position L → R, ~2 m in front
    const x0 = -9, x1 = 9, z = -2.2;
    if (panner.positionX) {
      panner.positionX.setValueAtTime(x0, t); panner.positionX.linearRampToValueAtTime(x1, t + dur);
      panner.positionZ.setValueAtTime(z, t); panner.positionY.setValueAtTime(0, t);
    } else if (panner.setPosition) {
      panner.setPosition(x0, 0, z);
      const start = performance.now();
      const mv = () => { const p = (performance.now() - start) / (dur * 1000); if (p >= 1) return; panner.setPosition(x0 + (x1 - x0) * p, 0, z); requestAnimationFrame(mv); };
      requestAnimationFrame(mv);
    }
    eng.start(t); lfo.start(t); tyre.start(t);
    eng.stop(t + dur + 0.1); lfo.stop(t + dur + 0.1); tyre.stop(t + dur + 0.1);
    track(eng, out); track(tyre, null); track(lfo, null);
    emit(true); scheduleEnd(dur);
  }

  /* ---- LIVE MICROPHONE ANALYSER (shared, ref-counted) ---- */
  let mic = null, micRefs = 0;
  async function startMic() {
    if (!micSupported) throw new Error("Microphone not supported");
    ensure();
    if (mic) { micRefs++; return mic.analyser; }
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    // High resolution + NO internal smoothing: the sound-level meter applies
    // its own standards-based (IEC 61672) exponential Fast/Slow time-weighting.
    // 8192-pt FFT → ~5.9 Hz bins @ 48 kHz, enough for one-third-octave bands.
    analyser.fftSize = 8192; analyser.smoothingTimeConstant = 0;
    source.connect(analyser); // not connected to destination — avoids feedback
    mic = { stream, source, analyser }; micRefs = 1;
    return analyser;
  }
  function stopMic() {
    if (!mic) return;
    micRefs = Math.max(0, micRefs - 1);
    if (micRefs > 0) return;
    try { mic.stream.getTracks().forEach(t => t.stop()); } catch (e) {}
    try { mic.source.disconnect(); } catch (e) {}
    mic = null;
  }

  window.NoiseAudio = {
    supported, micSupported, onState, stopAll,
    playTone, playSweep, playLoudness, toggleTinnitus, playMasking, playTruckPass,
    startMic, stopMic
  };
})();
