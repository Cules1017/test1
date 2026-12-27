/* Dữ liệu kỷ niệm từ Google Drive, và cách hiện ảnh cho đúng chiều.
   Ảnh tự chụp bằng iPhone (HEIC) được lưu lật gương. Google trả bản nhỏ (tới 512px) đúng chiều, còn bản lớn thì lộn ngược hoặc nằm ngang.
   Vì vậy ở đây hiện bản nhỏ trước, rồi so bản lớn với bản nhỏ để biết phải lật kiểu nào. */
(function () {
  'use strict';
  const C = window.CONFIG, API = 'https://www.googleapis.com/drive/v3/files';
  const isImg = f => f.mimeType.startsWith('image/'), isVid = f => f.mimeType.startsWith('video/');
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { } } };

  async function list(folder) {
    const q = new URLSearchParams({ q: `'${folder}' in parents and trashed=false`, orderBy: 'createdTime desc', pageSize: 1000, key: C.driveKey, fields: 'files(id,name,mimeType,thumbnailLink,createdTime,imageMediaMetadata(width,height,rotation,time),videoMediaMetadata(width,height))' });
    const d = await (await fetch(`${API}?${q}`)).json(); if (d.error) throw new Error(d.error.message);
    return (d.files || []).map(prep);
  }
  function prep(f) {
    const m = f.imageMediaMetadata || f.videoMediaMetadata || {}, r = m.rotation;
    f.w = m.width || 3; f.h = m.height || 4; f.o = 1;
    if (isImg(f) && r % 2 === 1) [f.w, f.h] = [f.h, f.w];
    f.mirrored = f.mimeType === 'image/heif' && r === undefined && !!m.width;   // chưa biết hướng thật
    if (f.mirrored && m.width !== 4032) [f.w, f.h] = [f.h, f.w];
    f.shot = m.time ? m.time.replace(/^(\d+):(\d+):/, '$1-$2-').replace(' ', 'T') : f.createdTime;
    return f;
  }

  /* ---------- khung ảnh ---------- */
  const SMALL = 512, urls = (f, s) => [`https://lh3.googleusercontent.com/d/${f.id}=w${s}`, f.thumbnailLink && f.thumbnailLink.replace(/=s\d+.*$/, '=s' + s), `https://drive.google.com/thumbnail?id=${f.id}&sz=w${s}`].filter(Boolean);
  const WAIT = [0, 500, 1400, 3000, 6000]; // Google hay từ chối khi hỏi dồn dập: đổi đường dẫn, giãn ra rồi thử lại
  function load1(f, size, cors) {
    return new Promise((ok, no) => {
      const U = urls(f, size).slice(0, cors ? 2 : 3), img = new Image(); let n = 0; img.decoding = 'async'; if (cors) img.crossOrigin = 'anonymous';
      img.onload = () => ok(img); img.onerror = () => { if (++n < WAIT.length) setTimeout(() => { img.src = U[n % U.length]; }, WAIT[n] * (.7 + Math.random() * .6)); else no(new Error('ảnh hỏng')); }; img.src = U[0];
    });
  }
  // 8 cách lật/xoay theo chuẩn EXIF: ô (x, y) của ảnh đúng lấy từ ô nào của ảnh thô
  const N = 16, M = N - 1, FROM = { 1: (x, y) => [x, y], 2: (x, y) => [M - x, y], 3: (x, y) => [M - x, M - y], 4: (x, y) => [x, M - y], 5: (x, y) => [y, x], 6: (x, y) => [y, M - x], 7: (x, y) => [M - y, M - x], 8: (x, y) => [M - y, x] };
  const dots = img => { const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, N, N); const d = x.getImageData(0, 0, N, N).data; return (a, b) => { const i = (a + b * N) * 4; return d[i] * .3 + d[i + 1] * .6 + d[i + 2] * .1; }; };
  function compare(f, good, raw) {
    const key = 'huong:' + f.id, old = +store.get(key); if (old) return old; const g = dots(good), w = dots(raw), wide = i => i.naturalWidth >= i.naturalHeight; let best = 1, low = Infinity;
    for (const o of wide(good) === wide(raw) ? [1, 2, 3, 4] : [5, 6, 7, 8]) { let e = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const [a, b] = FROM[o](x, y), d = g(x, y) - w(a, b); e += d * d; } if (e < low) { low = e; best = o; } }
    store.set(key, best); return best;
  }
  // Trả về <span class="ph">; .ready xong khi ảnh hiện được (true) hoặc hỏng hẳn (false)
  function photo(f, size = SMALL, o = {}) {
    const el = document.createElement('span'); el.className = 'ph'; el.file = f; const shape = () => { if (o.ratio !== false) el.style.aspectRatio = f.w / f.h; if (o.onturn) o.onturn(); }; if (o.ratio !== false) el.style.aspectRatio = f.w / f.h;
    const put = (img, turn, w, h) => { img.alt = o.alt || ''; img.draggable = false; if (Math.abs(w / h - f.w / f.h) > .03) { f.w = w; f.h = h; shape(); } el.replaceChildren(img); el.className = `ph${turn > 1 ? ' o' + turn : ''}`; void el.offsetWidth; el.classList.add('in'); };
    el.ready = new Promise(done => {
      const bad = () => { el.classList.add('bad'); done(false); };
      el.go = () => {
        if (!f.mirrored || size <= SMALL) { load1(f, size).then(i => { put(i, 1, i.naturalWidth, i.naturalHeight); done(true); }, bad); return; }
        load1(f, 400, true).then(small => {
          put(small, 1, small.naturalWidth, small.naturalHeight); done(true);
          return load1(f, size, true).then(big => { let turn = 1; if (Math.max(big.naturalWidth, big.naturalHeight) > SMALL) turn = compare(f, small, big); put(big, turn, f.w, f.h); el.classList.add('hd'); });
        }).catch(() => { if (!el.classList.contains('in')) bad(); });
      };
      if (o.eager) el.go(); else seen.observe(el);
    });
    return el;
  }
  const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { seen.unobserve(e.target); e.target.go(); } }), { rootMargin: '600px 0px' });

  /* ---------- thư mục -> cột mốc ---------- */
  function parse(name, created) {
    const p = name.split('_'); let type = 'NORMAL', date = new Date(created), show = date.toLocaleDateString('vi-VN'), m, last = p[p.length - 1];
    if (['DIAMOND', 'GOLD', 'SILVER'].includes(last.toUpperCase())) { type = last.toUpperCase(); p.pop(); }
    if (p.length) {
      last = p[p.length - 1]; const at = (y, mo, d) => new Date(+y, mo - 1, +d);
      if ((m = last.match(/^(\d{1,2})-(\d{1,2})(\d{2})(\d{4})$/))) { date = at(m[4], m[3], m[1]); show = `${m[1]}-${m[2]}/${m[3]}/${m[4]}`; p.pop(); }
      else if ((m = last.match(/^(\d{2})(\d{2})(\d{4})$/))) { date = at(m[3], m[2], m[1]); show = `${m[1]}/${m[2]}/${m[3]}`; p.pop(); }
      else if ((m = last.match(/^(\d{2})(\d{4})$/))) { date = at(m[2], m[1], 1); show = `${m[1]}/${m[2]}`; p.pop(); }
    }
    if (date.getDate() === 2 && date.getMonth() === 8) type = 'ANNIVERSARY';
    return { title: p.join(' ').replace(/\s+/g, ' ').trim(), date, displayDate: show, type };
  }
  const dayOf = d => Math.floor((d - window.START_DATE) / 864e5);
  async function folder(f) {
    const it = { ...parse(f.name, f.createdTime), id: f.id, files: [], desc: '' };
    const all = await list(f.id), doc = all.find(x => x.mimeType === 'application/vnd.google-apps.document' || x.mimeType === 'text/plain');
    it.files = all.filter(x => isImg(x) || isVid(x)); it.day = Math.max(1, dayOf(it.date));
    if (doc) try { const r = await fetch(doc.mimeType === 'text/plain' ? `${API}/${doc.id}?alt=media&key=${C.driveKey}` : `${API}/${doc.id}/export?mimeType=text/plain&key=${C.driveKey}`); if (r.ok) it.desc = (await r.text()).replace(/^\uFEFF/, '').trim(); } catch (e) { }
    const im = it.files.filter(isImg), main = im.filter(x => /main/i.test(x.name)); it.cover = (main.length ? main : im)[Math.floor(Math.random() * (main.length || im.length))] || null;
    return it;
  }
  async function load() {
    const root = await list(C.driveFolder), dirs = root.filter(f => f.mimeType === 'application/vnd.google-apps.folder');
    const items = (await Promise.all(dirs.map(f => folder(f).catch(() => null)))).filter(Boolean).sort((a, b) => b.date - a.date);
    const files = root.filter(f => isImg(f) || isVid(f)).concat(...items.map(i => i.files)).sort((a, b) => new Date(b.createdTime) - new Date(a.createdTime));
    items.forEach((it, i) => { it.theme = window.World.themeOf(it.title, i); });
    return { items, files };
  }
  // chọn n tấm rải đều theo giờ chụp, ưu tiên ảnh "main", bớt ảnh chụp liên tiếp giống nhau
  function pickPhotos(it, n) {
    if (n === 1) return it.cover ? [it.cover] : []; const im = it.files.filter(isImg).sort((a, b) => a.shot < b.shot ? -1 : 1); if (im.length <= n) return im;
    const out = new Set([im.find(x => x === it.cover) || im[0]]); for (let i = 0; out.size < n && i < n * 2; i++) out.add(im[Math.floor((i + .5) / n * im.length) % im.length]);
    return im.filter(x => out.has(x));
  }
  window.Data = { load, photo, urls, pickPhotos, isImg, isVid, dayOf, store, media: f => `${API}/${f.id}?alt=media&key=${C.driveKey}` };
})();
