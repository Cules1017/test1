/* Trang chính: đếm ngày, cột mốc, ảnh, thả tim, bình luận, nhạc. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id), C = window.CONFIG, D = window.Data, W = window.World, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const icon = n => `<svg><use href="#i-${n}"/></svg>`;
  const make = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; if (tag === 'button') e.type = 'button'; return e; };
  const post = body => fetch(window.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
  let items = [], files = [], shown = 0; const BATCH = 30;

  /* ---------- phiên và nhật ký (ghi vào Google Sheet như trước) ---------- */
  const ss = { get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { } } };
  const SID = ss.get('love_session_id') || 'sess_' + Math.random().toString(36).slice(2, 11); ss.set('love_session_id', SID);
  function device() {
    const ua = navigator.userAgent; let b = 'Khác', os = 'Máy tính', m;
    if (ua.includes('Firefox')) b = 'Firefox'; else if (ua.includes('SamsungBrowser')) b = 'SamsungBrowser'; else if (/Opera|OPR/.test(ua)) b = 'Opera'; else if (/Edge?\//.test(ua)) b = 'Edge'; else if (/Chrome|CriOS/.test(ua)) b = 'Chrome'; else if (ua.includes('Safari')) b = 'Safari';
    if (/iPhone/i.test(ua)) os = 'iPhone'; else if (/iPad/i.test(ua)) os = 'iPad'; else if (/Android/i.test(ua)) { m = ua.match(/Android\s[^\s;]+(?:;.*?([^;)]+))?/); os = m && m[1] ? `Android (${m[1].trim()})` : 'Android'; } else if (/Windows/i.test(ua)) os = 'Windows'; else if (/Mac/i.test(ua)) os = 'Mac';
    return `${os} ${b}`;
  }
  let info = null;
  const whoami = () => info || (info = (async () => {
    const old = ss.get('love_device_info'); if (old) return old; let loc = 'Không rõ';
    try { const d = await (await fetch('https://api.db-ip.com/v2/free/self')).json(); loc = d.stateProv || d.city || d.countryName || loc; } catch (e) { }
    const s = `${device()} ${loc}`; ss.set('love_device_info', s); return s;
  })());
  async function log(category, action, target_item = '', extra = '') {
    if (/^(localhost|127\.)/.test(location.hostname)) return; // chạy thử trên máy thì không ghi vào Sheet
    try { const dev = await whoami(); post({ type: 'insert_log', timestamp: new Date().toLocaleString('vi-VN'), session_id: SID, device: dev, category, action, target_item, extra_info: typeof extra === 'object' ? JSON.stringify(extra) : extra }).catch(() => { }); } catch (e) { }
  }
  window.logAction = log;
  let scrollT; addEventListener('scroll', () => { clearTimeout(scrollT); scrollT = setTimeout(() => { const h = document.body.scrollHeight - innerHeight, p = h > 0 ? Math.round(scrollY / h * 100) : 0; if (p > 10) log('PAGE', 'Scroll', `Depth: ${p}%`); }, 2000); }, { passive: true });

  let toastT; function toast(t) { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 3600); }

  /* ---------- cửa sổ ---------- */
  const onClose = {};
  function open(id) { const d = $(id); if (!d.open) d.showModal(); document.documentElement.classList.add('locked'); }
  document.querySelectorAll('dialog').forEach(d => {
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
    d.addEventListener('close', () => { if (!document.querySelector('dialog[open]')) document.documentElement.classList.remove('locked'); if (onClose[d.id]) onClose[d.id](); });
  });

  /* ---------- đếm ngày ---------- */
  const today = () => Math.max(0, D.dayOf(new Date()));
  function tick() {
    const n = new Date(), s = window.START_DATE; let y = n.getFullYear() - s.getFullYear(), m = n.getMonth() - s.getMonth(), d = n.getDate() - s.getDate();
    if (d < 0) { m--; d += new Date(n.getFullYear(), n.getMonth(), 0).getDate(); } if (m < 0) { y--; m += 12; }
    const v = { totalDays: today(), years: Math.max(0, y), months: Math.max(0, m), days: Math.max(0, d), hours: String(n.getHours()).padStart(2, '0'), minutes: String(n.getMinutes()).padStart(2, '0'), seconds: String(n.getSeconds()).padStart(2, '0') };
    for (const k in v) if ($(k).textContent !== String(v[k])) $(k).textContent = v[k];
  }
  tick(); setInterval(tick, 1000);
  $('boyName').textContent = C.boyName; $('girlName').textContent = C.girlName;
  // rút như rút bài: hết cả bộ rồi mới xáo lại, nên không gặp câu trùng
  let deck = []; const quote = () => { if (!deck.length) { deck = [...window.loveQuotes]; for (let i = deck.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [deck[i], deck[k]] = [deck[k], deck[i]]; } } $('loveTrendText').textContent = deck.pop(); };
  quote(); $('letter').onclick = quote;

  /* ---------- bức tranh đầu trang ---------- */
  const hero = $('hero'), cv = $('road'), cx = cv.getContext('2d'); let list = [], stones = null, T = 0, last = 0, seeHero = true, size = {};
  const order = new Date().getHours() >= 18 || new Date().getHours() < 5 ? ['lantern', 'tet', 'city', 'sea', 'river', 'love', 'pine', 'flower', 'study'] : ['river', 'pine', 'sea', 'flower', 'city', 'lantern', 'tet', 'love', 'study'];
  for (let i = 0; i < 400; i++) list.push(order[i % order.length]);
  function fit() {
    const w = hero.clientWidth, h = hero.clientHeight; if (size.w === w && size.h === h) return; const dpr = Math.min(devicePixelRatio || 1, 2); size = { w, h, dpr };
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); size.u = w < 820 ? Math.min(w / 700, h / 1250) : Math.min(w / 1150, h / 760); W.setScale(size.u, dpr); paint();
  }
  function paint() {
    const { w, h, dpr, u } = size, big = w >= 820; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = W.draw(cx, { W: w, H: h, y: h - 190 * u, u, d: T * 105 + 260, t: T, list, duo: true, bikeX: big ? .64 : .43, farX: big ? .68 : .5, orb: big ? null : h < 700 ? [.92, 46, 26] : [.82, 462, 40],  stones, speed: 1, hearts: .9 });
    if (big) { const g = cx.createLinearGradient(0, 0, w * .48, 0), k = n > .5 ? '52,44,118' : '255,250,240'; g.addColorStop(0, `rgba(${k},.62)`); g.addColorStop(.55, `rgba(${k},.4)`); g.addColorStop(1, `rgba(${k},0)`); cx.fillStyle = g; cx.fillRect(0, 0, w * .48, h - 190 * u); }
    W.paperEdge(cx, w, h, h - 26 * u, 3); hero.classList.toggle('night', n > .5);
  }
  function loop(now) { requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000); last = now; if (!seeHero || document.hidden || document.querySelector('dialog[open]') || (window.Journey && window.Journey.on)) return; T += dt; fit(); paint(); }
  new IntersectionObserver(e => { seeHero = e[0].isIntersecting; }).observe(hero);
  addEventListener('resize', () => { fit(); bye(); });
  function bye() { // hai đứa đứng vẫy ở cuối trang
    const c = $('bye'), w = c.clientWidth, h = c.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2), x = c.getContext('2d'), P = window.Paint; if (c.width === Math.round(w * dpr)) return; c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    const keep = { ...P.view }; P.view.k = .56 * dpr; P.setSeed(6);
    const g = P.sprite([-440, -40, 440, 40], S => { const r = window.Art.edge(-420, 420, -22, 24, 4); S.wash(r.concat([[420, 34], [-420, 34]]), { c: '#a9cb84', c2: '#d3e0ae', a: .8 }); for (let i = 0; i < 46; i++) { const a = P.rnd(-400, 400); S.stroke(P.curve(a, 2, a + P.rnd(-8, 8), -P.rnd(16, 34), 3, 5), 7, P.pick(['#7fae63', '#5f9a55', '#ff8f9f', '#ffc93f']), { prof: 'leaf', a: .9 }); } });
    const p = P.sprite(window.People.POSE_BOX, S => window.People.together(S, .06)); Object.assign(P.view, keep); x.scale(dpr, dpr); g.draw(x, w / 2, h - 22, .56); p.draw(x, w / 2, h - 18, .56);
  }

  // chân dung vẽ tay, hiện trong lúc chờ ảnh đại diện
  for (const [id, fn, bg] of [['boyAvatar', S => window.People.headHim(S, 0, 0, 1), '#cfe0ea'], ['girlAvatar', S => { window.People.hairBack(S, 0, 0, 1); window.People.headHer(S, 0, 0, 1); }, '#f6d9e2']]) { const c = window.Cut.sprite([-62, -104, 62, 62], fn, 1, 0); c.style.cssText = 'width:100%;height:100%;object-fit:cover;object-position:50% 100%;display:block'; $(id).style.background = bg; $(id).append(c); }

  /* ---------- cột mốc ---------- */
  const count = it => { const a = it.files.filter(D.isImg).length, b = it.files.length - a; return [a && `${a} ảnh`, b && `${b} clip`].filter(Boolean).join(', '); };
  function drawTimeline() {
    const box = $('timelineContainer'); box.textContent = ''; box.removeAttribute('aria-live');
    if (!items.length) { box.append(make('p', 'status', 'Chưa có thư mục cột mốc nào trong Drive.')); return; }
    const run = make('div', 'tl-run'); run.innerHTML = icon('heart'); box.append(run); let y = 0;
    items.forEach((it, i) => {
      if (it.date.getFullYear() !== y) { y = it.date.getFullYear(); box.append(make('div', 'year', y)); }
      const row = make('div', `stop ${it.type} ${i % 2 ? 'r' : ''}`), km = make('div', 'km'), card = make('button', 'card'); km.append(make('i', '', 'NGÀY'), make('b', '', it.day));
      if (it.cover) card.append(D.photo(it.cover, 800)); else { const a = make('span', 'art'); a.dataset.th = it.theme; card.append(a); arts.observe(a); }
      card.append(make('strong', '', it.title), make('small', '', [it.displayDate, count(it)].filter(Boolean).join(' · '))); card.onclick = () => detail(it); row.append(km, card); box.append(row);
    });
  }
  const arts = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { arts.unobserve(e.target); e.target.style.backgroundImage = `url(${W.postcard(e.target.dataset.th, 840, 750)})`; } }), { rootMargin: '400px' });
  let cur = null;
  function detail(it, memory) {
    cur = it; log(memory ? 'POPUP' : 'TIMELINE', memory ? 'Show_Memory_Recall' : 'View_Detail', it.title, memory ? { yearsDiff: memory } : { type: it.type });
    $('vTitle').textContent = (memory ? 'Mảnh ký ức: ' : '') + it.title; $('vDate').textContent = memory ? `Ngày này ${memory} năm trước (${it.displayDate})` : `${it.displayDate}, ngày thứ ${it.day}`; $('vDesc').textContent = it.desc;
    const g = $('vGallery'); g.textContent = ''; it.files.forEach(f => g.append(tile(f, it.files))); open('milestone'); $('milestone').scrollTop = 0;
  }
  onClose.milestone = () => log('TIMELINE', 'Close_Modal', 'Timeline Detail');
  $('vPlay').onclick = () => { $('milestone').close(); journey(cur); };

  /* ---------- bộ ảnh ---------- */
  function tile(f, set) {
    const b = make('button', D.isVid(f) ? 'vid' : ''), size = () => { const r = f.w / f.h, h = innerWidth < 700 ? 150 : 220; b.style.flex = `${r} 1 ${r * h}px`; b.style.maxWidth = r * h * 1.9 + 'px'; }; size();
    b.setAttribute('aria-label', D.isVid(f) ? 'Mở clip' : 'Mở ảnh'); b.append(D.photo(f, 512, { onturn: size })); b.onclick = () => lightbox(f, set); return b;
  }
  function more() {
    const next = files.slice(shown, shown + BATCH); if (shown && next.length) log('GALLERY', 'Load_More', `Trang ${Math.ceil((shown + BATCH) / BATCH)}`);
    next.forEach(f => $('galleryGrid').append(tile(f, files))); shown += next.length; $('loadMore').hidden = shown >= files.length;
  }
  $('loadMore').onclick = more;
  function avatars() {
    for (const [id, key] of [['boyAvatar', 'avatar_boy'], ['girlAvatar', 'avatar_girl']]) { const f = files.find(x => D.isImg(x) && x.name.toLowerCase().includes(key)); if (f) { const p = D.photo(f, 400, { ratio: false, eager: true }); p.ready.then(ok => { if (ok) $(id).replaceChildren(p); }); } }
  }

  /* ---------- xem ảnh lớn, thả tim, bình luận ---------- */
  let talk = [], pic = null, set = [], spin = 0;
  function lightbox(f, among) {
    pic = f; set = among || [f]; spin = 0; const st = $('lbStage'); st.textContent = ''; log('GALLERY', 'Open_Lightbox', f.id, { fileType: D.isVid(f) ? 'video' : 'image' });
    if (D.isVid(f)) { const v = make('video'); v.controls = v.autoplay = v.playsInline = true; v.onerror = () => { const i = make('iframe'); i.src = `https://drive.google.com/file/d/${f.id}/preview`; i.allow = 'autoplay; fullscreen'; v.replaceWith(i); }; v.src = D.media(f); st.append(v); }
    else { const p = D.photo(f, 2048, { eager: true, onturn: () => place() }); st.append(p); p.ready.then(place); }
    const i = set.indexOf(f); $('lbPrev').hidden = i <= 0; $('lbNext').hidden = i < 0 || i >= set.length - 1; panel(); open('lightbox'); place();
  }
  function place() { const p = $('lbStage').querySelector('.ph'); if (!p) return; const W0 = $('lbStage').clientWidth, H0 = $('lbStage').clientHeight, r = pic.w / pic.h, w = Math.min(W0, H0 * r), h = w / r; p.style.width = w + 'px'; p.style.height = h + 'px'; p.style.rotate = spin * 90 + 'deg'; p.style.scale = spin % 2 ? Math.min(W0 / h, H0 / w) : 1; }
  addEventListener('resize', place);
  const step = d => { const f = set[set.indexOf(pic) + d]; if (f) lightbox(f, set); };
  $('lbPrev').onclick = () => step(-1); $('lbNext').onclick = () => step(1);
  $('lightbox').addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
  let px = null; $('lbStage').addEventListener('pointerdown', e => { px = e.clientX; }); $('lbStage').addEventListener('pointerup', e => { if (px !== null && Math.abs(e.clientX - px) > 50) step(e.clientX < px ? 1 : -1); px = null; });
  onClose.lightbox = () => { $('lbStage').textContent = ''; if (pic) log('GALLERY', 'Close_Lightbox', pic.id); pic = null; };
  function panel() {
    const mine = talk.filter(t => String(t.id_image) === String(pic.id)), n = {}; mine.forEach(t => { if (t.emotion) n[t.emotion] = (n[t.emotion] || 0) + 1; });
    const s = $('reactionSummary'); s.textContent = ''; const es = Object.entries(n); if (!es.length) s.textContent = 'Hãy là người đầu tiên thả tim ảnh này!'; es.forEach(([e, c]) => s.append(e, make('b', '', c)));
    const b = $('lightboxComments'); b.textContent = ''; mine.filter(t => t.comment).forEach(t => { const d = new Date(t.create_at), p = make('p'); p.append(make('b', '', t.session_id === SID ? 'Bạn' : 'Người ấy')); if (!isNaN(d)) p.append(make('time', '', `${d.getDate()}/${d.getMonth() + 1}`)); p.append(make('br'), String(t.comment)); b.append(p); }); b.scrollTop = b.scrollHeight;
  }
  function say(emotion, comment) { const t = { id_image: pic.id, emotion, comment, session_id: SID }; talk.push({ ...t, create_at: new Date().toISOString() }); panel(); post({ type: 'interactive_add', ...t }).catch(() => toast('Chưa gửi được, kiểm tra mạng nha.')); }
  $('emojiPicker').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !pic || b.classList.contains('lb-act')) return; const m = b.textContent; say(m, ''); log('INTERACTIVE', 'React', pic.id, { emotion: m });
    const f = make('div', 'fly', m); $('lightbox').append(f); setTimeout(() => f.remove(), 1100);
  });
  $('cmtForm').onsubmit = e => { e.preventDefault(); const t = $('commentInput').value.trim(); if (!t || !pic) return; $('commentInput').value = ''; say('', t); log('INTERACTIVE', 'Comment', pic.id, { length: t.length }); };
  $('lbTurn').onclick = () => { spin++; place(); if (pic) log('INTERACTIVE', 'Rotate_Image', pic.id, { angle: spin * 90 }); };
  $('lbShare').onclick = async () => { if (!pic) return; const url = `https://drive.google.com/file/d/${pic.id}/view`, id = pic.id; try { if (navigator.share) { await navigator.share({ title: 'Kỷ niệm tình yêu', text: 'Cùng xem khoảnh khắc đáng yêu này nhé! ❤️', url }); log('INTERACTIVE', 'Share_Native', id); } else { await navigator.clipboard.writeText(url); toast('Đã copy link ảnh!'); log('INTERACTIVE', 'Share_Copy', id); } } catch (e) { } };

  /* ---------- trái tim ghép ảnh ---------- */
  function heart(days, manual) {
    const box = $('heartShapeContainer'); $('milestoneDaysDisplay').textContent = days; box.textContent = ''; open('loveHeart'); log('POPUP', 'Show_Heart', `${days} Ngày`, { isManual: manual });
    const imgs = files.filter(D.isImg); if (!imgs.length) return; const w = box.clientWidth, h = box.clientHeight, R = Math.min(w / 2.3, h / 2.05) / 17, pts = [];
    for (const [n, s] of [[34, 1], [26, .74], [17, .48], [8, .22]]) for (let i = 0; i < n; i++) { const t = (i + .5) / n * Math.PI * 2; pts.push([16 * Math.sin(t) ** 3 * s, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * s]); }
    const off = Math.floor(Math.random() * imgs.length), a = R * 3.5;
    pts.forEach(([x, y], i) => { const f = imgs[(off + i * 5) % imgs.length], b = make('button'); b.setAttribute('aria-label', 'Mở ảnh'); b.style.cssText = `width:${a}px;height:${a}px;left:${w / 2 + x * R - a / 2}px;top:${h / 2 + (y - 1.5) * R - a / 2}px;rotate:${(Math.random() * 24 - 12).toFixed(1)}deg;animation-delay:${(Math.random() * .9).toFixed(2)}s`; b.append(D.photo(f, 200, { ratio: false, eager: true })); b.onclick = () => lightbox(f, imgs); box.append(b); });
  }
  onClose.loveHeart = () => log('POPUP', 'Close_Modal', 'Milestone Heart');
  $('daysBtn').onclick = () => heart(today(), true);

  /* ---------- xem lại hành trình ---------- */
  let eager = false; // bấm trước khi ảnh về thì tải xong tự mở
  function journey(from) {
    if (!items.length) { eager = true; toast('Đợi xíu, đang lấy kỷ niệm...'); return; }
    window.Journey.open({ items: [...items].reverse(), files, from, today: today(), log, lightbox, musicOn: () => !!yt && yt.getPlayerState && yt.getPlayerState() === 1 });
  }
  $('openJourney').onclick = () => journey();

  /* ---------- nhạc ---------- */
  let songs = [C.music], yt = null, fails = 0, lastPlay = 0; const names = JSON.parse(D.store.get('songs') || '{}');
  const setIcon = p => { $('musicIcon').setAttribute('href', p ? '#i-pause' : '#i-play'); $('musicToggle').setAttribute('aria-label', p ? 'Dừng nhạc' : 'Phát nhạc'); };
  function drawSongs() {
    const u = $('playlistContainer'), now = yt && yt.getVideoData ? (yt.getVideoData() || {}).video_id : ''; u.textContent = '';
    if (!songs.length) { u.append(make('li', 'status', 'Chưa có bài nào. Dán link YouTube để thêm nhé!')); return; }
    songs.forEach((id, i) => { const li = make('li'), a = make('button', 'sg' + (id === now ? ' on' : ''), names[id] || `Bài hát ${i + 1}`), x = make('button', 'ic'); x.innerHTML = icon('bin'); x.setAttribute('aria-label', 'Xoá bài này'); a.onclick = () => { fails = 0; play(id); log('MUSIC', 'Play_Specific', id); }; x.onclick = () => { songs = songs.filter(s => s !== id); drawSongs(); log('MUSIC', 'Remove_Song', id); post({ type: 'list_music_delete', link_youtube: id }).catch(() => { }); }; li.append(a, x); u.append(li); });
  }
  const play = id => { if (yt && yt.loadVideoById) { lastPlay = Date.now(); yt.loadVideoById(id); } else toast('Trình phát nhạc chưa sẵn sàng.'); };
  function nextSong() { const now = (yt.getVideoData() || {}).video_id, l = songs.filter(s => s !== now); play((l.length ? l : songs)[Math.floor(Math.random() * (l.length || songs.length))] || C.music); }
  async function loadSongs() {
    try { const r = await (await post({ type: 'list_music_get' })).json(); if (r.status !== 'success') throw 0; if (r.data && r.data.length) songs = r.data.map(x => x.link_youtube); if (yt && yt.cueVideoById && yt.getPlayerState() !== 1) yt.cueVideoById(songs[0]); $('storageStatus').textContent = 'Đã đồng bộ với Google Sheet.'; }
    catch (e) { $('storageStatus').textContent = 'Chưa tải được danh sách nhạc.'; } drawSongs();
  }
  $('addSong').onsubmit = async e => {
    e.preventDefault(); const inp = $('musicInput'), url = inp.value.trim(), m = url.match(/(?:youtu\.be\/|\/embed\/|\/shorts\/|\/v\/|[?&]v=)([\w-]{11})/); if (!url) return;
    if (!m) { toast('Link YouTube không hợp lệ rùi :('); return; } if (songs.includes(m[1])) { toast('Bài này có rồi nhen!'); return; }
    try { const r = await (await post({ type: 'list_music_add', link_youtube: m[1], name: 'Bài hát ' + m[1] })).json(); if (r.status !== 'success') throw new Error(r.message); songs.push(m[1]); inp.value = ''; drawSongs(); toast('Đã thêm bài hát!'); log('MUSIC', 'Add_Song', m[1]); } catch (err) { toast('Chưa thêm được: ' + (err.message || 'lỗi mạng')); }
  };
  $('openMusicBtn').onclick = () => { drawSongs(); open('music'); log('MUSIC', 'Open_Modal', 'Music Box'); }; onClose.music = () => log('MUSIC', 'Close_Modal', 'Music Box');
  $('musicToggle').onclick = () => { if (!yt || !yt.getPlayerState) { toast('Trình phát nhạc chưa sẵn sàng.'); return; } const s = yt.getPlayerState(); if (s === 1 || s === 3) { yt.pauseVideo(); log('MUSIC', 'Pause'); } else { fails = 0; lastPlay = Date.now(); yt.playVideo(); log('MUSIC', 'Play'); } };
  window.onYouTubeIframeAPIReady = () => {
    yt = new YT.Player('youtube-player', { height: '0', width: '0', videoId: songs[0], playerVars: { autoplay: 0, controls: 0, playsinline: 1 }, events: {
      onStateChange: e => { setIcon(e.data === 1 || e.data === 3); if (e.data === 1) { fails = 0; const v = yt.getVideoData() || {}; if (v.title && names[v.video_id] !== v.title) { names[v.video_id] = v.title; D.store.set('songs', JSON.stringify(names)); } if (v.title) toast('Đang phát: ' + v.title); drawSongs(); } if (e.data === 0) nextSong(); },
      onError: () => { if (++fails >= 3) { setIcon(false); toast('Bài này không phát được, chọn bài khác nha.'); } else nextSong(); }
    } });
  };

  /* ---------- tim bay khi chạm ---------- */
  document.addEventListener('click', e => { if (e.target.closest('button, input, dialog, .jr')) return; const h = make('div', 'click-heart'); h.innerHTML = icon('heart'); h.style.left = e.pageX + 'px'; h.style.top = e.pageY + 'px'; document.body.append(h); setTimeout(() => h.remove(), 700); });

  /* ---------- khởi động ---------- */
  document.fonts.ready.then(fit); fit(); setTimeout(() => hero.classList.add('live'), 300); if (!still) requestAnimationFrame(loop); setTimeout(bye, 400);
  D.load().then(r => {
    items = r.items; files = r.files; stones = [...items].reverse().map(i => i.day); stones = Array.from({ length: 400 }, (_, i) => stones[i % stones.length]); if (still) paint();
    drawTimeline(); $('driveStatus').remove(); more(); avatars();
    const n = new Date(), mem = items.find(i => i.date.getDate() === n.getDate() && i.date.getMonth() === n.getMonth() && n.getFullYear() > i.date.getFullYear());
    if (eager || location.hash === '#hanh-trinh') journey(); else if (mem) detail(mem, n.getFullYear() - mem.date.getFullYear());
    if ([100, 200, 300, 365, 500, 730, 1000, 1500, 2000, 3000].includes(today()) && !eager && location.hash !== '#hanh-trinh') heart(today(), false);
  }).catch(e => { $('driveStatus').textContent = 'Chưa kết nối được Google Drive: ' + e.message; $('timelineContainer').textContent = ''; $('timelineContainer').append(make('p', 'status', 'Không tải được hành trình, tải lại trang thử nha.')); });
  setTimeout(() => {
    log('PAGE', 'Page_Load', 'Trang chủ'); loadSongs();
    post({ type: 'interactive_get' }).then(r => r.json()).then(r => { if (r.status === 'success' && r.data) talk = r.data.concat(talk); if (pic) panel(); }).catch(() => { });
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; document.body.append(s);
  }, 1000);
})();
