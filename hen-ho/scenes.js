/* Các bức tranh trong thiệp. Mỗi cảnh trả về:
   sheet  – những nét được vẽ dần rồi nằm yên trên giấy
   live(c, t, done) – phần chuyển động (t: giây từ lúc mở trang, done: giây từ lúc vẽ xong, âm nếu chưa) */
(function () {
  'use strict';
  const P = window.Paint, { view, Sheet, sprite, smooth, oval, curve, rnd, pick, ease, easeOut, clamp, lerp, noise, hash, mix, rgba, INK, PAPER } = P;
  const RED = '#dc3b3f';

  /* ---------- đồ vật dùng lại ---------- */
  function sugarPalm(S, x, y, h, r, tone = 0) {            // cây thốt nốt
    const T = mix('#6b5470', '#8f7fa8', tone), G = ['#2f6b4f', '#3f7f52', '#26584c', '#5a8f4e'].map(c => mix(c, '#7f86b8', tone));
    S.stroke(curve(x, y, x + h * .03, y - h, h * .03, 16), r * .24, T, { prof: 'trunk', dur: .6, gap: .35, a: .9 });
    for (let i = 0; i < 30; i++) {
      const a = i / 30 * Math.PI * 2 + rnd(-.1, .1), L = r * rnd(.75, 1.08), cx = x + h * .03, cy = y - h, sag = Math.cos(a) * r * .12;
      S.stroke(curve(cx + Math.cos(a) * r * .12, cy + Math.sin(a) * r * .12, cx + Math.cos(a) * L, cy + Math.sin(a) * L * .92 + r * .1, sag, 7), r * rnd(.17, .27), pick(G), { prof: 'leaf', a: .8, op: 'source-over', dur: .25, gap: .025 });
    }
    for (let i = 0; i < 12; i++) { const a = rnd(0, 6.28), cx = x + h * .03 + rnd(-.1, .1) * r, cy = y - h + rnd(-.1, .1) * r; S.stroke(curve(cx - Math.cos(a) * r * .2, cy - Math.sin(a) * r * .2, cx + Math.cos(a) * r * .5, cy + Math.sin(a) * r * .5, 4, 6), r * .22, pick(G), { prof: 'leaf', a: .75, op: 'source-over', dur: .15, gap: .02 }); }
    for (const [dx, dy] of [[-.16, .14], [.12, .2], [.02, .26]]) S.stroke(curve(x + h * .03 + dx * r, y - h + dy * r, x + h * .03 + dx * r + 1, y - h + dy * r + r * .13, 0, 3), r * .15, '#4a2b52', { prof: 'even', a: .85, dur: .12, gap: .02 });
  }

  // mép giấy ướt: lượn mềm chứ không gãy khúc
  const edge = (x0, x1, y, amp, sd, n = 14) => smooth(Array.from({ length: n + 1 }, (_, i) => [lerp(x0, x1, i / n), y + noise(i * .85 + sd) * amp]), false, 6);

  function floatHouse(S, x, y, w, roof) {                  // nhà bè
    const h = w * .42;
    S.reserve([[x, y], [x, y - h], [x + w * .1, y - h * 1.7], [x + w * .92, y - h * 1.7], [x + w, y - h], [x + w, y]]);
    S.wash([[x + 4, y - 3], [x + 4, y - h], [x + w - 4, y - h], [x + w - 4, y - 3]], { c: '#e8c58c', a: .6, jit: 2, blot: 2, dur: .3, gap: .08 });
    S.wash([[x - 5, y - h], [x + w * .1, y - h * 1.75], [x + w * .92, y - h * 1.75], [x + w + 6, y - h]], { c: roof, a: .75, jit: 2, blot: 2, dur: .3, gap: .08 });
    S.ink([[x - 6, y - h], [x + w * .1, y - h * 1.75], [x + w * .92, y - h * 1.75], [x + w + 7, y - h], [x - 3, y - h + 1]], 2.2, { dur: .35, gap: .08 });
    S.ink([[x + 3, y - h], [x + 2, y], [x + w - 3, y + 1], [x + w - 4, y - h]], 2, { dur: .25, gap: .05 });
    S.wash([[x + w * .4, y - 3], [x + w * .4, y - h * .72], [x + w * .6, y - h * .72], [x + w * .6, y - 3]], { c: '#ffb43c', a: .85, jit: 1, blot: 0, dur: .2, gap: .05 });
    for (let i = 0; i < 4; i++) S.stroke(curve(x + rnd(0, w * .3), y + 9 + i * 8, x + w * rnd(.6, 1), y + 9 + i * 8, 2, 6), 6, i === 1 ? '#f0a03c' : roof, { a: .28, dur: .15, gap: .03 });
  }

  // chiếc xe tay ga và người ngồi trên xe; bánh xe chạm đất ở y = 0, đầu xe quay sang phải
  const wheels = [[-92, -36], [104, -36]];
  function scooter(S, withHer) {
    const blob = p => smooth(p, true, 6), q = { dur: 0, gap: 0, jit: 1.5, blot: 3, gran: .22 };
    const part = (pts, col, o = {}) => { const b = blob(pts); S.paper(b).wash(b, { ...q, c: col, a: .88, ...o }).ink(b.concat([b[0]]), o.lw || 2.6, { dur: 0, gap: 0 }); };
    for (const [x, y] of wheels) { S.paper(oval(x, y, 37)); S.wash(oval(x, y, 37), { ...q, c: '#4b4568', a: .9 }); S.paper(oval(x, y, 20)); S.wash(oval(x, y, 20), { ...q, c: '#b9bfd6', a: .6 }); }
    if (withHer) { // chân bạn gái phía bên kia không vẽ, chỉ vẽ một chân cho gọn dáng
      part([[-112, -132], [-60, -140], [-22, -122], [-28, -104], [-70, -108], [-112, -108]], '#f2b84b');
    }
    part([[-142, -80], [-126, -110], [-60, -118], [-18, -106], [-8, -64], [-26, -42], [-62, -40], [-92, -66], [-126, -52]], RED);
    part([[-30, -50], [40, -48], [56, -60], [62, -44], [46, -34], [-28, -34]], '#8d3a55');
    part([[66, -64], [88, -88], [122, -78], [140, -48], [116, -62], [90, -58]], RED);
    part([[44, -44], [58, -62], [68, -150], [82, -172], [98, -160], [94, -108], [84, -54], [62, -36]], RED);
    part([[-134, -114], [-122, -130], [-40, -132], [-10, -120], [-18, -108], [-120, -106]], '#4d3b6b');
    S.ink([[-120, -88], [-70, -98], [-30, -84]], 2, { dur: 0, gap: 0, c: '#fff4ec', a: .8 });
    S.ink([[80, -150], [76, -96], [66, -56]], 2, { dur: 0, gap: 0, c: '#fff4ec', a: .7 });
    part([[88, -186], [106, -182], [112, -168], [100, -156], [86, -162]], '#ffd76b');
    S.ink([[86, -170], [70, -192], [52, -194]], 6, { dur: 0, gap: 0 });
    S.ink([[74, -190], [66, -220]], 2.4, { dur: 0, gap: 0 }); part([[56, -232], [72, -234], [74, -220], [58, -218]], '#c5d3e6', { lw: 2 });
    S.wash(oval(-140, -88, 7, 9), { ...q, c: '#ff9f3a', a: .95 });

    if (withHer) {
      part([[-118, -126], [-116, -170], [-102, -206], [-76, -210], [-62, -186], [-62, -128]], '#f2b84b');           // váy vàng
      part([[-104, -236], [-118, -200], [-126, -160], [-108, -152], [-92, -188], [-78, -226]], '#3a2747', { lw: 2 });  // tóc dài
      part([[-44, -116], [-28, -112], [-22, -70], [-6, -52], [-18, -46], [-40, -56]], '#f3c9a8', { lw: 2.2 });
    }
    // bạn trai
    part([[-66, -126], [-20, -140], [22, -134], [32, -116], [34, -62], [52, -48], [30, -42], [12, -56], [6, -106], [-50, -106]], '#5672a8');
    part([[-66, -122], [-66, -172], [-50, -214], [-24, -222], [-8, -206], [-10, -160], [-14, -124]], '#f7f4ee', { a: .3 });
    for (let i = 0; i < 4; i++) S.stroke(curve(-62 + i * 2, -146 - i * 17, -12, -146 - i * 17, 3, 6), 6, '#6e8fd0', { a: .7, dur: 0, gap: 0, prof: 'even' });
    part([[-34, -210], [-18, -214], [16, -184], [54, -196], [58, -186], [16, -166], [-28, -190]], '#f3c9a8', { lw: 2.4 });
    part([[-40, -214], [-22, -218], [-4, -200], [-14, -186], [-36, -194]], '#f7f4ee', { a: .3, lw: 2.2 });
    if (withHer) part([[-90, -196], [-76, -200], [-46, -170], [-20, -164], [-22, -152], [-54, -156], [-88, -180]], '#f3c9a8', { lw: 2.2 }); // vòng tay ôm
    const face = (x, y, helmet, girl) => {
      part(oval(x + 3, y + 5, 21, 23, 0, Math.PI * 2, 12).slice(0, 12), '#f6d0b0', { lw: 2.2 });
      part([[x - 26, y + 3], [x - 24, y - 18], [x - 4, y - 32], [x + 19, y - 23], [x + 27, y - 4], [x + 8, y - 4]], helmet);
      S.ink([[x - 6, y - 2], [x - 2, y + 27]], 2, { dur: 0, gap: 0 });
      S.ink(oval(x + 13, y + 6, 4, 3, Math.PI, Math.PI * 2, 6), 2.2, { dur: 0, gap: 0 });      // mắt cười
      S.ink(oval(x + 13, y + 14, 6, 4, .3, 2.4, 6), 2.2, { dur: 0, gap: 0 });
      S.wash(oval(x + 6, y + 13, 5, 3.5), { ...q, c: '#ff7f7a', a: .55, edge: 0, blot: 0 });
    };
    if (withHer) face(-76, -240, '#58b39b', true);
    face(-24, -250, RED);
  }
  const makeScooter = (her, sc) => [11, 29].map(n => { P.setSeed(n); return sprite([-170, -300, 170, 10], S => scooter(S, her), sc); });
  function spokes(c, x, y, sc, ang) {
    c.save(); c.translate(x, y); c.scale(sc, sc); c.strokeStyle = rgba(INK, .7); c.lineWidth = 2;
    for (const [wx, wy] of wheels) for (let i = 0; i < 5; i++) { const a = ang + i * Math.PI * .4; c.beginPath(); c.moveTo(wx, wy); c.lineTo(wx + Math.cos(a) * 18, wy + Math.sin(a) * 18); c.stroke(); }
    c.restore();
  }

  function ripple(c, x0, x1, y0, y1, t, col, n) {          // sóng nước lăn tăn
    c.save(); c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const y = lerp(y0, y1, hash(i + 3)), d = (y - y0) / (y1 - y0), x = lerp(x0, x1, hash(i * 7.3)) + Math.sin(t * .5 + i) * 14, L = lerp(14, 60, d) * (.6 + hash(i + 50));
      c.globalAlpha = .55 * Math.pow(.5 + .5 * Math.sin(t * (1 + hash(i + 9)) + i * 2.4), 2); c.strokeStyle = col; c.lineWidth = lerp(1.5, 4, d);
      c.beginPath(); c.moveTo(x - L / 2, y); c.quadraticCurveTo(x, y + 3 * Math.sin(t + i), x + L / 2, y); c.stroke();
    }
    c.restore();
  }
  function steam(c, x, y, t, h, al, sd) {                  // khói nóng
    c.save(); c.lineCap = 'round';
    for (let j = 0; j < 3; j++) {
      c.beginPath(); const ph = (t * .22 + j / 3 + sd) % 1;
      for (let i = 0; i <= 26; i++) { const f = i / 26, yy = y - f * h * (.55 + ph * .5), xx = x + Math.sin(f * 5.5 - t * 1.3 + sd * 9 + j) * (6 + f * 30) + (j - 1) * 9; i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); }
      c.strokeStyle = '#a99bd0'; c.lineWidth = 13 - j * 4; c.globalAlpha = al * .3 * Math.sin(Math.PI * ph); c.stroke();
    }
    c.restore();
  }
  const heart = (x, y, r) => { const o = []; for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2; o.push([x + r * Math.pow(Math.sin(a), 3), y - r * (.81 * Math.cos(a) - .31 * Math.cos(2 * a) - .13 * Math.cos(3 * a) - .06 * Math.cos(4 * a))]); } return o; };

  /* ---------- 0. phong thư ---------- */
  function cover() {
    P.setSeed(5);
    const S = new Sheet(), X0 = 120, X1 = 780, Y0 = 640, Y1 = 1080, mid = 450;
    const back = sprite([X0 - 20, Y0 - 330, X1 + 20, Y1 + 20], B => { const r = [[X0, Y0], [X1, Y0], [X1, Y1], [X0, Y1]]; B.paper(r).wash(r, { c: '#c98f9f', a: .8, jit: 2, blot: 8 }); });
    const front = sprite([X0 - 20, Y0 - 20, X1 + 20, Y1 + 20], B => {
      const f = [[X0, Y0], [mid, Y0 + 250], [X1, Y0], [X1, Y1], [X0, Y1]];
      B.paper(f).wash(f, { c: '#f7c9c4', c2: '#ee9fa6', a: .72, jit: 2, blot: 12 });
      B.ink([[X0, Y0], [mid, Y0 + 250], [X1, Y0]], 3).ink([[X0, Y1], [mid - 70, Y0 + 205]], 2.4, { a: .5 }).ink([[X1, Y1], [mid + 70, Y0 + 205]], 2.4, { a: .5 }).ink([[X0, Y0], [X0, Y1], [X1, Y1], [X1, Y0]], 3);
    });
    const flap = sprite([X0 - 20, -20, X1 + 20, 320], B => { const f = [[X0, 0], [X1, 0], [mid + 26, 278], [mid, 290], [mid - 26, 278]]; B.paper(f).wash(f, { c: '#f3b1b3', c2: '#e88d98', a: .75, jit: 2, blot: 8 }).ink([[X0, 0], [mid - 26, 278], [mid, 290], [mid + 26, 278], [X1, 0], [X0, 0]], 3); });
    const seal = sprite([-70, -70, 70, 70], B => { const o = smooth(P.wobble(oval(0, 0, 54, 54, 0, 6, 14), 5), true, 5); B.paper(o).wash(o, { c: RED, a: .95, jit: 1, blot: 5 }).ink(o.concat([o[0]]), 2.4).paper(heart(0, -2, 26), '#ffe9e2'); });
    const letter = sprite([X0 + 30, 0, X1 - 30, 420], B => { const r = [[X0 + 36, 5], [X1 - 36, 5], [X1 - 36, 415], [X0 + 36, 415]]; B.paper(r, '#fffdf7'); for (let i = 1; i < 9; i++) B.ink([[X0 + 80, 5 + i * 46], [X1 - (i % 3 ? 90 : 210), 5 + i * 46]], 2, { a: .25 }); B.ink(r.concat([r[0]]), 2.6); });
    let openT = null;
    return {
      sheet: S, open(t) { openT = t; },
      live(c, t) {
        const a = easeOut(t / .9), o = openT === null ? 0 : t - openT, sway = o ? 0 : Math.sin(t * 1.3) * 7;
        c.save(); c.globalAlpha = a; c.translate(0, sway + (1 - a) * 60);
        back.draw(c, 0, 0);
        const f = ease(o / .55), fy = lerp(1, -1, f), up = ease((o - .45) / .8) * 330;
        const lid = () => { c.save(); c.translate(0, Y0); c.scale(1, Math.abs(fy) < .02 ? .02 : fy); flap.draw(c, 0, 0); c.restore(); };
        if (fy < 0) lid();
        if (o > .4) letter.draw(c, 0, Y0 + 20 - up);
        front.draw(c, 0, 0);
        if (fy >= 0) lid();
        const beat = o ? 0 : Math.pow(Math.max(0, Math.sin(t * 2.6)), 8) * .07;
        if (f < .5) seal.draw(c, mid, Y0 + 270 * fy, 1 + beat, 0, 1 - f * 2);
        c.restore();
      }
    };
  }

  /* ---------- 1. chiều bên sông Châu Đốc ---------- */
  function pickup() {
    P.setSeed(21);
    const S = new Sheet(), L = view.x0 - 40, R = view.x1 + 40, HZ = 900;
    const sky = edge(L, R, 545, 90, 0);
    S.wash(sky.concat([[R, HZ], [L, HZ]]), { c: '#b9aee0', c2: ['#f2a9b4', '#ffc873'], a: .74, jit: 9, blot: 14, dur: 1.6, gap: .7 });
    for (let i = 0; i < 5; i++) { const x = rnd(L, R), y = rnd(640, 780); S.stroke(curve(x, y, x + rnd(160, 320), y + rnd(-14, 14), rnd(-12, 12), 14), rnd(18, 34), pick(['#e8798f', '#c78ac4', '#ff9d6b']), { a: .34, dur: .5, gap: .08 }); }
    S.reserve(oval(300, 818, 50)); S.wash(oval(300, 818, 50), { c: '#ff8a4a', a: .85, rev: 'bloom', dur: .7, gap: .3, blot: 3, jit: 2 });
    const ridge = smooth([[400, HZ], [440, HZ - 10], [500, 862], [580, 800], [650, 778], [720, 800], [800, 850], [870, 880], [960, 892], [1080, HZ]], false, 6), hill = [[L, HZ]].concat(ridge, [[R, HZ], [R, HZ + 4], [L, HZ + 4]]);
    S.wash(hill, { c: '#7f78b8', c2: '#a58cc0', a: .8, jit: 3, dur: .9, gap: .4 });
    S.ink(ridge.slice(8, 46), 2, { a: .5, dur: .6, gap: .2 });
    const riv = [[L, HZ], [R, HZ], [R, 1162], [L, 1162]];
    S.wash(riv, { c: '#f5b38e', c2: ['#8fa9d2', '#6f8fc4'], a: .7, jit: 5, blot: 14, dur: 1.3, gap: .5 });
    for (let i = 0; i < 7; i++) S.stroke(curve(300 - 45 + i * 3, 912 + i * 15, 300 + 45 - i * 3, 912 + i * 15, 2, 7), 9, '#ff8a4a', { a: .5, dur: .16, gap: .05 });
    floatHouse(S, 585, 948, 84, '#4c8fae'); floatHouse(S, 688, 962, 104, '#c4604f'); floatHouse(S, 812, 950, 84, '#58998a');
    const road = edge(R, L, 1318, 34, 2);
    S.reserve([[L, 1150], [R, 1150], [R, 1320], [L, 1320]]);
    S.wash([[L, 1150], [R, 1150]].concat(road), { c: '#d9b98f', c2: '#c5a6bd', a: .62, jit: 5, blot: 10, dur: 1.1, gap: .4 });
    for (let x = Math.ceil(L / 90) * 90; x < R; x += 90) S.ink([[x, 1160], [x + 1, 1100]], 4, { dur: .12, gap: .015 });
    S.ink([[L, 1104], [R, 1104]], 4, { dur: .7, gap: .1 }).ink([[L, 1130], [R, 1130]], 2.6, { dur: .7, gap: .15 });
    sugarPalm(S, 792, 1190, 450, 104); if (view.x0 < -150) { sugarPalm(S, -170, 1190, 380, 92); sugarPalm(S, 1080, 1180, 340, 84, .25); }
    const bike = makeScooter(false, 1.45), rideAt = Math.max(1.5, S.end - 3.2), stopX = 470;
    S.end = Math.max(S.end, rideAt + 2.7);
    return {
      sheet: S, rideAt,
      live(c, t) {
        ripple(c, L, R, 925, 1090, t, '#fff3dc', Math.round((R - L) / 34));
        c.save(); c.strokeStyle = rgba(INK, .75); c.lineWidth = 2.6; c.lineCap = 'round'; // chim về tổ
        for (let i = 0; i < 5; i++) { const x = L + ((t * 26 + i * 46 + 420) % (R - L)), y = 650 + i % 3 * 24 + Math.sin(t * .7 + i) * 8, f = Math.sin(t * 6 + i * 1.7) * 7; c.beginPath(); c.moveTo(x - 14, y - f); c.quadraticCurveTo(x - 5, y - 3, x, y + 3); c.quadraticCurveTo(x + 5, y - 3, x + 14, y - f); c.stroke(); }
        c.restore();
        const u = clamp((t - rideAt) / 2.6), x = lerp(L - 320, stopX, easeOut(u)); if (u <= 0) return;
        const go = 1 - easeOut(u), y = 1288 + Math.sin(t * 22) * (u < 1 ? 2.4 : .9);
        c.save(); c.globalAlpha = .28; c.fillStyle = INK; c.beginPath(); c.ellipse(x, 1290, 210, 13, 0, 0, 7); c.fill(); c.restore();
        bike[Math.floor(t * 6) % 2].draw(c, x, y, 1.45, u < 1 ? -go * .03 : Math.sin(clamp((t - rideAt - 2.6) / .5) * Math.PI) * .03);
        spokes(c, x, y, 1.45, (x - stopX) / 53);
        c.save(); c.strokeStyle = '#8f7fb4'; c.lineWidth = 5; c.lineCap = 'round'; // khói xe
        for (let i = 0; i < 3; i++) { const f = (t * 1.1 + i / 3) % 1; c.globalAlpha = .5 * (1 - f); c.beginPath(); c.arc(x - 226 - f * 70, 1262 - f * 34, 6 + f * 14, 0, 4.6); c.stroke(); }
        c.restore();
      }
    };
  }

  /* ---------- 2. bao tử cá chiên giòn ở xe đẩy ---------- */
  function crispy(S, x, y, r, rot, o = {}) {               // một miếng chiên: vỏ bột sần, vàng ruộm
    const t = { dur: .3, gap: .07, ...o }, sd = rnd(0, 99), n = 20, pts = [];
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, q = r * (.88 + .22 * noise(sd + Math.min(i, n - i) * 1.3 + (i > n / 2 ? .6 : 0))), px = Math.cos(a) * q * 1.14, py = Math.sin(a) * q * .84; pts.push([x + px * Math.cos(rot) - py * Math.sin(rot), y + px * Math.sin(rot) + py * Math.cos(rot)]); }
    const b = smooth(pts, true, 3), low = b.map(p => [x + (p[0] - x) * .8 + r * .1, y + (p[1] - y) * .62 + r * .26]);
    o.live ? S.paper(b) : S.reserve(b);
    S.wash(b, { c: '#ffc93f', c2: '#e58a1f', a: .96, jit: 1.5, blot: 5, gran: .14, ...t });
    S.wash(low, { c: '#c46a24', a: .32, jit: 4, blot: 4, edge: .2, ...t, gap: .02 });
    S.wash(oval(x - r * .22, y - r * .2, r * .34, r * .2), { c: '#fff0bd', a: .7, jit: 3, blot: 0, edge: 0, op: 'source-over', ...t, gap: .02 });
    S.ink(b.concat([b[0]]), 2.5, t);
    for (let i = 0; i < 6; i++) { const a = rnd(0, 6.28), d = r * rnd(.25, .7), X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d * .75; S.ink(curve(X, Y, X + rnd(-13, 13), Y + rnd(-7, 7), rnd(-6, 6), 4), 2, { ...t, c: '#8a4a26', a: .7, gap: .015 }); }
  }
  function laksaLeaf(S, x, y, a, len) {                    // lá rau răm: nhọn, có vệt sẫm giữa lá
    const X = x + Math.cos(a) * len, Y = y + Math.sin(a) * len, bend = rnd(-9, 9), q = { op: 'source-over', prof: 'leaf' };
    S.stroke(curve(x, y, X, Y, bend, 9), len * .3, pick(['#4f9a4a', '#6fb04c', '#3f8750', '#82bb58']), { ...q, a: .95, dur: .2, gap: .04 });
    S.stroke(curve(lerp(x, X, .3), lerp(y, Y, .3), lerp(x, X, .68), lerp(y, Y, .68), bend * .5, 5), len * .13, '#2c5f45', { ...q, a: .5, dur: .12, gap: .01 });
    S.ink(curve(x, y, lerp(x, X, .95), lerp(y, Y, .95), bend * .95, 6), 1.8, { a: .55, dur: .12, gap: .01 });
  }
  function stool(S, x, y) {                                // ghế nhựa đỏ
    const q = { jit: 1.5, blot: 3, dur: .25, gap: .06 };
    for (const [a, b] of [[-50, -36], [36, 50]]) { const l = [[x + a * .8, y - 96], [x + b * .8, y - 96], [x + b * 1.1, y], [x + a * 1.1, y]]; S.reserve(l); S.wash(l, { ...q, c: '#c93038', a: .9 }).ink(l.concat([l[0]]), 2.2, { dur: .2, gap: .04 }); }
    const s = smooth([[x - 54, y - 112], [x + 54, y - 112], [x + 48, y - 88], [x - 48, y - 88]], true, 4); S.reserve(s); S.wash(s, { ...q, c: RED, a: .92 }).ink(s.concat([s[0]]), 2.4, { dur: .25, gap: .05 });
  }
  function cart(S, x0, y0) {                               // xe đẩy: tủ kính, bảng chữ đỏ, hai bánh xe
    const w = 460, box = (a, b, c, d) => [[x0 + a, y0 + b], [x0 + c, y0 + b], [x0 + c, y0 + d], [x0 + a, y0 + d]], q = { jit: 2, blot: 6, dur: .45, gap: .16 }, line = (p, lw = 2.8) => S.ink(p.concat([p[0]]), lw, { dur: .4, gap: .1 });
    for (const x of [70, w - 70]) { S.reserve(oval(x0 + x, y0 + 392, 30)); S.wash(oval(x0 + x, y0 + 392, 30), { ...q, c: '#4b4568', a: .85, dur: .2, gap: .05 }); S.reserve(oval(x0 + x, y0 + 392, 11)); }
    const all = box(0, 0, w, 378); S.reserve(all);
    S.wash(box(8, 26, w - 8, 206), { ...q, c: '#fff0bb', c2: '#ffd98a', a: .75 });
    // chồng hộp xốp và rổ rau trong tủ
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { if (i === 2 && j > 1) continue; const b = box(34 + i * 84, 62 + (3 - j) * 13, 92 + i * 84, 73 + (3 - j) * 13); S.wash(b, { c: '#cfd8ee', a: .7, jit: 1, blot: 0, dur: .12, gap: .015 }); }
    S.wash(box(0, 206, w, 378), { ...q, c: '#dfe4ee', c2: '#b7bfd6', a: .65 });
    const board = box(26, 224, w - 26, 350); S.reserve(board); S.wash(board, { ...q, c: '#fff9e8', a: .5 }); line(board, 2.4);
    line(box(8, 26, w - 8, 206)); line(all, 3.2);
    const roof = box(-22, -14, w + 22, 26); S.reserve(roof); S.wash(roof, { ...q, c: '#8fa3c4', a: .8 }); line(roof, 3);
    const sign = (s, cx, cy, max, size, col, halo) => S.add({ draw(c, p) { if (p <= 0) return; c.save(); c.globalCompositeOperation = 'source-over'; c.beginPath(); c.rect(cx - max, cy - size * 1.4, max * 2 * p, size * 2.4); c.clip(); c.font = `700 ${size}px "Mynerve", cursive`; const m = c.measureText(s).width; if (m > max) c.font = `700 ${size * max / m}px "Mynerve", cursive`; c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = halo; c.lineWidth = size * .26; c.strokeText(s, cx, cy); c.strokeStyle = c.fillStyle = col; c.lineWidth = size * .07; c.strokeText(s, cx, cy); c.fillText(s, cx, cy); c.restore(); } }, {}, .9, .4);
    sign('BAO TỬ CÁ', x0 + w / 2, y0 + 176, 410, 88, '#d3262f', '#fffaf0');
    sign('Chiên giòn', x0 + w / 2, y0 + 308, 330, 58, '#2f49a8', '#fffaf0');
  }
  function supper() {
    P.setSeed(33);
    const S = new Sheet(), L = view.x0 - 40, R = view.x1 + 40, cx0 = 90, cy0 = 452;
    // chiều muộn trên vỉa hè
    S.wash(edge(L, R, 500, 80, 6).concat([[R, 905], [L, 905]]), { c: '#cfc3ea', c2: ['#f6c6b4', '#e9cfae'], a: .6, jit: 7, blot: 14, dur: 1.2, gap: .4 });
    for (let i = 0; i < 34; i++) { const a = rnd(0, 6.28), d = Math.sqrt(rnd(0, 1)); const x = 800 + Math.cos(a) * d * 150, y = 560 + Math.sin(a) * d * 90; S.stroke(curve(x, y, x + rnd(-34, 34), y + rnd(6, 38), rnd(-6, 6), 6), rnd(16, 28), pick(['#7fae63', '#a7c66e', '#5f9a6a']), { prof: 'leaf', a: .5, dur: .15, gap: .012 }); }
    S.stroke(curve(806, 860, 800, 560, 12, 12), 26, '#7a6078', { prof: 'trunk', a: .8, dur: .4, gap: .1 });
    cart(S, cx0, cy0); stool(S, 655, 868); stool(S, 742, 884);
    // bàn nhựa xanh
    const tb = [[L, 880], [R, 880]].concat(edge(R, L, 1312, 32, 9)); S.reserve(tb);
    S.wash(tb, { c: '#8fa4e6', c2: '#6f83cf', a: .72, jit: 4, blot: 16, dur: 1.1, gap: .4 }); S.ink([[L, 880], [R, 880]], 3, { dur: .7, gap: .1 });
    // hộp xốp mở nắp: nắp để rau và nước chấm, khay để bao tử cá
    const foam = (p, o = {}) => { const b = smooth(p, true, 5); S.reserve(b); S.wash(b, { c: '#f1f1f8', c2: '#d5d9ec', a: .55, jit: 1.5, blot: 5, dur: .45, gap: .16, ...o }).ink(b.concat([b[0]]), 3, { dur: .5, gap: .16 }); };
    S.wash(oval(470, 1262, 400, 40), { c: '#43307a', a: .4, jit: 4, edge: .2, dur: .4, gap: .1 });
    foam([[190, 830], [440, 822], [700, 830], [730, 850], [752, 990], [440, 1000], [140, 990], [164, 850]]);
    foam([[214, 850], [440, 844], [682, 850], [704, 966], [440, 976], [188, 966]], { c: '#e3e5f2', a: .5 });
    for (const [x, y, a] of [[262, 948, -2.5], [300, 952, -1.9], [352, 950, -1.35], [400, 950, -.95], [330, 962, -2.9]]) { S.ink(curve(x, y, x + Math.cos(a) * 74, y + Math.sin(a) * 74, 6, 7), 4, { c: '#5f7a3c', dur: .2, gap: .04 }); for (let k = 0; k < 4; k++) laksaLeaf(S, x + Math.cos(a) * k * 24, y + Math.sin(a) * k * 24, a + (k % 2 ? .75 : -.75) * (k === 3 ? .2 : 1), rnd(66, 96)); }
    const bag = smooth([[548, 958], [540, 900], [566, 866], [616, 858], [664, 872], [678, 930], [662, 962], [606, 968]], true, 6);
    S.reserve(bag); S.wash(bag, { c: '#ff9a3c', c2: '#e2452a', a: .9, jit: 1.5, blot: 9, dur: .5, gap: .2 }).ink(bag.concat([bag[0]]), 2.6, { dur: .4, gap: .1 });
    S.ink(curve(566, 888, 620, 876, -5, 6), 6, { c: '#fff6e6', a: .85, dur: .2, gap: .04 }); for (let i = 0; i < 9; i++) S.wash(oval(rnd(562, 660), rnd(905, 950), 5, 3), { c: '#c51f1f', a: .9, jit: .5, blot: 0, op: 'source-over', dur: .1, gap: .015 });
    const lime = oval(490, 926, 39, 37); S.reserve(lime); S.wash(lime, { c: '#c9d94a', c2: '#7faa36', a: .92, jit: 1, blot: 5, rev: 'bloom', dur: .35, gap: .12 }).ink(lime, 2.6, { dur: .3, gap: .08 }).ink(oval(480, 910, 6, 4, 0, 6.3, 8), 2.2, { dur: .1, gap: .04 });
    foam([[142, 992], [440, 984], [750, 992], [806, 1030], [834, 1180], [806, 1240], [440, 1262], [86, 1240], [58, 1180], [92, 1030]]);
    foam([[176, 1016], [440, 1008], [718, 1016], [756, 1046], [776, 1158], [744, 1192], [440, 1204], [148, 1192], [116, 1158], [140, 1046]], { c: '#dfe2f0', c2: '#eceef8', a: .55 });
    [[262, 1052, 50, .3], [372, 1042, 54, 1.2], [488, 1046, 50, 2.1], [600, 1050, 54, .6], [204, 1122, 48, 2.4], [312, 1124, 60, .1], [668, 1118, 56, 1.8], [446, 1136, 62, 2.8], [562, 1140, 54, 1], [248, 1172, 42, 1.4], [374, 1180, 40, .5]].forEach(m => crispy(S, ...m));
    for (let i = 0; i < 16; i++) { const x = rnd(170, 730), y = rnd(1150, 1192); S.stroke(curve(x, y, x + rnd(3, 9), y + rnd(-2, 3), 1, 3), rnd(4, 8), pick(['#e3a03c', '#c67a2e']), { prof: 'even', op: 'source-over', a: .9, dur: .1, gap: .012 }); }
    const bite = sprite([-90, -70, 90, 70], B => crispy(B, 0, 0, 52, .5, { live: true, dur: 0, gap: 0 }));
    const sticks = sprite([-40, -40, 470, 60], B => { for (const [a, b] of [[-26, 24], [26, 2]]) { const s = [[0, a - 6], [440, b - 11], [440, b + 7], [0, a + 1]]; B.paper(s).wash(s, { c: '#b2643c', a: .9, jit: 1, blot: 3 }).ink(s.concat([s[0]]), 2.4); } });
    return {
      sheet: S,
      live(c, t, done) {
        // đèn trên xe đẩy sáng ấm, hơi chập chờn
        const on = ease((t - 3) / 1.5) * (.8 + .2 * noise(t * 5)), gl = c.createRadialGradient(cx0 + 230, cy0 + 70, 10, cx0 + 230, cy0 + 70, 330); gl.addColorStop(0, `rgba(255,206,92,${(.38 * on).toFixed(3)})`); gl.addColorStop(1, 'rgba(255,206,92,0)'); c.fillStyle = gl; c.fillRect(cx0 - 110, cy0 - 270, 680, 680);
        if (done > -1.2) { const a = clamp(done + 1.2); steam(c, 300, 1020, t, 250, a, .1); steam(c, 440, 1010, t, 310, a, .5); steam(c, 590, 1022, t, 240, a, .8); }
        const q = ease((done + .6) / .9); if (q <= 0) return;
        const lift = Math.pow(.5 - .5 * Math.cos(Math.max(0, done) * .9), 2) * 128, x = 586 + (1 - q) * 460, y = 1086 - lift - (1 - q) * 160;
        c.save(); c.globalAlpha = q; bite.draw(c, x - 6, y + 4, 1, Math.sin(t * 1.4) * .05); sticks.draw(c, x - 14, y + 2, 1, -.62); c.restore();
        if (lift > 50) { c.save(); c.fillStyle = '#d98f35'; for (let i = 0; i < 4; i++) { const f = (t * 1.3 + i * .27) % 1; c.globalAlpha = .9 * (1 - f); c.beginPath(); c.arc(x - 40 + i * 24 + Math.sin(i * 5) * 6, y + 44 + f * f * lift, 3.2 - (i % 2), 0, 7); c.fill(); } c.restore(); } // vụn giòn rơi
      }
    };
  }

  /* ---------- 3. ly matcha latte ---------- */
  function matcha() {
    P.setSeed(47);
    const S = new Sheet(), L = view.x0 - 40, R = view.x1 + 40, gx = 560, top = 660, bot = 1230, tw = 150, bw = 112;
    const bg = edge(L, R, 770, 110, 2).concat(edge(R, L, 1312, 34, 3));
    S.wash(bg, { c: '#d5e3b4', c2: '#a9c9a0', a: .55, jit: 9, blot: 16, dur: 1.3, gap: .5 });
    for (let i = 0; i < 26; i++) { const x = rnd(L, R), y = rnd(770, 900), a = rnd(.6, 2.4); S.stroke(curve(x, y, x + Math.cos(a) * rnd(50, 90), y + Math.sin(a) * rnd(40, 80), rnd(-10, 10), 7), rnd(18, 30), pick(['#7fae63', '#a7c66e', '#5f9a6a']), { prof: 'leaf', a: .38, dur: .2, gap: .03 }); }
    // chén đánh matcha và chổi tre
    const bx = 210, by = 1130, b = smooth([[bx - 130, by], [bx - 112, by + 80], [bx - 56, by + 122], [bx + 56, by + 122], [bx + 112, by + 80], [bx + 130, by]], false, 6);
    S.wash(oval(bx + 16, by + 122, 130, 20), { c: '#5b6d8c', a: .4, jit: 3, edge: .3, dur: .3, gap: .1 });
    S.reserve(b.concat(oval(bx, by, 130, 42, 0, -Math.PI, 20)));
    S.wash(b, { c: '#8a6d8c', c2: '#54406e', a: .85, jit: 2, blot: 9, dur: .6, gap: .25 }).ink(b, 3, { dur: .5, gap: .2 });
    S.wash(oval(bx, by, 130, 42), { c: '#b8a3b8', a: .6, jit: 1, dur: .3, gap: .1 }).ink(oval(bx, by, 130, 42, 0, 6.3, 40), 3, { dur: .4, gap: .15 });
    const tea = oval(bx, by + 6, 108, 31); S.reserve(tea); S.wash(tea, { c: '#8fbe3f', c2: '#6fa032', a: .92, jit: 1, blot: 6, rev: 'bloom', dur: .5, gap: .2 });
    const wk = [[bx - 6, by - 120], [bx + 48, by - 128], [bx + 66, by - 8], [bx - 8, by + 8]];
    S.reserve(wk); S.wash(wk, { c: '#ecd08a', c2: '#d9b468', a: .75, jit: 2, dur: .4, gap: .15 });
    for (let i = 0; i < 9; i++) S.ink(curve(bx - 3 + i * 6, by - 118 - i, bx - 7 + i * 9, by + 6 - i * 1.4, (i - 4) * 1.5, 7), 2, { a: .6, dur: .15, gap: .02 });
    const hd = [[bx - 2, by - 210], [bx + 34, by - 214], [bx + 46, by - 126], [bx - 6, by - 120]]; S.reserve(hd); S.wash(hd, { c: '#e2bd72', a: .8, jit: 1.5, dur: .3, gap: .1 }).ink(hd.concat([hd[0]]), 2.6, { dur: .3, gap: .1 }).ink([[bx - 6, by - 122], [bx + 48, by - 130]], 5, { c: '#7a4b3c', dur: .15, gap: .1 });
    // ly thuỷ tinh
    const glass = [[gx - tw, top], [gx - bw, bot], [gx + bw, bot], [gx + tw, top]];
    S.wash(oval(gx + 26, bot + 6, 175, 26), { c: '#4f7a68', a: .45, jit: 3, edge: .3, dur: .4, gap: .15 });
    S.reserve(smooth(glass, false, 1).concat(oval(gx, top, tw, 30, 0, -Math.PI, 20)));
    S.wash(glass, { c: '#e6eef6', a: .4, jit: 1.5, blot: 4, dur: .5, gap: .2 });
    S.ink(oval(gx, top, tw, 30, 0, 6.3, 50), 3, { dur: .6, gap: .25 }).ink([[gx - tw, top], [gx - bw, bot]], 3.2, { dur: .4, gap: .1 }).ink([[gx + tw, top], [gx + bw, bot]], 3.2, { dur: .4, gap: .1 }).ink(oval(gx, bot, bw, 20, 0, Math.PI, 20), 3.2, { dur: .3, gap: .1 });
    const ice = [0, 1, 2].map(i => { P.setSeed(60 + i); return sprite([-60, -60, 60, 60], B => { const r = smooth([[-40, -38], [38, -42], [42, 36], [-36, 42]], true, 4); B.paper(r, '#f3fbf6').wash(r, { c: '#b9ddd0', a: .5, jit: 1, blot: 4 }).ink(r.concat([r[0]]), 2.4, { a: .6 }).ink([[-20, -18], [6, -22]], 3, { c: '#ffffff', a: .9 }); }); });
    const start = S.end - .4, w = y => lerp(tw, bw, (y - top) / (bot - top)) - 9; S.end += 5.4;
    return {
      sheet: S, pourAt: start,
      live(c, t) {
        const u = t - start; if (u < 0) return;
        const milk = ease(u / 1.4), pour = clamp((u - 1.3) / 3.2), level = lerp(bot - 8, 800, milk) - pour * 70;
        c.save(); P.trace(c, [[gx - w(top), top], [gx - w(bot), bot - 4], ...oval(gx, bot - 4, w(bot), 14, Math.PI, 0, 14), [gx + w(top), top]]); c.clip();
        const wave = x => Math.sin(x * .03 + t * 2) * 3 * (1 - ease((u - 5) / 3) * .7);
        c.beginPath(); c.moveTo(gx - tw, bot + 20); for (let x = gx - tw; x <= gx + tw; x += 12) c.lineTo(x, level + wave(x)); c.lineTo(gx + tw, bot + 20); c.fillStyle = '#fffaf0'; c.fill();
        const g = c.createLinearGradient(0, level, 0, bot); g.addColorStop(.5, 'rgba(214,196,214,0)'); g.addColorStop(1, 'rgba(190,175,215,.4)'); c.fillStyle = g; c.fill();
        if (pour > 0) { // matcha chìm xuống sữa thành từng vệt
          const cloud = c.createLinearGradient(0, level - 6, 0, level + 330 * ease(pour) + 20);
          [[0, '#84ad3c'], [.3, 'rgba(142,182,74,.95)'], [.62, 'rgba(176,206,118,.6)'], [1, 'rgba(214,226,172,0)']].forEach(q => cloud.addColorStop(...q));
          c.fillStyle = cloud; c.fillRect(gx - tw, level + 3, tw * 2, bot - level);
          for (let k = 0; k < 3; k++) {
            const lobes = [0, 1, 2, 3].map(i => ({ x: gx - 118 + i * 78 + k * 21 + Math.sin(t * .35 + i * 2 + k) * 13, h: (120 + hash(i * 3 + k * 7 + 1) * 230) * ease(pour * 1.25 - i * .06), w: 25 + hash(i + k * 5) * 19 }));
            c.beginPath(); c.moveTo(gx - tw, level + 4); c.lineTo(gx + tw, level + 4);
            for (let x = gx + tw; x >= gx - tw; x -= 3) { let d = 34 * ease(pour); for (const q of lobes) d += q.h * Math.exp(-Math.pow((x - q.x) / q.w, 2)); c.lineTo(x + Math.sin(d * .02 + t * .5 + k) * 5, level + d); }
            c.closePath(); const v = c.createLinearGradient(0, level, 0, level + 360), al = [.42, .38, .45][k], col = ['150,188,82', '122,166,58', '106,150,50'][k];
            v.addColorStop(0, `rgba(${col},${al})`); v.addColorStop(1, `rgba(${col},.04)`); c.fillStyle = v; c.fill();
          }
        }
        if (pour > 0 && pour < 1) { c.strokeStyle = '#7fa93a'; c.lineCap = 'round'; c.lineWidth = 15 * Math.min(1, pour * 8, (1 - pour) * 8); c.beginPath(); for (let y = 560; y <= level + 20; y += 14) c.lineTo(gx + 40 + Math.sin(y * .05 - t * 9) * 2.4, y); c.stroke(); }
        ice.forEach((q, i) => { const f = ease(u / 1.4 - i * .12); q.draw(c, gx + [-74, 8, 78][i] + Math.sin(t * .8 + i * 2) * 3, lerp(bot - 60, level + 26 + [0, 14, -4][i], f) + Math.sin(t * 1.2 + i * 1.7) * 4, 1, [.3, -.25, .5][i] + Math.sin(t * .7 + i) * .05, .78 * f); });
        c.restore();
        if (pour > 0 && pour < 1) { // dòng matcha rót từ trên
          const wd = 15 * Math.min(1, pour * 8, (1 - pour) * 8); c.save(); c.strokeStyle = '#7fa93a'; c.lineCap = 'round'; c.lineWidth = wd; c.beginPath(); for (let y = 500 + pour * 40; y <= top + 20; y += 12) c.lineTo(gx + 40 + Math.sin(y * .05 - t * 9) * 2.4, y); c.stroke(); c.restore();
        }
        c.save(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(gx - tw + 30, top + 60); c.lineTo(gx - bw + 16, bot - 90); c.stroke();
        c.fillStyle = 'rgba(120,160,180,.55)'; for (let i = 0; i < 8; i++) { const f = (t * .05 * (1 + hash(i)) + hash(i + 7)) % 1, y = lerp(840, bot - 20, f), x = gx + (i % 2 ? 1 : -1) * (w(y) - 4 - hash(i + 2) * 26); c.globalAlpha = milk * Math.sin(f * Math.PI); c.beginPath(); c.ellipse(x, y, 4, 6, 0, 0, 7); c.fill(); }
        c.restore();
      }
    };
  }

  /* ---------- hai đứa ngồi ngắm trời, nhìn từ phía sau ---------- */
  function couple(S) {
    const q = { dur: 0, gap: 0, jit: 1.5, blot: 4 }, part = (pts, col, a = .9) => { const b = smooth(pts, true, 6); S.paper(b).wash(b, { ...q, c: col, a }).ink(b.concat([b[0]]), 2.6, q); };
    part([[-118, 0], [-108, -62], [-86, -112], [-48, -120], [-16, -98], [-8, -40], [-6, 0]], '#7f9fdd');
    part([[2, 0], [-2, -50], [16, -98], [48, -108], [78, -88], [92, -30], [100, 0]], '#f2b84b');
    part([[-78, -112], [-88, -148], [-66, -178], [-34, -174], [-22, -146], [-36, -114]], '#3a2747');
    part([[-20, -122], [-12, -156], [16, -168], [44, -152], [56, -100], [58, -48], [26, -40], [4, -60], [2, -100]], '#4a2f45');
    S.wash(heart(30, -66, 7), { ...q, c: '#ff6b6b', a: 1, op: 'source-over', edge: 0, blot: 0 });
  }

  /* ---------- 4. tô trời đêm ---------- */
  function night(ask) {
    P.setSeed(58);
    const S = new Sheet(), L = view.x0, R = view.x1, T = 380, B = 1230, k = view.k, W = view.W * view.dpr, H = view.H * view.dpr;
    const layer = () => { const cv = P.canvas(W, H), x = cv.getContext('2d'); P.toWorld(x); return [cv, x]; };
    // sáp trắng: chữ và sao nằm sẵn trên giấy, chỉ hiện khi màu nước đi qua
    const [wax, wx] = layer(); wx.fillStyle = '#000'; wx.textAlign = 'center'; wx.textBaseline = 'alphabetic';
    let fs = 118; wx.font = `400 ${fs}px "Playwrite VN", cursive`;
    const widest = Math.max(...ask.map(s => wx.measureText(s).width)); fs = Math.min(fs, fs * 780 / widest); wx.font = `400 ${fs}px "Playwrite VN", cursive`;
    wx.strokeStyle = '#000'; wx.lineWidth = 5; wx.lineJoin = 'round';
    ask.forEach((s, i) => { const y = 680 + i * 190; wx.fillText(s, 450, y); wx.strokeText(s, 450, y); });
    const stars = []; for (let i = 0; i < 90; i++) { const x = lerp(L, R, hash(i * 3.1)), y = lerp(T + 20, B - 60, hash(i * 5.7 + 2)); if (y > 560 && y < 1110 && x > 60 && x < 840) continue; stars.push([x, y, 1.6 + hash(i) * 3.4]); wx.beginPath(); wx.arc(x, y, 1.6 + hash(i) * 3.4, 0, 7); wx.fill(); }
    P.trace(wx, oval(735, 478, 44)); wx.fill(); wx.globalCompositeOperation = 'destination-out'; P.trace(wx, oval(714, 466, 38)); wx.fill();
    const ghost = P.canvas(W, H), gx = ghost.getContext('2d'); gx.drawImage(wax, 0, 0); gx.globalCompositeOperation = 'source-in'; gx.fillStyle = '#fff'; gx.fillRect(0, 0, W, H);
    wx.setTransform(1, 0, 0, 1, 0, 0); wx.globalAlpha = .3; wx.fillStyle = wx.createPattern(P.grain, 'repeat'); wx.fillRect(0, 0, W, H);
    const [dark, dx] = layer(); const g = dx.createLinearGradient(0, T - 40, 0, B + 30);
    [[0, '#1d2261'], [.45, '#3a3286'], [.75, '#7a4a97'], [1, '#e08a86']].forEach(q => g.addColorStop(...q)); dx.globalAlpha = .93; dx.fillStyle = g; dx.fillRect(L, T - 120, R - L, B - T + 260); dx.globalAlpha = 1;
    dx.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 22; i++) { const x = rnd(L, R), y = rnd(T, B), r = rnd(80, 260), q = dx.createRadialGradient(x, y, 0, x, y, r), c = i % 2 ? '20,18,80' : '150,120,210'; q.addColorStop(0, `rgba(${c},.28)`); q.addColorStop(1, `rgba(${c},0)`); dx.fillStyle = q; dx.fillRect(L, T - 120, R - L, B - T + 260); }
    dx.globalCompositeOperation = 'destination-out'; dx.setTransform(1, 0, 0, 1, 0, 0); dx.globalAlpha = .2; dx.fillStyle = dx.createPattern(P.grain, 'repeat'); dx.fillRect(0, 0, W, H); dx.globalAlpha = .96; dx.drawImage(wax, 0, 0);
    const [mask, mx] = layer(), [out, ox] = layer(); ox.setTransform(1, 0, 0, 1, 0, 0);
    const hairs = Array.from({ length: 26 }, () => ({ o: rnd(-1, 1), w: rnd(5, 17), a: rnd(.35, 1) }));
    const N = 14, M = 14, hit = new Uint8Array(N * M), rad = 74; let dirty = false, last = null, flood = -1, rowsDone = 0, full = null;
    const land = sprite([L - 10, 1200, R + 10, 1350], Q => { const p = []; for (let i = 0; i <= 16; i++) p.push([lerp(L - 10, R + 10, i / 16), 1262 - Math.sin(i / 16 * Math.PI) * 22 + noise(i * 2.1) * 12]); p.push(...edge(R + 10, L - 10, 1306, 28, 5)); Q.paper(p).wash(p, { c: '#4f7f78', c2: '#8fb08a', a: .8, jit: 4, blot: 12 }); for (let i = 0; i < 60; i++) { const x = rnd(L, R), y = rnd(1256, 1310); Q.stroke(curve(x, y, x + rnd(-10, 10), y - rnd(16, 34), rnd(-6, 6), 5), 5, pick(['#2f6b5f', '#5f9a6a']), { prof: 'leaf', a: .7 }); } });
    const two = sprite([-130, -190, 115, 10], couple, 1.1);
    const paint = (x0, y0, x1, y1) => { // một nhát cọ ướt
      const len = Math.hypot(x1 - x0, y1 - y0) || .01, nx = -(y1 - y0) / len, ny = (x1 - x0) / len, n0 = len < .02 ? 0 : 1;
      mx.lineCap = 'round'; mx.strokeStyle = '#000';
      mx.globalAlpha = .6; mx.lineWidth = rad * 1.05; mx.beginPath(); mx.moveTo(x0, y0); mx.lineTo(x1 + .01, y1); mx.stroke();
      for (const h of hairs) { const o = h.o * rad; mx.globalAlpha = h.a; mx.lineWidth = h.w; const ax = n0 ? nx * o : 0, ay = n0 ? ny * o : o; mx.beginPath(); mx.moveTo(x0 + ax, y0 + ay); mx.lineTo(x1 + ax + .01, y1 + ay); mx.stroke(); }
      const st = Math.max(1, Math.ceil(len / 25));
      for (let q = 0; q <= st; q++) { const X = lerp(x0, x1, q / st), Y = lerp(y0, y1, q / st); for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) if (!hit[j * N + i] && Math.hypot(60 + (i + .5) * 780 / N - X, 480 + (j + .5) * 640 / M - Y) < rad) hit[j * N + i] = 1; }
      dirty = true;
    };
    const api = {
      sheet: S, interactive: true, done: false, touched: false,
      cover: () => hit.reduce((a, b) => a + b, 0) / (N * M),
      down(x, y) { api.touched = true; last = [x, y]; if (!full) paint(x, y, x, y); },
      move(x, y) { if (!last) return 0; const d = Math.hypot(x - last[0], y - last[1]); if (d < 4) return 0; if (!full) paint(last[0], last[1], x, y); last = [x, y]; return d; },
      up() { last = null; },
      fill(t) { if (flood < 0) { flood = t; rowsDone = 0; } },
      onFull: null,
      live(c, t) {
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = .55; c.drawImage(ghost, 0, 0); c.restore();
        if (!api.touched && flood < 0 && t > .9 && t < 2) { // cọ tô mẫu một đường cho biết cách chơi
          const f = (t - .9) / 1.1, X = lerp(90, 420, ease(f)), Y = 640 + Math.sin(f * 5) * 26; if (api._d) paint(api._d[0], api._d[1], X, Y); api._d = [X, Y];
        }
        if (flood >= 0 && !full) {
          const rows = 10, u = clamp((t - flood) / 1.9) * rows;
          while (rowsDone < u && Math.floor(rowsDone + 1e-6) < rows) { const i = Math.floor(rowsDone + 1e-6), st = .1, a = rowsDone - i, y = lerp(T + 40, B - 26, i / (rows - 1)), x = f => i % 2 ? lerp(R + 90, L - 90, f) : lerp(L - 90, R + 90, f), wv = f => Math.sin(f * 7 + i) * 14; paint(x(a), y + wv(a), x(a + st), y + wv(a + st)); rowsDone += st; }
          if (u >= rows) { full = t; api.done = true; api.onFull && api.onFull(); }
        }
        if (dirty) { dirty = false; ox.globalCompositeOperation = 'copy'; ox.drawImage(mask, 0, 0); ox.globalCompositeOperation = 'source-in'; ox.drawImage(dark, 0, 0); }
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'multiply'; c.drawImage(out, 0, 0); c.restore();
        const q = ease(t / 1.1); land.draw(c, 0, (1 - q) * 30, 1, 0, q);
        two.draw(c, 450, 1296 + (1 - q) * 30 + Math.sin(t * 1.1) * 1.5, .95, 0, q);
        if (full) { // sao lấp lánh
          c.save(); c.strokeStyle = '#fff6d8'; c.lineCap = 'round'; stars.forEach(([x, y, r], i) => { const b = Math.pow(Math.max(0, Math.sin(t * (.8 + hash(i) * 1.2) + i * 1.9)), 6) * clamp((t - full) / 1); if (b < .05) return; c.globalAlpha = b; c.lineWidth = 2; const q = r * 3.4 * b + 3; c.beginPath(); c.moveTo(x - q, y); c.lineTo(x + q, y); c.moveTo(x, y - q); c.lineTo(x, y + q); c.stroke(); }); c.restore();
        }
      }
    };
    return api;
  }

  /* ---------- 5. hai đứa chở nhau đi ---------- */
  function together() {
    P.setSeed(71);
    const S = new Sheet(), L = view.x0 - 40, R = view.x1 + 40, HZ = 1130;
    const sky = edge(L, R, 690, 70, 5);
    S.wash(sky.concat([[R, HZ + 40], [L, HZ + 40]]), { c: '#3b3a92', c2: ['#7a56a8', '#f08f86', '#ffc36f'], a: .82, jit: 8, blot: 16, dur: 1.3, gap: .5 });
    S.wash([[L, HZ + 34]].concat(smooth([[-60, HZ + 34], [120, HZ + 8], [250, HZ - 60], [340, HZ - 88], [450, HZ - 60], [600, HZ + 6], [780, HZ + 30]], false, 6), [[R, HZ + 32], [R, HZ + 42], [L, HZ + 42]]), { c: '#5b4a94', a: .72, jit: 3, dur: .7, gap: .3 });
    S.reserve([[L, HZ + 38], [R, HZ + 38], [R, 1400], [L, 1400]]);
    const rd = edge(R, L, 1306, 34, 8);
    S.wash([[L, HZ + 38], [R, HZ + 38]].concat(rd), { c: '#8c7ab8', c2: '#c9a7bf', a: .66, jit: 5, blot: 12, dur: .9, gap: .3 });
    const bike = makeScooter(true, 1.3); P.setSeed(80);
    const palm = sprite([-120, -520, 140, 20], Q => sugarPalm(Q, 0, 0, 400, 96, .12)), W = R - L + 400;
    const fw = Array.from({ length: 6 }, (_, i) => { P.setSeed(90 + i); const col = ['#ffd45e', '#ff7f8a', '#9fe0c4', '#ffd45e', '#ffa7d0', '#a9d0ff'][i]; return sprite([-130, -130, 130, 130], Q => { for (let j = 0; j < 26; j++) { const a = j / 26 * 6.283 + rnd(-.08, .08), r = rnd(70, 116); Q.stroke(curve(Math.cos(a) * 26, Math.sin(a) * 26, Math.cos(a) * r, Math.sin(a) * r + 8, 4, 6), rnd(5, 9), col, { a: .95, op: 'source-over' }); } }); });
    return {
      sheet: S, boom: null,
      live(c, t) {
        const q = ease((t - 1) / 1.2); if (q <= 0) return; let n = 0;
        fw.forEach((f, i) => { const per = 4.2, u = ((t - 1.6 - i * .7) % per + per) % per; if (t < 1.6 + i * .7 || u > 2.2) return; const cyc = Math.floor((t - 1.6 - i * .7) / per), x = lerp(Math.max(L, -300) + 120, Math.min(R, 1200) - 120, hash(i * 3.7 + cyc * 1.9)), y = 800 + hash(i + cyc * 5.1) * 120, g = easeOut(u / .8); if (u < .05) n++; c.save(); c.globalAlpha = clamp((2.2 - u) / 1.2); f.draw(c, x, y + u * u * 9, .25 + g * .75); c.restore(); });
        const sp = 150, off = t * sp;
        for (let i = 0; i < Math.ceil(W / 420); i++) { const x = R + 200 - ((off + i * 420) % (Math.ceil(W / 420) * 420)); palm.draw(c, x, 1190, .8, Math.sin(t * .9 + i) * .012, q); }
        c.save(); c.globalAlpha = q * .8; c.strokeStyle = '#fff7ea'; c.lineWidth = 6; c.lineCap = 'round'; for (let x = R + 60 - (off * 1.25 % 130); x > L - 130; x -= 130) { c.beginPath(); c.moveTo(x, 1286); c.lineTo(x + 58, 1286); c.stroke(); } c.restore();
        const x = lerp(L - 260, 440, q) + Math.sin(t * .6) * 10, y = 1268 + Math.sin(t * 13) * 1.5;
        c.save(); c.globalAlpha = .3 * q; c.fillStyle = INK; c.beginPath(); c.ellipse(x, 1270, 185, 11, 0, 0, 7); c.fill(); c.restore();
        bike[Math.floor(t * 6) % 2].draw(c, x, y, 1.3, Math.sin(t * 2.1) * .008); spokes(c, x, y, 1.3, off / 48);
        for (let i = 0; i < 6; i++) { const f = (t * .3 + i / 6) % 1, r = 9 + hash(i) * 9; c.save(); c.globalAlpha = q * Math.sin(Math.PI * f) * .9; c.fillStyle = RED; P.trace(c, heart(x - 150 - f * 200, y - 270 - f * 130 + Math.sin(f * 7 + i) * 18, r)); c.fill(); c.restore(); }
      }
    };
  }

  window.Scenes = { cover, pickup, supper, matcha, night, together };
  window.Art = { sugarPalm, floatHouse, scooter, makeScooter, spokes, heart, steam, edge }; // trang chính dùng chung bộ hình này
})();
