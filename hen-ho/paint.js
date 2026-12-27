/* Bộ cọ của tấm thiệp: giấy ô ly, mảng màu nước, nét cọ khô, nét bút mực tím.
   Mọi thứ được vẽ trong hệ toạ độ trang 900 x 1600, rồi phóng vừa màn hình. */
(function () {
  'use strict';

  const PAGE = { w: 900, h: 1600 };
  const INK = '#43307a';      // mực tím học trò
  const PAPER = '#fbf8f1';
  const view = { W: 0, H: 0, dpr: 1, s: 1, ox: 0, oy: 0, k: 1, x0: 0, y0: 0, x1: 900, y1: 1600 };

  /* ---------- số ngẫu nhiên có hạt giống: vẽ lại vẫn ra đúng bức tranh cũ ---------- */
  let seed = 7;
  const setSeed = n => { seed = n | 0; };
  const rand = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const rnd = (a, b) => a + (b - a) * rand();
  const pick = a => a[Math.floor(rand() * a.length)];
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
  const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
  const hash = n => { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); };
  const noise = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i), hash(i + 1), u); };

  const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const rgba = (h, a) => { const c = rgb(h); return `rgba(${c[0]},${c[1]},${c[2]},${clamp(a).toFixed(3)})`; };
  const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, '0')).join(''); };

  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };

  /* ---------- hình học ---------- */
  // đường cong mềm đi qua các điểm
  function smooth(pts, closed = false, step = 6) {
    const n = pts.length, out = [];
    const at = i => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)];
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
      for (let j = 0; j < step; j++) {
        const t = j / step, t2 = t * t, t3 = t2 * t;
        out.push([0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3)));
      }
    }
    if (!closed) out.push(pts[n - 1]);
    return out;
  }
  const oval = (cx, cy, rx, ry = rx, a0 = 0, a1 = Math.PI * 2, n = 32) => { const o = []; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); o.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return o; };
  const curve = (x0, y0, x1, y1, bend = 0, n = 12) => {
    const L = Math.hypot(x1 - x0, y1 - y0) || 1, cx = (x0 + x1) / 2 - (y1 - y0) / L * bend, cy = (y0 + y1) / 2 + (x1 - x0) / L * bend, o = [];
    for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push([u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1]); }
    return o;
  };
  const trace = (c, pts, close = true) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); if (close) c.closePath(); };
  const wobble = (pts, amp, f = .35) => { const s = rnd(0, 900); return pts.map((p, i) => [p[0] + (noise(s + i * f) - .5) * 2 * amp, p[1] + (noise(s + 400 + i * f) - .5) * 2 * amp]); };

  /* ---------- hạt giấy ---------- */
  const grain = (() => {
    const c = canvas(256, 256), x = c.getContext('2d'), d = x.createImageData(256, 256);
    // lưới nhiễu lặp được ở mép, hai cỡ hạt
    const g = (n, s) => { const v = Array.from({ length: n * n }, (_, i) => hash(i + s)); return (px, py) => { const fx = px / 256 * n, fy = py / 256 * n, ix = Math.floor(fx), iy = Math.floor(fy), ux = fx - ix, uy = fy - iy, q = (a, b) => v[(a % n) + (b % n) * n]; return lerp(lerp(q(ix, iy), q(ix + 1, iy), ux), lerp(q(ix, iy + 1), q(ix + 1, iy + 1), ux), uy); }; };
    const a = g(96, 3), b = g(36, 900), e = g(9, 5000);
    for (let i = 0; i < 65536; i++) { const px = i % 256, py = i >> 8, v = a(px, py) * .5 + b(px, py) * .3 + e(px, py) * .2; d.data[i * 4 + 3] = clamp((v - .34) * 2.6) * 255; }
    x.putImageData(d, 0, 0); return c;
  })();

  function makePaper() {
    const c = canvas(view.W * view.dpr, view.H * view.dpr), x = c.getContext('2d');
    x.fillStyle = PAPER; x.fillRect(0, 0, c.width, c.height);
    x.globalAlpha = .022; x.fillStyle = x.createPattern(grain, 'repeat'); x.fillRect(0, 0, c.width, c.height); x.globalAlpha = 1;
    toWorld(x);
    // giấy ô ly: ô lớn 50, mỗi ô chia 5
    for (let i = Math.floor(view.x0 / 10); i * 10 < view.x1; i++) line(i * 10, view.y0, i * 10, view.y1, i % 5 === 0);
    for (let i = Math.floor(view.y0 / 10); i * 10 < view.y1; i++) line(view.x0, i * 10, view.x1, i * 10, i % 5 === 0);
    function line(ax, ay, bx, by, major) { x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.lineWidth = major ? 1.3 : .8; x.strokeStyle = major ? 'rgba(112,128,200,.24)' : 'rgba(112,128,200,.09)'; x.stroke(); }
    return c;
  }

  function resize(W, H) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2), s = Math.min(W / PAGE.w, H / PAGE.h);
    const ox = (W - PAGE.w * s) / 2, oy = (H - PAGE.h * s) / 2;
    Object.assign(view, { W, H, dpr, s, ox, oy, k: s * dpr, x0: -ox / s, y0: -oy / s, x1: PAGE.w + ox / s, y1: PAGE.h + oy / s });
  }
  const toWorld = c => c.setTransform(view.k, 0, 0, view.k, view.ox * view.dpr, view.oy * view.dpr);

  /* ---------- mảng màu nước ---------- */
  // Nhiều lớp mỏng lệch nhau, mép khô đậm hơn, màu đọng loang lổ và để lộ hạt giấy.
  function wash(pts, o = {}) {
    const { c = '#88aacc', c2 = null, a = .6, edge = 1, gran = .3, jit = 5, blot = 6, rev = 'lr' } = o;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const p of pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    x0 -= jit + 4; y0 -= jit + 4; x1 += jit + 4; y1 += jit + 4;
    const k = o.k || view.k, cv = canvas((x1 - x0) * k, (y1 - y0) * k), x = cv.getContext('2d');
    x.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
    let fill = c;
    if (c2) { fill = x.createLinearGradient(0, y0, 0, y1); (Array.isArray(c2) ? [c, ...c2] : [c, c2]).forEach((q, i, A) => fill.addColorStop(i / (A.length - 1), q)); }
    const dark = mix(Array.isArray(c2) ? c2[c2.length - 1] : c2 || c, '#2a2358', .35);
    for (let i = 0; i < 3; i++) { x.globalAlpha = 1 - Math.pow(1 - a, 1 / 3); x.fillStyle = fill; trace(x, wobble(pts, jit)); x.fill(); }
    x.globalCompositeOperation = 'source-atop';
    const R = Math.min(x1 - x0, y1 - y0);
    for (let i = 0; i < blot; i++) {
      const bx = rnd(x0, x1), by = rnd(y0, y1), r = rnd(.15, .5) * R, g = x.createRadialGradient(bx, by, 0, bx, by, r);
      g.addColorStop(0, rgba(dark, .16)); g.addColorStop(1, rgba(dark, 0)); x.globalAlpha = 1; x.fillStyle = g; x.fillRect(x0, y0, x1 - x0, y1 - y0);
    }
    if (edge) { trace(x, pts); for (const [w, al] of [[16, .07], [8, .1], [3, .22]]) { x.lineWidth = w; x.globalAlpha = al * edge; x.strokeStyle = dark; x.stroke(); } }
    x.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < blot; i++) {
      const bx = rnd(x0, x1), by = rnd(y0, y1), r = rnd(.12, .4) * R, g = x.createRadialGradient(bx, by, 0, bx, by, r);
      g.addColorStop(0, `rgba(0,0,0,${rnd(.12, .34)})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = 1; x.fillStyle = g; x.fillRect(x0, y0, x1 - x0, y1 - y0);
    }
    if (gran) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = gran; x.fillStyle = x.createPattern(grain, 'repeat'); x.fillRect(0, 0, cv.width, cv.height); }

    const sd = rnd(0, 900), org = o.from || [(x0 + x1) / 2, (y0 + y1) / 2];
    const far = Math.max(...[[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(p => Math.hypot(p[0] - org[0], p[1] - org[1])));
    return {
      draw(g, p) {
        if (p <= 0) return;
        g.save(); g.globalCompositeOperation = o.op || 'multiply';
        if (p < 1) {
          g.beginPath();
          if (rev === 'bloom') { const r = far * 1.25 * p; for (let i = 0; i <= 48; i++) { const an = i / 48 * Math.PI * 2, rr = r * (.8 + .4 * noise(sd + 6 * (1 + Math.cos(an)) + 13 * (1 + Math.sin(an)))); const X = org[0] + Math.cos(an) * rr, Y = org[1] + Math.sin(an) * rr; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } }
          else {
            const hor = rev === 'lr' || rev === 'rl', A = hor ? x0 : y0, B = hor ? x1 : y1, back = rev === 'rl' || rev === 'bt', am = Math.min(60, (B - A) * .2);
            const front = i => { const f = lerp(A - am, B + am, p) + (noise(sd + i * .8) - .5) * 2 * am; return back ? A + B - f : f; };
            const C = hor ? y0 : x0, D = hor ? y1 : x1, S = back ? B : A, put = (u, v) => hor ? g.lineTo(u, v) : g.lineTo(v, u);
            put(S, C); for (let i = 0; i <= 24; i++) put(front(i), lerp(C, D, i / 24)); put(S, D);
          }
          g.closePath(); g.clip();
        }
        g.drawImage(cv, x0, y0, cv.width / k, cv.height / k); g.restore();
      }
    };
  }

  /* ---------- nét cọ khô ---------- */
  function stroke(pts, w, col, o = {}) {
    const n = pts.length, prof = o.prof || 'brush', ws = [], nx = [], ny = [], sd = rnd(0, 900), a = o.a ?? .8;
    pts.forEach((p, i) => {
      const s = i / (n - 1);
      const f = prof === 'leaf' ? Math.pow(Math.sin(Math.PI * (s * .94 + .03)), .7) : prof === 'even' ? Math.min(1, s / .06 + .4) * Math.min(1, (1 - s) / .06 + .4) : prof === 'trunk' ? 1 - s * .45 : Math.min(1, s / .1 + .3) * Math.pow(1 - s * .85, .55);
      ws.push(Math.max(.6, w * f * (1 + .4 * (noise(sd + i * .9) - .5))) / 2);
      const q = pts[Math.max(0, i - 1)], r = pts[Math.min(n - 1, i + 1)], L = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1;
      nx.push(-(r[1] - q[1]) / L); ny.push((r[0] - q[0]) / L);
    });
    const hairs = w < 9 ? [] : Array.from({ length: Math.min(8, Math.round(w / 4)) }, () => ({ off: rnd(-.9, .9), lw: rnd(1, w / 7), a: rnd(.15, .45), end: rnd(.7, 1), dash: [rnd(20, 90), rnd(2, w * .4), rnd(20, 70), rnd(2, w * .3)] }));
    return {
      draw(c, p) {
        if (p <= 0) return;
        const m = Math.max(1, Math.round((n - 1) * clamp(p)));
        c.save(); c.globalCompositeOperation = o.op || 'multiply'; c.fillStyle = rgba(col, a * (hairs.length ? .75 : 1));
        c.beginPath();
        for (let i = 0; i <= m; i++) { const X = pts[i][0] + nx[i] * ws[i], Y = pts[i][1] + ny[i] * ws[i]; i ? c.lineTo(X, Y) : c.moveTo(X, Y); }
        for (let i = m; i >= 0; i--) c.lineTo(pts[i][0] - nx[i] * ws[i], pts[i][1] - ny[i] * ws[i]);
        c.fill(); c.strokeStyle = col; c.lineCap = 'round';
        for (const h of hairs) { const e = Math.min(m, Math.floor((n - 1) * h.end)); c.globalAlpha = h.a * a; c.lineWidth = h.lw; c.setLineDash(h.dash); c.beginPath(); for (let i = 0; i <= e; i++) { const X = pts[i][0] + nx[i] * ws[i] * h.off, Y = pts[i][1] + ny[i] * ws[i] * h.off; i ? c.lineTo(X, Y) : c.moveTo(X, Y); } c.stroke(); }
        c.restore();
      }
    };
  }

  /* ---------- nét bút mực ---------- */
  function ink(pts, w = 2.6, o = {}) {
    const P = wobble(pts, o.wob ?? 1.2, .5);
    return {
      draw(c, p) {
        if (p <= 0) return; const m = (P.length - 1) * clamp(p), k = Math.floor(m);
        c.save(); c.strokeStyle = rgba(o.c || INK, o.a ?? .88); c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath();
        for (let i = 0; i <= k; i++) i ? c.lineTo(P[i][0], P[i][1]) : c.moveTo(P[i][0], P[i][1]);
        if (k < P.length - 1) c.lineTo(lerp(P[k][0], P[k + 1][0], m - k), lerp(P[k][1], P[k + 1][1], m - k));
        c.stroke(); c.restore();
      }
    };
  }

  // chừa trắng: xoá màu phía sau để vật ở trước nổi lên
  const reserve = pts => ({ solid: true, draw(c) { c.save(); c.globalCompositeOperation = 'destination-out'; trace(c, pts); c.fill(); c.restore(); } });

  /* ---------- bản vẽ: danh sách nét theo thời gian ---------- */
  class Sheet {
    constructor() { this.items = []; this.t = 0; this.end = 0; }
    add(it, o, dur, gap) { it.at = this.t; it.dur = o.dur ?? dur; this.items.push(it); this.t += o.gap ?? gap ?? it.dur * .5; this.end = Math.max(this.end, it.at + it.dur); return this; }
    wash(pts, o = {}) { return this.add(wash(pts, { k: this.k, ...o }), o, .9); }
    stroke(pts, w, col, o = {}) { return this.add(stroke(pts, w, col, o), o, .3, .05); }
    ink(pts, w, o = {}) { return this.add(ink(pts, w, o), o, .4, .12); }
    paper(pts, col = PAPER) { return this.add({ draw(c) { c.save(); c.fillStyle = col; trace(c, pts); c.fill(); c.restore(); } }, {}, 0, 0); }
    reserve(pts) { return this.add(reserve(pts), {}, 0, 0); }
    wait(s) { this.t += s; return this; }
    drawAll(c) { for (const i of this.items) i.draw(c, 1); }
  }

  // vẽ sẵn một vật ra ảnh nhỏ để di chuyển được; box = [x0,y0,x1,y1]
  function sprite(box, fn, scale = 1) {
    const k = view.k * scale, cv = canvas((box[2] - box[0]) * k, (box[3] - box[1]) * k), c = cv.getContext('2d');
    c.setTransform(k, 0, 0, k, -box[0] * k, -box[1] * k);
    const sh = new Sheet(); sh.k = k; fn(sh, c); sh.drawAll(c);
    return { cv, draw(g, x, y, sc = 1, rot = 0, al = 1) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(sc, sc); g.globalAlpha *= al; g.drawImage(cv, box[0], box[1], box[2] - box[0], box[3] - box[1]); g.restore(); } };
  }

  window.Paint = { PAGE, INK, PAPER, view, setSeed, rand, rnd, pick, clamp, lerp, ease, easeOut, hash, noise, rgba, mix, canvas, smooth, oval, curve, trace, wobble, grain, makePaper, resize, toWorld, wash, stroke, ink, Sheet, sprite };
})();
