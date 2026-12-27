/* Con đường của hai đứa: trời, phong cảnh theo từng cột mốc, hàng cây, cột cây số và chiếc xe.
   Dùng chung bộ cọ (hen-ho/paint.js) và hình vẽ (hen-ho/scenes.js) với tấm thiệp. */
(function () {
  'use strict';
  const P = window.Paint, A = window.Art, { smooth, oval, curve, rnd, pick, clamp, lerp, ease, noise, hash, mix, rgba, INK, PAPER } = P;
  const RED = '#dc3b3f', GAP = 2100; // khoảng cách giữa hai cột mốc

  /* ---------- bảng màu theo nơi chốn ---------- */
  const THEMES = {
    river:   { sky: ['#b9aee0', '#f2a9b4', '#ffd08a'], land: '#b7c79a', road: '#cdb6bf', tint: '#ffffff', orb: ['#ff8a4a', .62, .3], tree: 'palm' },
    city:    { sky: ['#a3c0ec', '#d6d2f0', '#ffdcb8'], land: '#c3c8d6', road: '#b9b6cc', tint: '#ffffff', orb: ['#fff3c4', .72, .62], tree: 'leaf' },
    sea:     { sky: ['#86bfe9', '#bde0ef', '#fff1d2'], land: '#eed9a6', road: '#dcc7a4', tint: '#ffffff', orb: ['#ffe27a', .74, .66], tree: 'palm' },
    pine:    { sky: ['#9dbcd6', '#cbdce2', '#f5ecd4'], land: '#9dbb8c', road: '#c4b8b0', tint: '#ffffff', orb: ['#fff6d8', .28, .6], tree: 'pine' },
    tet:     { sky: ['#1f2560', '#413c8c', '#94609f'], land: '#7d6f9e', road: '#8a7fae', tint: '#a9a6e0', orb: ['#fff4cf', .8, .78], tree: 'lamp', night: 1 },
    love:    { sky: ['#cfa3dc', '#f7b0c2', '#ffdcc4'], land: '#e2b4bd', road: '#d3b3c2', tint: '#ffffff', orb: ['#ffc9a8', .3, .42], tree: 'leaf' },
    flower:  { sky: ['#9dccee', '#d3ebec', '#fff4cd'], land: '#a9cb84', road: '#d2c3b0', tint: '#ffffff', orb: ['#ffe58a', .7, .68], tree: 'leaf' },
    study:   { sky: ['#b3d2ee', '#e2ebe0', '#ffe9b5'], land: '#b9cc98', road: '#cdbfb4', tint: '#ffffff', orb: ['#fff0b0', .3, .68], tree: 'leaf' },
    lantern: { sky: ['#4a4596', '#a8629f', '#ffb07c'], land: '#8f86a8', road: '#9c8cb0', tint: '#cfc0ea', orb: ['#ffe3a8', .76, .7], tree: 'lamp', night: .6 }
  };
  const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
  function themeOf(title, i = 0) {
    const s = plain(title), R = [[/giao thu|\btet\b/, 'tet'], [/valen|vale|tinh nhan/, 'love'], [/8\/3|20\/10/, 'flower'], [/da lat|sapa|sa pa/, 'pine'], [/hon son|phuoc hai|bien|dao |phu quoc|vung tau|nha trang/, 'sea'], [/\bthi\b|ho so|quyet dinh|vien chuc|tot nghiep/, 'study'], [/ky nie|nam yeu/, 'lantern'], [/hen ho|du lich|chau doc|lx|long xuyen/, 'river'], [/sai gon|tiktok/, 'city'], [/gia dinh/, 'flower']];
    for (const [re, t] of R) if (re.test(s)) return t;
    return ['city', 'flower', 'love', 'river'][i % 4];
  }

  /* ---------- hình nhỏ ---------- */
  const Q = { dur: 0, gap: 0, jit: 2, blot: 4 };
  const solid = (S, pts, c, o = {}) => { S.paper(pts).wash(pts, { ...Q, c, a: .8, ...o }); if (o.line !== 0) S.ink(pts.concat([pts[0]]), o.line || 2.2, Q); };
  const box = (x, y, w, h) => [[x, y - h], [x + w, y - h], [x + w, y], [x, y]];
  function leafTree(S, x, y, h, cols) {
    S.stroke(curve(x, y, x + 6, y - h * .7, 8, 12), 20, '#7a6078', { prof: 'trunk', a: .9 });
    for (let i = 0; i < 70; i++) { const a = rnd(0, 6.283), d = Math.sqrt(rnd(0, 1)), cx = x + 6 + Math.cos(a) * d * h * .33, cy = y - h * .86 + Math.sin(a) * d * h * .26; S.stroke(curve(cx, cy, cx + rnd(-26, 26), cy + rnd(2, 28), rnd(-6, 6), 6), rnd(17, 30), pick(cols), { prof: 'leaf', a: .8, op: 'source-over' }); }
  }
  function pineTree(S, x, y, h, tone = 0) {
    const G = ['#2f6655', '#3f7a5e', '#295a58', '#578a62'].map(c => mix(c, '#a9bccb', tone));
    S.stroke(curve(x, y, x, y - h, 2, 8), h * .05, mix('#6b5470', '#a9bccb', tone), { prof: 'trunk', a: .9 });
    for (let r = 0; r < 9; r++) { const f = r / 9, yy = y - h * (.2 + f * .78), w = h * .27 * (1 - f * .86); for (let i = 0; i < 6; i++) { const d = i % 2 ? 1 : -1, l = w * rnd(.7, 1.1); S.stroke(curve(x, yy - h * .035, x + d * l, yy + h * .055, d * 6, 6), h * .062, pick(G), { prof: 'leaf', a: .85, op: 'source-over' }); } }
  }
  function lamp(S) {
    S.stroke(curve(0, 0, 0, -300, 1, 8), 9, '#4b3f70', { prof: 'even', a: .95 }).ink(curve(0, -292, 62, -300, -24, 10), 5, Q);
    const b = smooth([[40, -292], [84, -292], [94, -262], [84, -232], [40, -232], [30, -262]], true, 5); solid(S, b, '#ff7a45', { a: .95 }); for (const x of [50, 62, 74]) S.ink(curve(x, -290, x, -234, (x - 62) * .5, 6), 1.6, { ...Q, a: .5 }); S.ink([[62, -232], [62, -208]], 3, { ...Q, c: '#ffcf5a' });
  }
  const ridge = (x0, x1, y, amp, sd) => A.edge(x0, x1, y, amp, sd, 18);
  const hill = (S, y, amp, sd, c, c2, a = .7) => { const r = ridge(-900, 900, y, amp, sd); S.wash(r.concat([[900, 20], [-900, 20]]), { ...Q, c, c2, a, jit: 5, blot: 12 }); return r; };

  /* ---------- phong cảnh xa, mỗi nơi một bức ---------- */
  const FAR = {
    river(S) {
      S.wash(smooth([[-420, 8], [-300, -60], [-180, -170], [-70, -205], [50, -160], [180, -60], [330, 8]], false, 7), { ...Q, c: '#7f78b8', c2: '#a58cc0', a: .8, jit: 3 });
      S.wash([[-900, -8], [900, -8], [900, 20], [-900, 20]], { ...Q, c: '#8fa9d2', a: .8 });
      for (const [x, r] of [[250, '#4c8fae'], [372, '#c4604f'], [506, '#58998a'], [-640, '#c4604f'], [-520, '#4c8fae']]) A.floatHouse(S, x, 14, 104, r);
      A.sugarPalm(S, -780, 14, 250, 58, .3); A.sugarPalm(S, 700, 14, 290, 64, .25);
    },
    city(S) {
      hill(S, -90, 60, 3, '#b9bfe2', '#d8cfe6', .5);
      const C = ['#a9b4dc', '#c9b8dc', '#e6bfc0', '#9fc3d6', '#d8cbb8'];
      for (let i = 0; i < 24; i++) { const x = -880 + i * 73 + rnd(-10, 10), w = rnd(58, 98), h = rnd(90, 270) * (1 - Math.abs(x) / 1900); solid(S, box(x, 16, w, h), pick(C), { line: 1.8 }); for (let r = 0; r < h / 28 - 1; r++) for (let k = 0; k < 3; k++) if (rnd(0, 1) > .3) S.wash(box(x + 10 + k * w * .28, 6 - r * 26 - 10, w * .15, 12), { ...Q, c: rnd(0, 1) > .6 ? '#ffc85a' : '#6d78b0', a: .7, jit: .6, blot: 0, edge: .3, gran: .1 }); }
      const T = [[-34, 16], [-34, -250], [-24, -250], [-24, -350], [-13, -350], [-13, -420], [-3, -510], [3, -510], [13, -420], [13, -350], [24, -350], [24, -250], [34, -250], [34, 16]]; solid(S, T, '#9db7e2', { line: 2.4 }); for (let y = -30; y > -400; y -= 24) S.ink([[y < -340 ? -11 : y < -245 ? -22 : -32, y], [y < -340 ? 11 : y < -245 ? 22 : 32, y]], 1.6, { ...Q, a: .5 });
    },
    sea(S) {
      S.wash([[-900, -74], [900, -74], [900, 20], [-900, 20]], { ...Q, c: '#5fa9d0', c2: '#9fd6d6', a: .85, blot: 14 });
      const isl = smooth([[60, -66], [130, -150], [230, -238], [320, -214], [400, -270], [500, -190], [610, -120], [700, -66]], false, 7); S.paper(isl).wash(isl, { ...Q, c: '#5f9a78', c2: '#8fbf8a', a: .85, blot: 12 }).ink(isl, 2.2, Q);
      for (let i = 0; i < 26; i++) { const x = rnd(110, 660); A.sugarPalm; S.stroke(curve(x, -72, x + rnd(-8, 8), -72 - rnd(24, 60), 4, 5), rnd(10, 18), pick(['#3f7f5e', '#79a85e']), { prof: 'leaf', a: .7 }); }
      S.wash(smooth([[-640, -70], [-560, -112], [-470, -96], [-400, -70]], false, 6), { ...Q, c: '#8fb0cc', a: .7 });
      const hull = smooth([[-300, -46], [-286, -18], [-150, -18], [-128, -50]], false, 4); S.paper([[-214, -52], [-214, -196], [-122, -64]]); S.wash([[-214, -56], [-214, -196], [-122, -64]], { ...Q, c: '#ffd9a0', a: .5 }).ink([[-214, -50], [-214, -200], [-120, -62], [-214, -58]], 2.2, Q); solid(S, hull, RED);
      for (let i = 0; i < 26; i++) { const x = rnd(-880, 880), y = rnd(-62, 10); S.ink(curve(x, y, x + rnd(20, 60), y, 3, 5), 2, { ...Q, c: '#ffffff', a: .75 }); }
    },
    pine(S) {
      hill(S, -330, 130, 6, '#b4cadb', '#d5e0e4', .6); hill(S, -210, 110, 2, '#8fb0a8', '#c6d6cc', .65);
      for (let i = 0; i < 22; i++) pineTree(S, -860 + i * 82 + rnd(-20, 20), rnd(-120, -90), rnd(90, 150), .45);
      hill(S, -96, 60, 9, '#7ea57c', '#a6c08e', .8);
      for (const [x, h] of [[-700, 260], [-610, 330], [-480, 240], [420, 300], [520, 370], [640, 280], [760, 330]]) pineTree(S, x, 14, h);
      solid(S, box(-150, 14, 210, 96), '#f6e6c4'); solid(S, [[-172, -78], [-118, -166], [28, -166], [82, -78]], '#cf5a4a'); solid(S, box(-18, -112, 26, 76), '#c98a72', { line: 2 }); solid(S, box(-74, 14, 40, 62), '#8a5a4c', { line: 2 }); for (const x of [-126, 4]) solid(S, box(x, -14, 34, 34), '#ffd070', { line: 2 });
    },
    tet(S) {
      hill(S, -110, 70, 4, '#4f4a94', '#7b62a8', .8);
      const R = ['#c4604f', '#8a5aa0', '#4c7fae', '#b5506a']; for (let i = 0; i < 11; i++) { const x = -860 + i * 158, w = rnd(112, 140), h = rnd(70, 108); if (Math.abs(x + 60) < 130) continue; solid(S, box(x, 14, w, h), '#c9a9b8', { line: 2 }); solid(S, [[x - 14, 14 - h], [x + 16, -44 - h], [x + w - 16, -44 - h], [x + w + 14, 14 - h]], pick(R), { line: 2 }); solid(S, box(x + w * .38, 14, w * .24, h * .62), '#ffc24a', { a: 1, line: 1.8 }); }
      // cây mai vàng
      S.stroke(curve(0, 16, -14, -190, 20, 14), 30, '#5d4260', { prof: 'trunk', a: .95, op: 'source-over' }); for (const [x, y, b] of [[-150, -250, 26], [130, -270, -26], [-60, -330, 14], [70, -350, -12], [-190, -170, 20], [180, -180, -20]]) S.stroke(curve(-8, -120, x, y, b, 12), 13, '#5d4260', { a: .95, op: 'source-over' });
      for (let i = 0; i < 90; i++) { const a = rnd(0, 6.283), d = Math.sqrt(rnd(0, 1)), x = Math.cos(a) * d * 210, y = -250 + Math.sin(a) * d * 125, r = rnd(7, 12); for (let k = 0; k < 5; k++) S.stroke(curve(x, y, x + Math.cos(k * 1.257) * r, y + Math.sin(k * 1.257) * r, 0, 4), r * .9, pick(['#ffd23f', '#ffe27a', '#ffc02e']), { prof: 'leaf', a: 1, op: 'source-over' }); }
    },
    love(S) {
      hill(S, -170, 110, 5, '#e7b0cd', '#f7cfd0', .6); hill(S, -70, 60, 8, '#e59aae', '#f3c2bd', .75);
      S.stroke(curve(0, 16, 0, -210, 16, 14), 38, '#7a5068', { prof: 'trunk', a: .95, op: 'source-over' }); // cây hình trái tim
      const H = A.heart(0, -310, 190); let n = 0; while (n < 210) { const x = rnd(-200, 200), y = rnd(-480, -110); let inside = false; for (let i = 0, j = H.length - 1; i < H.length; j = i++) if ((H[i][1] > y) !== (H[j][1] > y) && x < (H[j][0] - H[i][0]) * (y - H[i][1]) / (H[j][1] - H[i][1]) + H[i][0]) inside = !inside; if (!inside) continue; n++; S.stroke(curve(x, y, x + rnd(-24, 24), y + rnd(4, 26), rnd(-5, 5), 5), rnd(18, 28), pick(['#e2486a', '#f27a92', '#d8385a', '#ff9fae']), { prof: 'leaf', a: .85, op: 'source-over' }); }
      for (const [x, y, r] of [[-430, -230, 36], [-520, -160, 26], [390, -260, 32], [480, -180, 40], [600, -270, 26]]) { const h = A.heart(x, y, r); solid(S, h, pick(['#e2486a', '#ff8f9f', '#ffb14a'])); S.ink(curve(x, y + r, x + 8, 10, 18, 12), 1.8, { ...Q, a: .6 }); }
    },
    flower(S) {
      hill(S, -210, 110, 2, '#a5cbb0', '#cfe0c0', .6); hill(S, -96, 60, 7, '#86b56a', '#b2cf82', .8);
      for (let i = 0; i < 120; i++) { const x = rnd(-880, 880), y = rnd(-60, 12), s = lerp(.5, 1.25, (y + 60) / 72), c = pick(['#ff6f86', '#ffc93f', '#ffffff', '#b98be0', '#ff9a4a']); S.ink(curve(x, y, x + rnd(-4, 4), y - 34 * s, 3, 5), 2.4 * s, { ...Q, c: '#3f7f4e' }); for (let k = 0; k < 6; k++) { const a = k * 1.047; S.stroke(curve(x, y - 36 * s, x + Math.cos(a) * 12 * s, y - 36 * s + Math.sin(a) * 11 * s, 0, 4), 9 * s, c, { prof: 'leaf', a: 1, op: 'source-over' }); } S.wash(oval(x, y - 36 * s, 4 * s), { ...Q, c: '#e08a2a', a: 1, jit: .4, blot: 0, op: 'source-over' }); }
    },
    study(S) {
      hill(S, -110, 70, 3, '#a9c6a4', '#cfdcb8', .6);
      solid(S, box(-330, 14, 660, 190), '#ffd879', { blot: 10 }); solid(S, box(-90, 14, 180, 236), '#ffe09a');
      solid(S, [[-356, -174], [-320, -226], [320, -226], [356, -174]], '#cf5f4a'); solid(S, [[-112, -220], [0, -300], [112, -220]], '#cf5f4a'); S.wash(oval(0, -248, 15), { ...Q, c: '#fff6df', a: .9, op: 'source-over' });
      for (const x of [-296, -232, -168, 124, 188, 252]) for (const y of [-14, -106]) { const w = box(x, y, 40, 40).slice(2).concat(oval(x + 20, y - 40, 20, 18, Math.PI, 2 * Math.PI, 10)); solid(S, w, '#5f8fb0', { line: 2 }); }
      solid(S, [[-34, 14], [-34, -92], ...oval(0, -92, 34, 30, Math.PI, 2 * Math.PI, 12), [34, 14]], '#8a5a4c'); for (const x of [-74, -50, 50, 74]) solid(S, box(x - 6, 14, 12, 200), '#fff3cf', { line: 1.8 });
      for (const [x, h] of [[-560, 330], [540, 350], [-760, 280], [780, 290]]) leafTree(S, x, 16, h, ['#e2483f', '#f0683f', '#5f9a55', '#d83a4a']); // phượng
    },
    lantern(S) {
      hill(S, -170, 110, 7, '#6a5aa6', '#a274ac', .75); S.wash([[-900, -24], [900, -24], [900, 20], [-900, 20]], { ...Q, c: '#7d74b8', c2: '#c98fa8', a: .85 });
      for (let i = 0; i < 9; i++) { const x = -860 + i * 200; solid(S, box(x, -14, 128, 84), '#ffd48a', { line: 2 }); solid(S, [[x - 16, -92], [x + 14, -142], [x + 114, -142], [x + 144, -92]], '#8a4a6a', { line: 2 }); for (const q of [18, 74]) solid(S, box(x + q, -26, 34, 40), '#ffb13a', { a: 1, line: 1.6 }); }
      for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const x0 = -900 + i * 300, y0 = -330 + r * 80 - (i % 2) * 20, w = curve(x0, y0, x0 + 300, y0, 56, 14); S.ink(w, 2, Q); for (const k of [3, 7, 11]) { const [x, y] = w[k], c = pick(['#ff5f4a', '#ffb13a', '#ff86a0', '#7fd0b4', '#ffd95a']), b = smooth([[x - 15, y + 6], [x + 15, y + 6], [x + 23, y + 26], [x + 13, y + 46], [x - 13, y + 46], [x - 23, y + 26]], true, 4); solid(S, b, c, { a: 1, line: 1.8 }); S.ink([[x, y + 46], [x, y + 62]], 2.4, { ...Q, c: '#ffd95a' }); } }
    }
  };

  /* ---------- kho hình vẽ sẵn: vẽ khi cần, dùng lại nhiều lần ---------- */
  let cache = {}, cacheKey = '';
  function setScale(u, dpr) { const k = Math.round(u * dpr * 50) / 50; Object.assign(P.view, { k, dpr }); if (cacheKey !== String(k)) { cache = {}; cacheKey = String(k); } }
  function get(name, make) { return cache[name] || (cache[name] = make()); }
  const seeds = { river: 21, city: 5, sea: 8, pine: 13, tet: 34, love: 55, flower: 89, study: 14, lantern: 23 };
  const far = th => get('far-' + th, () => { // cảnh xa chỉ cần nét vừa phải, đỡ tốn bộ nhớ trên điện thoại
    const k = P.view.k; P.view.k = Math.min(k, 1.35); P.setSeed(seeds[th]); const s = P.sprite([-900, -540, 900, 24], S => FAR[th](S)); P.view.k = k; return s; });
  const TREE = { palm: (S, v) => A.sugarPalm(S, 0, 10, 330 + v * 34, 88), pine: (S, v) => pineTree(S, 0, 10, 380 + v * 40), lamp: S => lamp(S), leaf: (S, v) => leafTree(S, 0, 10, 330 + v * 40, v % 2 ? ['#7fae63', '#a7c66e', '#5f9a6a'] : ['#8dbb70', '#c3cf78', '#6aa06a']) };
  const near = (kind, v) => get('near-' + kind + v, () => { P.setSeed(100 + v * 7 + kind.length); return P.sprite([-190, -470, 190, 20], S => TREE[kind](S, v)); });
  const bike = her => get('bike-' + her, () => window.People.makeRider(her, 1.12));
  const stoneArt = () => get('stone', () => { P.setSeed(3); return P.sprite([-82, -206, 82, 14], S => {
    const b = [[-58, 4], [-58, -132], ...oval(0, -132, 58, 56, Math.PI, 2 * Math.PI, 18), [58, -132], [58, 4]], cap = [[-58, -118], [-58, -132], ...oval(0, -132, 58, 56, Math.PI, 2 * Math.PI, 18), [58, -132], [58, -118]];
    S.wash(oval(10, 4, 78, 9), { ...Q, c: '#43307a', a: .4, edge: 0 }); S.paper(b, '#fffdf8').wash(b, { ...Q, c: '#d9dcea', a: .5, blot: 6 }); S.wash(cap, { ...Q, c: RED, a: .95, jit: 1 }); S.ink(b.concat([b[0]]), 3, Q).ink([[-58, -118], [58, -118]], 2.4, Q);
    for (let i = 0; i < 9; i++) { const x = rnd(-70, 70); S.stroke(curve(x, 8, x + rnd(-10, 10), -rnd(14, 30), 4, 5), 6, pick(['#5f9a55', '#7fae63']), { prof: 'leaf', a: .9, op: 'source-over' }); }
  }); });
  const FONT = '"Be Vietnam Pro", system-ui, sans-serif';
  function stone(c, x, y, sc, top, num) {
    stoneArt().draw(c, x, y, sc); c.save(); c.translate(x, y); c.scale(sc, sc); c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = `700 25px ${FONT}`; c.fillText(top, 0, -134);
    c.fillStyle = '#2f2452'; const s = String(num); c.font = `800 ${s.length > 3 ? 42 : 52}px ${FONT}`; c.fillText(s, 0, -52); c.restore();
  }
  const blots = () => get('blots', () => { const cv = P.canvas(1400, 700), x = cv.getContext('2d'); P.setSeed(77); for (let i = 0; i < 60; i++) { const X = rnd(0, 1400), Y = rnd(0, 700), r = rnd(60, 260); for (const o of [-1400, 0, 1400]) { const g = x.createRadialGradient(X + o, Y, r * .2, X + o, Y, r); g.addColorStop(0, i % 3 ? 'rgba(255,255,255,.16)' : 'rgba(80,60,140,.045)'); g.addColorStop(.92, i % 3 ? 'rgba(255,255,255,.05)' : 'rgba(80,60,140,.05)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(X + o - r, Y - r, r * 2, r * 2); } } return cv; });
  const burst = i => get('burst' + i, () => { P.setSeed(90 + i); const col = ['#ffd45e', '#ff8f98', '#9fe0c4', '#ffb35a', '#ffa7d0', '#a9d0ff'][i]; return P.sprite([-130, -130, 130, 130], S => { for (let j = 0; j < 28; j++) { const a = j / 28 * 6.283 + rnd(-.08, .08), r = rnd(70, 118); S.stroke(curve(Math.cos(a) * 24, Math.sin(a) * 24, Math.cos(a) * r, Math.sin(a) * r + 8, 4, 6), rnd(5, 9), col, { a: .95, op: 'source-over' }); } }); });

  function fireworks(c, W, H, u, t, al) {
    for (let i = 0; i < 6; i++) { const per = 3.8, q = t + i * 1.31, f = (q % per) / 2.1; if (f > 1) continue; const cyc = Math.floor(q / per), x = lerp(.08, .92, hash(i * 3.7 + cyc * 1.9)) * W, y = lerp(.1, .42, hash(i + cyc * 5.1)) * H; c.save(); c.globalAlpha = al * clamp((1 - f) * 1.8); burst(i).draw(c, x, y + f * f * 26 * u, u * (.3 + P.easeOut(f * 2.2) * .95)); c.restore(); }
  }

  /* ---------- vẽ một khung đường đi ----------
     o: W, H (px CSS), y (mép trên mặt đường), u (tỉ lệ), d (quãng đường), t (giây), list (cảnh theo cột mốc), duo, bikeX, stones */
  function draw(c, o) {
    const { W, H, y, u, d, t, list } = o, f = clamp(d / GAP, 0, list.length - 1), i0 = Math.floor(f), i1 = Math.min(list.length - 1, i0 + 1), m = ease((f - i0 - .25) / .5);
    const a = THEMES[list[i0]], b = THEMES[list[i1]], M = k => mix(a[k], b[k], m), night = lerp(a.night || 0, b.night || 0, m), bx = o.bikeX * W, X = wx => bx + (wx - d) * u;
    // trời
    const g = c.createLinearGradient(0, 0, 0, y); a.sky.forEach((q, i) => g.addColorStop([0, .55, 1][i], mix(q, b.sky[i], m))); c.fillStyle = g; c.fillRect(0, 0, W, y + 4);
    const bl = blots(), bw = Math.max(W, y * 2), off = (d * .02 + t * 3) % bw; c.drawImage(bl, -off, 0, bw, y); c.drawImage(bl, bw - off, 0, bw, y);
    if (night > .3) { c.fillStyle = '#fff'; for (let i = 0; i < 60; i++) { c.globalAlpha = (night - .3) * (.35 + .65 * Math.pow(Math.sin(t * (.5 + hash(i)) + i * 2), 2)); c.beginPath(); c.arc(hash(i * 3.3) * W, hash(i * 7.1) * y * .72, .7 + hash(i + 4) * 1.3, 0, 7); c.fill(); } c.globalAlpha = 1; }
    for (const [T, al] of [[a, 1 - m], [b, m]]) if (al > 0) { const [col, ox, oy] = T.orb, x = (o.orb ? o.orb[0] : ox) * W, Y = o.orb ? o.orb[1] : y * (1 - oy), r = (o.orb ? o.orb[2] : 44) * u; c.globalAlpha = al * .3; c.fillStyle = col; c.beginPath(); c.arc(x, Y, r * 1.7, 0, 7); c.fill(); c.globalAlpha = al * .92; c.beginPath(); c.arc(x, Y, r, 0, 7); c.fill(); } c.globalAlpha = 1;
    if (o.sky) o.sky(c, m, i0, i1);
    // phong cảnh xa
    for (const [i, al] of i0 === i1 ? [[i0, 1]] : [[i0, 1 - m], [i1, m]]) if (al > .01) far(list[i]).draw(c, W * (o.farX || .5) + (i * GAP - d) * .32 * u, y, u * Math.max(1, W / u / 1500), 0, al);
    if (night > .8) fireworks(c, W, y, u, t, (night - .8) * 5);
    // lề đường, cây gần
    c.fillStyle = M('land'); c.fillRect(0, y, W, 30 * u); c.fillStyle = P.rgba(INK, .5); c.fillRect(0, y - 1, W, 1.6);
    const step = 470, s0 = Math.floor((d - bx / u) / step) - 1, s1 = Math.ceil((d + (W - bx) / u) / step) + 1;
    for (let s = s0; s <= s1; s++) { const wx = s * step + hash(s + 9) * 150, fi = clamp(Math.round(wx / GAP), 0, list.length - 1), near0 = Math.abs(wx - Math.round(wx / GAP) * GAP); if (o.stones && near0 < 300 && wx > -400) continue; const kind = THEMES[list[fi]].tree, sp = near(kind, Math.floor(hash(s) * 2)); sp.draw(c, X(wx), y + 22 * u, u, Math.sin(t * .9 + s) * (kind === 'lamp' ? 0 : .008)); }
    // mặt đường
    c.fillStyle = M('road'); c.fillRect(0, y + 28 * u, W, H - y); c.fillStyle = P.rgba(INK, .45); c.fillRect(0, y + 28 * u, W, 1.6);
    c.save(); c.globalAlpha = .06; c.fillStyle = grainPat(c); c.translate(-(d * u) % 256, 0); c.fillRect(0, y, W + 256, H - y); c.restore();
    c.strokeStyle = '#fffaf0'; c.lineWidth = 7 * u; c.lineCap = 'round'; c.globalAlpha = .85; const dl = 150 * u; for (let x = -((d * u) % dl) - dl; x < W + dl; x += dl) { c.beginPath(); c.moveTo(x, y + 126 * u); c.lineTo(x + 70 * u, y + 126 * u); c.stroke(); } c.globalAlpha = 1;
    // cột cây số
    if (o.stones) o.stones.forEach((s, i) => { const x = X(i * GAP + 300); if (x > -120 * u && x < W + 120 * u) stone(c, x, y + 46 * u, u * 1.02, 'NGÀY', s); });
    // tối trời thì phủ một lớp màu đêm, rồi mới bật đèn
    if (night > 0) { c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = M('tint'); c.fillRect(0, y - 2, W, H - y + 2); c.restore(); }
    const by = y + 104 * u, go = o.speed || 0, jig = Math.sin(t * 21) * go * 1.6 * u, x = bx + (o.dx || 0) * u;
    c.save(); c.globalAlpha = .3; c.fillStyle = INK; c.beginPath(); c.ellipse(x, by + 2 * u, 146 * u, 9 * u, 0, 0, 7); c.fill(); c.restore();
    if (night > .2) { const lx = x + 104 * u, ly = by - 172 * u, L = c.createLinearGradient(lx, 0, lx + 430 * u, 0); L.addColorStop(0, `rgba(255,232,150,${.55 * night})`); L.addColorStop(1, 'rgba(255,232,150,0)'); c.fillStyle = L; c.beginPath(); c.moveTo(lx, ly - 6 * u); c.lineTo(lx + 430 * u, ly + 60 * u); c.lineTo(lx + 430 * u, by + 26 * u); c.lineTo(lx, ly + 8 * u); c.fill(); }
    bike(!!o.duo)[Math.floor(t * 6) % 2].draw(c, x, by + jig, u, -(o.lean || 0)); A.spokes(c, x, by + jig, u, d / 36);
    if (go > .05) { c.save(); c.strokeStyle = '#8f7fb4'; c.lineWidth = 3.6 * u; c.lineCap = 'round'; for (let i = 0; i < 3; i++) { const q = (t * 1.2 + i / 3) % 1; c.globalAlpha = .5 * (1 - q) * go; c.beginPath(); c.arc(x - (158 + q * 60) * u, by - (22 + q * 28) * u, (5 + q * 12) * u, 0, 4.6); c.stroke(); } c.restore(); }
    if (o.hearts) for (let i = 0; i < 6; i++) { const q = (t * .32 + i / 6) % 1, r = (8 + hash(i) * 8) * u; c.save(); c.globalAlpha = o.hearts * Math.sin(Math.PI * q) * .95; c.fillStyle = RED; P.trace(c, A.heart(x - (70 + q * 150) * u, by - (250 + q * 130) * u + Math.sin(q * 7 + i) * 14 * u, r)); c.fill(); c.restore(); }
    // hạt giấy phủ lên tất cả cho ra chất màu nước
    c.save(); c.globalAlpha = .05; c.fillStyle = grainPat(c); c.fillRect(0, 0, W, H); c.restore();
    return night;
  }
  let pat = null, patC = null; const grainPat = c => { if (patC !== c) { pat = c.createPattern(P.grain, 'repeat'); patC = c; } return pat; };

  // mép giấy xé ở dưới bức tranh
  function paperEdge(c, W, H, y, sd = 0) { c.fillStyle = PAPER; c.beginPath(); c.moveTo(0, H + 2); for (let x = 0; x <= W + 14; x += 14) c.lineTo(x, y + (noise(x * .012 + sd) - .5) * 26 + (noise(x * .09 + sd) - .5) * 5); c.lineTo(W + 14, H + 2); c.fill(); }
  const unit = (W, H) => clamp(Math.min(W / 610, H / 800), .42, 1.7);
  function postcard(th, w, h) { // tranh nhỏ cho cột mốc chưa có ảnh
    const cv = P.canvas(w, h), c = cv.getContext('2d'), keep = { ...P.view }, kc = cache, kk = cacheKey; cache = {}; Object.assign(P.view, { k: h / 520, dpr: 1 }); patC = null;
    draw(c, { W: w, H: h, y: h * .78, u: h / 760, d: 0, t: 2.2, list: [th], duo: true, bikeX: .4, hearts: 0 }); cache = kc; cacheKey = kk; Object.assign(P.view, keep); patC = null; return cv.toDataURL('image/jpeg', .85);
  }
  window.World = { FAR, TREE, seeds, GAP, THEMES, themeOf, setScale, unit, draw, stone, fireworks, paperEdge, postcard, warm(th) { far(th); near(THEMES[th].tree, 0); near(THEMES[th].tree, 1); }, warmBase() { bike(true); bike(false); stoneArt(); blots(); } };
})();
