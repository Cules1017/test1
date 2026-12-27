/* Điều khiển tấm thiệp: lật trang, chạm, tô trời đêm, gửi câu trả lời. */
(function () {
  'use strict';
  const P = window.Paint, C = window.THIEP, { view } = P, $ = id => document.getElementById(id);
  const cv = $('cv'), g = cv.getContext('2d'), stage = $('stage'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ORDER = ['cover', 'pickup', 'supper', 'matcha', 'night'];
  const two = n => String(n).padStart(2, '0'), DAY = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'][C.hen.getDay()];
  const loveDay = Math.floor((C.hen - C.batDauYeu) / 864e5);
  const T = { dayLong: `${DAY}, ${C.hen.getDate()} tháng ${C.hen.getMonth() + 1},`, dayFull: `${DAY}, ${two(C.hen.getDate())}/${two(C.hen.getMonth() + 1)}/${C.hen.getFullYear()}`, loveDay: `Hôm đó là ngày thứ ${loveDay} mình bên nhau.` };
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = T[e.dataset.t]; });

  let page = null, scene = null, t = 0, speed = 1, paper, layer, lc, baked = 0, live = [], old = null, oldT = 0, last = 0, rideRung = false, poured = false, answered = false, wait = null;

  function fit() {
    P.resize(innerWidth, document.body.clientHeight);
    cv.width = Math.round(view.W * view.dpr); cv.height = Math.round(view.H * view.dpr);
    stage.style.transform = `translate(${view.ox}px,${view.oy}px) scale(${view.s})`;
    paper = P.makePaper(); layer = P.canvas(cv.width, cv.height); lc = layer.getContext('2d'); P.toWorld(lc);
  }
  // dòng nào dài quá trang thì thu nhỏ chữ cho vừa
  function shrink(e) { if (e.offsetParent === null) return; e.style.fontSize = ''; if (e.scrollWidth > e.clientWidth) e.style.fontSize = Math.floor(parseFloat(getComputedStyle(e).fontSize) * e.clientWidth / e.scrollWidth) + 'px'; }
  function build(name) {
    scene = window.Scenes[name](C.loiMoi); baked = 0; lc.save(); lc.setTransform(1, 0, 0, 1, 0, 0); lc.clearRect(0, 0, layer.width, layer.height); lc.restore();
    if (name === 'night') scene.onFull = askNow;
  }
  function show(name) {
    if (page) { old = P.canvas(cv.width, cv.height); old.getContext('2d').drawImage(cv, 0, 0); oldT = 0; }
    page = name; t = 0; speed = 1; rideRung = poured = false; clearTimeout(wait);
    build(name);
    document.querySelectorAll('.pg').forEach(e => { e.classList.remove('on', 'fast'); });
    document.querySelectorAll('.later').forEach(e => e.classList.remove('show'));
    const el = document.querySelector(`[data-page="${name}"]`); void el.offsetWidth;
    el.style.setProperty('--late', ((scene.rideAt || 0) + 2.6) + 's'); el.classList.add('on');
    el.querySelectorAll('.hand').forEach(shrink);
    if (name === 'night') { answered = false; $('askTop').hidden = false; $('noTop').hidden = true; $('askText').textContent = ''; wait = setTimeout(() => page === 'night' && !scene.done && $('autofill').classList.add('show'), 7000); }
    if (name === 'together') wait = setTimeout(() => ['cal', 'tell', 'again'].forEach(i => $(i).classList.add('show')), calm ? 0 : 2600);
    if (calm && name !== 'cover' && name !== 'night') t = Math.max(scene.sheet.end + 1, 7);
  }
  const ready = () => t >= scene.sheet.end;
  function forward() {
    if (page === 'cover') return openLetter();
    if (page === 'night' || page === 'together') return;
    if (!ready()) { speed = 5; document.querySelector('.pg.on').classList.add('fast'); return; } // đang vẽ mà chạm: vẽ nhanh hơn
    show(ORDER[ORDER.indexOf(page) + 1]);
  }
  let opening = false;
  function openLetter() {
    if (opening) return; opening = true; window.Sound.start(); scene.open(t);
    setTimeout(() => { opening = false; show('pickup'); }, calm ? 0 : 1500);
  }
  function askNow() {
    clearTimeout(wait); window.Sound.chime(); $('autofill').classList.remove('show'); $('askText').textContent = C.loiMoi.join(' ');
    setTimeout(() => page === 'night' && ['yes', 'no'].forEach(i => $(i).classList.add('show')), 700);
  }

  /* ---------- vẽ từng khung ---------- */
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (!scene) return;
    if (!calm || page === 'night' || page === 'cover') t += dt * (ready() ? 1 : speed);
    const items = scene.sheet.items;
    // nét nào vẽ xong thì nằm yên trên giấy
    while (baked < items.length && t >= items[baked].at + items[baked].dur) items[baked++].draw(lc, 1);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.drawImage(paper, 0, 0);
    g.globalCompositeOperation = 'multiply'; g.drawImage(layer, 0, 0); g.globalCompositeOperation = 'source-over';
    P.toWorld(g); let busy = 0;
    for (let i = baked; i < items.length && items[i].at < t; i++) { const it = items[i]; if (it.solid) continue; busy++; it.draw(g, it.dur ? P.ease((t - it.at) / it.dur) : 1); }
    scene.live(g, t, t - scene.sheet.end);
    if (page !== 'night') window.Sound.brush(busy ? .5 : 0); else { rub *= .86; window.Sound.brush(Math.min(1, rub)); }
    if (page === 'pickup' && !rideRung && t > scene.rideAt + 2.4) { rideRung = true; window.Sound.bell(); }
    if (page === 'matcha' && !poured && t > scene.pourAt + .2) { poured = true; window.Sound.chime(); }
    if (['pickup', 'supper', 'matcha'].includes(page)) $('turn').classList.toggle('show', ready());
    if (old) { // trang cũ được cuốn lên
      oldT += dt / .8; if (oldT >= 1) old = null; else {
        const y = cv.height * (1 - P.ease(oldT) * 1.12); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.moveTo(0, -5); g.lineTo(cv.width, -5);
        for (let i = 24; i >= 0; i--) g.lineTo(cv.width * i / 24, y + (P.noise(i * .7) - .5) * cv.height * .07); g.closePath(); g.clip(); g.drawImage(old, 0, 0); g.restore();
      }
    }
  }

  /* ---------- chạm và tô ---------- */
  let rub = 0, down = false;
  const at = e => [(e.clientX - view.ox) / view.s, (e.clientY - view.oy) / view.s];
  cv.addEventListener('pointerdown', e => { if (page !== 'night') return forward(); down = true; try { cv.setPointerCapture(e.pointerId); } catch (_) { /* con trỏ đã rời */ } scene.down(...at(e)); });
  cv.addEventListener('pointermove', e => {
    if (!down || page !== 'night') return;
    for (const q of (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e])) rub = Math.min(1.2, rub + scene.move(...at(q)) / 160);
    if (!scene.done && scene.cover() > .55) scene.fill(t);
  });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { down = false; if (page === 'night') scene.up(); });
  addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' && ORDER.indexOf(page) > 1) show(ORDER[ORDER.indexOf(page) - 1]);
    else if (e.key === 'ArrowRight') forward();
  });

  /* ---------- trả lời ---------- */
  const LOCAL = /^(localhost|127\.|\[::1\]|192\.168\.|10\.)|^$/.test(location.hostname);
  async function reply(yes) {
    if (!C.api) return false;
    if (LOCAL) return 'local'; // chạy thử trên máy thì không ghi vào Sheet
    try {
      const r = await fetch(C.api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ type: 'insert_log', timestamp: new Date().toLocaleString('vi-VN'), session_id: 'thiep-hen-ho', device: '', category: 'THIEP_HEN_HO', action: yes ? 'Dong_y' : 'Ban', target_item: T.dayFull + ' 17:30', extra_info: '' }) });
      return r.ok;
    } catch (_) { return false; }
  }
  $('yes').onclick = async () => {
    if (answered) return; answered = true; $('sent').textContent = ''; show('together'); window.Sound.chime();
    const ok = await reply(true);
    $('sent').textContent = ok === 'local' ? '(Chạy thử: chưa gửi câu trả lời.)' : ok ? 'Câu trả lời của em đã tới chỗ anh rồi.' : 'Em nhắn anh một tiếng để anh biết nha.';
  };
  $('no').onclick = () => {
    if (answered) return; answered = true; ['yes', 'no'].forEach(i => $(i).classList.remove('show')); $('askTop').hidden = true; $('noTop').hidden = false; $('noTop').querySelectorAll('.hand').forEach(shrink);
    const pg = document.querySelector('.pg.on'); pg.classList.remove('on'); void pg.offsetWidth; pg.classList.add('on');
    ['tellNo', 'again2'].forEach(i => $(i).classList.add('show')); reply(false);
  };
  async function tell(btn, text) {
    try { if (navigator.share) return await navigator.share({ text }); await navigator.clipboard.writeText(text); btn.textContent = 'Đã chép tin'; }
    catch (e) { if (e.name !== 'AbortError') btn.textContent = 'Chưa chép được'; }
    setTimeout(() => { btn.textContent = 'Nhắn cho anh'; }, 2500);
  }
  $('tell').onclick = e => tell(e.currentTarget, `Dạ, em đi! Hẹn anh 5 giờ 30 chiều ${T.dayFull} nha.`);
  $('tellNo').onclick = e => tell(e.currentTarget, `${T.dayFull} em bận mất rồi, mình hẹn bữa khác nha anh.`);
  $('cal').onclick = () => {
    const z = d => d.toISOString().replace(/[-:]|\.\d+/g, '');
    const start = new Date(Date.UTC(C.hen.getFullYear(), C.hen.getMonth(), C.hen.getDate(), C.hen.getHours() - 7, C.hen.getMinutes())); // giờ Việt Nam
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//thiep hen ho//VI', 'BEGIN:VEVENT', 'UID:hen-ho-' + z(start) + '@thiep', 'DTSTAMP:' + z(new Date()), 'DTSTART:' + z(start), 'SUMMARY:Hẹn hò với anh', 'DESCRIPTION:Anh qua rước em. ' + C.monAn + '.', 'LOCATION:' + C.noi, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Hẹn hò với anh', 'TRIGGER:-PT1H', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' })); a.download = 'hen-ho.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  $('open').onclick = openLetter; $('turn').onclick = forward; $('autofill').onclick = () => scene.fill(t); $('again').onclick = $('again2').onclick = () => show('cover');
  $('mute').onclick = e => { const b = e.currentTarget, m = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', m); b.setAttribute('aria-label', m ? 'Bật nhạc' : 'Tắt nhạc'); window.Sound.mute(m); };

  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => {
    if (!scene || (Math.abs(innerWidth - view.W) < 2 && Math.abs(document.body.clientHeight - view.H) < 60)) return;
    const wasDone = scene.done; old = null; fit(); build(page); if (wasDone) { scene.onFull = null; scene.touched = true; scene.fill(t - 5); }
  }, 180); });

  const fonts = document.fonts ? Promise.all([document.fonts.load('400 60px "Playwrite VN"', C.loiMoi.join(' ') + 'ăđơưếạ'), document.fonts.load('400 40px "Mynerve"', 'Mở thư BAO TỬ CÁ Chiên giòn')]) : Promise.resolve();
  Promise.race([fonts, new Promise(r => setTimeout(r, 3500))]).catch(() => {}).then(() => { fit(); show('cover'); requestAnimationFrame(frame); });
  window.THIEP.di = show; // mở nhanh một trang khi chỉnh sửa: THIEP.di('night')
})();
