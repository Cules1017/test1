/* Hai nhân vật của trang (vẽ theo ảnh Đà Lạt 06/2026) và cây kéo cắt giấy.
   Mỗi hình vẽ một lần, tô được hai kiểu: màu nước (Paint.sprite) hoặc giấy cắt viền trắng (Cut.sprite). */
(function () {
  'use strict';
  const P = window.Paint, { smooth, oval, curve, rnd, pick, clamp, lerp, mix, rgba, trace, PAPER } = P;
  const Q = { dur: 0, gap: 0, jit: 1.2, blot: 3, gran: .2 };
  // tủ đồ và nước da của hai đứa: đổi màu ở đây là cả trang đổi theo
  const LOOK = {
    him: { skin: '#f0c19c', hair: '#25202e', fade: '#6b6270', jacket: '#2c2b38', collar: '#4a4654', tee: '#f1ebe2', jeans: '#f3f2f2', shoe: '#fbfaf7', helmet: '#e9ebf0', glass: '#1d1a22' },
    her: { skin: '#f7d2b5', hair: '#3b2830', hair2: '#6a4540', jacket: '#f4b3c8', button: '#4b3340', dress: '#fbf8f4', shoe: '#ead9bd', bag: '#2b2731', helmet: '#f7c3cf', lip: '#dc5a5c' }
  };

  /* ---------- cây kéo: cùng "ngôn ngữ" với tờ vẽ màu nước, nhưng ra mảng phẳng có viền ---------- */
  const BROWN = '#4a2f38';
  class CutSheet {
    constructor(c, k) { this.c = c; this.k = k; }
    paper(p, col = '#fffaf0') { const c = this.c; c.fillStyle = col; trace(c, p); c.fill(); return this; }
    wash(p, o = {}) {
      const c = this.c, a = o.a ?? .8, faint = o.edge === 0 && a < .6, base = mix(o.c, '#fff6e6', faint ? 0 : clamp((.85 - a) * .7, 0, .5));
      c.save(); c.globalAlpha *= faint ? a : 1; trace(c, p); c.fillStyle = base; c.fill();
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const m = Math.min(x1 - x0, y1 - y0);
      if (!faint && m > 12 && o.shade !== 0) { const d = clamp(m * .1, 2, 14); c.clip(); c.fillStyle = mix(base, '#5a3350', .17); c.fillRect(x0, y0, x1 - x0, y1 - y0); c.translate(-d, -d * .75); trace(c, p); c.fillStyle = base; c.fill(); }
      c.restore(); return this;
    }
    stroke(p, w, col, o = {}) { // nét cọ thành mảnh giấy: lá thì phình giữa, thân thì thuôn dần
      const c = this.c, n = p.length, A = [], B = [], f = o.prof === 'leaf' ? t => Math.pow(Math.sin(Math.PI * clamp(t * .92 + .06)), .6) : o.prof === 'trunk' ? t => 1 - .45 * t : o.prof === 'even' ? () => 1 : t => Math.min(1, t * 8, (1 - t) * 3 + .15);
      for (let i = 0; i < n; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, h = w * .5 * f(i / (n - 1)); A.push([p[i][0] - (b[1] - a[1]) / l * h, p[i][1] + (b[0] - a[0]) / l * h]); B.unshift([p[i][0] + (b[1] - a[1]) / l * h, p[i][1] - (b[0] - a[0]) / l * h]); }
      c.save(); c.globalAlpha *= (o.a ?? 1) < .5 ? o.a : 1; c.fillStyle = col; trace(c, A.concat(B)); c.fill(); if (w > 24) { c.strokeStyle = rgba(BROWN, .8); c.lineWidth = 2.2; c.lineJoin = 'round'; c.stroke(); } c.restore(); return this;
    }
    ink(p, w = 2.6, o = {}) { const c = this.c; c.save(); c.strokeStyle = o.c && o.c !== P.INK ? o.c : BROWN; c.globalAlpha *= o.a ?? 1; c.lineWidth = w * 1.15; c.lineCap = c.lineJoin = 'round'; trace(c, p, false); c.stroke(); c.restore(); return this; }
    reserve() { return this; } wait() { return this; }
  }
  function cutSprite(box, fn, k, border = 7) {
    const W = (box[2] - box[0]) * k, H = (box[3] - box[1]) * k, art = P.canvas(W, H), a = art.getContext('2d');
    a.setTransform(k, 0, 0, k, -box[0] * k, -box[1] * k); fn(new CutSheet(a, k), a);
    a.setTransform(1, 0, 0, 1, 0, 0); a.globalCompositeOperation = 'source-atop'; a.globalAlpha = .05; a.fillStyle = a.createPattern(P.grain, 'repeat'); a.fillRect(0, 0, W, H);
    if (!border) return art;
    const ring = (col, r, dy) => { const c = P.canvas(W, H), x = c.getContext('2d'); for (let i = 0; i < 20; i++) { const g = i / 20 * 6.2832; x.drawImage(art, Math.cos(g) * r * k, Math.sin(g) * r * k + dy * k); } x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, W, H); return c; };
    const cv = P.canvas(W, H), c = cv.getContext('2d'); c.drawImage(ring('#b3a49c', border, 2.4), 0, 0); c.drawImage(ring('#fffaf0', border, 0), 0, 0); c.drawImage(art, 0, 0); return cv;
  }
  function shadowOf(cv) { const c = P.canvas(cv.width / 3, cv.height / 3), x = c.getContext('2d'); x.drawImage(cv, 0, 0, c.width, c.height); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#2b1420'; x.fillRect(0, 0, c.width, c.height); return c; }

  /* ---------- đồ nghề vẽ người ---------- */
  const at = (x, y, s = 1, r = 0, fx = 1) => { const c = Math.cos(r) * s, n = Math.sin(r) * s; return p => p.map(([a, b]) => [x + a * fx * c - b * n, y + a * fx * n + b * c]); };
  function kit(S, M, s) {
    return {
      part(pts, col, o = {}) { const b = smooth(M(pts), true, 6); S.paper(b, '#fffdf9').wash(b, { ...Q, c: col, a: .92, ...o }); if (o.lw !== 0) S.ink(b.concat([b[0]]), (o.lw || 2.6) * Math.max(.75, s), Q); return this; },
      flat(pts, col, o = {}) { S.wash(M(pts), { ...Q, c: col, a: 1, jit: .3, blot: 0, edge: .2, gran: .05, op: 'source-over', shade: 0, ...o }); return this; },
      line(pts, w = 2.4, o = {}) { S.ink(smooth(M(pts), false, 4), w * s, { ...Q, wob: .3, ...o }); return this; },
      hair(pts, w, col) { const m = M(pts.slice(0, 2)); S.stroke(curve(m[0][0], m[0][1], m[1][0], m[1][1], (pts[2] || 0) * s, 8), w * s, col, { ...Q, a: .95, op: 'source-over' }); return this; }
    };
  }

  /* bạn nam: mặt vuông vức, tóc cạo hai bên, mái vuốt lên, kính gọng đen, cười tươi */
  function headHim(S, x, y, s, { r = 0, fx = 1, helmet = false } = {}) {
    const C = LOOK.him, k = kit(S, at(x, y, s, r, fx), s);
    k.part(oval(-41, 6, 9, 13), C.skin, { lw: 2.2 }).part(oval(41, 6, 9, 13), C.skin, { lw: 2.2 });
    k.part([[-40, -24], [-43, 10], [-39, 34], [-20, 50], [0, 53], [20, 50], [39, 34], [43, 10], [40, -24], [22, -48], [-22, -48]], C.skin);
    k.flat(smooth([[-42, -32], [-42, -2], [-36, -8], [-35, -32]], true, 3), C.fade, { a: .8 }).flat(smooth([[42, -32], [42, -2], [36, -8], [35, -32]], true, 3), C.fade, { a: .8 });
    if (helmet) {
      k.part([[-40, -24], [-30, -36], [-10, -31], [8, -37], [30, -31], [40, -24], [34, -46], [-34, -46]], C.hair, { lw: 1.6 });
      k.part([[-49, -28], [-49, -52], [-34, -78], [0, -90], [34, -78], [49, -52], [49, -28], [20, -36], [-20, -36]], C.helmet); k.line([[-47, -30], [-20, -38], [20, -38], [47, -30]], 6, { c: '#2b2833' }).line([[-14, -84], [-20, -60], [-20, -42]], 2, { a: .4 }).line([[14, -84], [20, -60], [20, -42]], 2, { a: .4 });
      k.line([[-43, -18], [-39, 24], [-20, 52]], 2.6).line([[43, -18], [39, 24], [20, 52]], 2.6);
    } else {
      k.part([[-44, -24], [-50, -46], [-42, -68], [-18, -80], [10, -84], [34, -76], [48, -56], [45, -24], [37, -38], [24, -46], [6, -39], [-10, -47], [-25, -38], [-36, -30]], C.hair, { lw: 2 });
      for (const [a, b, c, d, e] of [[-40, -52, -45, -74, 5], [-28, -62, -27, -88, 7], [-12, -66, -4, -95, 8], [6, -68, 20, -95, 7], [24, -64, 40, -86, 6], [36, -54, 53, -70, 5], [-16, -54, -27, -30, -6], [2, -56, -7, -28, -6], [22, -56, 15, -32, 5]]) k.hair([[a, b], [c, d], e], 21, C.hair);
      for (const [a, b, c, d] of [[-28, -60, -14, -76], [-6, -60, 8, -78], [16, -60, 32, -72]]) k.line([[a, b], [(a + c) / 2 - 2, (b + d) / 2 - 3], [c, d]], 1.8, { c: '#7f7a94', a: .7 });
    }
    k.line([[-31, -14], [-20, -18.5], [-9, -16]], 3.8, { c: C.hair }).line([[31, -14], [20, -18.5], [9, -16]], 3.8, { c: C.hair });
    for (const e of [-19, 19]) { k.flat(oval(e, 5, 4, 4.7), '#241a24').flat(oval(e + 1.6, 3, 1.5, 1.7), '#ffffff'); k.flat(oval(e * 1.55, 24, 7, 4.5), '#ef8d7c', { a: .5, edge: 0 }); }
    for (const e of [-19, 19]) { const g = smooth([[e - 16, -7], [e, -9], [e + 16, -7], [e + 15, 10], [e + 8, 18], [e - 8, 18], [e - 15, 10]], true, 4); S.wash(at(x, y, s, r, fx)(g), { ...Q, c: '#ffffff', a: .16, edge: 0, blot: 0 }); k.line(g.concat([g[0]]), 3.5, { c: C.glass, a: 1 }).line([[e - 9, -3], [e - 4, -4]], 2, { c: '#ffffff', a: .9 }); }
    k.line([[-4, 1], [0, -1], [4, 1]], 4, { c: C.glass, a: 1 }).line([[-35, 0], [-41, 1]], 4, { c: C.glass, a: 1 }).line([[35, 0], [41, 1]], 4, { c: C.glass, a: 1 });
    k.line([[-2, 15], [-5, 21], [1, 23]], 2, { a: .65 });
    k.part([[-14, 31], [0, 33], [15, 30], [10, 40], [0, 43], [-9, 40]], '#ffffff', { lw: 2.2, shade: 0 }).line([[-17, 30], [-14, 31]], 2).line([[18, 28], [15, 30]], 2);
  }

  /* bạn nữ: mặt trái xoan, tóc dài gợn sóng rẽ ngôi, má hồng */
  function hairBack(S, x, y, s, { r = 0, fx = 1, wind = 0 } = {}) {
    const C = LOOK.her, k = kit(S, at(x, y, s, r, fx), s), w = wind;
    k.part([[-10, -66], [-38, -56], [-48, -22], [-49 - w * .2, 20], [-56 - w * .55, 62], [-48 - w, 104], [-60 - w * 1.25, 136], [-30 - w, 146], [-12 - w * .4, 112], [4, 60], [26, 112 - w * .2], [38, 142 - w * .35], [56, 128 - w * .4], [48, 92], [54, 54], [46, 10], [45, -26], [30, -58]], C.hair, { lw: 2.2 });
    for (const [a, b, c, d, e] of [[-42, 24, -46 - w, 112, 9], [-32, 40, -30 - w * .9, 134, -7], [40, 22, 44, 112, -8], [32, 46, 40, 128 - w * .3, 6]]) k.hair([[a, b], [c, d], e], 7, C.hair2);
  }
  function headHer(S, x, y, s, { r = 0, fx = 1, helmet = false } = {}) {
    const C = LOOK.her, k = kit(S, at(x, y, s, r, fx), s);
    k.part([[-36, -22], [-36, 12], [-27, 35], [-9, 51], [9, 51], [27, 35], [36, 12], [36, -22], [20, -48], [-20, -48]], C.skin);
    // hai lọn tóc ôm mặt
    k.part([[-4, -60], [-30, -54], [-45, -26], [-46, 14], [-44, 46], [-34, 30], [-33, 2], [-28, -18], [-12, -36]], C.hair, { lw: 2 }).part([[-8, -60], [22, -58], [42, -32], [46, 6], [46, 44], [36, 26], [34, -2], [24, -24], [4, -42]], C.hair, { lw: 2 });
    k.line([[-14, -48], [-32, -30], [-39, 4]], 2, { c: '#8d6660', a: .8 }).line([[6, -52], [30, -34], [40, 2]], 2, { c: '#8d6660', a: .8 });
    if (helmet) { k.part([[-49, -30], [-48, -54], [-32, -78], [0, -88], [32, -78], [48, -54], [49, -30], [20, -40], [-20, -40]], C.helmet); k.line([[-47, -32], [-20, -42], [20, -42], [47, -32]], 5, { c: '#e58fa6' }).flat(P.heart ? P.heart(0, -62, 7) : oval(0, -62, 6, 6), '#e2486a').line([[-42, -20], [-38, 24], [-16, 52]], 2.4).line([[42, -20], [38, 24], [16, 52]], 2.4); }
    k.line([[-26, -12], [-17, -16], [-8, -13]], 2.8, { c: C.hair2 }).line([[26, -12], [17, -16], [8, -13]], 2.8, { c: C.hair2 });
    for (const e of [-17, 17]) { const d = Math.sign(e); k.flat(oval(e, 4, 4.8, 6), '#2b1c22').flat(oval(e + 1.7, 1.6, 1.7, 2), '#ffffff'); k.line([[e - 8, 1], [e, -4.5], [e + 8, 1]], 2.8, { a: 1 }).line([[e + d * 7, 0], [e + d * 11, -3.5]], 2.2, { a: 1 }); k.flat(oval(e * 1.42, 20, 8.5, 5.5), '#f2817f', { a: .55, edge: 0 }); }
    k.line([[-2, 14], [-3, 19], [2, 20]], 1.8, { a: .6 });
    k.line([[-11, 30], [0, 35], [12, 29]], 3.4, { c: C.lip, a: 1 }).flat(smooth([[-6, 33], [0, 32], [7, 32.5], [0, 38.5]], true, 3), C.lip).flat(oval(-37, 26, 2.4, 3.4), '#fff4d8').flat(oval(37, 26, 2.4, 3.4), '#fff4d8');
  }

  /* ---------- đứng vẫy tay (chân chạm y = 0) ---------- */
  function standHim(S, x, { arm = 0, wave = true } = {}) {
    const C = LOOK.him, k = kit(S, at(x, 0), 1);
    k.part([[-46, -174], [-40, -20], [-6, -18], [0, -130], [8, -18], [42, -20], [46, -174]], C.jeans, { shade: 1 }).line([[-28, -160], [-24, -40]], 1.6, { a: .3 }).line([[30, -160], [26, -40]], 1.6, { a: .3 });
    for (const d of [-1, 1]) { k.part([[d * 6, -24], [d * 40, -24], [d * 56, -10], [d * 54, 0], [d * 6, 0]], C.shoe); for (const q of [24, 31, 38]) k.line([[d * q, -19], [d * (q + 5), -6]], 3, { c: '#2b2833', a: 1 }); }
    k.part([[-34, -316], [34, -316], [38, -170], [-38, -170]], C.tee);
    k.part([[-15, -340], [15, -340], [18, -308], [0, -300], [-18, -308]], C.skin, { lw: 2 });
    if (wave) { const a = -2.62 + arm, X = x - 58, Y = -292, m = at(X, Y, 1, a + Math.PI / 2), z = kit(S, m, 1); z.part([[-20, 6], [-19, -60], [-17, -108], [15, -108], [19, -60], [22, 8]], C.jacket); z.part([[-11, -106], [-14, -124], [-20, -142], [-14, -146], [-7, -132], [-7, -156], [-1, -156], [1, -134], [6, -154], [11, -152], [8, -132], [17, -144], [21, -140], [13, -122], [11, -106]], C.skin, { lw: 2 }); }
    else k.part([[-60, -300], [-78, -250], [-82, -172], [-52, -170], [-46, -240], [-36, -296]], C.jacket).part(oval(-67, -160, 12, 15), C.skin, { lw: 2 });
    k.part([[62, -300], [80, -246], [84, -174], [54, -172], [46, -240], [36, -296]], C.jacket).line([[56, -178], [82, -180]], 7, { c: '#17141c', a: 1 }).part(oval(70, -160, 12, 15), C.skin, { lw: 2 });
    k.part([[-34, -322], [-58, -308], [-66, -260], [-62, -176], [-24, -170], [-20, -250]], C.jacket).part([[34, -322], [58, -308], [66, -260], [62, -176], [24, -170], [20, -250]], C.jacket);
    k.line([[-21, -262], [-25, -172]], 2.6, { c: '#cfc6b4', a: 1 }).line([[21, -262], [25, -172]], 2.6, { c: '#cfc6b4', a: 1 });
    k.part([[-24, -330], [-46, -314], [-38, -280], [-20, -294]], C.collar, { lw: 2.2 }).part([[24, -330], [46, -314], [38, -280], [20, -294]], C.collar, { lw: 2.2 });
    headHim(S, x, -380, 1, { r: -.05 });
  }
  function standHer(S, x, { arm = 0, wave = true } = {}) {
    const C = LOOK.her, k = kit(S, at(x, 0), 1);
    hairBack(S, x, -340, 1, { r: .06 });
    for (const d of [-1, 1]) { k.part([[d * 8, -30], [d * 22, -30], [d * 24, -8], [d * 8, -8]], C.skin, { lw: 2 }).part([[d * 4, -14], [d * 24, -14], [d * 38, -4], [d * 34, 2], [d * 4, 2]], C.shoe, { lw: 2.2 }).line([[d * 8, -14], [d * 24, -16]], 2.4); }
    k.part([[-26, -206], [26, -206], [52, -90], [64, -22], [30, -16], [0, -22], [-30, -16], [-62, -22], [-52, -90]], C.dress); for (const q of [-30, -10, 12, 34]) k.line([[q * .45, -190], [q * .9, -100], [q * 1.2, -34]], 1.7, { a: .32 });
    k.part([[-24, -280], [24, -280], [27, -200], [-27, -200]], C.dress); k.part([[-11, -300], [11, -300], [15, -272], [0, -262], [-15, -272]], C.skin, { lw: 2 }).line([[-13, -280], [0, -262], [13, -280]], 1.8, { c: '#d9a441', a: 1 }).flat(oval(0, -260, 2.6, 2.6), '#d9a441');
    k.part([[-44, -274], [-60, -226], [-64, -164], [-38, -162], [-32, -220], [-24, -268]], C.jacket).part(oval(-52, -152, 10, 13), C.skin, { lw: 2 });
    if (wave) { const m = at(x + 44, -266, 1, .5 + arm), z = kit(S, m, 1); z.part([[-17, 6], [-15, -46], [-13, -84], [13, -84], [15, -46], [18, 8]], C.jacket); z.part([[-9, -82], [-12, -98], [-17, -112], [-12, -116], [-6, -104], [-6, -124], [-1, -124], [1, -106], [5, -122], [9, -120], [7, -104], [14, -114], [18, -110], [11, -95], [9, -82]], C.skin, { lw: 2 }); }
    else k.part([[44, -274], [60, -226], [64, -164], [38, -162], [32, -220], [24, -268]], C.jacket).part(oval(52, -152, 10, 13), C.skin, { lw: 2 });
    k.part([[-16, -284], [-46, -272], [-52, -226], [-48, -180], [-14, -178], [-9, -230]], C.jacket).part([[16, -284], [46, -272], [52, -226], [48, -180], [14, -178], [9, -230]], C.jacket);
    for (const q of [-262, -236, -210]) k.flat(oval(-15, q, 3.4, 3.4), C.button);
    k.line([[40, -276], [50, -230], [52, -170]], 5, { c: C.bag, a: 1 }).part([[32, -176], [72, -178], [80, -140], [70, -128], [34, -128], [28, -144]], C.bag).line([[36, -160], [72, -162]], 2, { c: '#8d8598', a: .8 });
    headHer(S, x, -340, .98, { r: .06 });
  }
  const together = (S, arm) => { standHer(S, 74, { arm: -arm }); standHim(S, -62, { arm }); };

  /* ---------- hai đứa trên xe ---------- */
  const RED = '#dc3b3f', wheels = [[-92, -36], [104, -36]];
  function rider(S, withHer) {
    const H = LOOK.him, E = LOOK.her, k = kit(S, at(0, 0), 1), sx = -24;
    for (const [x, y] of wheels) k.part(oval(x, y, 36, 36), '#4b4558').part(oval(x, y, 20, 20), '#ccd0dd', { lw: 2 });
    if (withHer) hairBack(S, -84, -262, .72, { r: .1, wind: 46 });
    k.part([[-142, -80], [-126, -110], [-60, -118], [-18, -106], [-8, -64], [-26, -42], [-62, -40], [-92, -66], [-126, -52]], RED).part([[-30, -50], [40, -48], [56, -60], [62, -44], [46, -34], [-28, -34]], '#8d3a55').part([[66, -64], [88, -88], [122, -78], [140, -48], [116, -62], [90, -58]], RED).part([[44, -44], [58, -62], [68, -150], [82, -172], [98, -160], [94, -108], [84, -54], [62, -36]], RED);
    k.part([[-134, -114], [-122, -130], [-40, -132], [-10, -120], [-18, -108], [-120, -106]], '#4d3b4b').line([[-120, -88], [-70, -98], [-30, -84]], 2.4, { c: '#ffe9df', a: .9 }).line([[80, -150], [76, -96], [66, -56]], 2.4, { c: '#ffe9df', a: .8 }).part([[88, -186], [106, -182], [112, -168], [100, -156], [86, -162]], '#ffd76b').line([[74, -190], [66, -222]], 2.6).part([[56, -234], [72, -236], [74, -222], [58, -220]], '#c5d3e6', { lw: 2 }).flat(oval(-140, -88, 7, 9), '#ff9f3a');
    if (withHer) k.part([[-112, -196], [-122, -140], [-116, -120], [-60, -118], [-62, -196]], E.dress).part([[-118, -138], [-62, -142], [-16, -126], [-2, -84], [-10, -54], [-44, -58], [-60, -96], [-112, -108]], E.dress).line([[-84, -126], [-40, -112], [-28, -66]], 1.8, { a: .35 }).part([[-38, -58], [-12, -54], [4, -44], [2, -36], [-36, -40]], E.shoe, { lw: 2.2 }).part([[-110, -218], [-118, -176], [-104, -158], [-64, -160], [-60, -214], [-84, -226]], E.jacket);
    // anh: khoác đen, quần trắng, giày ba sọc
    k.part([[sx - 40, -128], [sx + 4, -142], [22, -136], [34, -116], [34, -62], [6, -62], [2, -106], [-50, -106]], H.jeans).part([[2, -64], [34, -66], [56, -48], [54, -38], [2, -38]], H.shoe); for (const q of [14, 21, 28]) k.line([[q, -60], [q + 6, -44]], 2.8, { c: '#2b2833', a: 1 });
    k.part([[-66, -124], [-68, -172], [-52, -210], [-26, -222], [-4, -208], [-4, -164], [-10, -122]], H.jacket).part([[-26, -224], [-4, -214], [-1, -176], [-16, -186]], H.tee, { lw: 2 });
    if (withHer) k.part([[-92, -208], [-74, -210], [-44, -178], [-12, -172], [-8, -156], [-52, -156], [-90, -182]], E.jacket).part(oval(-8, -164, 10, 9), E.skin, { lw: 2 });
    k.part([[-42, -208], [-22, -212], [12, -182], [42, -194], [48, -180], [14, -160], [-28, -182]], H.jacket).line([[40, -198], [46, -178]], 6, { c: '#17141c', a: 1 }).part(oval(55, -189, 11, 9), H.skin, { lw: 2 }).line([[62, -194], [86, -170]], 5);
    k.part([[-44, -224], [-26, -222], [-20, -204], [-32, -196], [-48, -204]], H.collar, { lw: 2.2 });
    if (withHer) headHer(S, -84, -262, .7, { r: .1, helmet: true });
    headHim(S, -20, -266, .72, { r: .02, helmet: true });
  }
  P.heart = window.Art.heart;
  const RIDER_BOX = [-190, -348, 172, 10], POSE_BOX = [-240, -560, 220, 12];
  window.People = { LOOK, RIDER_BOX, POSE_BOX, rider, standHim, standHer, together, headHim, headHer, hairBack,
    makeRider: (her, sc) => [11, 29].map(n => { P.setSeed(n); return P.sprite(RIDER_BOX, S => rider(S, her), sc); }) };
  window.Cut = { sprite: cutSprite, shadowOf, Sheet: CutSheet, BROWN };
})();
