/* Nhạc kalimba tự gảy và tiếng cọ sột soạt, tạo bằng Web Audio (không dùng file nhạc nào). */
(function () {
  'use strict';
  let ac, out, brushG, brushF, next = 0, step = 0, timer, muted = false, level = 0, held = false;
  const E = 60 / 88 / 2; // nốt móc đơn, nhịp 3/4
  const MEL = [74, 0, 71, 0, 67, 69, 71, 0, 0, 74, 0, 0, 76, 0, 74, 0, 71, 0, 69, 0, 0, 0, 67, 69, 71, 0, 74, 0, 79, 0, 78, 0, 74, 0, 71, 0, 72, 71, 69, 0, 66, 0, 67, 0, 0, 0, 0, 0];
  const ROOT = [[55, 62, 67], [52, 59, 67], [48, 60, 64], [50, 57, 66], [55, 62, 71], [47, 59, 66], [50, 57, 60], [55, 62, 67]];
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);

  function pluck(m, t, v = .2, pan = 0) {
    const g = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : null;
    if (p) { p.pan.value = pan; g.connect(p); p.connect(out); } else g.connect(out);
    [[1, 1, 1.5], [2, .16, .7], [5.4, .12, .09]].forEach(([r, a, d]) => {
      const o = ac.createOscillator(), q = ac.createGain(); o.frequency.value = hz(m) * r;
      q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(a * v, t + .004); q.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(q); q.connect(g); o.start(t); o.stop(t + d + .05);
    });
  }
  function schedule() {
    if (next < ac.currentTime) next = ac.currentTime + .05;
    while (next < ac.currentTime + .35) {
      const i = step % MEL.length, bar = Math.floor(i / 6), b = i % 6;
      if (b % 2 === 0) pluck(ROOT[bar][b / 2], next, b ? .1 : .15, -.25);
      if (MEL[i]) pluck(MEL[i], next + Math.random() * .012, .19, .2);
      next += E; step++;
    }
  }
  window.Sound = {
    start() {
      if (ac) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ac = new AC(); out = ac.createGain(); out.gain.value = muted ? 0 : .9;
      const wet = ac.createConvolver(), n = ac.sampleRate * 1.8, ir = ac.createBuffer(2, n, ac.sampleRate);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
      wet.buffer = ir; const wg = ac.createGain(); wg.gain.value = .22; out.connect(ac.destination); out.connect(wet); wet.connect(wg); wg.connect(ac.destination);
      const nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = ac.createBufferSource(); src.buffer = nb; src.loop = true; brushF = ac.createBiquadFilter(); brushF.type = 'bandpass'; brushF.frequency.value = 2600; brushF.Q.value = .7; brushG = ac.createGain(); brushG.gain.value = 0;
      src.connect(brushF); brushF.connect(brushG); brushG.connect(out); src.start();
      next = ac.currentTime + .5; timer = setInterval(() => document.hidden || schedule(), 90);
    },
    // v: 0..1, cọ đang quét nhanh hay chậm
    brush(v) { if (!ac) return; level += (v - level) * .2; brushG.gain.setTargetAtTime(level * .035, ac.currentTime, .05); brushF.frequency.setTargetAtTime(1900 + level * 1800, ac.currentTime, .08); },
    chime() { if (ac) [67, 71, 74, 79, 83, 86].forEach((m, i) => pluck(m, ac.currentTime + i * .09, .2, i / 6 - .4)); },
    bell() { if (ac) [91, 91].forEach((m, i) => pluck(m, ac.currentTime + i * .16, .11, .1)); },
    pause() { held = true; if (ac) ac.suspend(); }, resume() { held = false; if (ac) ac.resume(); },
    mute(m) { muted = m; if (ac) out.gain.setTargetAtTime(m ? 0 : .9, ac.currentTime, .05); }
  };
  document.addEventListener('visibilitychange', () => { if (ac) if (document.hidden) ac.suspend(); else if (!held) ac.resume(); });
})();
