/* =========================================================
   QUỲNH NHƯ FLORIST — main.js
   Menu · cuộn · hiệu ứng nghiêng/parallax · lọc & popup sản phẩm · form · màn chào mừng
   ========================================================= */
(function () {
  'use strict';

  var CFG = window.QNF_CONFIG || {};
  var PRODUCTS = window.QNF_PRODUCTS || [];
  var doc = document, html = doc.documentElement;
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var lowPower = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  // Chữ của JS theo ngôn ngữ trang (<html lang>). Trang Sản phẩm, Trợ giúp hiện chỉ có tiếng Việt.
  var LANG = (html.getAttribute('lang') || 'vi').slice(0, 2);
  var STR = {
    vi: { menuOpen: 'Mở menu', menuClose: 'Đóng menu', zalo: 'Nhắn Zalo', none: 'Chưa có mẫu khớp. Nhắn Zalo để tiệm gợi ý.',
      noneOcc: function (o) { return 'Chưa có mẫu cho dịp ' + o + ' trên web. Nhắn Zalo để tiệm gợi ý.'; },
      tOcc: 'Theo dịp', tTable: 'Trụ để bàn', tType: 'Loại', tDip: 'Dịp', tHelp: 'Trợ giúp', tContact: 'Liên hệ', tPage: 'Trang',
      saved: 'Đã lưu vào mẫu yêu thích', unsaved: 'Đã bỏ khỏi mẫu yêu thích' },
    en: { menuOpen: 'Open menu', menuClose: 'Close menu', zalo: 'Message on Zalo', none: 'No matching design yet. Message us on Zalo for suggestions.',
      noneOcc: function (o) { return 'No design for ' + o + ' on the website yet. Message us on Zalo for suggestions.'; },
      tOcc: 'Occasions (VI)', tTable: 'Table stands (VI)', tType: 'Type (VI)', tDip: 'Occasion (VI)', tHelp: 'Help (VI)', tContact: 'Contact', tPage: 'Page',
      saved: 'Saved to your list', unsaved: 'Removed from your list' }
  };
  var S = STR[LANG] || STR.vi;
  var missing = function (v) { return !v || String(v).indexOf('[CHƯA CÓ') === 0; };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  function store(type, key, val) {
    try {
      var s = window[type];
      if (val === undefined) return s.getItem(key);
      s.setItem(key, val);
    } catch (e) { return null; }
  }

  /* ---------- Vòng lặp hiệu ứng dùng chung (requestAnimationFrame) ---------- */
  var jobs = [], rafId = 0;
  function loop() {
    rafId = 0;
    if (doc.hidden) return;
    jobs = jobs.filter(function (j) { return j(); });
    if (jobs.length) rafId = requestAnimationFrame(loop);
  }
  function addJob(fn) {
    if (jobs.indexOf(fn) < 0) jobs.push(fn);
    if (!rafId && !doc.hidden) rafId = requestAnimationFrame(loop);
  }
  doc.addEventListener('visibilitychange', function () { if (!doc.hidden && jobs.length && !rafId) rafId = requestAnimationFrame(loop); });

  /* Đầu vào chung: chuột (máy tính) hoặc độ nghiêng máy (điện thoại), giá trị -1..1 */
  var input = { tx: 0, ty: 0, x: 0, y: 0, source: 'none' };
  var inputListeners = [];
  function setInput(x, y, src) {
    input.tx = clamp(x, -1, 1); input.ty = clamp(y, -1, 1); input.source = src;
    inputListeners.forEach(function (f) { f(); });
  }

  /* ---------- Toast ---------- */
  var toastEl = $('#toast'), toastT;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg; toastEl.classList.add('is-on');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('is-on'); }, 2200);
  }

  /* ---------- Pháo hoa cánh hoa 2D (dùng khi gửi form thành công) ---------- */
  function petalBurst(x, y, count) {
    if (reduced) return;
    var c = doc.createElement('canvas'); c.className = 'burst'; c.setAttribute('aria-hidden', 'true');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = innerWidth * dpr; c.height = innerHeight * dpr;
    doc.body.appendChild(c);
    var ctx = c.getContext('2d'); ctx.scale(dpr, dpr);
    var n = lowPower ? Math.round(count / 2) : count, ps = [];
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, sp = 140 + Math.random() * 260;
      ps.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 120, r: Math.random() * 6, vr: (Math.random() - .5) * 4, s: 7 + Math.random() * 6, ph: Math.random() * 6.3, k: .6 + Math.random() * .4 });
    }
    // Vẽ cánh hoa hồng: giữa nhạt, chân hồng đậm
    function petal(s, k) {
      var g = ctx.createRadialGradient(0, s * .55, 0, 0, 0, s * 1.1);
      g.addColorStop(0, 'rgb(214,52,118)'); g.addColorStop(.35, 'rgb(244,166,196)'); g.addColorStop(1, 'rgb(253,228,238)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, s * .5);
      ctx.bezierCurveTo(s * .55, s * .4, s * .55, -s * .3, s * .3, -s * .45);
      ctx.bezierCurveTo(s * .12, -s * .55, 0, -s * .45, 0, -s * .42);
      ctx.bezierCurveTo(0, -s * .45, -s * .12, -s * .55, -s * .3, -s * .45);
      ctx.bezierCurveTo(-s * .55, -s * .3, -s * .55, s * .4, 0, s * .5);
      ctx.save(); ctx.scale(k, 1); ctx.fill(); ctx.restore();
    }
    var t0 = performance.now(), last = t0, life = 2400;
    function frame(now) {
      var dt = Math.min((now - last) / 1000, .05), age = now - t0; last = now;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      ctx.globalAlpha = clamp(1 - (age - life * .65) / (life * .35), 0, 1);
      ps.forEach(function (p) {
        var drag = Math.exp(-2.6 * dt);
        p.vx *= drag; p.vy = Math.min(p.vy * drag + 260 * dt, 90);
        p.x += (p.vx + Math.sin(now / 320 + p.ph) * 30) * dt; p.y += p.vy * dt; p.r += p.vr * dt;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
        petal(p.s, Math.abs(Math.cos(now / 400 + p.ph)) * p.k + .25); ctx.restore();
      });
      if (age < life) requestAnimationFrame(frame); else c.remove();
    }
    requestAnimationFrame(frame);
  }

  /* =========================================================
     [A] MÀN CHÀO MỪNG
     ========================================================= */
  function initIntro() {
    var intro = $('#intro');
    if (!intro || !html.classList.contains('intro-on')) return;
    var done = false;
    store('sessionStorage', 'qnf-intro', '1');
    // Dấu hoa tự vẽ + chữ chào (khoảng 2 giây) → 6 cột trượt lên so le, đầu trang mở ra theo
    function finish() {
      if (done) return; done = true;
      intro.classList.add('is-out');
      setTimeout(function () { html.classList.add('tn-go'); }, 250);
      setTimeout(function () { html.classList.remove('intro-on'); intro.remove(); }, 1300);
    }
    intro.addEventListener('click', finish);
    setTimeout(finish, Math.max(400, 2300 - (window.performance ? performance.now() : 0)));
  }


  /* =========================================================
     LỜI CHÚC HÔM NAY — mỗi ngày (giờ Việt Nam) một câu từ kho lời chúc (trang chủ)
     ========================================================= */
  function initQuote() {
    var box = $('.tday'); if (!box) return;
    var t = Date.now() + 7 * 3600e3, d = new Date(t), day = Math.floor(t / 864e5);
    var dow = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function set(sel, v) { var el = $(sel, box); if (el && el.textContent !== v) el.textContent = v; }
    // ngày hôm nay (giờ Việt Nam)
    set('.tday__d', pad(d.getUTCDate())); set('.tday__m b', dow[d.getUTCDay()]); set('.tday__m span', pad(d.getUTCMonth() + 1) + '.' + d.getUTCFullYear());
    // mẫu hoa thật của hôm nay: đổi id trong link và tên ảnh, giữ nguyên đường dẫn gốc
    try {
      var list = JSON.parse(box.getAttribute('data-products') || '[]'), p = list[day % list.length], a = $('.tday__pick', box), im = a && $('img', a);
      if (p && a && a.getAttribute('href').indexOf(p[0] + '/') < 0) {
        a.setAttribute('href', a.getAttribute('href').replace(/sp-\d+/, p[0]));
        if (im) im.setAttribute('src', im.getAttribute('src').replace(/sp-\d+-[a-z]/, p[2]));
        set('.tday__pick b', p[1]);
      }
      // nền trang chuyển màu theo màu của mẫu hoa hôm nay
      var T = { 'hồng': '#F4D3DF', 'trắng': '#EFEBE6', 'vàng': '#F5E6B8', 'xanh dương': '#D3DDF3', 'đỏ': '#F1C9C9', 'đen': '#D9D9DE', 'pastel': '#E9DDF1' };
      var c = (p && p[3]) || [], g1 = T[c[0]], g2 = T[c[1]] || (c[0] === 'hồng' ? '#E9DDF1' : '#F4D3DF');
      // nền trang giữ tông trắng hồng cố định (chủ tiệm chọn); màu theo bó chỉ dùng trong khối Trưng bày
      void g1; void g2;
    } catch (e) {}
    requestAnimationFrame(function () { box.classList.add('is-in'); });
    var src = box.getAttribute('data-src');
    if (!src || !window.fetch) return;
    fetch(src).then(function (r) { return r.ok ? r.json() : null; }).then(function (q) {
      if (q && q.length) set('.tday__q', q[day % q.length]);
    }).catch(function () {});
  }

  /* =========================================================
     [C] MENU
     ========================================================= */
  function initNav() {
    var nav = $('#nav'), burger = $('.nav__burger', nav);
    if (!nav || !burger) return;
    function setOpen(open) {
      nav.classList.toggle('is-open', open);
      html.classList.toggle('menu-open', open);
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? S.menuClose : S.menuOpen);
    }
    burger.addEventListener('click', function () { setOpen(!nav.classList.contains('is-open')); });
    $$('#nav-menu a').forEach(function (a) { a.addEventListener('click', function () { setOpen(false); }); });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('is-open')) { setOpen(false); burger.focus(); } });
    doc.addEventListener('click', function (e) { if (nav.classList.contains('is-open') && !nav.contains(e.target)) setOpen(false); });

    // Mục đang xem được đánh dấu sẵn trong HTML (aria-current="page") khi build từng trang

    // Menu thả xuống kiểu Nike (máy tính): rê chuột / focus vào MỘT mục → chỉ hạ phần của mục đó
    var mega = $('#mega'), list = $('.nav__list', nav);
    if (!mega || !list) return;
    var desk0 = window.matchMedia('(min-width:1024px)'), desk = { get matches() { return desk0.matches && !html.classList.contains('tn'); } }, panels = $$('.mega__panel', mega), t;
    var dim = doc.createElement('div'); dim.className = 'mega-dim'; dim.setAttribute('aria-hidden', 'true'); doc.body.appendChild(dim);
    function syncPanels() { panels.forEach(function (d) { d.open = desk.matches; d.querySelector('summary').tabIndex = desk.matches ? -1 : 0; }); }
    syncPanels();
    function hide() {
      clearTimeout(t);
      nav.classList.remove('is-mega'); html.classList.remove('mega-on');
      panels.forEach(function (d) { d.classList.remove('is-on'); });
    }
    function show(li) {
      clearTimeout(t);
      var key = li && li.getAttribute('data-mega'), pnl = key && $('.mega__panel[data-panel="' + key + '"]', mega);
      if (!desk.matches || !pnl) { hide(); return; }
      panels.forEach(function (d) { d.classList.toggle('is-on', d === pnl); });
      nav.classList.add('is-mega'); html.classList.add('mega-on');
    }
    if (desk0.addEventListener) desk0.addEventListener('change', function () { syncPanels(); hide(); });
    $$('li', list).forEach(function (li) { li.addEventListener('mouseenter', function () { show(li); }); });
    mega.addEventListener('mouseenter', function () { clearTimeout(t); });
    nav.addEventListener('mouseleave', function () { t = setTimeout(hide, 160); });
    dim.addEventListener('mouseenter', hide);
    nav.addEventListener('focusin', function (e) {
      if (mega.contains(e.target)) { clearTimeout(t); return; }
      var li = e.target.closest && e.target.closest('.nav__list > li');
      if (li) show(li); else hide();
    });
    nav.addEventListener('focusout', function (e) { if (!nav.contains(e.relatedTarget)) hide(); });
    $$('summary', mega).forEach(function (sm) { sm.addEventListener('click', function (e) { if (desk.matches) e.preventDefault(); }); });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('is-mega')) hide(); });
  }

  /* =========================================================
     Hiện dần khi cuộn + đếm số
     ========================================================= */
  function countUp(el) {
    var to = +el.getAttribute('data-count'), t0 = performance.now(), dur = to > 10 ? 1400 : 700;
    if (reduced) return;
    el.textContent = '0';
    addJob(function () {
      var k = clamp((performance.now() - t0) / dur, 0, 1), e = 1 - Math.pow(1 - k, 3);
      el.textContent = String(Math.round(to * e));
      return k < 1;
    });
  }
  function initReveal() {
    var els = $$('.reveal, .hb-line');
    if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('is-in'); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-in');
        $$('[data-count]', en.target).forEach(countUp);
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .12 });
    els.forEach(function (e) { io.observe(e); });
  }

  /* =========================================================
     Parallax lớp trang trí (±12px) + nghiêng thẻ theo máy
     ========================================================= */
  function initMotion() {
    if (reduced) return;
    var layers = $$('[data-depth]').map(function (el) { return { el: el, d: +el.getAttribute('data-depth') || .5, vis: false }; });
    var grid = $('#product-grid');
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (en) { layers.forEach(function (l) { if (l.el === en.target) l.vis = en.isIntersecting; }); });
      });
      layers.forEach(function (l) { io.observe(l.el); });
    } else layers.forEach(function (l) { l.vis = true; });

    var gridTilt = { x: 0, y: 0 };
    function step() {
      input.x = lerp(input.x, input.tx, .08); input.y = lerp(input.y, input.ty, .08);
      layers.forEach(function (l) {
        if (!l.vis) return;
        l.el.style.transform = 'translate3d(' + (input.x * 12 * l.d).toFixed(2) + 'px,' + (input.y * 12 * l.d).toFixed(2) + 'px,0)';
      });
      if (grid && input.source === 'tilt') {
        gridTilt.x = lerp(gridTilt.x, input.ty * -6, .1); gridTilt.y = lerp(gridTilt.y, input.tx * 6, .1);
        grid.style.setProperty('--rx', gridTilt.x.toFixed(2) + 'deg');
        grid.style.setProperty('--ry', gridTilt.y.toFixed(2) + 'deg');
      }
      return Math.abs(input.x - input.tx) > .001 || Math.abs(input.y - input.ty) > .001;
    }
    inputListeners.push(function () { addJob(step); });

    if (finePointer) {
      var pending = false;
      window.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse' || pending) return;
        pending = true;
        requestAnimationFrame(function () { pending = false; setInput(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1, 'mouse'); });
      }, { passive: true });
      return;
    }

    // Điện thoại: nghiêng / lắc máy
    var base = null;
    function onOrient(e) {
      if (e.gamma == null || e.beta == null) return;
      if (base === null) base = e.beta;
      setInput(e.gamma / 25, (e.beta - base) / 25, 'tilt');
    }
    // Điện thoại chỉ nghiêng theo máy khi trình duyệt cho phép sẵn (không hiện nút xin quyền)
    var DOE = window.DeviceOrientationEvent;
    if (DOE && typeof DOE.requestPermission !== 'function') window.addEventListener('deviceorientation', onOrient);
  }

  /* =========================================================
     [F] SẢN PHẨM — lọc, thẻ nghiêng, chạm lần 1 xem thông tin
     ========================================================= */
  function productById(id) {
    for (var i = 0; i < PRODUCTS.length; i++) if (PRODUCTS[i].id === id) return PRODUCTS[i];
    var card = doc.getElementById(id);
    if (!card) return null;
    return {
      id: id,
      name: ($('.pcard__name', card) || {}).textContent || '',
      size: ($('.pcard__size', card) || {}).textContent || '',
      category: card.getAttribute('data-cat'),
      desc: '', images: [], video: '',
    };
  }
  // Mã phiên bản bộ ảnh sản phẩm (build ghi vào <meta name="qnf-imgv">): đổi ảnh thì đổi mã, trình duyệt tải ảnh mới
  var IMGV = (function () { var m = doc.querySelector('meta[name="qnf-imgv"]'); return m ? '?v=' + m.content : ''; })();
  function imgPath(name, w) { return '/assets/img/products/' + name + '-' + w + '.webp' + IMGV; }
  function imgTag(p, name, alt, sizes, lazy) {
    return '<img src="' + imgPath(name, 800) + '" srcset="' + imgPath(name, 400) + ' 400w, ' + imgPath(name, 800) + ' 800w, ' + imgPath(name, 1200) + ' 1200w" sizes="' + sizes + '" width="800" height="1000" alt="' + alt + '"' + (lazy ? ' loading="lazy"' : '') + ' decoding="async">';
  }

  // Bỏ dấu tiếng Việt để tìm "sinh nhat" vẫn ra "Sinh nhật"
  function fold(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/\s+/g, ' ').trim(); }

  /* =========================================================
     TÌM KIẾM — theo tên hoa, màu, dịp, từ khóa (dùng chung cho ô tìm trên menu và trang Sản phẩm)
     ========================================================= */
  var OCC = window.QNF_OCCASIONS || {};
  // Từ khách hay gõ → từ có trong dữ liệu (đã bỏ dấu)
  var SYN = [
    [['valentine', 'nguoi yeu', 'ban gai', 'ban trai', '14/2', '14-2', 'tinh yeu'], ['ky niem']],
    [['thay co', 'thay giao', 'co giao', 'nha giao', 'tri an'], ['20/11']],
    [['me', 'ba me', 'me yeu', 'phu nu'], ['20/10', '8/3']],
    [['sep', 'khai truong', 'khai truong cua hang', 'dong nghiep'], ['chuc mung']],
    [['ra truong', 'le tot nghiep', 'tot nghiep'], ['tot nghiep']],
    [['cuoi', 'dam cuoi', 'dam hoi'], ['tiec cuoi']],
    [['cam on', 'tri an'], ['cam on']],
    [['de ban', 'trang tri', 'decor'], ['tru hoa de ban']],
    [['sinh nhat', 'sn', 'birthday'], ['sinh nhat']],
    [['rose', 'roses'], ['hoa hong']], [['pink'], ['hong']], [['white'], ['trang']], [['black'], ['den']], [['grey', 'gray'], ['xam']],
    [['sunflower', 'sunflowers'], ['huong duong']], [['hydrangea'], ['cam tu cau']], [['baby breath', "baby's breath"], ['baby']],
    [['graduation'], ['tot nghiep']], [['anniversary', 'love'], ['ky niem']], [['wedding'], ['tiec cuoi']], [['event'], ['su kien']],
    [['thank you', 'thanks'], ['cam on']], [['teacher', 'teachers day'], ['20/11']], [['mother', 'mom', 'women'], ['20/10', '8/3']],
    [['opening', 'congratulations'], ['chuc mung']], [['table', 'centerpiece', 'stand'], ['tru hoa de ban']]
  ];
  function productIndex(p) {
    var occ = (p.occasions || []).map(function (k) { return (OCC[k] || '') + ' ' + k.replace(/-/g, '/'); });
    return {
      p: p,
      f: [
        [fold((p.flowers || []).join(' | ')), 4],
        [fold((p.colors || []).join(' | ')), 3],
        [fold(occ.join(' | ')), 2],
        [fold(p.name + ' | ' + (p.keywords || []).join(' | ') + ' | ' + (p.category === 'table' ? 'tru hoa de ban decor' : 'hoa theo dip')), 1]
      ]
    };
  }
  var PIDX = PRODUCTS.map(productIndex);
  // Các cách hiểu của câu tìm (câu gốc + câu đã đổi từ đồng nghĩa); trả kèm dịp suy ra được
  function variants(q) {
    var out = [q], occ = [];
    SYN.forEach(function (row) {
      row[0].forEach(function (k) {
        var re = new RegExp('(^| )' + k.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&') + '( |$)');
        if (!re.test(q)) return;
        row[1].forEach(function (t) {
          out.push(q.replace(re, '$1' + t + '$2'));
          Object.keys(OCC).forEach(function (o) { if (fold(OCC[o]).indexOf(t) !== -1 && occ.indexOf(o) < 0) occ.push(o); });
        });
      });
    });
    return { list: out, occ: occ };
  }
  function scoreFields(fields, q) {
    var words = q.split(' '), total = 0;
    for (var i = 0; i < words.length; i++) {
      var best = 0;
      for (var j = 0; j < fields.length; j++) if (fields[j][0].indexOf(words[i]) !== -1 && fields[j][1] > best) best = fields[j][1];
      if (!best) return 0;
      total += best;
    }
    return total;
  }
  // Tìm mẫu: trả danh sách { p, s } xếp theo điểm (tên hoa > màu > dịp > tên mẫu)
  function searchProducts(raw) {
    var q = fold(raw);
    if (!q) return { hits: [], occ: [] };
    var v = variants(q), hits = [];
    PIDX.forEach(function (it) {
      var s = 0;
      v.list.forEach(function (qq) { s = Math.max(s, scoreFields(it.f, qq)); });
      if (s) hits.push({ p: it.p, s: s });
    });
    hits.sort(function (a, b) { return b.s - a.s; });
    return { hits: hits, occ: v.occ };
  }
  function noMatchText(raw, occ) {
    var o = occ.filter(function (k) { return OCC[k]; }).map(function (k) { return OCC[k]; });
    return o.length ? S.noneOcc(o.join(', ')) : S.none;
  }
  function zaloBtn() {
    var a = doc.createElement('a');
    a.className = 'btn btn--pink btn--sm'; a.href = CFG.ZALO_URL || 'https://zalo.me/'; a.target = '_blank'; a.rel = 'noopener';
    a.textContent = S.zalo;
    return a;
  }

  function initSearch() {
    var forms = $$('.nav__search');
    if (!forms.length) return;
    var occUsed = Object.keys(OCC).filter(function (k) { return PRODUCTS.some(function (p) { return (p.occasions || []).indexOf(k) !== -1; }); });
    // Mục cố định: loại, dịp đang có mẫu, các trang của tiệm
    var en = LANG === 'en', contact = en ? '/en/contact/' : '/lien-he/';
    var idx = [
      ['Hoa sáp theo dịp', '/san-pham/?loai=hoa-theo-dip', S.tType], ['Trụ hoa để bàn decor', '/san-pham/?loai=tru-hoa-de-ban', S.tType]
    ].concat(occUsed.map(function (k) { return [OCC[k], '/san-pham/?dip=' + k, S.tDip]; })).concat([
      ['Quy trình đặt hoa 4 bước', '/tro-giup/#quy-trinh', S.tHelp], ['Câu hỏi thường gặp', '/tro-giup/#hoi-dap', S.tHelp],
      [en ? 'Opening hours' : 'Giờ làm việc', contact, S.tContact], [en ? 'Directions to the shop' : 'Chỉ đường tới tiệm', contact + '#ban-do', S.tContact],
      [en ? 'About' : 'Giới thiệu', en ? '/en/about/' : '/gioi-thieu/', S.tPage], [en ? 'Contact – shop address' : 'Liên hệ – địa chỉ tiệm', contact, S.tPage]
    ]);
    idx.forEach(function (r) { r.push(fold(r[0])); });

    forms.forEach(function (form) {
      var input = $('input', form), list = doc.createElement('div'), sel = -1;
      list.className = 'srch__list'; list.hidden = true;
      form.appendChild(list);
      function links() { return $$('a.srch__hit', list); }
      function render() {
        var raw = input.value.trim(), v = fold(raw); sel = -1;
        list.textContent = '';
        if (!v) { list.hidden = true; return; }
        var res = searchProducts(raw), rows = res.hits.slice(0, 5).map(function (h) {
          return [h.p.name, '/san-pham/#' + h.p.id, h.p.category === 'table' ? S.tTable : S.tOcc];
        });
        var vs = variants(v).list;
        idx.forEach(function (r) {
          if (rows.length >= 7) return;
          if (vs.some(function (qq) { return qq.split(' ').every(function (w) { return r[3].indexOf(w) !== -1; }); })) rows.push(r);
        });
        if (!rows.length) {
          var e = doc.createElement('p'); e.className = 'srch__empty';
          e.textContent = noMatchText(raw, res.occ);
          var z = zaloBtn(); z.classList.add('srch__zalo');
          list.appendChild(e); list.appendChild(z);
        }
        rows.forEach(function (r) {
          var a = doc.createElement('a'), t = doc.createElement('span'), s = doc.createElement('small');
          a.className = 'srch__hit'; a.href = r[1]; t.textContent = r[0]; s.textContent = r[2];
          a.appendChild(t); a.appendChild(s); list.appendChild(a);
        });
        list.hidden = false;
      }
      input.addEventListener('input', render);
      input.addEventListener('focus', render);
      input.addEventListener('keydown', function (e) {
        var ls = links();
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          if (!ls.length) return;
          e.preventDefault();
          sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + ls.length) % ls.length;
          ls.forEach(function (a, i) { a.classList.toggle('is-sel', i === sel); });
        } else if (e.key === 'Enter' && sel >= 0 && ls[sel]) {
          e.preventDefault(); location.href = ls[sel].href;
        } else if (e.key === 'Escape') { list.hidden = true; }
      });
      form.addEventListener('focusout', function (e) { if (!form.contains(e.relatedTarget)) list.hidden = true; });
      form.addEventListener('submit', function (e) { if (!input.value.trim()) e.preventDefault(); });
      var q = new URLSearchParams(location.search).get('q');
      if (q) input.value = q;
    });

    // Điện thoại: nút kính lúp → mở menu và đặt con trỏ vào ô tìm
    var btn = $('.nav__search-btn'), burger = $('.nav__burger'), mi = $('.nav__search--menu input');
    if (btn && burger && mi) btn.addEventListener('click', function () {
      if (!$('#nav').classList.contains('is-open')) burger.click();
      setTimeout(function () { mi.focus(); }, 60);
    });
  }

  /* =========================================================
     TIM YÊU THÍCH — lưu trên trình duyệt (localStorage); bị chặn lưu thì vẫn dùng được trong phiên
     ========================================================= */
  var wishMem = null;
  function wishGet() {
    if (wishMem) return wishMem;
    try { wishMem = JSON.parse(localStorage.getItem('qnf-wish') || '[]'); } catch (e) { wishMem = []; }
    if (!Array.isArray(wishMem)) wishMem = [];
    wishMem = wishMem.filter(function (id) { var p = productById(id); return p && p.images && p.images.length; });
    return wishMem;
  }
  function wishSet(list) {
    wishMem = list;
    try { localStorage.setItem('qnf-wish', JSON.stringify(list)); } catch (e) {}
    wishSync();
  }
  function wishToggle(id) {
    var l = wishGet().slice(), i = l.indexOf(id);
    if (i === -1) l.push(id); else l.splice(i, 1);
    wishSet(l);
    return i === -1;
  }
  function wishSync() {
    var l = wishGet(), btn = $('.nav__wish'), n = btn && $('.nav__wish-n', btn);
    if (btn) {
      btn.setAttribute('data-n', String(l.length));
      btn.classList.toggle('has-items', l.length > 0);
      btn.setAttribute('aria-label', 'Mẫu yêu thích (' + l.length + ' mẫu)');
      if (n) n.textContent = l.length ? String(l.length) : '';
    }
    $$('[data-wish]').forEach(function (b) {
      var on = l.indexOf(b.getAttribute('data-wish')) !== -1, p = productById(b.getAttribute('data-wish'));
      b.setAttribute('aria-pressed', String(on));
      if (p) b.setAttribute('aria-label', (on ? 'Bỏ “' : 'Lưu “') + p.name + (on ? '” khỏi mẫu yêu thích' : '” vào mẫu yêu thích'));
    });
    var dlg = $('#wish');
    if (!dlg) return;
    var ul = $('.wish__list', dlg);
    ul.textContent = '';
    l.forEach(function (id) {
      var p = productById(id); if (!p) return;
      var li = doc.createElement('li'), a = doc.createElement('a'), rm = doc.createElement('button');
      a.href = '/san-pham/#' + id; a.textContent = p.name;
      rm.type = 'button'; rm.className = 'wish__rm'; rm.textContent = 'Bỏ';
      rm.setAttribute('aria-label', 'Bỏ “' + p.name + '” khỏi mẫu yêu thích');
      rm.addEventListener('click', function () { wishToggle(id); });
      li.appendChild(a); li.appendChild(rm); ul.appendChild(li);
    });
    $('.wish__empty', dlg).hidden = l.length > 0;
    $('.wish__copy', dlg).hidden = l.length === 0;
    if (!l.length) $('.wish__ok', dlg).hidden = true;
  }
  function initWish() {
    var dlg = $('#wish'), btn = $('.nav__wish');
    doc.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-wish]');
      if (!b) return;
      e.preventDefault(); e.stopPropagation();
      toast(wishToggle(b.getAttribute('data-wish')) ? S.saved : S.unsaved);
    }, true);
    if (!dlg || !btn) { wishSync(); return; }
    btn.addEventListener('click', function () { wishSync(); if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); });
    $('.wish__x', dlg).addEventListener('click', function () { dlg.close ? dlg.close() : dlg.removeAttribute('open'); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg && dlg.close) dlg.close(); });
    $$('a', dlg).forEach(function (a) { if (!a.target) a.addEventListener('click', function () { if (dlg.close) dlg.close(); }); });
    $('.wish__list', dlg).addEventListener('click', function (e) { if (e.target.closest('a') && dlg.close) dlg.close(); });
    $('.wish__copy', dlg).addEventListener('click', function () {
      var text = 'Mẫu yêu thích của mình ở Quỳnh Như Florist:\n' + wishGet().map(function (id, i) {
        var p = productById(id); return (i + 1) + '. ' + (p ? p.name : id) + ' (' + id.toUpperCase() + ')';
      }).join('\n');
      var ok = $('.wish__ok', dlg);
      function done() { ok.hidden = false; }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
      function fallback() {
        var ta = doc.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        dlg.appendChild(ta); ta.select();
        try { doc.execCommand('copy'); done(); } catch (e) {}
        ta.remove();
      }
    });
    wishSync();
  }

  /* =========================================================
     THẺ ZALO — máy tính: bấm link Zalo → hiện thẻ + QR; điện thoại: mở thẳng Zalo
     ========================================================= */
  function initZaloCard() {
    var dlg = $('#zcard');
    if (!dlg || typeof dlg.showModal !== 'function') return;
    var desk = window.matchMedia('(hover:hover) and (pointer:fine) and (min-width:720px)'), opener = null;
    doc.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="https://zalo.me/"]');
      if (!a || dlg.contains(a) || !desk.matches || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      opener = a;
      if ($('#nav') && $('#nav').classList.contains('is-mega')) { $('#nav').classList.remove('is-mega'); html.classList.remove('mega-on'); }
      dlg.showModal();
      $('.zcard__msg', dlg).focus();
    });
    $('.zcard__x', dlg).addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', function () { if (opener) opener.focus(); });
  }

  /* =========================================================
     BĂNG ẢNH NGANG (mục Về Quỳnh Như Florist) — vuốt / nút ‹ › / chấm tròn
     ========================================================= */
  /* =========================================================
     ĐẦU TRANG CHỦ — ảnh lớn tự đổi mỗi 6 giây (lặp mãi);
     ========================================================= */
  /* Cuộn mượt: một vòng requestAnimationFrame cho cả đầu trang và đoạn "năm đầu tiên";
     chỉ đổi transform/opacity, đọc vị trí một lần mỗi khung hình */
  var scrollJobs = [];
  (function () {
    var ticking = false;
    function run() { ticking = false; var vh = window.innerHeight, y = window.scrollY; for (var i = 0; i < scrollJobs.length; i++) scrollJobs[i](vh, y); }
    function on() { if (!ticking) { ticking = true; requestAnimationFrame(run); } }
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    window._qnScrollKick = on;
  })();
  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function ease(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }

  /* =========================================================
     TRANG CHỦ THỬ NGHIỆM (.tn) — một kiểu chuyển động chung:
     khối góc vát mọc theo đường chéo khi lướt tới (.tk → .is-in), icon tự vẽ nét,
     viên thuốc trên menu đổi tên đoạn đang xem, số tự đếm, thanh tiến trình theo cuộn, dải ảnh tự chạy.
     ========================================================= */
  function initTn() {
    if (!html.classList.contains('tn')) return;
    // Đầu trang mở ra khi màn chào rút đi (hoặc ngay nếu không có màn chào)
    if (!html.classList.contains('intro-on')) html.classList.add('tn-go');

    var tks = $$('.tn-page .tk').filter(function (el) { return !el.closest('.th'); });
    var perks = $('.perks'); if (perks) { perks.classList.add('tk'); tks.push(perks); }
    function countUp(box) {
      $$('[data-to]', box).forEach(function (el) {
        var to = parseInt(el.getAttribute('data-to'), 10), t0 = 0;
        if (!(to > 0)) return;
        el.textContent = '0';
        requestAnimationFrame(function step(t) {
          if (!t0) t0 = t;
          var k = Math.min(1, (t - t0) / 1600);
          el.textContent = String(Math.round((1 - Math.pow(1 - k, 3)) * to));
          if (k < 1) requestAnimationFrame(step);
        });
      });
    }
    // Đo vị trí khi cuộn (dùng chung vòng cuộn của trang); khối đã hiện thì bỏ khỏi danh sách
    var wait = tks.slice();
    scrollJobs.push(function (vh) {
      if (!wait.length) return;
      wait = wait.filter(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < vh * 0.88 && r.bottom > 0) { el.classList.add('is-in'); countUp(el); setTimeout(function () { el.classList.add('is-done'); }, 1400); return false; }
        return true;
      });
    });

    // Viên thuốc: tên đoạn đang nằm giữa màn hình
    var pill = $('.tn-sec');
    if (pill && 'IntersectionObserver' in window) {
      var pb = $('b', pill), ps = $('span', pill), cur = '00';
      var so = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          var v = (e.target.getAttribute('data-sec') || '').split('|');
          if (v[0] === cur) return; cur = v[0];
          pb.textContent = v[0]; ps.textContent = v[1];
          pill.classList.remove('is-swap'); void pill.offsetWidth; pill.classList.add('is-swap');
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      $$('[data-sec]').forEach(function (el) { so.observe(el); });
    }

    // Logo nhỏ hiện khi qua đầu trang; ảnh đầu trang trôi nhẹ; thanh tiến trình + cột đang sáng ở đoạn Đặt hoa
    var th = $('.th'), ph = th && $('.th__bg', th), tw = $('.tw'), bar = tw && $('.tw__bar i', tw), cols = tw ? $$('.tw__c, .tw__s', tw) : [], mb = $('.tn-page .mband'), mbi = mb && $('img', mb), downOn = false, onN = -1;
    scrollJobs.push(function (vh, y) {
      var dn = y > vh * 0.55; if (dn !== downOn) { downOn = dn; html.classList.toggle('tn-down', dn); }
      if (ph && y < vh * 1.2) ph.style.setProperty('--py', (y * 0.12).toFixed(1) + 'px');
      if (mb) { var mr = mb.getBoundingClientRect(); if (mr.bottom > 0 && mr.top < vh) mbi.style.setProperty('--my', (((mr.top + mr.height / 2) - vh / 2) * -0.08).toFixed(1) + 'px'); }
      if (tw) {
        var r = tw.getBoundingClientRect();
        if (r.bottom > 0 && r.top < vh) {
          var p = clamp01((vh * 0.8 - r.top) / (r.height * 0.9));
          bar.style.setProperty('--tw', p.toFixed(3));
          var n = Math.min(cols.length, Math.floor(p * cols.length + 0.25));
          if (n !== onN) { onN = n; cols.forEach(function (c, i) { c.classList.toggle('is-on', i < n); }); }
        }
      }
    });

    // Dải ảnh mẫu: tự chạy đều, ngược chiều; nối vòng liền mạch; dừng khi khuất màn hình
    var tj = $('.tj'), rows = tj ? $$('.band__row', tj) : [];
    function build(row) {
      var orig = row._orig || (row._orig = Array.prototype.slice.call(row.children));
      row.classList.remove('is-run');
      while (row.children.length > orig.length) row.removeChild(row.lastElementChild);
      function add(list) { list.forEach(function (im) { var c = im.cloneNode(true); c.alt = ''; c.setAttribute('aria-hidden', 'true'); row.appendChild(c); }); }
      var guard = 0;
      while (row.scrollWidth < window.innerWidth * 1.3 && guard++ < 8) add(orig);
      var set = Array.prototype.slice.call(row.children), setW = row.scrollWidth;
      add(set);
      row.style.setProperty('--dur', Math.max(20, setW / 45).toFixed(1) + 's');
      row.classList.add('is-run');
    }
    rows.forEach(build);
    var lw = window.innerWidth, rt;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { if (Math.abs(window.innerWidth - lw) > 40) { lw = window.innerWidth; rows.forEach(build); } }, 200); });
    // Số đếm 1 → 500 khi dải giữa lên tới giữa màn hình; đoạn này khuất hẳn rồi quay lại thì đếm lại từ đầu
    var mid = tj && $('.tj__mid', tj), dc = mid ? $$('.band__d > span', mid) : [];
    if (mid && dc.length) {
      var shown = -1, st = 'idle', raf = 0;
      var setNum = function (n) {
        if (n === shown) return; shown = n;
        var str = ('00' + n).slice(-3);
        for (var i = 0; i < dc.length; i++) dc[i].style.transform = 'translateY(-' + str.charAt(i) + 'em)';
      };
      setNum(1);
      scrollJobs.push(function (vh) {
        var r = mid.getBoundingClientRect(), t = tj.getBoundingClientRect();
        if (t.bottom < 0 || t.top > vh) { if (st !== 'idle') { cancelAnimationFrame(raf); st = 'idle'; setNum(1); } return; }
        if (st === 'idle' && r.top < vh * 0.7 && r.bottom > 0) {
          st = 'run'; var t0 = 0;
          raf = requestAnimationFrame(function step(tm) {
            if (!t0) t0 = tm;
            var k = Math.min(1, (tm - t0) / 1600);
            setNum(Math.max(1, Math.round((1 - Math.pow(1 - k, 3)) * 500)));
            if (k < 1) raf = requestAnimationFrame(step); else st = 'done';
          });
        }
      });
    }
    if (tj) {
      var off = null;
      scrollJobs.push(function (vh) {
        var r = tj.getBoundingClientRect(), o = r.bottom < 0 || r.top > vh;
        if (o !== off) { off = o; tj.classList.toggle('is-off', o); }
      });
    }
    window._qnScrollKick();
  }

  function initHx() {
    var hero = $('.th') || $('.hx');
    if (!hero) return;
    // Ảnh phụ chỉ tải sau khi trang tải xong
    window.addEventListener('load', function () {
      setTimeout(function () {
        $$('img[data-src]', hero).forEach(function (im) {
          if (im.getAttribute('data-srcset')) im.srcset = im.getAttribute('data-srcset');
          im.src = im.getAttribute('data-src');
          im.removeAttribute('data-src'); im.removeAttribute('data-srcset');
        });
      }, 300);
    });
    // Video nền đầu trang: tải ngay khi trang dựng xong; chỉ bỏ qua khi người xem bật tiết kiệm dữ liệu.
    // Có nút tạm dừng; người xem bật giảm chuyển động thì video đứng ở khung đầu cho tới khi họ bấm chạy.
    var vid = $('.th__vid', hero), vbtn = $('.th__vbtn', hero), vidOn = false, held = false, T0 = Date.now();
    var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var save = navigator.connection && navigator.connection.saveData;
    if (vid && !save) {
      var go = function () { if (held || (vidOn && !vid.classList.contains('on'))) return; var q = vid.play(); if (q && q.catch) q.catch(function () {}); };
      var setBtn = function () { if (!vbtn) return; vbtn.setAttribute('aria-pressed', held ? 'true' : 'false'); vbtn.setAttribute('aria-label', held ? 'Chạy video nền' : 'Tạm dừng video nền'); };
      var start = function () {
        var wide = matchMedia('(min-width:760px) and (min-aspect-ratio:1/1)').matches; // máy tính bảng cầm dọc dùng bản dọc
        vid.poster = vid.getAttribute(wide ? 'data-dp' : 'data-mp');
        var src = vid.getAttribute(wide ? 'data-d' : 'data-m');
        // Trình duyệt không chạy được H.264 thì dùng bản WebM cùng tên
        if (!vid.canPlayType('video/mp4; codecs="avc1.640028"')) src = src.replace(/\.mp4$/, '.webm');
        vid.muted = true; vid.defaultMuted = true; vid.setAttribute('muted', '');
        vid.preload = 'auto'; vid.src = src;
        // Hiện video ngay khi có khung hình đầu, kể cả khi máy chặn tự chạy (iPhone tiết kiệm pin)
        vid.addEventListener('loadeddata', function () { vid.classList.add('on'); vidOn = true; if (vbtn) vbtn.hidden = false; }, { once: true });
        held = calm; setBtn(); go();
        // Máy chặn tự chạy: chạy lại ở lần chạm, cuộn hoặc bấm đầu tiên
        var nudge = function () { if (vid.paused) go(); };
        ['touchstart', 'pointerdown', 'scroll', 'keydown'].forEach(function (ev) { window.addEventListener(ev, nudge, { once: true, passive: true }); });
        if (vbtn) vbtn.addEventListener('click', function () { held = !held; setBtn(); if (held) vid.pause(); else go(); });
        if ('IntersectionObserver' in window) {
          new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) go(); else vid.pause(); }); }).observe(vid);
        }
      };
      var once1 = function () { if (once1.done) return; once1.done = true; start(); };
      // Chờ trang tải xong, nhưng không chờ quá 2,5 giây
      if (document.readyState === 'complete') setTimeout(once1, 100);
      else { window.addEventListener('load', function () { setTimeout(once1, 100); }); setTimeout(once1, 2500); }
    }
    // Vòng đầu trang: video chạy hết → lần lượt từng ảnh (mỗi ảnh HOLD ms) → video chạy lại từ đầu.
    // Không có video (tiết kiệm dữ liệu, máy chặn) thì ảnh tự đổi mỗi HOLD ms.
    var HOLD = 5000, box = $('[data-cycle]', hero);
    var pics = box ? Array.prototype.slice.call(box.children).filter(function (c) { return c.tagName === 'PICTURE' || c.tagName === 'IMG'; }) : [];
    var pi = 0, ptimer = 0;
    function showPic(i) { pics.forEach(function (x, k) { x.classList.toggle('on', k === i); }); pi = i; }
    function picLoop(left) {
      clearTimeout(ptimer);
      ptimer = setTimeout(function () {
        if (document.hidden) return picLoop(left);
        if (left === 1 && vid && vidOn && !held) { // hết ảnh → quay lại video
          vid.currentTime = 0; vid.classList.add('on'); var q = vid.play(); if (q && q.catch) q.catch(function () {});
          return;
        }
        showPic((pi + 1) % pics.length);
        picLoop(left > 0 ? left - 1 : 0);
      }, HOLD);
    }
    if (vid) vid.addEventListener('ended', function () {
      if (pics.length < 1) { vid.currentTime = 0; vid.play(); return; }
      vid.classList.remove('on'); showPic((pi + 1) % pics.length); picLoop(pics.length);
    });
    if (pics.length > 1) setTimeout(function wait() {
      if (vid && vidOn) return; // video đang chạy: ảnh chỉ đổi sau khi video hết
      if (vid && !vidOn && !save && (Date.now() - T0) < 4000) return setTimeout(wait, 500);
      picLoop(0);
    }, HOLD);
  }

  /* =========================================================
     HERO 3 MẪU — tự chuyển 6 giây, lặp mãi; nút ‹ ›, chấm, phím ← →, vuốt ngang
     ========================================================= */
  function initHeroSlider() {
    var hero = $('.hero'), stage = hero && $('.hero__stage', hero);
    if (!stage) return;
    var slides = $$('.hero__slide', stage), dots = $$('.hero__dot', stage);
    if (slides.length < 2) return;
    var cur = 0, timer = 0, focus = false, DELAY = 6000;
    function show(i) {
      cur = (i + slides.length) % slides.length;
      slides.forEach(function (sl, k) {
        var on = k === cur;
        sl.classList.toggle('is-active', on);
        if (on) sl.removeAttribute('aria-hidden'); else sl.setAttribute('aria-hidden', 'true');
      });
      dots.forEach(function (d, k) { if (k === cur) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
      hero.setAttribute('data-theme', slides[cur].getAttribute('data-theme'));
    }
    function stop() { clearTimeout(timer); timer = 0; }
    function play() {
      stop();
      if (focus || document.hidden) return; // chủ tiệm 24/12: chuyển mãi, kể cả khi rê chuột hay máy bật giảm chuyển động
      timer = setTimeout(function () { show(cur + 1); play(); }, DELAY);
    }
    function go(i) { show(i); play(); }
    // Ảnh 2–3 chỉ tải sau khi trang đã tải xong (không giành băng thông của ảnh đầu)
    window.addEventListener('load', function () {
      setTimeout(function () {
        slides.forEach(function (sl) {
          $$('source[data-srcset]', sl).forEach(function (so) { so.srcset = so.getAttribute('data-srcset'); so.removeAttribute('data-srcset'); });
          var im = $('img[data-src]', sl); if (!im) return;
          im.srcset = im.getAttribute('data-srcset'); im.src = im.getAttribute('data-src');
          im.removeAttribute('data-srcset'); im.removeAttribute('data-src');
        });
      }, 300);
    });
    $('.hero__nav--prev', stage).addEventListener('click', function () { go(cur - 1); });
    $('.hero__nav--next', stage).addEventListener('click', function () { go(cur + 1); });
    dots.forEach(function (d, k) { d.addEventListener('click', function () { go(k); }); });
    stage.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); }
    });
    // Chỉ dừng khi người dùng bàn phím đang đứng trong hero (bấm chuột vào chấm/nút không làm dừng)
    hero.addEventListener('focusin', function (e) { var t = e.target; if (t.matches && t.matches(':focus-visible')) { focus = true; stop(); } });
    hero.addEventListener('focusout', function () { focus = false; play(); });
    document.addEventListener('visibilitychange', play);
    var x0 = null, y0 = 0;
    stage.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(cur + (dx < 0 ? 1 : -1));
    }, { passive: true });
    play();
  }

  function initStorySlider() {
    var box = $('.story__slider');
    if (!box) return;
    var track = $('.story__track', box), slides = $$('.story__slide', box), dots = $$('.story__dot', box);
    function current() {
      var mid = track.scrollLeft + track.clientWidth / 2, best = 0, d = Infinity;
      slides.forEach(function (sl, i) { var c = sl.offsetLeft + sl.offsetWidth / 2, k = Math.abs(c - mid); if (k < d) { d = k; best = i; } });
      return best;
    }
    function go(i) {
      i = Math.max(0, Math.min(slides.length - 1, i));
      var sl = slides[i];
      track.scrollTo({ left: sl.offsetLeft - (track.clientWidth - sl.offsetWidth) / 2, behavior: reduced ? 'auto' : 'smooth' });
    }
    var raf = 0;
    track.addEventListener('scroll', function () {
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0; var c = current();
        dots.forEach(function (d, i) { if (i === c) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
      });
    }, { passive: true });
    $('.story__nav--prev', box).addEventListener('click', function () { go(current() - 1); });
    $('.story__nav--next', box).addEventListener('click', function () { go(current() + 1); });
    dots.forEach(function (d, i) { d.addEventListener('click', function () { go(i); }); });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(current() + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(current() - 1); }
    });
  }

  function initProducts() {
    var grid = $('#product-grid');
    if (!grid) return;
    var cards = $$('.pcard', grid);

    // Ảnh được thêm vào products.js nhưng chưa chạy build → tự thay placeholder
    cards.forEach(function (card) {
      var p = productById(card.id), media = $('.pcard__media', card);
      if (p && p.images && p.images.length && media && $('.ph', media)) {
        media.innerHTML = imgTag(p, p.images[0], p.name + ': ' + (p.look || ''), '(min-width:1024px) 25vw, (min-width:768px) 33vw, 50vw', true);
      }
    });

    // Bộ lọc kết hợp: Loại · Dịp · Màu · Nổi bật (+ từ khóa ?q=), đồng bộ lên địa chỉ trang
    var chips = $$('.chip'), note = $('#srch-note');
    var LOAI = { 'hoa-theo-dip': 'occasion', 'tru-hoa-de-ban': 'table' };
    var params = new URLSearchParams(location.search);
    var state = { kieu: params.get('kieu') || '', loai: params.get('loai') || '', dip: params.get('dip') || '', mau: params.get('mau') || '', nb: params.get('nb') || '', q: (params.get('q') || '').trim() };
    // Bỏ giá trị không có nút lọc tương ứng (ví dụ link cũ)
    ['kieu', 'loai', 'dip', 'mau', 'nb'].forEach(function (k) {
      if (state[k] && !chips.some(function (c) { return c.getAttribute('data-k') === k && c.getAttribute('data-v') === state[k]; })) state[k] = '';
    });
    function has(c, attr, v) { return (' ' + (c.getAttribute(attr) || '') + ' ').indexOf(' ' + v + ' ') !== -1; }
    function apply(push) {
      var res = state.q ? searchProducts(state.q) : null, ids = res && res.hits.map(function (h) { return h.p.id; }), n = 0;
      chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c.getAttribute('data-v') === state[c.getAttribute('data-k')])); });
      cards.forEach(function (c) {
        var show = (!state.loai || c.getAttribute('data-cat') === LOAI[state.loai])
          && (!state.dip || has(c, 'data-dip', state.dip))
          && (!state.mau || has(c, 'data-mau', state.mau))
          && (!state.nb || has(c, 'data-nb', state.nb))
          && (!state.kieu || has(c, 'data-kieu', state.kieu))
          && (!ids || ids.indexOf(c.id) !== -1);
        var was = !c.classList.contains('is-hidden');
        c.classList.toggle('is-hidden', !show);
        if (ids && show) c.style.order = String(ids.indexOf(c.id)); else c.style.order = '';
        if (show) n++;
        if (show && !was && !reduced) {
          c.classList.add('is-entering');
          requestAnimationFrame(function () { requestAnimationFrame(function () { c.classList.remove('is-entering'); }); });
        }
      });
      if (note) {
        note.textContent = '';
        if (!n) {
          note.appendChild(doc.createTextNode(state.q ? noMatchText(state.q, res.occ) : 'Chưa có mẫu khớp. Nhắn Zalo để tiệm gợi ý.'));
          note.appendChild(zaloBtn());
        } else if (state.q) {
          note.appendChild(doc.createTextNode('Kết quả cho “' + state.q + '”: ' + n + ' mẫu · '));
        }
        if (state.q || !n) {
          var all = doc.createElement('a'); all.href = '/san-pham/'; all.textContent = 'Xem tất cả mẫu';
          if (n) note.appendChild(all); else { note.appendChild(doc.createTextNode(' ')); note.appendChild(all); }
        }
        note.hidden = !(state.q || !n);
      }
      if (push && history.replaceState) {
        var sp = new URLSearchParams();
        ['kieu', 'loai', 'dip', 'mau', 'nb', 'q'].forEach(function (k) { if (state[k]) sp.set(k, state[k]); });
        var qs = sp.toString();
        history.replaceState(null, '', location.pathname + (qs ? '?' + qs : ''));
      }
    }
    chips.forEach(function (c) {
      c.addEventListener('click', function () { state[c.getAttribute('data-k')] = c.getAttribute('data-v'); apply(true); });
    });
    if (note) note.addEventListener('click', function (e) {
      var a = e.target.closest('a[href="/san-pham/"]');
      if (!a) return;
      e.preventDefault(); state = { kieu: '', loai: '', dip: '', mau: '', nb: '', q: '' }; apply(true);
    });
    apply(false);

    // Bấm/chạm 1 lần là mở chi tiết (trên điện thoại tên + kích thước đã hiện sẵn trên ô)
    grid.addEventListener('click', function (e) {
      var link = e.target.closest('.pcard__link');
      if (!link) return;
      e.preventDefault();
      openModal(link.closest('.pcard').id, link, true);
    });

    // Nghiêng 3D theo chuột (tối đa 8°) + vệt sáng
    if (reduced || !finePointer) return;
    cards.forEach(function (card) {
      var link = $('.pcard__link', card), s = { rx: 0, ry: 0, trx: 0, try_: 0, gx: 50, gy: 50 }, active = false;
      function step() {
        s.rx = lerp(s.rx, s.trx, .14); s.ry = lerp(s.ry, s.try_, .14);
        link.style.setProperty('--rx', s.rx.toFixed(2) + 'deg');
        link.style.setProperty('--ry', s.ry.toFixed(2) + 'deg');
        link.style.setProperty('--gx', s.gx + '%'); link.style.setProperty('--gy', s.gy + '%');
        var moving = Math.abs(s.rx - s.trx) > .01 || Math.abs(s.ry - s.try_) > .01;
        if (!moving && !active) card.classList.remove('is-tilting');
        return moving;
      }
      link.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var r = link.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        s.try_ = (px - .5) * 16; s.trx = (.5 - py) * 16; s.gx = Math.round(px * 100); s.gy = Math.round(py * 100);
        active = true; card.classList.add('is-tilting'); addJob(step);
      });
      link.addEventListener('pointerleave', function () { s.trx = 0; s.try_ = 0; active = false; addJob(step); });
    });
  }

  /* =========================================================
     POPUP SẢN PHẨM
     ========================================================= */
  var pm, pmPanel, pmFrame, pmThumbs, lastFocus = null, pmCurrent = null, pmParallax = { x: 0, y: 0, tx: 0, ty: 0 };
  var CAT_LABEL = { occasion: 'Hoa theo dịp', table: 'Trụ hoa để bàn decor' };

  function buildMedia(p) {
    var list = [];
    if (p.video) list.push({ type: 'video', src: p.video });
    (p.images || []).forEach(function (n) { list.push({ type: 'img', name: n }); });
    if (!list.length) list = [{ type: 'ph', v: '' }, { type: 'ph', v: ' ph--2' }, { type: 'ph', v: ' ph--3' }];
    return list;
  }
  function mediaHTML(p, m, big) {
    if (m.type === 'video') return '<video src="' + m.src + '" autoplay muted loop playsinline preload="metadata" aria-label="Video ' + p.name + '"></video>';
    if (m.type === 'img') return imgTag(p, m.name, p.name + ': ' + (p.look || ''), big ? '(min-width:1024px) 900px, 100vw' : '96px', !big);
    return '<div class="ph' + m.v + '"><svg aria-hidden="true"><use href="#i-flower"/></svg></div>';
  }

  function showSlide(i) {
    $$('.pm__slide', pmFrame).forEach(function (s, k) {
      s.classList.toggle('is-on', k === i);
      var v = $('video', s); if (v) { if (k === i) v.play().catch(function () {}); else v.pause(); }
    });
    $$('.pm__thumb', pmThumbs).forEach(function (t, k) { t.setAttribute('aria-current', String(k === i)); });
  }

  var pmPushed = false; // popup mở bằng cách bấm → có 1 bước trong lịch sử để nút "Quay lại" chỉ đóng popup
  function openModal(id, from, push) {
    var p = productById(id);
    if (!p || !pm) return;
    pmCurrent = p;
    lastFocus = from || doc.activeElement;
    $('#pm-cat').textContent = CAT_LABEL[p.category] || '';
    $('#pm-name').textContent = p.name;
    // Mẫu tham khảo chưa có ảnh thật: không hiện kích thước
    // Kích thước chưa có (chữ giữ chỗ) thì không hiện
    $('#pm-size').textContent = p.images && p.images.length && !missing(p.size) ? p.size : '';
    $('#pm-desc').textContent = p.desc || '';
    var pp = $('#pm-page');
    if (pp) { var hasPage = !!(p.images && p.images.length); pp.hidden = !hasPage; if (hasPage) pp.href = '/san-pham/' + p.id + '/'; }
    var pw = $('#pm-wish');
    if (pw) {
      var canWish = !!$('#wish') && p.images && p.images.length;
      pw.hidden = !canWish;
      if (canWish) { pw.setAttribute('data-wish', p.id); wishSync(); } else pw.removeAttribute('data-wish');
    }
    var media = buildMedia(p);
    pmFrame.innerHTML = media.map(function (m, i) { return '<div class="pm__slide' + (i === 0 ? ' is-on' : '') + '"><div class="pm__kb">' + mediaHTML(p, m, true) + '</div></div>'; }).join('');
    pmThumbs.innerHTML = media.map(function (m, i) {
      return '<button type="button" class="pm__thumb" aria-label="Xem ảnh ' + (i + 1) + '" aria-current="' + (i === 0) + '">' + (m.type === 'video' ? '<div class="ph"><svg aria-hidden="true"><use href="#i-flower"/></svg></div><span class="pm__thumb-play">Video</span>' : mediaHTML(p, m, false)) + '</button>';
    }).join('');
    $$('.pm__thumb', pmThumbs).forEach(function (b, i) { b.addEventListener('click', function () { showSlide(i); }); });
    pm.hidden = false;
    html.classList.add('modal-open');
    var fab = $('#fab'); if (fab) fab.classList.add('is-hidden');
    requestAnimationFrame(function () { requestAnimationFrame(function () { pm.classList.add('is-open'); }); });
    $('.pm__close', pm).focus({ preventScroll: true });
    if (location.hash !== '#' + id && history.pushState) {
      if (push && !pmPushed) { history.pushState({ qnfModal: id }, '', '#' + id); pmPushed = true; }
      else history.replaceState(history.state, '', '#' + id);
    }
    showSlide(0);
  }

  // fromHistory = true khi đóng do khách bấm nút "Quay lại" của trình duyệt/điện thoại
  function closeModal(fromHistory) {
    if (!pm || pm.hidden) return;
    if (pmPushed && fromHistory !== true) { pmPushed = false; history.back(); return; } // popstate sẽ gọi lại closeModal(true)
    pmPushed = false;
    pm.classList.remove('is-open');
    pmPanel.style.transform = '';
    html.classList.remove('modal-open');
    var fab = $('#fab'); if (fab && !fab.dataset.nearForm) fab.classList.remove('is-hidden');
    if (history.replaceState && /^#sp-/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
    setTimeout(function () {
      if (pm.classList.contains('is-open')) return;
      pm.hidden = true; pmFrame.innerHTML = ''; pmThumbs.innerHTML = '';
    }, reduced ? 0 : 450);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    pmCurrent = null;
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (res, rej) {
      var ta = doc.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.opacity = '0'; doc.body.appendChild(ta); ta.select();
      try { doc.execCommand('copy') ? res() : rej(); } catch (e) { rej(e); }
      ta.remove();
    });
  }

  /* =========================================================
     ĐẶT QUA ZALO (trang riêng từng mẫu): soạn tin nhắn → chép → mở Zalo
     ========================================================= */
  function initOrder() {
    var f = $('[data-order]'); if (!f) return;
    var msg = $('.sp-order__msg', f), ships = $$('[data-ship]', f), date = f.elements.date;
    var DOW = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
    var now = new Date();
    function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
    date.min = iso(now);
    function compose() {
      var e = f.elements, how = (f.querySelector('[name=how]:checked') || {}).value, out = [];
      ships.forEach(function (el) { el.hidden = how !== 'ship'; });
      out.push('Chào Quỳnh Như Florist, mình muốn đặt mẫu:');
      out.push('• Mẫu: ' + f.getAttribute('data-name') + ' (' + f.getAttribute('data-code') + ')');
      var q = Math.max(1, Math.min(50, parseInt(e.qty.value, 10) || 1));
      out.push('• Số lượng: ' + q);
      if (e.date.value) {
        var d = new Date(e.date.value + 'T00:00:00');
        out.push('• Ngày nhận: ' + DOW[d.getDay()] + ', ' + ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear());
      } else out.push('• Ngày nhận: mình sẽ báo sau');
      var area = e.area.value.trim();
      out.push('• Cách nhận: ' + (how === 'ship' ? 'nhờ tiệm giao' + (area ? ' đến ' + area : '') : 'nhận tại tiệm'));
      if (how === 'ship') out.push('• Khung giờ giao: ' + ((f.querySelector('[name=slot]:checked') || {}).value || ''));
      var km = parseFloat(String(e.km.value).replace(',', '.')), feeEl = $('[data-fee]', f), feeTxt = '';
      if (km > 0) {
        var over = Math.max(0, Math.ceil(km - 5)), fee = over * 4000;
        feeTxt = fee ? fee.toLocaleString('vi-VN').replace(/,/g, '.') + 'đ' : 'miễn phí';
        feeEl.textContent = 'Phí giao tạm tính: ' + feeTxt + (fee ? ' (' + over + ' km sau 5 km đầu × 4.000đ)' : ' (trong 5 km đầu)') + '. Tiệm xác nhận khi chốt đơn.';
        if (how === 'ship') out.push('• Khoảng cách khoảng ' + km + ' km, phí giao tạm tính ' + feeTxt);
      } else feeEl.textContent = '';
      if (e.wish.value.trim()) out.push('• Lời chúc trên thiệp: "' + e.wish.value.trim() + '"');
      if (e.note.value.trim()) out.push('• Ghi chú: ' + e.note.value.trim());
      out.push('Tiệm báo giá' + (how === 'ship' ? ', phí giao' : '') + ' và xác nhận giúp mình nhé.');
      out.push(location.origin + location.pathname);
      msg.textContent = out.join('\n');
    }
    f.addEventListener('input', compose); f.addEventListener('change', compose);
    f.addEventListener('submit', function (ev) { ev.preventDefault(); });
    $('[data-order-go]', f).addEventListener('click', function () {
      compose();
      copyText(msg.textContent).then(function () { toast('Đã chép tin nhắn, dán vào Zalo để gửi'); }, function () { toast('Chưa chép được, bạn chép tay khung tin nhắn giúp nhé'); });
    });
    compose();
  }

  /* V3: dải liên kết dọc mép trái — ẩn khi tới chân trang (nền tối) */
  function initRail() {
    var rail = $('.rail'), foot = $('footer') || $('.footer');
    if (!rail || !foot || !window.IntersectionObserver) return;
    new IntersectionObserver(function (es) { rail.classList.toggle('is-off', es[0].isIntersecting); }, { rootMargin: '0px 0px -40% 0px' }).observe(foot);
  }

  /* Trang chủ: hàng thẻ "Chuyện của tiệm" — lướt ngang (cảm ứng, kéo chuột), chấm nhỏ báo vị trí */
  function initStoryRow() {
    var row = $('.tale__row'); if (!row) return;
    var box = $('.tale__dots'), cards = $$('.tale__c', row), dots = [];
    function step() { var c = cards[0]; return c ? c.getBoundingClientRect().width + 16 : row.clientWidth; }
    function pages() { return Math.max(1, Math.round((row.scrollWidth - row.clientWidth) / step()) + 1); }
    function build() {
      if (!box) return; var n = pages(); if (n === dots.length) return;
      box.innerHTML = ''; dots = [];
      if (n < 2) return;
      for (var k = 0; k < n; k++) { (function (k) {
        var d = doc.createElement('button'); d.type = 'button'; d.tabIndex = -1; d.className = 'tale__dot';
        d.addEventListener('click', function () { row.scrollTo({ left: k * step(), behavior: reduced ? 'auto' : 'smooth' }); });
        box.appendChild(d); dots.push(d);
      })(k); }
    }
    function sync() {
      build(); var at = Math.round(row.scrollLeft / step());
      dots.forEach(function (d, k) { d.classList.toggle('is-on', k === Math.min(at, dots.length - 1)); });
    }
    // kéo chuột để lướt trên máy tính
    var drag = null;
    row.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse' || e.button !== 0) return; drag = { x: e.clientX, l: row.scrollLeft, moved: false }; row.classList.add('is-drag'); });
    window.addEventListener('pointermove', function (e) { if (!drag) return; var dx = e.clientX - drag.x; if (Math.abs(dx) > 4) drag.moved = true; row.scrollLeft = drag.l - dx; });
    window.addEventListener('pointerup', function () { if (!drag) return; var moved = drag.moved; drag = null; row.classList.remove('is-drag');
      if (!row.classList.contains('is-auto')) row.scrollTo({ left: Math.round(row.scrollLeft / step()) * step(), behavior: reduced ? 'auto' : 'smooth' });
      if (moved) row.addEventListener('click', function stop(ev) { ev.preventDefault(); ev.stopPropagation(); row.removeEventListener('click', stop, true); }, true); });
    row.addEventListener('dragstart', function (e) { e.preventDefault(); });
    // tự chạy vô hạn: nhân bản thẻ, cộng dần scrollLeft, qua nửa thì lùi về nửa; dừng khi đang kéo/vuốt, chạy lại sau 1,5 giây
    if (cards.length > 1) {
      cards.forEach(function (c) { var k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true'); $$('a,button', k).forEach(function (x) { x.tabIndex = -1; }); row.appendChild(k); });
      row.classList.add('is-auto'); if (box) box.hidden = true;
      var sp = reduced ? 0.2 : 0.4, hold = 0, pos = row.scrollLeft, last = 0;
      var pause = function () { hold = Date.now() + 1500; };
      row.addEventListener('pointerdown', pause); row.addEventListener('touchstart', pause, { passive: true }); row.addEventListener('wheel', pause, { passive: true });
      row.addEventListener('focusin', pause);
      (function run(t) {
        var dt = last ? Math.min(50, t - last) : 16; last = t;
        var half = row.scrollWidth / 2;
        if (drag || Date.now() < hold) pos = row.scrollLeft;
        else { pos += sp * dt / 16; if (pos >= half) pos -= half; row.scrollLeft = pos; }
        if (row.scrollLeft >= half) { row.scrollLeft -= half; pos = row.scrollLeft; }
        requestAnimationFrame(run);
      })(0);
    }
    row.addEventListener('scroll', sync, { passive: true }); window.addEventListener('resize', sync); window.addEventListener('load', sync);
    if (window.ResizeObserver) new ResizeObserver(sync).observe(row);
    sync();
  }

  function initModal() {
    pm = $('#pm'); if (!pm) return;
    pmPanel = $('.pm__panel', pm); pmFrame = $('#pm-frame'); pmThumbs = $('#pm-thumbs');

    $$('[data-close]', pm).forEach(function (b) { b.addEventListener('click', closeModal); });
    doc.addEventListener('keydown', function (e) {
      if (pm.hidden) return;
      if (e.key === 'Escape') { closeModal(); return; }
      if (e.key === 'Tab') { // khóa focus bên trong popup
        var f = $$('a[href],button:not([disabled]),video[controls],[tabindex]:not([tabindex="-1"])', pmPanel).filter(function (el) { return el.offsetParent !== null; });
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    $('#pm-zalo').addEventListener('click', function () {
      if (!pmCurrent) return;
      copyText('Mình muốn hỏi mẫu: ' + pmCurrent.name).then(function () { toast('Đã sao chép tên mẫu'); }, function () {});
    });

    // Parallax ảnh lớn theo chuột / nghiêng máy
    if (!reduced) {
      var stage = $('.pm__stage', pm);
      function step() {
        pmParallax.x = lerp(pmParallax.x, pmParallax.tx, .1); pmParallax.y = lerp(pmParallax.y, pmParallax.ty, .1);
        var kb = $('.pm__slide.is-on .pm__kb', pm);
        if (kb) { kb.style.setProperty('--px', pmParallax.x.toFixed(2) + 'px'); kb.style.setProperty('--py', pmParallax.y.toFixed(2) + 'px'); }
        return !pm.hidden && (Math.abs(pmParallax.x - pmParallax.tx) > .05 || Math.abs(pmParallax.y - pmParallax.ty) > .05);
      }
      stage.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var r = stage.getBoundingClientRect();
        pmParallax.tx = -((e.clientX - r.left) / r.width - .5) * 24; pmParallax.ty = -((e.clientY - r.top) / r.height - .5) * 24;
        addJob(step);
      });
      stage.addEventListener('pointerleave', function () { pmParallax.tx = pmParallax.ty = 0; addJob(step); });
      inputListeners.push(function () {
        if (pm.hidden || input.source !== 'tilt') return;
        pmParallax.tx = -input.tx * 12; pmParallax.ty = -input.ty * 12; addJob(step);
      });
    }

    // Vuốt xuống để đóng (điện thoại)
    var sy = null, sx = 0, dy = 0;
    pmPanel.addEventListener('touchstart', function (e) {
      if (e.target.closest('.pm__thumbs') || window.innerWidth >= 768) { sy = null; return; }
      sy = e.touches[0].clientY; sx = e.touches[0].clientX; dy = 0;
    }, { passive: true });
    pmPanel.addEventListener('touchmove', function (e) {
      if (sy === null) return;
      dy = e.touches[0].clientY - sy;
      if (Math.abs(e.touches[0].clientX - sx) > Math.abs(dy)) return;
      if (dy > 0) { pmPanel.style.transition = 'none'; pmPanel.style.transform = 'translateY(' + dy + 'px)'; }
    }, { passive: true });
    pmPanel.addEventListener('touchend', function () {
      if (sy === null) return;
      pmPanel.style.transition = '';
      if (dy > 110) closeModal(); else pmPanel.style.transform = '';
      sy = null;
    });

    // Mở theo hash (#sp-01) để chia sẻ link
    function fromHash() {
      var m = /^#(sp-\d{2})$/.exec(location.hash);
      if (m && doc.getElementById(m[1])) { if (pm.hidden || !pmCurrent || pmCurrent.id !== m[1]) openModal(m[1]); }
      else if (!pm.hidden) closeModal(true);
    }
    window.addEventListener('hashchange', fromHash);
    window.addEventListener('popstate', fromHash);
    fromHash();
  }

  /* =========================================================
     [I] FORM GỬI YÊU CẦU
     ========================================================= */
  function initForm() {
    var form = $('#order-form'); if (!form) return;
    var f = {
      name: $('#f-name'), phone: $('#f-phone'), occasion: $('#f-occasion'), date: $('#f-date'),
      budget: $('#f-budget'), msg: $('#f-msg'), hp: $('#f-web'),
    };
    var status = $('#f-status'), submit = $('#f-submit'), startedAt = 0, tsToken = '', tsWidget = null;
    var ZALO = CFG.ZALO_URL || 'https://zalo.me/0857380325', PHONE = CFG.PHONE_DISPLAY || '0857 380 325';

    // Ngày: không cho chọn ngày đã qua
    function ymd(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
    var today = new Date(); today.setHours(0, 0, 0, 0);
    f.date.min = ymd(today);
    f.date.addEventListener('change', function () {
      var hint = $('#f-date-hint'), v = f.date.value;
      if (!v) { hint.textContent = ''; return; }
      var d = new Date(v + 'T00:00:00');
      if (d < today) { f.date.value = ''; hint.textContent = ''; return; }
      hint.textContent = (d - today) / 864e5 < 4 ? 'Mẫu theo yêu cầu cần đặt trước 4–5 ngày — mẫu có sẵn vẫn có thể nhận trong ngày.' : '';
    });

    // Đếm ký tự lời nhắn
    var cnt = $('#f-msg-count span');
    f.msg.addEventListener('input', function () { cnt.textContent = f.msg.value.length; });

    form.addEventListener('focusin', function () {
      if (!startedAt) startedAt = Date.now();
      loadTurnstile();
    });

    // Cloudflare Turnstile (chỉ tải khi có site key và khi khách bắt đầu điền form)
    var tsLoading = false;
    function loadTurnstile() {
      if (tsLoading || missing(CFG.TURNSTILE_SITE_KEY)) return;
      tsLoading = true;
      window.qnfTurnstileReady = function () {
        tsWidget = window.turnstile.render('#turnstile', {
          sitekey: CFG.TURNSTILE_SITE_KEY, language: 'vi', theme: 'light',
          callback: function (t) { tsToken = t; }, 'expired-callback': function () { tsToken = ''; },
        });
      };
      var s = doc.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=qnfTurnstileReady';
      s.async = true; s.defer = true; doc.head.appendChild(s);
    }

    function setErr(el, msg) {
      var e = $('#' + el.id + '-err');
      if (e) e.textContent = msg || '';
      if (msg) { el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', el.id + '-err'); }
      else el.removeAttribute('aria-invalid');
    }
    function normPhone(v) {
      v = v.replace(/[\s.\-()]/g, '');
      if (v.indexOf('+84') === 0) v = '0' + v.slice(3); else if (v.indexOf('84') === 0 && v.length === 11) v = '0' + v.slice(2);
      return v;
    }
    function showStatus(ok, text) {
      status.innerHTML = '';
      var box = doc.createElement('div'); box.className = 'form__msg ' + (ok ? 'form__msg--ok' : 'form__msg--err');
      var p = doc.createElement('p'); p.textContent = text; box.appendChild(p);
      if (!ok) {
        var a = doc.createElement('a'); a.className = 'btn btn--pink btn--sm'; a.href = ZALO; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Nhắn Zalo';
        box.appendChild(a);
      }
      status.appendChild(box);
    }
    var ERR_TEXT = 'Chưa gửi được, bạn nhắn Zalo ' + PHONE + ' giúp mình nhé.';

    [f.name, f.phone, f.msg].forEach(function (el) { el.addEventListener('input', function () { setErr(el, ''); }); });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true, first = null;
      var name = f.name.value.trim(), phone = normPhone(f.phone.value.trim()), msg = f.msg.value.trim();
      if (name.length < 2) { setErr(f.name, 'Vui lòng nhập họ tên.'); ok = false; first = first || f.name; }
      if (!/^0[35789]\d{8}$/.test(phone)) { setErr(f.phone, 'Số điện thoại chưa đúng — cần đủ 10 chữ số, bắt đầu bằng 0.'); ok = false; first = first || f.phone; }
      if ((msg.match(/https?:\/\//gi) || []).length >= 2) { setErr(f.msg, 'Lời nhắn có quá nhiều đường link, bạn bớt link giúp mình nhé.'); ok = false; first = first || f.msg; }
      if (!ok) { first.focus(); return; }

      // Chống spam phía trình duyệt
      if (f.hp.value) { showStatus(true, 'Cảm ơn bạn! Quỳnh Như sẽ liên hệ lại sớm.'); form.reset(); return; } // bot: giả vờ thành công
      if (!startedAt || Date.now() - startedAt < 3000) { showStatus(false, 'Bạn kiểm tra lại thông tin giúp mình rồi bấm gửi lần nữa nhé.'); startedAt = startedAt || Date.now(); return; }
      var last = +store('localStorage', 'qnf-last-submit') || 0;
      if (Date.now() - last < 60000) { showStatus(false, 'Bạn vừa gửi yêu cầu rồi, vui lòng chờ khoảng 1 phút để gửi tiếp nhé.'); return; }
      if (!missing(CFG.TURNSTILE_SITE_KEY) && !tsToken) { showStatus(false, 'Bạn vui lòng hoàn tất ô xác minh phía trên rồi gửi lại nhé.'); return; }
      if (missing(CFG.WEB3FORMS_ACCESS_KEY)) { showStatus(false, ERR_TEXT); return; }

      submit.disabled = true;
      var payload = {
        access_key: CFG.WEB3FORMS_ACCESS_KEY,
        subject: 'Yêu cầu đặt hoa mới – Quỳnh Như Florist',
        from_name: 'Website Quỳnh Như Florist',
        'Họ tên': name, 'Số điện thoại / Zalo': phone, 'Dịp': f.occasion.value,
        'Ngày cần hoa': f.date.value || '(chưa chọn)', 'Ngân sách dự kiến': f.budget.value.trim() || '(không ghi)',
        'Lời nhắn': msg || '(không có)', botcheck: '',
      };
      if (tsToken) payload['cf-turnstile-response'] = tsToken;
      fetch('https://api.web3forms.com/submit', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload),
      }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.success === false) throw new Error(j.message || r.status); }); })
        .then(function () {
          store('localStorage', 'qnf-last-submit', String(Date.now()));
          form.reset(); cnt.textContent = '0'; $('#f-date-hint').textContent = ''; startedAt = 0;
          showStatus(true, 'Cảm ơn bạn! Quỳnh Như sẽ liên hệ lại sớm.');
          var r = submit.getBoundingClientRect(); petalBurst(r.left + r.width / 2, r.top + r.height / 2, 46);
        })
        .catch(function () { showStatus(false, ERR_TEXT); })
        .then(function () {
          submit.disabled = false; tsToken = '';
          if (tsWidget !== null && window.turnstile) window.turnstile.reset(tsWidget);
        });
    });
  }

  /* Nút nổi: ẩn khi gần nút "Gửi" để không che */
  function initFab() {
    var fab = $('#fab'), foot = $('.form__foot');
    if (!fab || !foot || !('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (es) {
      var near = es[0].isIntersecting;
      if (near) fab.dataset.nearForm = '1'; else delete fab.dataset.nearForm;
      fab.classList.toggle('is-hidden', near || (pm && !pm.hidden));
    }, { rootMargin: '0px 0px -40px 0px' }).observe(foot);
  }

  /* Nút đổi ngôn ngữ (máy tính): đóng khi bấm ra ngoài hoặc Esc */
  function initLang() {
    var d = $('.lang');
    if (!d) return;
    doc.addEventListener('click', function (e) { if (d.open && !d.contains(e.target)) d.open = false; });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && d.open) { d.open = false; $('summary', d).focus(); } });
  }
  /* =========================================================
     TRƯNG BÀY HÔM NAY (trang chủ) — thước giá + sân khấu bục xoay + hàng mẫu; dải mốc giá dưới đầu trang
     ========================================================= */


  function initShow() {
    var sec = $('#tn-show'); if (!sec || !$('.show__rule', sec)) return;
    var pool = [], stops = (sec.getAttribute('data-stops') || '').split(',').map(Number), V = sec.getAttribute('data-v') || '';
    try { pool = JSON.parse(sec.getAttribute('data-pool') || '[]'); } catch (e) {}
    var grid = $('.show__grid', sec), stage = $('.show__stage', sec), cut = $('.show__cut', sec), real = $('.show__real', sec), zoom = $('.show__zoom', sec);
    var kk = $('.show__k', sec), nm = $('.show__n', sec), pr = $('.show__price', sec), note = $('.show__note', sec), z = $('.show__z', sec), main = $('.show__main', sec);
    var cnt = $('.show__cnt', sec), scale = $('.show__scale', sec), inp = $('.show__in', sec), all = $('.show__all', sec), nw = $('.show__new', sec), marks = $$('.show__marks button', sec);
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, stop = -1;
    var money = function (t) { var n = stops.length; return t == null ? 'Mẫu mới' : t === 0 ? 'Tầm dưới ' + stops[1] + 'k' : t === n - 1 ? 'Tầm từ ' + stops[n - 1] + 'k' : 'Tầm ' + stops[t] + 'k – ' + stops[t + 1] + 'k'; };
    var byId = {}; pool.forEach(function (g) { byId[g[0]] = g; });
    var src = function (g, w) { return g[4] ? '/assets/img/gia-cut/' + g[0] + '-' + w + '.webp?v=' + V : '/assets/img/gia/' + g[0] + '-' + w + '.webp?v=' + V; };
    var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    function inTier(p, i) { return p != null && p === i; }
    function daily() { // 4 bó đổi theo ngày – cùng công thức lúc build
      var day = Math.floor((Date.now() + 7 * 3600e3) / 864e5), pins = pool.filter(function (g) { return g[6]; }), rest = pool.filter(function (g) { return !g[6]; });
      var cutL = rest.filter(function (g) { return g[4]; }), order = cutL.concat(rest.filter(function (g) { return !g[4]; })), n = cutL.length || rest.length, M = 4 - pins.length, out = pins.slice();
      for (var i = 0; i < M; i++) out.push(order[(day * M + i) % n]);
      return out;
    }
    function tiles() { return $$('.show__tile', sec); }
    function pick(id, anim) {
      var g = byId[id]; if (!g) return;
      tiles().forEach(function (t) { var on = t.getAttribute('data-id') === id; t.classList.toggle('is-on', on); t.setAttribute('aria-selected', on ? 'true' : 'false'); });
      function swap() {
        stage.classList.toggle('is-photo', !g[4]); stage.setAttribute('data-id', g[0]); stage.setAttribute('data-spin', 0); stage.setAttribute('data-vid', g[5] ? 1 : 0);
        cut.src = src(g, 800); cut.setAttribute('data-big', cut.src); cut.alt = 'Bó hoa sáp ' + g[1];
        // bó chưa có ảnh chụp thật: hai ô bên cạnh là mặt trước / mặt sau lấy từ video xoay
        if (g[7]) real.src = zoom.src = '/assets/img/gia/' + g[0] + '-800.webp?v=' + V;
        else { real.src = '/assets/video/xoay/' + g[0] + '-a.webp?v=' + V; zoom.src = '/assets/video/xoay/' + g[0] + '-b.webp?v=' + V; }
        var fc1 = real.parentNode.querySelector('figcaption');
        if (fc1) fc1.textContent = g[7] ? 'Ảnh thật' : 'Mặt trước'; 
        nm.textContent = g[1]; pr.textContent = 'Hỏi giá qua Zalo'; pr.classList.add('is-ask'); if (kk) kk.textContent = 'Hoa sáp · ' + money(g[2]).toLowerCase(); note.textContent = g[3]; note.hidden = !g[3];
        z.setAttribute('data-zmsg', 'Mình muốn hỏi giá mẫu “' + g[1] + '” trên web Quỳnh Như Florist. Mình tặng…, cần ngày…');
        if (stage.qnfSpin) stage.qnfSpin();
        main.classList.remove('is-swap');
      }
      if (!anim || reduce) return swap();
      main.classList.add('is-swap'); setTimeout(swap, 240);
    }
    function render(list) {
      grid.classList.add('is-out');
      setTimeout(function () {
        grid.innerHTML = list.map(function (g, i) {
          return '<li><button type="button" class="show__tile' + (i ? '' : ' is-on') + '" role="tab" aria-selected="' + (i ? 'false' : 'true') + '" data-id="' + g[0] + '"><span class="show__ti' + (g[4] ? '' : ' is-photo') + '"><img src="' + src(g, 400) + '" width="400" height="500" alt="" decoding="async"></span>' + '<span class="show__tn">' + esc(g[1]) + '</span><b class="show__tp is-ask">' + money(g[2]) + '</b></button></li>';
        }).join('');
        grid.classList.remove('is-out');
      }, reduce ? 0 : 200);
      if (list[0]) pick(list[0][0], true);
    }
    function setStop(i, fromInput) {
      stop = i;
      all.classList.toggle('is-on', i === -1); if (nw) nw.classList.toggle('is-on', i === -2);
      marks.forEach(function (m, k) { m.classList.toggle('is-on', k === i); m.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
      scale.classList.toggle('is-set', i >= 0);
      scale.style.setProperty('--p', i < 0 ? 0 : i / (stops.length - 1));
      if (!fromInput) inp.value = Math.max(0, i);
      var list;
      if (i === -2) { list = pool.filter(function (g) { return g[2] == null; }); cnt.textContent = list.length + ' mẫu mới · hỏi giá qua Zalo'; inp.setAttribute('aria-valuetext', 'Mẫu mới'); }
      else if (i < 0) { list = daily(); cnt.textContent = '4 bó hôm nay · đổi mỗi ngày'; inp.setAttribute('aria-valuetext', 'Tất cả tầm giá'); }
      else {
        list = pool.filter(function (g) { return inTier(g[2], i); }).sort(function (a, b) { return b[4] - a[4]; });
        var lab = i === stops.length - 1 ? 'từ ' + stops[i] + 'k trở lên' : i === 0 ? 'dưới ' + stops[1] + 'k' : stops[i] + 'k – dưới ' + stops[i + 1] + 'k';
        cnt.textContent = list.length + ' bó trong tầm ' + lab; inp.setAttribute('aria-valuetext', lab);
      }
      render(list);
    }
    // ngày mới: trang cũ trong bộ nhớ đệm vẫn hiện đúng 4 bó của hôm nay
    var d0 = daily(), t0 = tiles();
    if (t0.length && d0[0] && t0[0].getAttribute('data-id') !== d0[0][0]) setStop(-1);
    all.addEventListener('click', function () { setStop(-1); });
    if (nw) nw.addEventListener('click', function () { setStop(-2); });
    marks.forEach(function (m, k) { m.addEventListener('click', function () { setStop(k); }); });
    inp.addEventListener('input', function () { var v = +inp.value; if (v !== stop) setStop(v, true); });
    grid.addEventListener('click', function (e) { var t = e.target.closest('.show__tile'); if (t && !t.classList.contains('is-on')) pick(t.getAttribute('data-id'), true); });
    sec.addEventListener('keydown', function (e) {
      var ts = tiles(), i = ts.indexOf(document.activeElement); if (i < 0) return;
      var j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : -1; if (j < 0 || j >= ts.length) return;
      e.preventDefault(); ts[j].focus(); pick(ts[j].getAttribute('data-id'), true);
    });
    z.addEventListener('click', function () {
      var text = z.getAttribute('data-zmsg') || '';
      try { if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text); } catch (er) {}
      toast('Đã chép tin nhắn về mẫu này – dán vào Zalo rồi gửi');
    });
    sec.qnfStop = setStop;
  }

  // dải mốc giá dưới đầu trang: cuộn xuống "Trưng bày" và đặt đúng tầm giá
  function initPrice() {
    var strip = $('.pstrip'), sec = $('#tn-show'); if (!strip || !sec) return;
    strip.addEventListener('click', function (e) {
      var a = e.target.closest('a[data-stop]'); if (!a) return;
      e.preventDefault();
      if (sec.qnfStop) sec.qnfStop(+a.getAttribute('data-stop'));
      var top = sec.getBoundingClientRect().top + window.pageYOffset - 70;
      window.scrollTo({ top: top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
  }

  /* Bục xoay + kính lúp cho khối Trưng bày hôm nay.
     Bó chỉ có một ảnh: bục quay tròn, bó hoa nghiêng qua lại theo bục (không lật ra mặt sau).
     Bó có bộ khung dựng từ video (data-spin = số khung, ảnh assets/img/spin/<id>/00…NN.webp): kéo hoặc tự quay thì đổi khung,
     chạy tới rồi lui (video quay một cung trước mặt bó, chưa đủ một vòng). */
  function initSpin() {
    var st = $('.show__stage'); if (!st) return;
    var cut = $('.show__cut', st), lens = $('.show__lens', st), hint = $('.show__hint', st);
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var a = 0, v = reduce ? 0 : 0.18, drag = null, zoom = false, last = 0, tl = 0;
    var sec = st.closest('[data-v]'), V = sec ? sec.getAttribute('data-v') : '', frames = [], nf = 0, fi = -1;
    var vid = $('.show__vid', st), seen = false;
    // xoay chậm hơn video gốc (0,55 lần)
    if (vid) vid.addEventListener('loadedmetadata', function () { vid.playbackRate = 0.55; });
    // bó có video xoay nền trắng (assets/video/xoay/<id>.mp4): phát video thay cho ảnh tĩnh trên bục
    function setVid() {
      var on = st.getAttribute('data-vid') === '1', id = st.getAttribute('data-id');
      st.classList.toggle('is-vid', on);
      if (!vid) return;
      if (!on) { vid.pause(); return; }
      var s = '/assets/video/xoay/' + id + '.mp4?v=' + V;
      if (vid.getAttribute('data-cur') !== s) { vid.setAttribute('data-cur', s); vid.poster = '/assets/video/xoay/' + id + '.webp?v=' + V; if (seen) vid.src = s; else vid.removeAttribute('src'); }
      if (seen) { if (!vid.getAttribute('src')) vid.src = s; vid.defaultPlaybackRate = vid.playbackRate = 0.55; var p = vid.play(); if (p && p.catch) p.catch(function () {}); }
    }
    if (vid && 'IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { seen = e.isIntersecting; if (seen) setVid(); else vid.pause(); }); }, { rootMargin: '120px 0px' }).observe(st);
    else seen = true;
    function loadSpin() {
      nf = 0; frames = []; fi = -1; setVid();
      var id = st.getAttribute('data-id');
      st.classList.toggle('is-spin', nf > 1);
      if (nf > 1) for (var i = 0; i < nf; i++) { var im = new Image(); im.decoding = 'async'; im.src = '/assets/img/spin/' + id + '/' + ('0' + i).slice(-2) + '.webp?v=' + V; frames.push(im); }
      paint();
    }
    st.qnfSpin = loadSpin;
    function paint() {
      st.style.setProperty('--a', (a % 360) + 'deg');
      if (nf > 1) {
        var per = 2 * nf - 2, k = Math.floor(a / 5) % per; if (k < 0) k += per; if (k >= nf) k = per - k;
        if (k !== fi && frames[k] && frames[k].complete && frames[k].naturalWidth) { fi = k; cut.src = frames[k].src; cut.setAttribute('data-big', cut.src); }
        cut.style.transform = 'none';
        cut.style.filter = 'drop-shadow(0 26px 22px rgba(40,25,20,.28)) drop-shadow(0 4px 6px rgba(40,25,20,.18))';
        return;
      }
      var goal = zoom ? 0 : Math.sin(a * Math.PI / 180) * 7;
      tl += (goal - tl) * 0.08; if (Math.abs(goal - tl) < 0.01) tl = goal;
      cut.style.transform = 'perspective(1800px) rotateY(' + tl.toFixed(2) + 'deg)';
      cut.style.filter = 'drop-shadow(' + (-tl * 0.8).toFixed(1) + 'px 26px 22px rgba(40,25,20,.26)) drop-shadow(0 4px 6px rgba(40,25,20,.16))';
    }
    function tick(t) {
      var dt = last ? Math.min(50, t - last) : 16; last = t;
      if (!drag && !zoom) a += v * dt / 16;
      paint(); requestAnimationFrame(tick);
    }
    if (!reduce) requestAnimationFrame(tick); else paint();
    loadSpin();
    // kính lúp
    function lensAt(x, y) {
      var r = cut.getBoundingClientRect(), s = st.getBoundingClientRect();
      if (x < r.left || x > r.right || y < r.top || y > r.bottom) { lens.classList.remove('is-on'); return false; }
      var k = 2.6, L = lens.offsetWidth / 2;
      lens.style.left = (x - s.left - L) + 'px'; lens.style.top = (y - s.top - L) + 'px';
      lens.style.backgroundImage = 'url("' + (cut.getAttribute('data-big') || cut.src) + '")';
      lens.style.backgroundSize = (r.width * k) + 'px ' + (r.height * k) + 'px';
      lens.style.backgroundPosition = (-(x - r.left) * k + L) + 'px ' + (-(y - r.top) * k + L) + 'px';
      lens.classList.add('is-on'); return true;
    }
    function zoomOn(x, y) { if (st.classList.contains('is-vid')) return; zoom = true; st.classList.add('is-zoom'); paint(); lensAt(x, y); if (hint) hint.classList.add('is-gone'); }
    function zoomOff() { zoom = false; st.classList.remove('is-zoom'); lens.classList.remove('is-on'); }
    // chuột: rê vào bó hoa là phóng to; giữ chuột kéo ngang là xoay
    st.addEventListener('pointerdown', function (e) {
      if (e.target.closest('a,button')) return;
      drag = { x: e.clientX, a: a, moved: false, touch: e.pointerType !== 'mouse', id: e.pointerId, timer: 0 };
      if (drag.touch) drag.timer = setTimeout(function () { if (drag && !drag.moved) { drag.hold = true; zoomOn(drag.lx || e.clientX, drag.ly || e.clientY); } }, 260);
      drag.lx = e.clientX; drag.ly = e.clientY;
      try { st.setPointerCapture(e.pointerId); } catch (er) {}
    });
    st.addEventListener('pointermove', function (e) {
      if (drag) {
        drag.lx = e.clientX; drag.ly = e.clientY;
        if (drag.hold) { lensAt(e.clientX, e.clientY); return; }
        var dx = e.clientX - drag.x;
        if (Math.abs(dx) > 6) { drag.moved = true; clearTimeout(drag.timer); if (zoom) zoomOff(); if (hint) hint.classList.add('is-gone'); }
        if (drag.moved) { a = drag.a + dx * 0.4; if (reduce) { tl = Math.sin(a * Math.PI / 180) * 7; paint(); } }
        return;
      }
      if (e.pointerType === 'mouse') { if (!lensAt(e.clientX, e.clientY)) { if (zoom) zoomOff(); } else if (!zoom) zoomOn(e.clientX, e.clientY); }
    });
    function up() { if (!drag) return; clearTimeout(drag.timer); if (drag.hold || drag.touch) zoomOff(); drag = null; }
    st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
    st.addEventListener('pointerleave', function (e) { if (!drag && e.pointerType === 'mouse') zoomOff(); });
    // đổi mẫu: cập nhật ảnh lớn cho kính lúp
    new MutationObserver(function () { if (!cut.getAttribute('data-big')) cut.setAttribute('data-big', cut.src); }).observe(cut, { attributes: true, attributeFilter: ['src'] });
  }


  /* ---------- Triết lý: video 3 đoạn, ý đang chiếu sáng lên theo thời gian ---------- */
  function initPhilo() {
    var box = $('.tp__wrap'); if (!box) return;
    var v = $('video', box), btn = $('.tp__vbtn', box), sts = $$('.tp__st', box), on = 0, user = false, seen = false;
    function load() { if (!v.getAttribute('src')) { v.src = v.getAttribute('data-src'); } }
    function play() { load(); var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { seen = e.isIntersecting; if (seen && !user) play(); else if (!seen) v.pause(); }); }, { rootMargin: '120px 0px' }).observe(box);
    else play();
    function tick() {
      var d = v.duration || 18.4, t = v.currentTime || 0, seg = d / sts.length, i = Math.min(sts.length - 1, Math.floor(t / seg));
      if (i !== on) { sts[on].classList.remove('is-on'); sts[i].classList.add('is-on'); on = i; }
      sts[on].style.setProperty('--p', ((t - on * seg) / seg).toFixed(3));
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    sts.forEach(function (li, i) { $('.tp__sb', li).addEventListener('click', function () { load(); var go = function () { v.currentTime = i * ((v.duration || 18.4) / sts.length) + 0.05; }; if (v.readyState) go(); else v.addEventListener('loadedmetadata', go, { once: true }); if (!user) play(); }); });
    if (btn) btn.addEventListener('click', function () { if (v.paused) { user = false; play(); btn.setAttribute('aria-pressed', 'false'); btn.setAttribute('aria-label', 'Tạm dừng video'); } else { user = true; v.pause(); btn.setAttribute('aria-pressed', 'true'); btn.setAttribute('aria-label', 'Phát video'); } });
    v.addEventListener('play', function () { box.classList.remove('is-paused'); }); v.addEventListener('pause', function () { box.classList.add('is-paused'); });
  }

  /* ---------- Khởi động ---------- */
  initIntro();
  initPhilo();
  initNav();
  initLang();
  initQuote();
  initShow(); initSpin();
  initPrice();
  initSearch();
  initWish();
  initReveal();
  initProducts();
  initStorySlider();
  initHeroSlider();
  initHx();
  initTn();
  initModal();
  initOrder();
  initStoryRow(); initRail();
  initMotion();
  initForm();
  initFab();
  initZaloCard();
})();
