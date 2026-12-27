/* Xem lại hành trình: một cuốn sách giấy nổi trên bàn gỗ. Mỗi cột mốc là một trang dựng lên khi lật tới.
   Mọi chuyển động đều tính từ (trang đang mở, giây thứ mấy của trang), nên dừng, tua, lật lui đều được. */
(function () {
  'use strict';
  const P = window.Paint, W = window.World, D = window.Data, Cut = window.Cut, Pe = window.People, { clamp, lerp, ease, easeOut, mix, rnd, pick, curve, smooth, oval, hash } = P;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, RAD = Math.PI / 180, STRIPS = 6;
  const back = t => { t = clamp(t); const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  const seg = (t, a, d) => calm ? (t >= a ? 1 : 0) : clamp((t - a) / d);
  const el = (tag, cls, up) => { const e = document.createElement(tag); if (cls) e.className = cls; if (up) up.append(e); return e; };
  const icon = n => `<svg><use href="#i-${n}"/></svg>`;
  const TURN = 1.5, FIRST = 2.9, EACH = 3.7, TAIL = 2.2;
  const ANH_MOI_MOC = 1; // mỗi cột mốc hiện mấy ảnh (đặt tên file có chữ "main" để chọn ảnh nào được hiện)
  let J = null;

  /* ---------- khung ---------- */
  function build(o) {
    const root = el('div', 'jr', document.body); root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Xem lại hành trình');
    root.innerHTML = `<div class="jr-cam"><div class="jr-world"></div></div><div class="jr-lamp"></div>
      <div class="jr-top"><div class="jr-way"><i></i><b></b><input type="range" min="0" step="1" aria-label="Chọn cột mốc"><svg><use href="#i-heart"/></svg></div><button class="ic" type="button" data-a="close" aria-label="Đóng">${icon('x')}</button></div>
      <div class="jr-low"><div class="jr-say" aria-live="polite"><p class="jr-day"></p><p class="jr-ttl"></p><p class="jr-txt"></p></div>
        <div class="jr-ctl"><button class="ic txt" type="button" data-a="speed" aria-label="Tốc độ">1×</button><button class="ic" type="button" data-a="prev" aria-label="Trang trước">${icon('prev')}</button><button class="ic main" type="button" data-a="play" aria-label="Tạm dừng">${icon('pause')}</button><button class="ic" type="button" data-a="next" aria-label="Trang sau">${icon('next')}</button><button class="ic" type="button" data-a="sound" aria-label="Tắt nhạc">${icon('note')}</button></div>
        <div class="jr-end" hidden><button type="button" data-a="again">Xem lại từ đầu</button><button type="button" data-a="close">Về trang chính</button></div></div>
      <div class="jr-wait" role="status">Đang rửa ảnh...</div>`;
    const $ = s => root.querySelector(s), n = o.items.length;
    const stops = o.items.map((it, i) => ({ ...it, src: it, i, duo: i > 0 || !/hẹn hò/i.test(it.title), want: ANH_MOI_MOC }));
    stops.push({ i: n, title: 'Hôm nay', day: o.today, displayDate: new Date().toLocaleDateString('vi-VN'), theme: 'tet', finale: true, files: [], duo: true, desc: 'Cuốn sách còn nhiều trang trống lắm, mình viết tiếp nha.' });
    const j = { o, root, $, stops, cam: $('.jr-cam'), world: $('.jr-world'), i: -1, from: null, t: 0, rev: false, play: true, speed: 1, clock: 0, art: {}, wait: 0 };
    const way = $('.jr-way'), r = $('input'); r.max = stops.length - 1; stops.forEach((s, i) => { const u = el('u'); u.style.left = i / (stops.length - 1) * 100 + '%'; way.insertBefore(u, r); });
    return j;
  }

  /* ---------- kích thước ---------- */
  function measure(j) {
    const w = innerWidth, h = innerHeight, big = w >= 820, dpr = Math.min(devicePixelRatio || 1, 2);
    j.w = w; j.h = h; j.big = big; j.dpr = dpr; j.L = Math.round(big ? Math.min(h * .385, w * .4) : Math.min(h * .375, w * 1.05)); j.pw = Math.round(big ? Math.min(w * .62, h * 1.18) : Math.min(w * .8, h * .6)); j.persp = h * 1.6; j.hy = h * (big ? .435 : .452);
    j.u = Math.min(j.pw / 800, j.L / 560); j.cam.style.perspective = j.persp + 'px'; j.cam.style.perspectiveOrigin = `${w / 2}px ${j.hy}px`;
    j.zf = h * .43; j.sf = j.persp / (j.persp - j.zf); // chỗ ảnh dừng trước mặt người xem
  }

  /* ---------- giấy in: tờ trời và tờ đất ---------- */
  function sheet(j, w, h, fn) { const cv = P.canvas(w * j.dpr, h * j.dpr), c = cv.getContext('2d'); c.scale(j.dpr, j.dpr); fn(c); c.globalAlpha = .05; c.fillStyle = c.createPattern(P.grain, 'repeat'); c.fillRect(0, 0, w, h); return cv; }
  function wallArt(j, s) {
    const T = W.THEMES[s.theme], w = j.pw, h = j.L; P.setSeed(s.i * 7 + 3);
    return sheet(j, w, h, c => {
      const cols = [T.sky[0], mix(T.sky[0], T.sky[1], .5), T.sky[1], mix(T.sky[1], T.sky[2], .5), T.sky[2]]; c.fillStyle = cols[0]; c.fillRect(0, 0, w, h);
      cols.slice(1).forEach((k, i) => { const y = h * (.2 + i * .19), a = rnd(0, 9); c.fillStyle = k; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w + 8; x += 8) c.lineTo(x, y + Math.sin(x / w * (5 + i) + a) * h * .022); c.lineTo(w, h); c.fill(); });
      if (T.night) { for (let i = 0; i < 46; i++) { c.globalAlpha = rnd(.5, 1); c.fillStyle = '#fff3cf'; c.beginPath(); c.arc(rnd(0, w), rnd(0, h * .7), rnd(.7, 2.2) * (j.big ? 1.3 : 1), 0, 7); c.fill(); } c.globalAlpha = 1; }
      const g = c.createLinearGradient(0, h * .82, 0, h); g.addColorStop(0, 'rgba(70,30,50,0)'); g.addColorStop(1, 'rgba(70,30,50,.3)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    });
  }
  function floorArt(j, s) {
    const T = W.THEMES[s.theme], w = j.pw, h = j.L, dim = T.night ? T.tint : '#ffffff', M = k => T.night ? mix(k, dim, .35 * T.night) : k;
    return sheet(j, w, h, c => {
      c.fillStyle = M(T.land); c.fillRect(0, 0, w, h); c.fillStyle = mix(M(T.land), '#ffffff', .16); c.fillRect(0, 0, w, h * .16);
      const a = h * .44, b = h * .76; c.fillStyle = 'rgba(74,47,56,.8)'; c.fillRect(0, a - 1.5, w, b - a + 3); c.fillStyle = M(T.road); c.fillRect(0, a, w, b - a); c.fillStyle = '#fffaf0'; for (let x = w * .02; x < w; x += w * .13) c.fillRect(x, (a + b) / 2 - h * .012, w * .07, h * .024);
      P.setSeed(s.i + 40); for (let i = 0; i < 26; i++) { const y = pick([rnd(h * .05, h * .4), rnd(h * .8, h * .97)]); c.strokeStyle = mix(M(T.land), '#40603a', .35); c.lineWidth = 1.6; const x = rnd(0, w); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 3, y - 7); c.moveTo(x + 5, y); c.lineTo(x + 9, y - 6); c.stroke(); }
      const g = c.createLinearGradient(0, 0, 0, h * .2); g.addColorStop(0, 'rgba(70,30,50,.42)'); g.addColorStop(1, 'rgba(70,30,50,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    });
  }
  function coverArt(j) {
    const w = j.pw, h = j.L, cloth = sheet(j, w, h, c => {
      c.fillStyle = '#a92a33'; c.fillRect(0, 0, w, h); c.globalAlpha = .1; c.strokeStyle = '#ffffff'; c.lineWidth = .6; for (let x = 0; x < w; x += 3) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } c.strokeStyle = '#2a0508'; for (let y = 0; y < h; y += 3) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } c.globalAlpha = 1;
      const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#f6d58c'); g.addColorStop(.45, '#fff2c4'); g.addColorStop(.6, '#d9a441'); g.addColorStop(1, '#f6d58c'); c.strokeStyle = c.fillStyle = g; c.lineWidth = 2; c.strokeRect(14, 14, w - 28, h - 28); c.lineWidth = 1; c.strokeRect(20, 20, w - 40, h - 40);
      c.textAlign = 'center'; const f = Math.min(w / 11.5, h / 6.6); c.font = `400 ${f}px "Playwrite VN", cursive`; c.fillText('Chuyện tình yêu', w / 2, h * .36); c.fillText('của chúng mình', w / 2, h * .36 + f * 1.7);
      P.trace(c, P.heart(w / 2, h * .36 + f * 3.1, f * .42)); c.fill(); c.font = `600 ${f * .42}px "Be Vietnam Pro", sans-serif`; c.fillText('02/09/2024', w / 2, h * .36 + f * 4.35);
    }); return cloth;
  }

  /* ---------- tấm giấy đứng ---------- */
  const keep = {}; // hình cắt dùng lại giữa các trang
  function cut(j, name, box, fn, k, border) { const key = name + '@' + k.toFixed(3); return keep[key] || (keep[key] = (() => { P.setSeed(name.length * 13 + 5); const cv = Cut.sprite(box, fn, k, border); return { cv, sh: Cut.shadowOf(cv) }; })()); }
  function card(j, g, a, box, sc, x, z, o = {}) { // chân tấm giấy ở (x, z) trên trang
    const w = (box[2] - box[0]) * sc, h = (box[3] - box[1]) * sc, e = el('div', 'jr-cd', g), base = -box[1] * sc, left = -box[0] * sc; const put = q => { q.style.width = w + 'px'; q.style.height = h + 'px'; q.style.margin = `${-base}px 0 0 ${-left}px`; q.style.transformOrigin = `${left}px ${base}px`; };
    put(e); const cvs = (Array.isArray(a) ? a : [a]).map(q => { const c = el('canvas', '', e); c.width = q.cv.width; c.height = q.cv.height; c.getContext('2d').drawImage(q.cv, 0, 0); return c; }); let s = null;
    if (o.shadow !== 0) { const q = (Array.isArray(a) ? a[0] : a).sh; s = el('canvas', 'jr-sd', g); s.width = q.width; s.height = q.height; s.getContext('2d').drawImage(q, 0, 0); put(s); }
    return { e, s, cvs, x, z, h: base, ...o };
  }
  function spread(j, i) {
    if (j.art[i]) return j.art[i]; const s = j.stops[i], T = W.THEMES[s.theme], g = el('div', 'g3', j.world), L = j.L, pw = j.pw, u = j.u, k = Math.min(2.2, u * j.dpr * 1.15), A = { s, g, wall: wallArt(j, s), floor: floorArt(j, s), cards: [], photos: [] };
    const fu = Math.min(pw / 800, L * .92 / 540), hw = Math.round(pw / 2 / fu) + 4, fb = [-hw, -540, hw, 24]; A.cards.push(card(j, g, cut(j, 'far-' + s.theme, fb, S => { P.setSeed(W.seeds[s.theme]); W.FAR[s.theme](S); }, Math.min(2, fu * j.dpr * 1.2), 9), fb, fu, 0, L * .13, { sway: .3 }));
    const [oc, ox, oy] = T.orb, orb = cut(j, 'orb-' + s.theme, [-60, -60, 60, 60], S => { S.wash(oval(0, 0, 46), { c: oc, a: 1 }); S.wash(oval(-12, -10, 9), { c: mix(oc, '#ffffff', .4), a: 1, shade: 0 }); }, k, 6); A.cards.push(card(j, g, orb, [-60, -60, 60, 60], u * .95, (ox - .5) * pw * .92, L * .07, { hang: -L * (.52 + oy * .42), shadow: 0 }));
    const tb = [-190, -480, 190, 20], tree = v => cut(j, 'tree-' + T.tree + v, tb, S => W.TREE[T.tree](S, v), k);
    A.cards.push(card(j, g, tree(0), tb, u * .92, -pw * .4, L * .33, { sway: 1 }), card(j, g, tree(1), tb, u * .8, pw * .42, L * .27, { sway: 1 }));
    const gb = [-120, -80, 120, 14]; const grass = v => cut(j, 'grass' + s.theme + v, gb, S => { P.setSeed(v + 9); for (let q = 0; q < 30; q++) { const x = rnd(-100, 100); S.stroke(curve(x, 6, x + rnd(-14, 14), -rnd(18, 52), 6, 6), rnd(8, 13), pick(T.night ? ['#4d6a78', '#5f7f86', '#3f5a70'] : ['#5f9a55', '#7fae63', '#93bd62']), { prof: 'leaf', a: 1 }); } for (let q = 0; q < 5; q++) { const x = rnd(-85, 85), y = -rnd(30, 60), c = pick(['#ff7b8c', '#ffd23f', '#ffffff', '#c99be6']); for (let m = 0; m < 5; m++) S.wash(oval(x + Math.cos(m * 1.257) * 8, y + Math.sin(m * 1.257) * 8, 6), { c, a: 1, shade: 0 }); S.wash(oval(x, y, 4), { c: '#e08a2a', a: 1, shade: 0 }); } }, k, 5);
    A.cards.push(card(j, g, grass(1), gb, u, -pw * .38, L * .93, { sway: 1.4 }), card(j, g, grass(2), gb, u * .9, pw * .36, L * .95, { sway: 1.4 }));
    const sb = [-90, -206, 90, 14], st = (() => { const cv = P.canvas(180 * k, 220 * k), base = cut(j, 'stone', sb, S => { const b = [[-58, 4], [-58, -132], ...oval(0, -132, 58, 56, Math.PI, 2 * Math.PI, 18), [58, -132], [58, 4]], q = [[-58, -118], [-58, -132], ...oval(0, -132, 58, 56, Math.PI, 2 * Math.PI, 18), [58, -132], [58, -118]]; S.wash(b, { c: '#f4f1ea', a: 1 }).wash(q, { c: '#dc3b3f', a: 1 }).ink(b.concat([b[0]]), 3).ink([[-58, -118], [58, -118]], 2.4); }, k), c = cv.getContext('2d'); c.drawImage(base.cv, 0, 0); c.scale(k, k); c.translate(90, 206); c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = '700 25px "Be Vietnam Pro", sans-serif'; c.fillText('NGÀY', 0, -134); c.fillStyle = '#3a2430'; c.font = `800 ${String(s.day).length > 3 ? 42 : 52}px "Be Vietnam Pro", sans-serif`; c.fillText(s.day, 0, -52); return { cv, sh: base.sh }; })();
    if (!s.finale) A.cards.push(card(j, g, st, sb, u * .95, pw * (j.big ? .27 : .31), L * .5));
    const pose = (name, fn) => [-.12, .06, .24].map((a, q) => cut(j, name + q, Pe.POSE_BOX, S => fn(S, a), k));
    const files = s.finale ? [] : D.pickPhotos(s, s.want); A.none = !files.length;
    if (!s.duo) A.cards.push(card(j, g, pose('her', (S, a) => Pe.standHer(S, 0, { arm: a })), Pe.POSE_BOX, u * .8, pw * .1, L * .4, { wave: 1 }));
    else if (A.none) A.cards.push(card(j, g, pose('two', (S, a) => Pe.together(S, a)), Pe.POSE_BOX, u * (s.finale ? .74 : .92), s.finale ? 0 : -pw * .06, L * (s.finale ? .74 : .55), { wave: 1 }));
    if (!s.duo || !A.none) { // chiếc xe
      const r = card(j, g, [1, 2].map(v => cut(j, 'rider' + s.duo + v, Pe.RIDER_BOX, S => { P.setSeed(v * 9); Pe.rider(S, s.duo); }, k)), Pe.RIDER_BOX, u * .88, 0, L * .6, { ride: 1, park: s.duo ? -pw * .1 : -pw * .2 }); r.wheels = [[-92, -36], [104, -36]].map(([x, y]) => { const c = el('canvas', '', r.e), q = Math.round(44 * k); c.width = c.height = q; const m = c.getContext('2d'); m.translate(q / 2, q / 2); m.scale(k, k); m.strokeStyle = '#5d4b5c'; m.lineWidth = 2.4; for (let v = 0; v < 5; v++) { m.rotate(1.2566); m.beginPath(); m.moveTo(0, 0); m.lineTo(0, -18); m.stroke(); } const z = u * .88; c.style.cssText = `width:${44 * z}px;height:${44 * z}px;left:${(x + 190 - 22) * z}px;top:${(y + 348 - 22) * z}px`; return c; }); A.rider = r; A.cards.push(r);
    }
    if (files.length) {
      const c = el('canvas', 'jr-ln', g), h = L * .3; c.width = pw * j.dpr; c.height = h * j.dpr; c.style.cssText = `left:${-pw / 2}px;top:0;width:${pw}px;height:${h}px`; const x = c.getContext('2d'); x.scale(j.dpr, j.dpr); x.strokeStyle = '#fff6e2'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 2); x.quadraticCurveTo(pw / 2, h * .36, pw, 2); x.stroke(); A.line = c;
      files.forEach(f => shot(j, A, f));
    }
    if (s.finale) heartOf(j, A);
    A.g.style.visibility = 'hidden'; return (j.art[i] = A);
  }
  function shot(j, A, f) {
    const e = el('button', 'jr-ph', A.g); e.type = 'button'; e.tabIndex = -1; e.setAttribute('aria-label', 'Mở ảnh lớn'); const p = { e, f, ok: null };
    const size = () => { const mw = j.w * (j.big ? .56 : .86) - 18, mh = j.h * (j.big ? .6 : .5) - 18, r = f.w / f.h, w = Math.min(mw, mh * r), h = w / r; p.w = w + 18; p.h = h + 18; e.style.width = p.w + 'px'; e.style.height = p.h + 'px'; e.style.margin = `${-p.h / 2}px 0 0 ${-p.w / 2}px`; }; size();
    const ph = D.photo(f, 1200, { ratio: false, eager: true, onturn: size }); e.append(ph); ph.ready.then(ok => { p.ok = ok; size(); if (!ok) { e.remove(); A.photos = A.photos.filter(q => q !== p); } }); e.style.visibility = 'hidden';
    e.onclick = ev => { ev.stopPropagation(); j.o.lightbox(f, A.photos.map(q => q.f)); }; A.photos.push(p);
  }
  function heartOf(j, A) { // trái tim ghép ảnh dựng lên ở trang cuối
    A.fire = ['#ffd45e', '#ff8f98', '#9fe0c4', '#ffa7d0', '#a9d0ff'].map(col => { const f = 110 * j.u, c = P.canvas(f * 2 * j.dpr, f * 2 * j.dpr), x = c.getContext('2d'); x.scale(j.dpr, j.dpr); x.translate(f, f); x.strokeStyle = col; x.lineCap = 'round'; for (let q = 0; q < 22; q++) { x.rotate(.2856); x.lineWidth = (q % 2 ? 3 : 5) * j.u; x.beginPath(); x.moveTo(f * .24, 0); x.lineTo(f * (q % 2 ? .66 : .92), 0); x.stroke(); } c.style.cssText = `left:0;top:0;width:${f * 2}px;height:${f * 2}px;margin:${-f}px 0 0 ${-f}px`; A.g.append(c); return c; });
    const im = j.o.files.filter(D.isImg), R = Math.min(j.pw * .43, j.L * .5) / 17, a = R * 4.5; A.heart = []; const st = Math.max(1, Math.floor(im.length / 58));
    for (const [n, s] of [[27, 1], [18, .72], [10, .43], [3, .14]]) for (let i = 0; i < n; i++) { const t = (i + .5) / n * Math.PI * 2, x = 16 * Math.sin(t) ** 3 * s, y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * s, f = im[(A.heart.length * st) % im.length]; if (!f) return; const e = el('div', 'jr-hh', A.g); e.style.cssText = `width:${a}px;height:${a}px;margin:${-a / 2}px 0 0 ${-a / 2}px`; e.append(D.photo(f, 200, { ratio: false, eager: true })); A.heart.push({ e, x: x * R, y: -j.L * .66 + (y - 1) * R, r: hash(A.heart.length) * 24 - 12, d: Math.hypot(x, y) / 17 }); }
  }
  const drop = (j, i) => { const a = j.art[i]; if (a) { a.g.remove(); delete j.art[i]; } };

  /* ---------- cuốn sách và cái bàn ---------- */
  function setup(j) {
    measure(j); Object.values(j.art).forEach(a => a.g.remove()); j.art = {}; j.world.textContent = ''; j.shown = {}; const { pw, L, world: w } = j;
    const desk = el('canvas', '', w), dw = j.w * 3, dh = j.h * 3; desk.width = desk.height = 1024; const c = desk.getContext('2d'); P.setSeed(12); for (let i = 0; i < 6; i++) { c.fillStyle = mix('#7a4b32', '#5c3524', P.rand()); c.fillRect(0, i * 171, 1024, 171); for (let q = 0; q < 70; q++) { const y = i * 171 + rnd(0, 171), a = rnd(2, 12), f = rnd(1, 3); c.strokeStyle = P.rgba(pick(['#3d2013', '#93603f', '#4a2918']), rnd(.12, .4)); c.lineWidth = rnd(.5, 2.4); c.beginPath(); for (let x = 0; x <= 1024; x += 32) c.lineTo(x, y + Math.sin(x / 1024 * f * 6.28 + q) * a * .5); c.stroke(); } c.fillStyle = 'rgba(25,10,6,.7)'; c.fillRect(0, i * 171, 1024, 3); }
    desk.style.cssText = `width:${dw}px;height:${dh}px;margin:${-dh * .55}px 0 0 ${-dw / 2}px;transform-origin:50% 55%;transform:translateY(30px) rotateX(90deg)`;
    const box = (cls, x, y, ww, hh, css) => { const e = el('div', cls, w); e.style.cssText = `width:${ww}px;height:${hh}px;margin:${y}px 0 0 ${x}px;${css}`; return e; }, m = 12;
    box('', -pw / 2 - 30, -20, pw + 60, L + 60, 'background:rgba(20,6,8,.55);filter:blur(16px);transform-origin:50% 20px;transform:translateY(28px) rotateX(90deg)');
    box('', -pw / 2 - m, 0, pw + m * 2, L + m, 'background:#8f1f29;border-radius:4px;transform-origin:50% 0;transform:translateY(20px) rotateX(90deg)');
    box('', -pw / 2, 0, pw, 17, `background:repeating-linear-gradient(#fffaf0 0 1.5px,#d9cbb8 1.5px 2.6px);transform-origin:50% 0;transform:translate3d(0,1px,${L}px)`);
    j.board = box('', -pw / 2 - m, -L - m, pw + m * 2, L + m, 'background:#8f1f29;border-radius:4px;transform-origin:50% 100%');
    const page = name => { const e = el('div', 'jr-pg', w); e.style.cssText = `width:${pw}px;height:${L}px;margin-left:${-pw / 2}px`; const q = el('canvas', '', e); q.width = pw * j.dpr; q.height = L * j.dpr; j[name] = { e, c: q.getContext('2d'), q }; };
    page('wall'); page('floor'); j.wall.e.style.marginTop = -L + 'px'; j.wall.e.style.transformOrigin = '50% 100%'; j.floor.e.style.transformOrigin = '50% 0'; j.floor.e.style.transform = 'rotateX(90deg)';
    j.strips = []; let up = w; for (let i = 0; i < STRIPS; i++) { const e = el('div', 'jr-st', up), h = L / STRIPS; e.style.width = pw + 'px'; e.style.height = h + 'px'; if (!i) e.style.marginLeft = -pw / 2 + 'px'; else e.style.top = h + 'px'; const f = [0, 1].map(() => { const q = el('canvas', '', e); q.width = pw * j.dpr; q.height = Math.round(h * j.dpr); return q; }); j.strips.push({ e, f }); up = e; }
    j.dim = el('div', '', w); j.dim.style.cssText = `width:${j.w * 2}px;height:${j.h * 2}px;margin:${-j.h}px 0 0 ${-j.w}px;background:#1d0b14;pointer-events:none`; j.cover = coverArt(j);
  }
  function show(j, name, art, id) { if (j.shown[name] === id) return; j.shown[name] = id; const p = j[name]; p.c.drawImage(art, 0, 0, p.q.width, p.q.height); }
  function dress(j, front, rear, id) { if (j.shown.leaf === id) return; j.shown.leaf = id; const n = STRIPS; j.strips.forEach(({ f }, i) => { const [a, b] = f, sh = front.height / n, sh2 = rear.height / n; a.getContext('2d').drawImage(front, 0, i * sh, front.width, sh, 0, 0, a.width, a.height); b.getContext('2d').drawImage(rear, 0, rear.height - (i + 1) * sh2, rear.width, sh2, 0, 0, b.width, b.height); }); }

  /* ---------- một khung hình ---------- */
  const shots = A => A.photos.length, span = A => A.s.finale ? 7 : FIRST + shots(A) * EACH + (A.none || !shots(A) ? 3.4 : TAIL);
  function layCards(j, A, p, phi, T, x) { // p: 0 gập, 1 đứng; phi: góc của tờ giấy đang mang nó
    const c = Math.cos(phi * RAD), s = Math.sin(phi * RAD); A.g.style.visibility = p > .002 ? 'visible' : 'hidden'; if (p <= .002) return;
    A.cards.forEach((k, i) => {
      const q = back(clamp(p * 1.6 - (k.z / j.L) * .6)), fold = (k.h > k.z ? -1 : 1) * 90 * (1 - q), sw = (k.sway || 0) * Math.sin(T * 1.3 + i * 2) * 1.1, X = k.ride ? x : k.x; let y = k.z * c, z = k.z * s;
      if (k.hang) { const d = (1 - ease(clamp(p * 1.3))) * j.L; k.e.style.transform = `translate3d(${X}px,${k.hang - d}px,${z}px) rotateZ(${Math.sin(T * 1.1) * 4}deg)`; }
      else { const bob = k.ride && Math.abs(j.vx) > .02 ? Math.sin(T * 24) * 1.4 : 0; k.e.style.transform = `translate3d(${X}px,${y + bob}px,${z}px) rotateX(${phi - 90 + fold}deg) rotateZ(${sw}deg)`; }
      if (k.s) { k.s.style.transform = `translate3d(${X}px,${y - .8}px,${z}px) rotateX(90deg) skewX(-24deg) scaleY(${.42 * clamp(q)})`; k.s.style.opacity = .3 * clamp(p * 2 - 1); }
      if (k.cvs.length > 1) { const n = k.wave ? [0, 1, 2, 1][Math.floor(T * 4.5) % 4] : Math.floor(T * 6) % 2; k.cvs.forEach((v, m) => { v.style.visibility = m === n ? 'inherit' : 'hidden'; }); }
      if (k.wheels) k.wheels.forEach(v => { v.style.transform = `rotate(${X / (36 * j.u * .88)}rad)`; });
    });
  }
  function render(j) {
    const { stops, L, pw, persp } = j, A = spread(j, j.i), B = j.from === null ? null : spread(j, j.from), s = A.s, t = j.t, T = calm ? 0 : j.clock, first = B === null, rev = j.rev, u0 = seg(t, 0, first ? 1.9 : TURN), u = ease(u0), v = rev ? 1 - u : u, e = t - (rev ? .55 : 0) - (first ? .35 : 0), D0 = span(A), end = D0 - t, turning = u0 < 1;
    // máy quay: nhìn từ trên xuống khi lật trang, hạ thấp khi vào cảnh
    const focusT = shots(A) ? e - FIRST : -1, high = Math.sin(Math.PI * u0), pitch = j.pre ? lerp(66, 66, 0) : lerp(first ? 66 : 31, 31, first ? u : 1) + high * (first ? 0 : 9), yaw = Math.sin(T * .32) * 3.4 + (j.mx || 0) * 4, push = (1 - high) * Math.min(1, t / 6) * j.h * .035;
    const hy = j.hy - (first ? (1 - u) * j.L * .42 : 0); j.world.style.transform = `translate3d(${j.w / 2}px,${hy}px,${push}px) rotateX(${-pitch}deg) rotateY(${yaw}deg)`;
    // tờ đang lật
    const lean = 'rotateX(7deg)', phi = lerp(90, 187, v);
    j.strips[0].e.style.visibility = turning ? 'visible' : 'hidden';
    if (turning) {
      if (rev) { show(j, 'wall', A.wall, 'w' + j.i); show(j, 'floor', B.floor, 'f' + j.from); dress(j, A.floor, B.wall, 'r' + j.i + '-' + j.from); }
      else { if (B) show(j, 'wall', B.wall, 'w' + j.from); show(j, 'floor', A.floor, 'f' + j.i); dress(j, B ? B.floor : j.cover, A.wall, 'l' + j.from + '-' + j.i); }
      const bend = (first ? -3 : -13) * Math.sin(Math.PI * v) * (rev ? -.6 : 1); j.strips.forEach(({ e: q }, i) => { q.style.transform = i ? `rotateX(${bend}deg)` : `translateY(-1.2px) rotateX(${phi - bend * 1.6}deg)`; });
    } else { show(j, 'wall', A.wall, 'w' + j.i); show(j, 'floor', A.floor, 'f' + j.i); }
    const up = !(first && turning); j.wall.e.style.visibility = up ? 'visible' : 'hidden'; j.wall.e.style.transform = lean; j.board.style.visibility = first && u0 < .5 ? 'hidden' : 'visible'; j.board.style.transform = `translateZ(-3px) rotateX(${first ? 187 - phi + 7 : 7}deg)`; if (first && turning) j.board.style.transform = `translateZ(-3px) rotateX(${phi - 180}deg)`;
    // xe chạy vào, chạy ra
    const far = pw * .5 + j.w * .5 + 200 * j.u, r = A.rider; let x = 0; if (r) { const a = seg(e, 1.05, 1.7), b = s.i < stops.length - 1 ? seg(-end, -1.05, 1) : 0; x = lerp(-far, r.park, easeOut(a)) + (far - r.park) * b * b; j.vx = a > 0 && a < 1 || b > 0 ? 1 : 0; }
    if (B && j.from !== j.i) layCards(j, B, 1 - ease(clamp(t / .42)), rev ? 90 : phi, T, 1e4);
    layCards(j, A, calm ? (t > 0 ? 1 : 0) : clamp((e - .72) / 1.15), 90, T, x);
    for (const k in j.art) j.art[k].g.style.display = +k === j.i || (turning && +k === j.from) ? '' : 'none';
    if (B && turning) for (const q of [B.line, ...B.photos.map(p => p.e), ...(B.heart || []).map(h => h.e), ...(B.fire || [])]) if (q) q.style.opacity = 1 - clamp(t / .35);
    if (A.line) A.line.style.opacity = 1;
    // ảnh: nhấc khỏi trang, dừng trước mặt, rồi treo lên dây
    const n = shots(A), zl = L * .17, gone = s.i < stops.length - 1 ? ease(seg(-end, -.95, .8)) : 0, lift = gone * L * 1.5, sagY = q => -L * .96 + L * .3 * .72 * q * (1 - q); let dim = 0;
    if (A.line) { A.line.style.transform = `translate3d(0,${-L * .96 - lift - (1 - ease(seg(e, 1.4, .8))) * L * .8}px,${zl - 1}px)`; A.line.style.visibility = e > 1.35 && !gone || gone && gone < 1 ? 'visible' : 'hidden'; }
    A.photos.forEach((p, i) => {
      const a = focusT - i * EACH, vis = a > 0 && gone < 1; p.e.style.visibility = vis ? 'visible' : 'hidden'; if (!vis) return;
      const inn = ease(seg(a, 0, .75)), out = ease(seg(a, EACH, .8)), f = inn * (1 - out); dim = Math.max(dim, f);
      const q = (i + .5) / n, cw = Math.min(pw * .84 / Math.max(n, 3), pw * (n < 3 ? .34 : .24)), ss = Math.min(cw / p.w, L * (n < 3 ? .47 : .42) / p.h), sy = sagY(q) + p.h * ss / 2, sx = (q - .5) * pw * .94, vy = (j.h * (j.big ? .4 : .405) - hy) / j.sf, vz = j.zf - push;
      // điểm trước mặt đổi về toạ độ của cuốn sách
      const cp = Math.cos(pitch * RAD), sp = Math.sin(pitch * RAD), cy = Math.cos(yaw * RAD), sn = Math.sin(yaw * RAD), y1 = vy * cp - vz * sp, z1 = vy * sp + vz * cp, fx = -z1 * sn, fz = z1 * cy;
      const X0 = a < 1.2 ? 0 : sx, Y0 = a < 1.2 ? -p.h * .05 : sy - lift, Z0 = a < 1.2 ? L * .85 : zl, S0 = a < 1.2 ? ss * .6 : ss, zoom = 1 + clamp(a / EACH) * .035, tilt = (hash(i + s.i * 5) - .5) * 5, sway = Math.sin(T * 1.2 + i * 1.7) * 2.2 * out;
      p.e.style.transform = `translate3d(${lerp(X0, fx, f)}px,${lerp(Y0, y1, f) - Math.sin(Math.PI * f) * L * .06}px,${lerp(Z0, fz, f)}px) rotateY(${-yaw * f}deg) rotateX(${pitch * f + (a < 1.2 ? 80 * (1 - inn) : 0)}deg) rotateZ(${tilt * f + sway}deg) scale(${lerp(S0, zoom / j.sf, f)})`;
      p.e.style.opacity = clamp(a / .12);
    });
    const dz = j.zf - push - 12, cp = Math.cos(pitch * RAD), sp = Math.sin(pitch * RAD); j.dim.style.visibility = dim > .01 ? 'visible' : 'hidden'; j.dim.style.opacity = dim * .34; j.dim.style.transform = `rotateY(${-yaw}deg) rotateX(${pitch}deg) translateZ(${dz}px)`; void cp; void sp;
    if (A.fire) A.fire.forEach((f, i) => { const z = T - i * .83, c = calm ? .35 : ((z % 3.2) + 3.2) % 3.2 / 1.7, on = e > 1.9 && c < 1, m = Math.floor(z / 3.2); f.style.visibility = on ? 'visible' : 'hidden'; if (on) { f.style.opacity = clamp((1 - c) * 2.2); f.style.transform = `translate3d(${(hash(m * 3.1 + i) - .5) * pw * 1.02}px,${-L * (.62 + hash(m + i * 7.7) * .5) + c * c * 14}px,${L * .1}px) scale(${.35 + easeOut(c * 2) * .8})`; } });
    if (A.heart) A.heart.forEach((h, i) => { h.e.style.opacity = 1; const q = back(seg(e, 2.1 + h.d * 1.3, .7)), b = 1 + Math.pow(Math.max(0, Math.sin(T * 2.4)), 6) * .05; h.e.style.visibility = q > .01 ? 'visible' : 'hidden'; h.e.style.transform = `translate3d(${h.x * b}px,${-j.L * .6 + (h.y + j.L * .6) * b - (1 - q) * 30}px,${L * .3 + i * .15}px) rotateZ(${h.r}deg) scale(${Math.max(0, q)})`; });
    caption(j, A, B, e, u0); const w = (j.i + clamp(t / D0)) / (stops.length - 1); j.$('.jr-way b').style.transform = `scaleX(${clamp(j.i / (stops.length - 1))})`; j.$('.jr-way svg').style.left = clamp(j.i / (stops.length - 1)) * 100 + '%'; void w;
  }
  function caption(j, A, B, e, u0) {
    const s = A.s, was = B ? B.s.day : 0, gap = s.day - was, day = j.$('.jr-day'), ttl = j.$('.jr-ttl'), txt = j.$('.jr-txt'), n = Math.round(lerp(was, s.day, ease(seg(e, .2, 1.7)))), wait = e < 1.25 && !j.rev && B && gap > 0 && !calm;
    if (j.dayN !== n) { j.dayN = n; if (!j.dayB) { day.textContent = 'Ngày '; j.dayB = el('b', '', day); j.dayD = el('span', '', day); } j.dayB.textContent = n; } if (j.dayD && j.dayD.textContent !== s.displayDate) j.dayD.textContent = s.displayDate;
    const T1 = wait ? `${gap} ngày sau...` : s.title, k = j.i + (wait ? 'w' : 't'); if (j.capK !== k) { j.capK = k; ttl.textContent = T1; txt.textContent = wait ? '' : s.desc || ''; }
    const p = calm ? 1 : wait ? clamp((e - .15) / .6) : clamp((e - 1.3) / 1.1), show = B || u0 > .5; ttl.style.clipPath = `inset(-30% ${100 - ease(p) * 108}% -30% -8%)`; txt.style.opacity = wait ? 0 : clamp((e - 2.2) / .6) * .92; day.style.opacity = show ? 1 : 0;
  }

  /* ---------- điều khiển ---------- */
  function go(j, i) {
    if (i < 0 || i >= j.stops.length || (i === j.i && j.t < 1)) return; const same = i === j.i; if (same) i = j.i; const prev = same ? null : j.i;
    if (same) { j.t = TURN + .4; j.rev = false; } else { if (j.from !== null && j.from !== i && j.from !== prev) drop(j, j.from); j.from = prev < 0 ? null : prev; j.rev = i < prev; j.i = i; j.t = 0; }
    if (!j.play) setPlay(j, true); // đang tạm dừng mà sang trang thì phát tiếp, không để trang kẹt giữa chừng
    j.wait = 0; j.done = false; j.$('.jr-end').hidden = true; j.$('.jr-ctl').hidden = false; j.$('input').value = i; j.$('input').setAttribute('aria-valuetext', j.stops[i].title); j.bell = -1;
    setTimeout(() => { if (J !== j) return; for (const k in j.art) if (Math.abs(k - j.i) > 1 && +k !== j.from) drop(j, k); if (j.i + 1 < j.stops.length) spread(j, j.i + 1); }, 2600);
  }
  function setPlay(j, on) { j.play = on; const b = j.$('[data-a=play]'); b.innerHTML = icon(on ? 'pause' : 'play'); b.setAttribute('aria-label', on ? 'Tạm dừng' : 'Phát tiếp'); }
  function frame(now) {
    const j = J; if (!j) return; requestAnimationFrame(frame); const dt = Math.min(.05, (now - (j.last || now)) / 1000); j.last = now; if (document.hidden || document.querySelector('dialog[open]')) return;
    if (j.pre) { j.pre -= dt; if (j.pre <= 0) j.pre = 0; j.clock += dt; render(j); return; }
    const A = spread(j, j.i), e = j.t - (j.rev ? .55 : 0) - (j.from === null ? .35 : 0); j.clock += dt;
    if (j.play && !j.done) {
      // tới lượt tấm ảnh nào mà ảnh chưa về thì chờ một chút, chờ lâu quá thì bỏ qua
      const k = Math.floor((e - FIRST) / EACH + 1e-6) + (e < FIRST ? 0 : 1), next = A.photos[e < FIRST ? 0 : k], at = FIRST + (e < FIRST ? 0 : k) * EACH, d = dt * j.speed;
      if (next && next.ok === null && e + d >= at) { j.wait += dt; j.$('.jr-wait').classList.toggle('on', j.wait > .5); if (j.wait > 7) { next.e.remove(); A.photos = A.photos.filter(p => p !== next); j.wait = 0; } }
      else { j.wait = 0; j.$('.jr-wait').classList.remove('on'); j.t += d; const b = Math.floor((e - FIRST) / EACH); if (b >= 0 && b < A.photos.length && b !== j.bell) { j.bell = b; if (j.snd) window.Sound.bell(); } }
      if (j.t >= span(A)) { if (A.s.finale) { j.done = true; j.$('.jr-end').hidden = false; j.$('.jr-ctl').hidden = true; j.o.log('JOURNEY', 'Finish', 'Xem hết'); if (j.snd) window.Sound.chime(); } else go(j, j.i + 1); }
    }
    if (j.snd) window.Sound.brush(j.t < TURN ? Math.sin(Math.PI * clamp(j.t / TURN)) : 0); render(j);
  }
  function act(a) {
    const j = J; if (!j) return;
    if (a === 'close') { if (location.hash === '#hanh-trinh' && j.pushed) history.back(); else close(); }
    if (a === 'play') setPlay(j, !j.play); if (a === 'next') go(j, j.i + 1); if (a === 'prev') go(j, j.t > 5 || j.i === 0 ? j.i : j.i - 1);
    if (a === 'speed') { j.speed = j.speed === 1 ? 1.5 : j.speed === 1.5 ? 2 : 1; j.$('[data-a=speed]').textContent = String(j.speed).replace('.', ',') + '×'; }
    if (a === 'sound') { j.snd = !j.snd; if (j.snd) { window.Sound.start(); window.Sound.resume(); } else window.Sound.pause(); const b = j.$('[data-a=sound]'); b.innerHTML = icon(j.snd ? 'note' : 'mute'); b.setAttribute('aria-label', j.snd ? 'Tắt nhạc' : 'Bật nhạc'); }
    if (a === 'again') { setPlay(j, true); start(j, 0); }
  }
  function start(j, i) { setPlay(j, true); Object.keys(j.art).forEach(k => drop(j, k)); j.shown = {}; j.from = null; j.i = i; j.t = 0; j.rev = false; j.done = false; j.bell = -1; j.pre = calm ? 0 : 1.5; j.dayN = -1; j.capK = ''; j.$('.jr-end').hidden = true; j.$('.jr-ctl').hidden = false; j.$('input').value = i; spread(j, i); setTimeout(() => { if (J === j && j.i + 1 < j.stops.length) spread(j, j.i + 1); }, 3200); }
  async function open(o) {
    if (J) return; const j = J = build(o); document.documentElement.classList.add('locked'); document.getElementById('page').inert = true; document.getElementById('playerPill').hidden = true; j.back = document.activeElement;
    try { await Promise.race([Promise.all([document.fonts.load('400 30px "Playwrite VN"', 'Chuyện tình yêu'), document.fonts.load('800 30px "Be Vietnam Pro"', 'NGÀY 1')]), new Promise(r => setTimeout(r, 1500))]); } catch (e) { }
    if (J !== j) return; setup(j); j.snd = !o.musicOn(); if (j.snd) { window.Sound.start(); window.Sound.resume(); }
    const at = o.from ? j.stops.findIndex(s => s.src === o.from) : 0; start(j, Math.max(0, at)); o.log('JOURNEY', 'Open', o.from ? o.from.title : 'Từ đầu');
    if (location.hash !== '#hanh-trinh') { history.pushState(null, '', '#hanh-trinh'); j.pushed = true; }
    j.root.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) act(b.dataset.a); else if (!e.target.closest('.jr-top, .jr-low') && !j.swiped && !j.done) act('play'); });
    let sx = null; j.cam.addEventListener('pointerdown', e => { sx = e.clientX; j.swiped = false; }); addEventListener('pointerup', j.pu = e => { if (sx !== null && Math.abs(e.clientX - sx) > 60) { j.swiped = true; act(e.clientX < sx ? 'next' : 'prev'); setTimeout(() => { j.swiped = false; }, 50); } sx = null; });
    j.cam.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') j.mx = e.clientX / j.w - .5; });
    j.$('input').addEventListener('change', e => go(j, +e.target.value)); j.$('[data-a=play]').focus({ preventScroll: true }); requestAnimationFrame(frame);
  }
  function close() { const j = J; if (!j) return; J = null; j.o.log('JOURNEY', 'Close', (j.stops[j.i] || {}).title || ''); window.Sound.pause(); j.root.remove(); removeEventListener('pointerup', j.pu); document.documentElement.classList.remove('locked'); document.getElementById('page').inert = false; document.getElementById('playerPill').hidden = false; if (location.hash === '#hanh-trinh') history.replaceState(null, '', location.pathname + location.search); if (j.back && j.back.focus) j.back.focus({ preventScroll: true }); }
  addEventListener('popstate', () => { if (J && location.hash !== '#hanh-trinh') close(); });
  addEventListener('keydown', e => { if (!J || document.querySelector('dialog[open]') || e.target.type === 'range') return; if (e.key === 'Escape') act('close'); if (e.key === 'ArrowRight') act('next'); if (e.key === 'ArrowLeft') act('prev'); if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); act('play'); } });
  let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { const j = J; if (!j || (innerWidth === j.w && Math.abs(innerHeight - j.h) < 90)) return; setup(j); if (j.from !== null) spread(j, j.from); spread(j, j.i); }, 200); });
  window.Journey = { open, close, get on() { return !!J; }, get state() { return J; }, at(i, t) { const j = J; j.pre = 0; j.play = false; if (i !== j.i) { j.from = i ? i - 1 : null; j.i = i; j.rev = false; } j.t = t; render(j); } };
})();
