// Tạo các trang HTML, sitemap.xml, robots.txt, 404.html, _redirects từ:
//   tools/partials/* · tools/pages/* · tools/content/* · tools/i18n/vi.json
//   assets/css/critical.css · assets/js/config.js · assets/js/products.js
// Chạy: node tools/build.mjs
//
// Luật của web (build tự kiểm):
// - Chữ giữ chỗ "[CHƯA CÓ – …]" KHÔNG BAO GIỜ hiện cho khách: khối / câu hỏi / mục chính sách
//   nào còn chữ này thì bị ẩn cả khối và bỏ khỏi schema. Cuối mỗi lần build in danh sách khối đang ẩn.
// - Không dựng giao diện rỗng: cột menu, nút lọc chưa có dữ liệu thì không xuất.
// - HTML xuất ra không được chứa "[CHƯA CÓ", "Đang cập nhật", "hoa tươi" hay từ cấm → build báo lỗi.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const write = (p, s) => { fs.writeFileSync(path.join(ROOT, p), s); console.log('✓', p); };

const sandbox = { window: {} };
vm.runInNewContext(read('assets/js/config.js'), sandbox);
vm.runInNewContext(read('assets/js/products.js'), sandbox);
const C = sandbox.window.QNF_CONFIG;
const PRODUCTS = sandbox.window.QNF_PRODUCTS;
const OCC = sandbox.window.QNF_OCCASIONS || {};
const missing = (v) => !v || String(v).startsWith('[CHƯA CÓ');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fold = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
const slug = (s) => fold(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/* ---- Chữ dùng chung (tiếng Việt). Thêm thứ tiếng: tools/i18n/<lang>.json cùng khóa ---- */
// vi: bản chính. en: bản dịch, đang noindex (chưa có tên miền thật, chưa có người soát).
const LANGS = ['vi', 'en'];
const NOINDEX_LANGS = ['en'];
const I18N = Object.fromEntries(LANGS.map((l) => [l, JSON.parse(read(`tools/i18n/${l}.json`))]));
const T = I18N.vi;
const tTokensOf = (TT) => Object.fromEntries(Object.entries(TT).filter(([k]) => !k.startsWith('_')).map(([k, v]) => ['T_' + k, v]));

/* ---- Khối bị ẩn vì thiếu thông tin ---- */
const HIDDEN = [];
const hasPlaceholder = (...xs) => xs.some((x) => /\[CHƯA CÓ/.test(String(x)));
function shown(label, ...texts) {
  if (hasPlaceholder(...texts)) { HIDDEN.push(label); return false; }
  return true;
}

// Ảnh bó hoa xanh ở hero (dùng chung cho thẻ preload và thẻ img); sizes khớp bề rộng hiển thị thật
const HERO_SRCSET = ['480', '620', '820', '1030'].map((w) => `/assets/img/hero/bo-hoa-xanh-tach-nen-${w}.webp ${w}w`).join(', ');
const HERO_SIZES = '(min-width:1024px) 660px, (min-width:768px) 440px, 92vw';
const SITE = C.SITE_URL.replace(/\/+$/, '');
const CANONICAL = SITE + '/';
const MAPS_URL = missing(C.MAPS_URL)
  ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(`${C.ADDRESS_STREET}, ${C.ADDRESS_WARD}, ${C.ADDRESS_CITY}`)
  : C.MAPS_URL;

if (PRODUCTS.length !== 20) console.warn('⚠ Số sản phẩm hiện là', PRODUCTS.length, '(yêu cầu 20)');

// Google Search Console + Cloudflare Web Analytics (config.js). Chấp nhận dán cả thẻ hoặc chỉ mã; mã sai dạng thì bỏ qua.
const GSC_CODE = missing(C.GSC_VERIFICATION) ? '' : ((String(C.GSC_VERIFICATION).match(/content=["']([^"']+)["']/) || [, String(C.GSC_VERIFICATION)])[1].trim());
const CF_TOKEN = missing(C.CF_ANALYTICS_TOKEN) ? '' : ((String(C.CF_ANALYTICS_TOKEN).match(/"token"\s*:\s*"([^"]+)"/) || [, String(C.CF_ANALYTICS_TOKEN)])[1].trim());
const GSC_OK = /^[A-Za-z0-9_-]{20,80}$/.test(GSC_CODE);
const ANALYTICS_ON = /^[a-f0-9]{32}$/.test(CF_TOKEN);
if (GSC_CODE && !GSC_OK) console.warn('⚠ Mã Search Console sai dạng, bỏ qua:', GSC_CODE);
if (CF_TOKEN && !ANALYTICS_ON) console.warn('⚠ Token Cloudflare Web Analytics sai dạng, bỏ qua:', CF_TOKEN);
if (!GSC_OK) HIDDEN.push('Thẻ xác minh Google Search Console (chờ mã)');
if (!ANALYTICS_ON) HIDDEN.push('Cloudflare Web Analytics (chờ token)');
const ANALYTICS_TAGS = (GSC_OK ? `<meta name="google-site-verification" content="${GSC_CODE}">\n` : '')
  + (ANALYTICS_ON ? `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"${CF_TOKEN}"}'></script>\n` : '');

// Form đặt hoa đang bật hay tạm ẩn (config.js → ORDER_FORM_ENABLED)
const FORM_ON = C.ORDER_FORM_ENABLED === true;

/* ---- Mẫu thật (có ảnh) và mẫu tham khảo ---- */
const isReal = (p) => !!(p.images && p.images.length);
const REAL = PRODUCTS.filter(isReal);
const HAS_REAL_PRODUCTS = REAL.length > 0;
// Tim yêu thích chỉ bật khi có mẫu thật
const WISH_ON = HAS_REAL_PRODUCTS;
// Trang Feedback mở ở đợt 2 (khi có ít nhất 3 ảnh tin nhắn khách đạt yêu cầu)
const FEEDBACK_ON = false;

/* ---- Giờ làm việc ---- */
const HOURS_ON = !missing(C.HOURS);
const HOURS_M = HOURS_ON && String(C.HOURS).match(/(\d{1,2}:\d{2})\s*[–-]\s*(\d{1,2}:\d{2})/);

/* ---- Lời chúc hôm nay (khối tĩnh trên chân trang ở trang chủ) ---- */
// Kho lời chúc: assets/data/loi-chuc.json. Mỗi ngày (giờ Việt Nam) 1 câu.
// Lúc build ghi sẵn câu của ngày build; trình duyệt tự đổi sang câu của hôm nay (main.js → initQuote).
const LOI_CHUC = JSON.parse(read('assets/data/loi-chuc.json'));
const dayIndex = (ms) => Math.floor((ms + 7 * 3600e3) / 864e5) % LOI_CHUC.length;
const TODAY_QUOTE = LOI_CHUC[dayIndex(Date.now())];
// Thẻ "Lời chúc hôm nay" trên ảnh đầu trang chủ: ngày (giờ Việt Nam) + câu chúc + một mẫu hoa thật của ngày.
// Lúc build ghi sẵn theo ngày build; trình duyệt tự đổi sang hôm nay (main.js → initQuote).
const VN_DOW = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

/* ---- Trợ giúp: 30 câu hỏi (tools/content/tro-giup.mjs) ---- */
const FAQ_GROUPS = (await import('./content/tro-giup.mjs')).default({ C, FORM_ON })
  .map((g) => ({ ...g, items: g.items.filter(([q, a]) => shown(`Trợ giúp › ${g.title} › ${q}`, q, a)) }))
  .filter((g) => g.items.length);
const FAQ = FAQ_GROUPS.flatMap((g) => g.items);
const FAQ_ITEMS = FAQ_GROUPS.map((g) => `    <div class="faq__group" id="hd-${g.id}">
      <h3 class="faq__gh">${esc(g.title)}</h3>
      <div class="faq__list">
${g.items.map(([q, a]) => `        <details class="qa reveal"><summary><h4>${esc(q)}</h4><span class="qa__ic" aria-hidden="true"></span></summary><div class="qa__a"><p>${esc(a)}</p></div></details>`).join('\n')}
      </div>
    </div>`).join('\n');

/* ---- Chính sách (tools/content/chinh-sach.mjs) ---- */
const POLICY = (await import('./content/chinh-sach.mjs')).default({ C, FORM_ON, WISH_ON, ANALYTICS_ON })
  .filter((s) => shown(`Chính sách › ${s.title}`, ...s.paras));
const POLICY_ON = POLICY.length > 0;
const POLICY_TOC = POLICY.length > 1
  ? `    <ul class="policy__toc">${POLICY.map((s) => `<li><a href="#${s.id}">${esc(s.title)}</a></li>`).join('')}</ul>`
  : '';
const POLICY_SECTIONS = POLICY.map((s) => `    <section class="policy__sec reveal" id="${s.id}" aria-labelledby="${s.id}-h">
      <h2 class="policy__h" id="${s.id}-h">${esc(s.title)}</h2>
${s.paras.map((t) => `      <p>${esc(t)}</p>`).join('\n')}
    </section>`).join('\n');

/* ---- Bộ lọc sản phẩm: chỉ xuất nút có dữ liệu ---- */
const occUsed = Object.keys(OCC).filter((k) => PRODUCTS.some((p) => (p.occasions || []).includes(k)));
const colorsReal = [...new Set(REAL.flatMap((p) => p.colors || []))];
const tagLabel = { hot: T.tag_hot, 'ban-chay': T.tag_ban_chay };
const tagsReal = Object.keys(tagLabel).filter((k) => REAL.some((p) => (p.tags || []).includes(k)));
const LOAI = [['hoa-theo-dip', 'occasion', 'Hoa theo dịp'], ['tru-hoa-de-ban', 'table', 'Trụ hoa để bàn decor']]
  .filter(([, cat]) => PRODUCTS.some((p) => p.category === cat));
const TYPES_USED = PRODUCTS.map((p) => p.category);
const cap = (c) => c.charAt(0).toUpperCase() + c.slice(1);
function chipGroup(key, title, allLabel, items) {
  return `      <div class="chips" role="group" aria-label="${esc(title)}">
        <span class="chips__h" aria-hidden="true">${esc(title)}</span>
        <button type="button" class="chip" data-k="${key}" data-v="" aria-pressed="true">${esc(allLabel)}</button>
${items.map(([v, label]) => `        <button type="button" class="chip" data-k="${key}" data-v="${v}" aria-pressed="false">${esc(label)}</button>`).join('\n')}
      </div>`;
}
// Kiểu sản phẩm (suy từ tên mẫu và từ khóa): bó hoa, túi hoa, kèm gấu bông
const KIEU_LABEL = { 'bo-hoa': 'Bó hoa', 'tui-hoa': 'Túi hoa', 'kem-gau': 'Kèm gấu bông' };
const kieuOf = (p) => [
  ...(/^Bó\s/.test(p.name) ? ['bo-hoa'] : []), ...(/^Túi\s/.test(p.name) ? ['tui-hoa'] : []),
  ...((p.keywords || []).some((k) => /gấu bông|thú bông|thỏ bông/.test(k)) ? ['kem-gau'] : []),
];
const kieuUsed = Object.keys(KIEU_LABEL).filter((k) => REAL.some((p) => kieuOf(p).includes(k)));
const FILTERS = `    <div class="filters" id="filters">
${[
  kieuUsed.length ? chipGroup('kieu', 'Kiểu', 'Tất cả', kieuUsed.map((k) => [k, KIEU_LABEL[k]])) : '',
  LOAI.length > 1 ? chipGroup('loai', 'Loại', 'Tất cả', LOAI.map(([v, , l]) => [v, l])) : '',
  occUsed.length ? chipGroup('dip', 'Dịp', 'Mọi dịp', occUsed.map((k) => [k, OCC[k]])) : '',
  colorsReal.length ? chipGroup('mau', 'Màu', 'Mọi màu', colorsReal.map((c) => [slug(c), cap(c)])) : '',
  tagsReal.length ? chipGroup('nb', 'Nổi bật', 'Tất cả', tagsReal.map((k) => [k, tagLabel[k]])) : '',
].filter(Boolean).join('\n')}
    </div>`;

/* ---- Phần dùng chung theo ngôn ngữ: thanh tiện ích, menu, chân trang… ---- */
function chromeFor(L) {
const T = I18N[L];
const U = (key) => urlOf(L, key);
/* ---- Liên kết tiện ích (thanh trên cùng, cuối menu điện thoại, chân trang) ---- */
const UTIL_LINKS = [
  [U('lien-he') + '#ban-do', T.ubar_map],
  [U('tro-giup'), T.ubar_help],
  [U('lien-he'), T.ubar_contact],
  ...(POLICY_ON ? [[U('chinh-sach'), T.ubar_policy]] : []),
];
const utilLis = UTIL_LINKS.map(([h, t]) => `<li><a href="${h}">${esc(t)}</a></li>`).join('');
const UBAR = `<div class="ubar" role="region" aria-label="${esc(T.ubar_label)}">
  <div class="ubar__in">
    <p class="ubar__info">${HOURS_ON ? `<svg aria-hidden="true"><use href="#i-clock"/></svg><span>${esc(T.ubar_hours)} <b>${esc(C.HOURS)}</b></span><span class="ubar__note"><i aria-hidden="true">·</i>${esc(T.ubar_note)}</span>` : `<span>${esc(T.ubar_note)}</span>`}</p>
    <ul class="ubar__links">${utilLis}</ul>
  </div>
</div>`;
const NAV_UTIL = `      <ul class="nav__util">${utilLis}</ul>`;
// Bản V3: 4 liên kết phụ chạy dọc mép trái màn hình (máy tính)
// V3.1: bỏ dải dọc mép trái; 4 liên kết nằm ngay trên thanh menu (trang chủ) và thanh đen trên cùng (các trang khác)
const RAIL = `<ul class="nav__quick" aria-label="${esc(T.ubar_label)}">${utilLis}</ul>`;

/* ---- Menu chính + menu thả xuống ---- */
function navItems(cur) {
  const items = [
    ['home', U('home'), T.nav_home, ''],
    ['gioi-thieu', U('gioi-thieu'), T.nav_about, 'gioi-thieu'],
    ...(FEEDBACK_ON ? [['feedback', U('feedback'), T.nav_feedback, '']] : []),
    // Bản dịch chưa có trang Sản phẩm: link về bản tiếng Việt, không mở menu thả xuống
    ['san-pham', U('san-pham'), T.nav_products, L === 'vi' ? 'san-pham' : ''],
  ];
  return items.map(([k, h, t, mega]) => `        <li${mega ? ` data-mega="${mega}"` : ''}><a href="${h}"${k === cur ? ' class="is-active" aria-current="page"' : ''}>${esc(t)}</a></li>`).join('\n');
}
// Điện thoại: hàng liên kết hiện sẵn thay cho nút menu (khách không cần mở menu)
function qLinks(cur) {
  const items = [['home', U('home'), T.nav_home], ['gioi-thieu', U('gioi-thieu'), T.nav_about], ['san-pham', U('san-pham'), T.nav_products], ['lien-he', U('lien-he'), T.ubar_contact]];
  return `<nav class="qlinks" aria-label="${esc(T.nav_label)}"><ul>${items.map(([k, h, t]) => `<li><a href="${h}"${k === cur ? ' class="is-active" aria-current="page"' : ''}>${esc(t)}</a></li>`).join('')}</ul></nav>`;
}
const megaCol = (h, links, wide) => `            <div class="mega__col${wide ? ' mega__col--2' : ''}"><p class="mega__h">${esc(h)}</p>
              <ul>
${links.map(([href, t]) => `                <li><a href="${href}">${esc(t)}</a></li>`).join('\n')}
              </ul>
            </div>`;
const MEGA_PANELS = `          <details class="mega__panel" data-panel="gioi-thieu"><summary>${esc(T.nav_about)}</summary>
            <div class="mega__cols">
${megaCol(T.mega_about_h, [[U('gioi-thieu'), T.mega_about_1], [U('gioi-thieu') + '#triet-ly', T.mega_about_2]])}
            </div>
          </details>
          <details class="mega__panel" data-panel="san-pham"><summary>${esc(T.nav_products)}</summary>
            <div class="mega__cols">
${[
  megaCol(T.mega_type_h, [['/san-pham/', T.mega_type_all], ...(TYPES_USED.includes('occasion') ? [['/san-pham/?loai=hoa-theo-dip', T.mega_type_occasion]] : []), ...(TYPES_USED.includes('table') ? [['/san-pham/?loai=tru-hoa-de-ban', T.mega_type_table]] : [])]),
  occUsed.length ? megaCol(T.mega_occ_h, occUsed.map((k) => [`/san-pham/?dip=${k}`, OCC[k]]), occUsed.length > 4) : '',
  colorsReal.length ? megaCol(T.mega_color_h, colorsReal.map((c) => [`/san-pham/?mau=${slug(c)}`, cap(c)])) : '',
  tagsReal.length ? megaCol(T.mega_tag_h, tagsReal.map((k) => [`/san-pham/?nb=${k}`, tagLabel[k]])) : '',
].filter(Boolean).join('\n')}
            </div>
          </details>`;

/* ---- Tim yêu thích (chỉ khi có mẫu thật) ---- */
const WISH_BTN = WISH_ON
  ? `      <button type="button" class="nav__wish" aria-haspopup="dialog" aria-controls="wish" aria-label="${esc(T.wish_btn)}"><svg aria-hidden="true"><use href="#i-heart"/></svg><span class="nav__wish-n" aria-hidden="true">0</span></button>`
  : '';
const WISH_PANEL = WISH_ON ? `<dialog class="wish" id="wish" aria-labelledby="wish-title">
  <div class="wish__in">
    <div class="wish__head"><h2 class="wish__title" id="wish-title">${esc(T.wish_title)}</h2><button type="button" class="wish__x" aria-label="${esc(T.wish_close)}">×</button></div>
    <p class="wish__empty">${esc(T.wish_empty)}</p>
    <ul class="wish__list"></ul>
    <div class="wish__foot">
      <button type="button" class="btn btn--dark btn--sm wish__copy">${esc(T.wish_copy)}</button>
      <p class="wish__ok" role="status" hidden>${esc(T.wish_copied)} <a class="wish__zalo" href="${C.ZALO_URL}" target="_blank" rel="noopener">${esc(T.wish_zalo)}</a></p>
    </div>
  </div>
</dialog>` : '';

/* ---- Chân trang ---- */
const FOOT_MENU = [
  ['/', T.nav_home], ['/gioi-thieu/', T.nav_about], ...(FEEDBACK_ON ? [['/feedback/', T.nav_feedback]] : []),
  ['/san-pham/', T.nav_products], ['/tro-giup/', T.foot_help], [U('lien-he'), T.ubar_contact],
  ...(POLICY_ON ? [['/chinh-sach/', T.foot_policy]] : []),
].map(([h, t]) => `        <li><a href="${h}">${esc(t)}</a></li>`).join('\n');
const FOOT_HOURS = HOURS_ON ? `        <span class="footer__row"><svg aria-hidden="true"><use href="#i-clock"/></svg><span>${esc(T.ubar_hours)}: ${esc(C.HOURS)}</span></span>\n` : '';
const CONTACT_HOURS = HOURS_ON ? `          <div><dt>${esc(T.hours_dt)}</dt><dd>${esc(C.HOURS)}</dd></div>\n` : '';


const otherLangs = LANGS.filter((x) => x !== L);
return { T, U, UBAR, RAIL, NAV_UTIL, navItems, qLinks, MEGA_PANELS, WISH_BTN, WISH_PANEL, FOOT_MENU, FOOT_HOURS, CONTACT_HOURS };
}

/* ---- Mã phiên bản ảnh sản phẩm: /assets/* cache 1 năm, nên gắn ?v=<mã> để khách thấy ảnh mới khi đổi ảnh ---- */
const IMG_DIR = path.join(ROOT, 'assets/img/products');
const IMGV = (() => { const h = crypto.createHash('md5'); for (const d of [IMG_DIR, path.join(ROOT, 'assets/img/home')]) if (fs.existsSync(d)) for (const f of fs.readdirSync(d).sort()) { const fp = path.join(d, f); if (fs.statSync(fp).isFile()) h.update(f).update(fs.readFileSync(fp)); } return h.digest('hex').slice(0, 8); })();
/* ---- Ô sản phẩm (HTML thật để Google index) ---- */
const img = (name, alt, eager) =>
  `<img src="/assets/img/products/${name}-800.webp?v=${IMGV}" srcset="${[400, 800, 1200].filter((w) => fs.existsSync(path.join(ROOT, `assets/img/products/${name}-${w}.webp`))).map((w) => `/assets/img/products/${name}-${w}.webp?v=${IMGV} ${w}w`).join(', ')}" sizes="(min-width:1024px) 25vw, (min-width:768px) 33vw, 50vw" width="800" height="1000" alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
for (const p of REAL) if (missing(p.size)) HIDDEN.push(`Sản phẩm ${p.id.toUpperCase()}: kích thước (tên "${p.name}" là tên tạm)`);
const PRODUCT_CARDS = PRODUCTS.map((p, i) => {
  // Mẫu tham khảo (chưa có ảnh thật): không hiện kích thước, không có nút tim
  const real = isReal(p);
  const media = real
    ? img(p.images[0], `${p.name}: ${p.look || ''} – Quỳnh Như Florist`, false) + (p.images[1] ? img(p.images[1], '', false).replace('<img ', '<img class="pcard__alt" aria-hidden="true" ') : '')
    : `<div class="ph${i % 3 ? ' ph--' + ((i % 3) + 1) : ''}"><svg aria-hidden="true"><use href="#i-flower"/></svg></div>`;
  const data = [
    `data-cat="${p.category}"`,
    `data-kieu="${real ? kieuOf(p).join(' ') : ''}"`,
    `data-dip="${(p.occasions || []).join(' ')}"`,
    `data-mau="${real ? (p.colors || []).map(slug).join(' ') : ''}"`,
    `data-nb="${real ? (p.tags || []).join(' ') : ''}"`,
  ].join(' ');
  const wish = real && WISH_ON
    ? `\n        <button type="button" class="pcard__wish" data-wish="${p.id}" aria-pressed="false" aria-label="Lưu “${esc(p.name)}” vào mẫu yêu thích"><svg aria-hidden="true"><use href="#i-heart"/></svg></button>`
    : '';
  return `      <li class="pcard" id="${p.id}" ${data}>
        <a class="pcard__link" href="${real ? `/san-pham/${p.id}/` : `#${p.id}`}">
          <div class="pcard__media">${media}</div>
          <span class="pcard__id" aria-hidden="true">${p.id.toUpperCase().replace('SP-', 'SP ')}</span>
          <div class="pcard__info"><h2 class="pcard__name">${esc(p.name)}</h2>${real && !missing(p.size) ? `<p class="pcard__size">${esc(p.size)}</p>` : ''}<p class="pcard__price">Liên hệ báo giá</p></div>
          <span class="pcard__glare" aria-hidden="true"></span>
        </a>${wish}
      </li>`;
}).join('\n');

/* ---- Blog (tools/posts/*.json). Bài có "draft": true thì chưa xuất ---- */
const POSTS_ALL = fs.readdirSync(path.join(ROOT, 'tools/posts')).filter((f) => f.endsWith('.json')).sort()
  .map((f) => JSON.parse(read('tools/posts/' + f)));
for (const p of POSTS_ALL) if (p.draft) HIDDEN.push(`Blog › bản nháp chờ duyệt: ${p.title}`);
// Checklist SEO 8 bước (tools/seo-check.mjs): bài chưa đạt đủ 8 bước thì không đăng
const { seoCheck, SEO_STEPS } = await import('./seo-check.mjs');
const SEO_REPORT = [];
const NOW = process.env.QNF_NOW ? new Date(process.env.QNF_NOW) : new Date();
const POSTS = POSTS_ALL.filter((p) => {
  if (p.draft) return false;
  const r = seoCheck(p, ROOT);
  SEO_REPORT.push([p, r]);
  if (r.some((x) => !x.ok)) { HIDDEN.push(`Blog › chưa đạt checklist SEO: ${p.title}`); return false; }
  if (p.publishAt && new Date(p.publishAt) > NOW) { HIDDEN.push(`Blog › chờ đăng lúc ${p.publishAt}: ${p.title}`); return false; }
  return !hasPlaceholder(JSON.stringify(p));
});
const BLOG_ON = POSTS.length > 0;
if (!BLOG_ON) HIDDEN.push('Trang /blog/ (chưa có bài nào được duyệt)');
if (POSTS.length < 2) HIDDEN.push('Khối "Câu chuyện từ tiệm" ở trang chủ (cần ít nhất 2 bài đã duyệt)');
// Ảnh blog: tools/posts/img → assets/img/blog (chỉ ảnh của bài đã duyệt)
fs.mkdirSync(path.join(ROOT, 'assets/img/blog'), { recursive: true });
for (const p of POSTS) for (const im of p.images) for (const w of [400, 800, 1200]) {
  const src = path.join(ROOT, `tools/posts/img/${im.name}-${w}.webp`);
  if (fs.existsSync(src)) fs.copyFileSync(src, path.join(ROOT, `assets/img/blog/${im.name}-${w}.webp`));
}
const blogImg = (name, alt, sizes, lazy) => {
  const ws = [400, 800, 1200].filter((w) => fs.existsSync(path.join(ROOT, `tools/posts/img/${name}-${w}.webp`)));
  const big = ws[ws.length - 1];
  return `<img src="/assets/img/blog/${name}-${Math.min(800, big)}.webp" srcset="${ws.map((w) => `/assets/img/blog/${name}-${w}.webp ${w}w`).join(', ')}" sizes="${sizes}" width="800" height="1000" alt="${esc(alt)}"${lazy ? ' loading="lazy"' : ' fetchpriority="high"'} decoding="async">`;
};
const altOf = (p, n) => (p.images.find((i) => i.name === n) || {}).alt || '';
function postHTML(p) {
  const body = p.body.map(([k, v]) => k === 'p' ? `      <p>${esc(v)}</p>`
    : k === 'h2' ? `      <h2>${esc(v)}</h2>`
    : k === 'ul' ? `      <ul>${v.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`
    : k === 'img' ? `      <figure class="post__fig">${blogImg(v, altOf(p, v), '(min-width:800px) 720px, 100vw', true)}</figure>` : '').join('\n');
  return `<article class="section post page-first" aria-labelledby="post-title">
  <div class="wrap post__wrap">
    <nav class="crumbs" aria-label="Đường dẫn"><a href="/">Trang chủ</a><span aria-hidden="true">/</span><a href="/blog/">Câu chuyện từ tiệm</a></nav>
    <h1 id="post-title" class="post__title">${esc(p.h1)}</h1>
    <figure class="post__fig">${blogImg(p.cover, altOf(p, p.cover), '(min-width:800px) 720px, 100vw', false)}</figure>
    <div class="post__body">
${body}
    </div>
    <p class="post__cta"><a class="btn btn--pink" href="{{ZALO_URL}}" target="_blank" rel="noopener"><svg aria-hidden="true"><use href="#i-chat"/></svg>Nhắn Zalo hỏi mẫu này</a> <a class="btn btn--line" href="/san-pham/">Xem các mẫu khác</a></p>
    <p class="post__more">Cách đặt hoa, thời gian nhận hoa: xem <a href="/tro-giup/">Trợ giúp</a>.</p>
  </div>
</article>
`;
}
const blogCard = (p) => `<li><a class="bcard reveal" href="/blog/${p.slug}/"><span class="bcard__img">${blogImg(p.cover, altOf(p, p.cover), '(min-width:1024px) 380px, (min-width:768px) 45vw, 100vw', true)}</span><span class="bcard__t">${esc(p.h1)}</span></a></li>`;
const BLOG_LIST = `<section class="section blog page-first" aria-labelledby="blog-title">
  <div class="wrap">
    <nav class="crumbs" aria-label="Đường dẫn"><a href="/">Trang chủ</a><span aria-hidden="true">/</span><span aria-current="page">Câu chuyện từ tiệm</span></nav>
    <div class="sec-head reveal"><p class="label">— ✦ BLOG</p><h1 id="blog-title" class="h2">Câu chuyện từ tiệm hoa sáp</h1></div>
    <ul class="bgrid">${POSTS.map(blogCard).join('')}</ul>
  </div>
</section>
`;
// Khối trang chủ: chỉ khi có ít nhất 2 bài đã duyệt
const HOME_STORIES = POSTS.length >= 2 ? `<section class="section stories" aria-labelledby="stories-title">
  <div class="wrap">
    <div class="sec-head reveal"><p class="label">— ✦ BLOG</p><h2 id="stories-title" class="h2">Câu chuyện từ tiệm</h2></div>
    <ul class="bgrid">${POSTS.slice(0, 3).map(blogCard).join('')}</ul>
  </div>
</section>
` : '';

/* ---- Trang chủ: nhóm sản phẩm + lưới mẫu đang có (ảnh chụp gốc, theo thứ tự trong products.js) ---- */
const cardSizes = 'sizes="(min-width:1024px) 290px, 46vw"';
const pimg = (p) => img(p.images[0], `${p.name}: ${p.look || ''}`, false).replace('sizes="(min-width:1024px) 25vw, (min-width:768px) 33vw, 50vw"', cardSizes);
const CATS = [
  ['bo-hoa', 'Bó hoa', 'Hồng, cẩm tú cầu, đồng tiền, hoa ly'],
  ['tui-hoa', 'Túi hoa', 'Hoa xếp trong túi kraft, lót ren'],
  ['kem-gau', 'Hoa kèm gấu bông', 'Thỏ bông, gấu tốt nghiệp'],
].filter(([k]) => kieuUsed.includes(k)).map(([k, t, d]) => [k, t, d,
  // ảnh đại diện: mẫu thấy trọn cả bó, ưu tiên mẫu chỉ thuộc đúng nhóm đó
  { 'bo-hoa': REAL.find((p) => p.id === 'sp-19') }[k] || REAL.find((p) => kieuOf(p).join() === k && !['sp-08', 'sp-12'].includes(p.id)) || REAL.find((p) => kieuOf(p).includes(k))]);
const HOME_FEATURED = REAL.length >= 5 ? `<section class="section mtiles" aria-labelledby="featured-title">
  <div class="wrap">
    <div class="mtiles__head reveal"><h2 id="featured-title" class="mtiles__t">Mẫu đang có</h2><a class="mlink" href="/san-pham/">Xem tất cả ${REAL.length} mẫu</a></div>
    <ul class="mtiles__grid">${REAL.slice(0, 5).map((p) => `<li class="reveal"><a class="mtile" href="/san-pham/${p.id}/"><span class="mtile__img">${pimg(p).replace(cardSizes, 'sizes="(min-width:1024px) 230px, 46vw"')}</span><span class="mtile__t">${esc(p.name)}</span><span class="mtile__p">Liên hệ báo giá</span></a></li>`).join('')}</ul>
  </div>
</section>
` : '';
const HERO_P = REAL.find((p) => p.id === 'sp-14') || REAL[0];
/* ---- Bản V3 (trắng đen tối giản): lưới 8 mẫu thật + hàng 3 nhóm hoa, ảnh gốc của tiệm ---- */
const alt2 = (p) => p.images[1] ? img(p.images[1], '', false).replace('<img ', '<img class="v3-grid__alt" aria-hidden="true" ').replace('sizes="(min-width:1024px) 25vw, (min-width:768px) 33vw, 50vw"', 'sizes="(min-width:1024px) 25vw, 50vw"') : '';
const V3_GRID = REAL.length >= 4 ? `<ul class="v3-grid v3-grid--bento">${REAL.slice(0, 9).map((p, i) => `<li class="v3-grid__c${i ? '' : ' v3-grid__c--big'}"><a class="v3-grid__a" href="/san-pham/${p.id}/"><span class="v3-grid__img">${pimg(p).replace(cardSizes, i ? 'sizes="(min-width:1024px) 25vw, 50vw"' : 'sizes="(min-width:1024px) 50vw, 100vw"')}${alt2(p)}<span class="v3-grid__no" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span></span><span class="v3-grid__n">${esc(p.name)}</span><span class="v3-grid__s">Hoa sáp · nhắn Zalo hỏi giá</span></a></li>`).join('')}</ul>` : '';
const V3_TRIO = CATS.length >= 2 ? `<ul class="v3-trio__row reveal hb-st">${CATS.slice(0, 3).map(([k, t, d, p]) => `<li class="v3-trio__c"><a class="v3-trio__a" href="/san-pham/?kieu=${k}"><span class="v3-trio__img">${p ? pimg(p).replace(cardSizes, 'sizes="(min-width:760px) 33vw, 100vw"') : ''}</span><span class="v3-trio__t">${esc(t)}</span><span class="v3-trio__d">${esc(d)}</span></a></li>`).join('')}</ul>` : '';

/* ---- Trang riêng từng mẫu: /san-pham/sp-01/ … (URL theo mã, đổi tên mẫu không hỏng link) ---- */
const listVi = (xs) => xs.length <= 1 ? (xs[0] || '') : xs.slice(0, -1).join(', ') + ' và ' + xs[xs.length - 1];
const kindOf = (p) => /^Túi\s/.test(p.name) ? 'túi hoa sáp' : 'bó hoa sáp';
const occNames = (p) => (p.occasions || []).filter((k) => OCC[k]).map((k) => OCC[k]);
// Đoạn trả lời ngắn đầu trang — chỉ ghép từ dữ liệu thật trong products.js
const productLead = (p) => {
  const occ = occNames(p);
  return `${p.name} là ${kindOf(p)} gồm ${listVi(p.flowers || [])}, tông ${listVi(p.colors || [])}`
    + (occ.length ? `, hợp tặng dịp ${listVi(occ)}` : '') + `. Mẫu do Quỳnh Như Florist làm tại Thủ Dầu Một, nhắn Zalo ${C.PHONE_DISPLAY} để hỏi giá và đặt mẫu.`;
};
const productTitle = (p) => {
  const full = `${p.name} – hoa sáp | ${C.SHOP_NAME}`;
  if ([...full].length <= 60) return full;
  const mid = `${p.name} | ${C.SHOP_NAME}`;
  return [...mid].length <= 60 ? mid : p.name;
};
const productDesc = (p) => {
  const len = (x) => [...x].length;
  const occ = occNames(p);
  const tail = ` Tiệm ở Thủ Dầu Một, nhắn Zalo ${C.PHONE_DISPLAY} để hỏi giá.`;
  let head = `${cap(kindOf(p))} ${(p.flowers || []).slice(0, 3).join(', ')}, tông ${(p.colors || []).slice(0, 3).join(', ')}`
    + (occ.length ? `, hợp dịp ${occ.map((o) => o.split(' – ')[0]).join(', ')}` : '');
  // Thêm dần chi tiết nhìn thấy trong ảnh (look) cho tới khi đủ 120–155 ký tự
  for (const bit of String(p.look || '').split(/,\s*/).filter((b) => [...b].length >= 10)) {
    if (len(head + tail) + 1 >= 120) break;
    if (head.includes(bit)) continue;
    const next = head + (head.includes(';') ? ', ' : '; ') + bit;
    if (len(next + '.' + tail) > 155) break;
    head = next;
  }
  return head + '.' + tail;
};
// Mẫu liên quan: chung màu/hoa nhiều nhất
const related = (p) => REAL.filter((q) => q.id !== p.id)
  .map((q, i) => [q, (q.colors || []).filter((c) => (p.colors || []).includes(c)).length * 2 + (q.flowers || []).filter((f) => (p.flowers || []).includes(f)).length, i])
  .sort((a, b) => b[1] - a[1] || a[2] - b[2]).slice(0, 4).map(([q]) => q);
const bigImg = (p) => img(p.images[0], `${p.name}: ${p.look || ''} – Quỳnh Như Florist`, true)
  .replace('sizes="(min-width:1024px) 25vw, (min-width:768px) 33vw, 50vw"', 'sizes="(min-width:1024px) 560px, 100vw"');
const GROUP_ON_EARLY = (p) => { const gs = GROUP_DEFS.filter((g) => g.items.includes(p)); return gs.length ? `<p class="sp-page__grp">Xem thêm: ${gs.map((g) => `<a href="/hoa-sap/${g.sl}/">${esc(g.h)}</a>`).join(' · ')}</p>` : ''; };
/* Khung "Đặt qua Zalo": khách điền, web soạn sẵn tin nhắn, chép vào bộ nhớ máy rồi mở Zalo. Không gửi dữ liệu đi đâu. */
function orderHTML(p) {
  const code = p.id.toUpperCase();
  return `<section class="section sp-order" id="dat-mau" aria-labelledby="order-title">
  <div class="wrap sp-order__wrap">
    <div class="sp-order__head">
      <h2 id="order-title" class="mtiles__t">Đặt mẫu này qua Zalo</h2>
      <p>Điền vài dòng, web soạn sẵn tin nhắn cho bạn. Bấm nút để chép tin nhắn và mở Zalo của tiệm, rồi dán vào khung chat và gửi. Tiệm báo giá, phí giao (nếu có) và xác nhận lại với bạn. Khi chốt mẫu, bạn cọc trước 50%, phần còn lại trả sau khi nhận hoa.</p>
    </div>
    <form class="sp-order__form" data-order data-code="${code}" data-name="${esc(p.name)}" novalidate>
      <div class="form__grid">
        <div class="field"><label for="o-qty">Số lượng</label><input id="o-qty" name="qty" type="number" inputmode="numeric" min="1" max="50" value="1"></div>
        <div class="field"><label for="o-date">Ngày muốn nhận</label><input id="o-date" name="date" type="date"><p class="field__hint">Mẫu làm theo yêu cầu cần đặt trước 4–5 ngày. Không có giao hỏa tốc.</p></div>
        <fieldset class="field field--full sp-order__how"><legend>Cách nhận</legend>
          <label><input type="radio" name="how" value="pickup" checked> Nhận tại tiệm (Phú Lợi)</label>
          <label><input type="radio" name="how" value="ship"> Nhờ tiệm giao</label>
        </fieldset>
        <div class="field field--full" data-ship hidden><label for="o-area">Giao đến khu vực nào?</label><input id="o-area" name="area" type="text" maxlength="120" placeholder="Ví dụ: phường Phú Hòa, Thủ Dầu Một"><p class="field__hint">Tiệm giao trong khu vực Bình Dương cũ. 5 km đầu miễn phí, mỗi km tiếp theo 4.000đ.</p></div>
        <div class="field field--full" data-ship hidden><label for="o-km">Khoảng cách từ tiệm (km, nếu biết)</label><input id="o-km" name="km" type="number" inputmode="decimal" min="0" max="100" step="0.1" placeholder="Ví dụ: 8"><p class="field__hint" data-fee></p><p class="sp-order__maps"><a href="{{MAPS_URL}}" target="_blank" rel="noopener">Xem khoảng cách trên Google Maps</a></p></div>
        <fieldset class="field field--full sp-order__how" data-ship hidden><legend>Khung giờ giao</legend>
          <label><input type="radio" name="slot" value="Trưa 12:30 – 13:15" checked> Trưa 12:30 – 13:15</label>
          <label><input type="radio" name="slot" value="Tối 18:30 – 23:00"> Tối 18:30 – 23:00</label>
        </fieldset>
        <div class="field field--full"><label for="o-wish">Lời chúc trên thiệp (nếu có)</label><textarea id="o-wish" name="wish" maxlength="200" rows="3" placeholder="Ví dụ: Chúc mẹ luôn vui khỏe"></textarea></div>
        <div class="field field--full"><label for="o-note">Ghi chú thêm (nếu có)</label><input id="o-note" name="note" type="text" maxlength="160" placeholder="Ví dụ: đổi giấy gói màu trắng"></div>
      </div>
      <p class="sp-order__lbl">Tin nhắn sẽ gửi</p>
      <pre class="sp-order__msg" aria-live="polite"></pre>
      <p class="sp-order__cta"><a class="btn btn--pink" data-order-go href="{{ZALO_URL}}" target="_blank" rel="noopener"><svg aria-hidden="true"><use href="#i-chat"/></svg>Chép tin nhắn và mở Zalo</a></p>
      <p class="sp-order__note">Thông tin bạn điền chỉ nằm trên máy bạn, web không lưu và không gửi đi. Nếu Zalo không tự dán, bạn nhấn giữ khung chat và chọn Dán. Hoặc gọi ${C.PHONE_DISPLAY}.</p>
    </form>
  </div>
</section>`;
}
function productHTML(p) {
  const occ = (p.occasions || []).filter((k) => OCC[k]);
  const rows = [
    ['Kiểu', kieuOf(p).map((k) => KIEU_LABEL[k]).join(', ')],
    ['Loại hoa', cap(listVi(p.flowers || []))],
    ['Màu', cap(listVi(p.colors || []))],
    ['Dịp', occ.map((k) => `<a href="/san-pham/?dip=${k}">${esc(OCC[k])}</a>`).join(', '), true],
    ...(missing(p.size) ? [] : [['Kích thước', p.size]]),
    ['Giá', 'Liên hệ báo giá'],
  ].filter(([, v]) => v);
  const wish = WISH_ON ? ` <button type="button" class="btn btn--line sp-page__wish" data-wish="${p.id}" aria-pressed="false"><svg aria-hidden="true"><use href="#i-heart"/></svg>Lưu vào yêu thích</button>` : '';
  return `<article class="section sp-page page-first" aria-labelledby="sp-title">
  <div class="wrap">
    <nav class="crumbs" aria-label="Đường dẫn"><a href="/">Trang chủ</a><span aria-hidden="true">/</span><a href="/san-pham/">Sản phẩm</a><span aria-hidden="true">/</span><span aria-current="page">${esc(p.name)}</span></nav>
    <div class="sp-page__grid">
      <figure class="sp-page__img">${bigImg(p)}</figure>
      <div class="sp-page__info">
        <p class="label">${p.id.toUpperCase().replace('SP-', 'MẪU ')}</p>
        <h1 id="sp-title" class="sp-page__title">${esc(p.name)}</h1>
        <p class="sp-page__lead">${esc(productLead(p))}</p>
        <dl class="sp-page__dl">
${rows.map(([k, v, raw]) => `          <div><dt>${k}</dt><dd>${raw ? v : esc(v)}</dd></div>`).join('\n')}
        </dl>
        ${p.look ? `<p class="sp-page__look">Trong ảnh: ${esc(p.look)}.</p>` : ''}
        <p class="sp-page__cta"><a class="btn btn--pink" href="#dat-mau"><svg aria-hidden="true"><use href="#i-chat"/></svg>Đặt mẫu này qua Zalo</a>${wish}</p>
        ${GROUP_ON_EARLY(p)}
        <p class="sp-page__note">Khi nhắn, bạn gửi mã <strong>${p.id.toUpperCase()}</strong> để tiệm biết đúng mẫu. Cách đặt hoa: xem <a href="/tro-giup/">Trợ giúp</a>.</p>
      </div>
    </div>
  </div>
</article>
${orderHTML(p)}
<section class="section mtiles sp-rel" aria-labelledby="rel-title">
  <div class="wrap">
    <div class="mtiles__head"><h2 id="rel-title" class="mtiles__t">Mẫu cùng tông</h2><a class="mlink" href="/san-pham/">Xem tất cả ${REAL.length} mẫu</a></div>
    <ul class="mtiles__grid sp-rel__grid">${related(p).map((q) => `<li class="reveal"><a class="mtile" href="/san-pham/${q.id}/"><span class="mtile__img">${pimg(q).replace(cardSizes, 'sizes="(min-width:1024px) 270px, 46vw"')}</span><span class="mtile__t">${esc(q.name)}</span><span class="mtile__p">Liên hệ báo giá</span></a></li>`).join('')}</ul>
  </div>
</section>
`;
}

/* ---- Trang theo nhóm /hoa-sap/... (màu, loại hoa, kiểu) — chỉ ghép từ dữ liệu thật, nhóm có ít nhất 3 mẫu ---- */
const GROUP_DEFS = [
  ...[['hồng', 'mau-hong'], ['trắng', 'mau-trang'], ['xanh dương', 'mau-xanh-duong'], ['vàng', 'mau-vang']]
    .map(([c, sl]) => ({ sl, h: `Hoa sáp màu ${c}`, short: `Màu ${c}`, of: `tông ${c}`, test: (p) => (p.colors || []).includes(c) })),
  ...[['hoa hồng', 'hoa-hong'], ['hoa ly', 'hoa-ly'], ['cẩm tú cầu', 'cam-tu-cau'], ['cẩm chướng', 'cam-chuong']]
    .map(([f, sl]) => ({ sl, h: `Hoa sáp có ${f}`, short: cap(f), of: `có ${f}`, test: (p) => (p.flowers || []).includes(f) })),
  { sl: 'bo-hoa', h: 'Bó hoa sáp', short: 'Bó hoa', of: 'dạng bó', test: (p) => kieuOf(p).includes('bo-hoa') },
  { sl: 'tui-hoa', h: 'Túi hoa sáp', short: 'Túi hoa', of: 'dạng túi', test: (p) => kieuOf(p).includes('tui-hoa') },
].map((g) => ({ ...g, items: REAL.filter(g.test) })).filter((g) => g.items.length >= 3);
const countBy = (xs) => Object.entries(xs.reduce((m, x) => (m[x] = (m[x] || 0) + 1, m), {})).sort((a, b) => b[1] - a[1]);
const kindsText = (items) => listVi(countBy(items.map(kindOf)).map(([k, n]) => `${n} ${k.replace(' sáp', '')}`));
const tileList = (items) => `<ul class="mtiles__grid sp-rel__grid">${items.map((q) => `<li class="reveal"><a class="mtile" href="/san-pham/${q.id}/"><span class="mtile__img">${pimg(q).replace(cardSizes, 'sizes="(min-width:1024px) 270px, 46vw"')}</span><span class="mtile__t">${esc(q.name)}</span><span class="mtile__p">${q.id.toUpperCase()} · Liên hệ báo giá</span></a></li>`).join('')}</ul>`;
const groupChips = (cur) => `<nav class="grp-chips" aria-label="Xem theo nhóm"><ul>${GROUP_DEFS.map((g) => `<li><a href="/hoa-sap/${g.sl}/"${g.sl === cur ? ' aria-current="page"' : ''}>${esc(g.short)} <span>${g.items.length}</span></a></li>`).join('')}</ul></nav>`;
const HOW_ORDER = `<section class="section grp-how" aria-labelledby="how-title"><div class="wrap"><h2 id="how-title" class="mtiles__t">Đặt mẫu thế nào</h2><ol class="grp-how__list">
  <li><strong>Chọn mẫu</strong> trong danh sách, bấm vào để xem ảnh và thông tin.</li>
  <li><strong>Điền khung "Đặt mẫu này qua Zalo"</strong> ở trang mẫu: số lượng, ngày nhận, lời chúc. Web soạn sẵn tin nhắn.</li>
  <li><strong>Gửi tin nhắn qua Zalo</strong> ${C.PHONE_DISPLAY}. Tiệm báo giá và xác nhận. Mẫu theo yêu cầu đặt trước 4–5 ngày.</li>
</ol><p class="grp-how__addr">Tiệm ở ${esc(C.ADDRESS_FULL)} (khu vực Thủ Dầu Một – Bình Dương cũ), mở cửa ${esc(C.HOURS)}. <a href="/lien-he/">Chỉ đường và liên hệ</a>.</p></div></section>`;
function groupLead(g) {
  const fl = countBy(g.items.flatMap((p) => p.flowers || [])).map(([f]) => f).filter((f) => !g.h.includes(f)).slice(0, 3);
  return `Quỳnh Như Florist có ${g.items.length} mẫu hoa sáp ${g.of}` + (/^dạng/.test(g.of) ? '' : `: ${kindsText(g.items)}`)
    + (fl.length ? `, thường phối cùng ${listVi(fl)}` : '') + `. Tất cả là ảnh hoa thật của tiệm ở Thủ Dầu Một; bấm vào mẫu để xem chi tiết và đặt qua Zalo.`;
}
function groupDesc(g) {
  let d = `${g.items.length} mẫu ${g.h.toLowerCase().replace('hoa sáp', 'hoa sáp')} của Quỳnh Như Florist tại Thủ Dầu Một – Bình Dương. Ảnh hoa thật, xem từng mẫu và đặt qua Zalo ${C.PHONE_DISPLAY}.`;
  if ([...d].length > 155) d = `${g.items.length} mẫu ${g.h.toLowerCase()} của Quỳnh Như Florist tại Thủ Dầu Một. Ảnh hoa thật, xem từng mẫu và đặt qua Zalo ${C.PHONE_DISPLAY}.`;
  return d;
}
function groupHTML(g) {
  return `<section class="section page-first grp" aria-labelledby="grp-title">
  <div class="wrap">
    <nav class="crumbs" aria-label="Đường dẫn"><a href="/">Trang chủ</a><span aria-hidden="true">/</span><a href="/hoa-sap/">Hoa sáp Thủ Dầu Một</a><span aria-hidden="true">/</span><span aria-current="page">${esc(g.h)}</span></nav>
    <h1 id="grp-title" class="grp__title">${esc(g.h)} tại Thủ Dầu Một</h1>
    <p class="grp__lead">${esc(groupLead(g))}</p>
    ${groupChips(g.sl)}
    ${tileList(g.items)}
  </div>
</section>
${HOW_ORDER}
`;
}
const HUB_LEAD = `Quỳnh Như Florist là tiệm hoa sáp nhỏ ở Phú Lợi, Thủ Dầu Một (nay thuộc TP. Hồ Chí Minh). Tiệm hiện có ${REAL.length} mẫu chụp từ hoa thật: ${kindsText(REAL)}, tông màu nhiều nhất là ${listVi(countBy(REAL.flatMap((p) => p.colors || [])).slice(0, 3).map(([c]) => c))}. Mẫu có sẵn nhận trong ngày tại tiệm; mẫu theo yêu cầu đặt trước 4–5 ngày qua Zalo ${C.PHONE_DISPLAY}.`;
const HUB_HTML = `<section class="section page-first grp" aria-labelledby="grp-title">
  <div class="wrap">
    <nav class="crumbs" aria-label="Đường dẫn"><a href="/">Trang chủ</a><span aria-hidden="true">/</span><span aria-current="page">Hoa sáp Thủ Dầu Một</span></nav>
    <h1 id="grp-title" class="grp__title">Hoa sáp Thủ Dầu Một – Quỳnh Như Florist</h1>
    <p class="grp__lead">${esc(HUB_LEAD)}</p>
    <h2 class="grp__h2">Xem theo màu, loại hoa, kiểu</h2>
    ${groupChips('')}
    <h2 class="grp__h2">Tất cả ${REAL.length} mẫu</h2>
    ${tileList(REAL)}
  </div>
</section>
${HOW_ORDER}
`;
const GROUP_ON = HAS_REAL_PRODUCTS && GROUP_DEFS.length > 0;
if (fs.existsSync(path.join(ROOT, 'hoa-sap'))) fs.rmSync(path.join(ROOT, 'hoa-sap'), { recursive: true });
const GROUP_PAGES = GROUP_ON ? [
  { key: 'hoa-sap', path: 'hoa-sap/', lang: 'vi', name: 'Hoa sáp Thủ Dầu Một', navKey: 'san-pham', fresh: true,
    title: 'Hoa sáp Thủ Dầu Một – Quỳnh Như Florist', items: REAL,
    desc: `Tiệm hoa sáp Quỳnh Như Florist ở Phú Lợi, Thủ Dầu Một: ${REAL.length} mẫu bó hoa, túi hoa chụp từ hoa thật. Xem theo màu, loại hoa và đặt qua Zalo.`,
    content: HUB_HTML },
  ...GROUP_DEFS.map((g) => ({ key: 'hoa-sap-' + g.sl, path: `hoa-sap/${g.sl}/`, lang: 'vi', name: g.h, navKey: 'san-pham', fresh: true,
    parent: ['Hoa sáp Thủ Dầu Một', 'hoa-sap/'], title: `${g.h} Thủ Dầu Một – Quỳnh Như Florist`.replace(/ – Quỳnh Như Florist$/, (m) => ([...`${g.h} Thủ Dầu Một${m}`].length > 60 ? ' | Quỳnh Như' : m)),
    desc: groupDesc(g), content: groupHTML(g), items: g.items })),
] : [];

const PRODUCT_PAGES = HAS_REAL_PRODUCTS ? REAL.map((p) => ({
  key: 'sp-' + p.id, path: `san-pham/${p.id}/`, lang: 'vi', name: p.name, navKey: 'san-pham', parent: ['Sản phẩm', 'san-pham/'],
  title: productTitle(p), desc: productDesc(p), content: productHTML(p), product: p,
})) : [];
/* ---- Trang chủ: Mẫu tiêu biểu + Chuyện của tiệm (tools/content/trang-chu-anh.mjs) — ẩn đến khi đủ ảnh và chữ ---- */
const HA = await import('./content/trang-chu-anh.mjs');
const homeImg = (code, w) => path.join(ROOT, `assets/img/home/${code}-${w}.webp`);
const tbOk = HA.TIEU_BIEU.filter((t) => fs.existsSync(homeImg(t.code, 800)) && !hasPlaceholder(t.alt, t.label) && GROUP_DEFS.some((g) => g.sl === t.group));
const ctOk = HA.CHUYEN.filter((c) => fs.existsSync(homeImg(c.code, 1200)) && !hasPlaceholder(c.title, c.line, c.alt));
const SPOT_ON = tbOk.length === HA.TIEU_BIEU.length;
const STORY_ON = ctOk.length >= 3;
if (!SPOT_ON) HIDDEN.push(`Trang chủ – khối "Mẫu tiêu biểu" (có ${tbOk.length}/${HA.TIEU_BIEU.length} ô đủ ảnh và chữ; ảnh TB-01…08)`);
if (!STORY_ON) HIDDEN.push(`Trang chủ – khối "Chuyện của tiệm" (có ${ctOk.length}/3 thẻ tối thiểu; ảnh và chữ CT-01…06)`);
else if (ctOk.length < HA.CHUYEN.length) HIDDEN.push(`Trang chủ – ${HA.CHUYEN.length - ctOk.length} thẻ "Chuyện của tiệm" còn thiếu ảnh hoặc chữ`);
const spotTile = (t, i) => { const big = i === 0, w = big ? [800, 1200] : [400, 800];
  return `<li class="reveal"><a class="spot__it" href="/hoa-sap/${t.group}/"><span class="spot__img"><img src="/assets/img/home/${t.code}-${w[0]}.webp?v=${IMGV}" srcset="${w.filter((x) => fs.existsSync(homeImg(t.code, x))).map((x) => `/assets/img/home/${t.code}-${x}.webp?v=${IMGV} ${x}w`).join(', ')}" sizes="${big ? '(min-width:900px) 50vw, 100vw' : '(min-width:900px) 25vw, 50vw'}" width="${w[0]}" height="${w[0]}" alt="${esc(t.alt)}" loading="lazy" decoding="async"></span><span class="spot__no">${String(i + 1).padStart(2, '0')}</span><span class="spot__l">${esc(t.label)}</span><span class="spot__go" aria-hidden="true"><svg><use href="#i-arrow"/></svg></span></a></li>`; };
const HOME_SPOTLIGHT = SPOT_ON ? `<section class="section spot" aria-labelledby="spot-title">
  <div class="wrap">
    <div class="spot__head reveal"><div><h2 id="spot-title" class="spot__t">${esc(HA.TIEU_BIEU_HEAD.title)}</h2><p class="spot__s">${esc(HA.TIEU_BIEU_HEAD.sub)}</p></div><p class="spot__more"><a class="spot__all" href="/san-pham/">Xem tất cả ${REAL.length} mẫu →</a></p></div>
    <ul class="spot__grid">${tbOk.map(spotTile).join('')}</ul>
  </div>
</section>
` : '';
/* Đoạn "năm đầu tiên": hai dải ảnh mẫu thật chạy ngược chiều theo tay cuộn */
const bandImg = (src, alt) => `<img src="${src}?v=${IMGV}" width="400" height="500" alt="${esc(alt)}" loading="lazy" decoding="async">`;
const bandX = (f, alt) => fs.existsSync(path.join(ROOT, f)) ? bandImg('/' + f, alt) : '';
// Hai dãy dùng 24 ảnh thật lấy từ album iCloud của tiệm, mỗi ảnh chỉ xuất hiện ở một dãy; xếp xen màu để hai ảnh cạnh nhau khác tông.
const HOME_BAND_A = [
  bandX('assets/img/home/band-01-400.webp', 'Bó hoa sáp hồng trắng gói giấy trắng, đặt cạnh túi giấy'),
  bandX('assets/img/home/band-02-400.webp', 'Bó hoa sáp xanh da trời gói giấy đen, thắt nơ lụa xanh'),
  bandX('assets/img/home/band-03-400.webp', 'Bó hoa sáp đỏ và hồng có hoa ly, gói giấy đen'),
  bandX('assets/img/home/band-04-400.webp', 'Bó cẩm tú cầu sáp tím xanh gói giấy đen'),
  bandX('assets/img/home/band-05-400.webp', 'Bó hoa sáp hồng nhiều loại, có đồng tiền và cúc nhỏ'),
  bandX('assets/img/home/band-06-400.webp', 'Bó hoa sáp xanh dương đậm nhạt gói giấy đen'),
  bandX('assets/img/home/band-07-400.webp', 'Hồng sáp đỏ xếp hình trái tim trên nền giấy trắng'),
  bandX('assets/img/home/band-08-400.webp', 'Bó hồng sáp xanh nhạt và trắng, thắt nơ trắng'),
  bandX('assets/img/home/band-09-400.webp', 'Giỏ hoa sáp nhiều màu có hoa ly và hướng dương'),
  bandX('assets/img/home/band-10-400.webp', 'Bó hoa sáp đỏ trắng gói giấy đen'),
  bandX('assets/img/home/band-11-400.webp', 'Bó hồng sáp hồng phấn thắt nơ hồng'),
  bandX('assets/img/home/band-12-400.webp', 'Bó cẩm tú cầu sáp xanh nhạt thắt nơ xanh'),
].join('');
const HOME_BAND_B = [
  bandX('assets/img/home/band-13-400.webp', 'Bó hồng sáp vàng đế xanh, thắt nơ đỏ đô'),
  bandX('assets/img/home/band-14-400.webp', 'Bó hoa sáp xanh dương có hoa ly và bông tròn trắng'),
  bandX('assets/img/home/band-15-400.webp', 'Bó hoa sáp hồng có hoa ly, gói giấy hồng'),
  bandX('assets/img/home/band-16-400.webp', 'Bó hoa sáp đỏ đô và hồng gói giấy đen'),
  bandX('assets/img/home/band-17-400.webp', 'Hai bó hoa sáp tím nhạt đặt trong túi giấy'),
  bandX('assets/img/home/band-18-400.webp', 'Bó hoa sáp hồng có hoa ly lớn, kèm thiệp'),
  bandX('assets/img/home/band-19-400.webp', 'Bó hoa sáp xanh tím gói giấy đen'),
  bandX('assets/img/home/band-20-400.webp', 'Bó hoa sáp đỏ đô điểm hồng và trắng trong túi giấy kraft'),
  bandX('assets/img/home/band-21-400.webp', 'Bó cẩm tú cầu sáp hồng gói giấy ren trắng'),
  bandX('assets/img/home/band-22-400.webp', 'Bó hoa sáp xanh nhạt gói giấy xanh'),
  bandX('assets/img/home/band-23-400.webp', 'Bó hồng sáp đỏ đô và hồng, nơ hồng kèm thiệp'),
  bandX('assets/img/home/band-24-400.webp', 'Bó hoa sáp hồng pastel có hoa ly và cúc vàng'),
].join('');
const storyCard = (c) => { const inner = `<span class="tale__img"><img src="/assets/img/home/${c.code}-640.webp?v=${IMGV}" srcset="/assets/img/home/${c.code}-640.webp?v=${IMGV} 640w, /assets/img/home/${c.code}-1200.webp?v=${IMGV} 1200w" sizes="(min-width:760px) 360px, 82vw" width="1200" height="800" alt="${esc(c.alt)}" loading="lazy" decoding="async"></span><span class="tale__ct">${esc(c.title)}</span><span class="tale__cl">${esc(c.line)}</span>`;
  return `<li class="tale__c">${c.link ? `<a class="tale__a" href="${esc(c.link)}">${inner}</a>` : `<div class="tale__a">${inner}</div>`}</li>`; };
const storyPost = (p) => `<li class="tale__c"><a class="tale__a" href="/blog/${p.slug}/"><span class="tale__img">${blogImg(p.cover, altOf(p, p.cover), '(min-width:760px) 360px, 82vw', true)}</span><span class="tale__ct">${esc(p.h1)}</span><span class="tale__cl">Đọc bài trên blog của tiệm</span></a></li>`;
const HOME_STORY = STORY_ON ? `<section class="section tale" aria-labelledby="tale-title">
  <div class="wrap">
    <div class="tale__head reveal"><div><h2 id="tale-title" class="tale__t">${esc(HA.CHUYEN_HEAD.title)}</h2><p class="tale__s">${esc(HA.CHUYEN_HEAD.sub)}</p></div></div>
    <ul class="tale__row" tabindex="0" aria-label="${esc(HA.CHUYEN_HEAD.title)}">${ctOk.map(storyCard).join('')}${BLOG_ON ? POSTS.slice(0, 3).map(storyPost).join('') : ''}</ul>
    <div class="tale__dots" aria-hidden="true"></div>
  </div>
</section>
` : HOME_STORIES;

/* ---- Trang chủ: thẻ "Lời chúc hôm nay" ---- */
const TODAY_CARD = (() => {
  const t = Date.now() + 7 * 3600e3, d = new Date(t), day = Math.floor(t / 864e5);
  const p = REAL[day % REAL.length];
  const list = REAL.map((x) => [x.id, x.name, x.images[0], (x.colors || []).slice(0, 2)]);
  return `<aside class="tday" aria-label="Lời chúc hôm nay" data-src="/assets/data/loi-chuc.json" data-products="${esc(JSON.stringify(list))}">
  <p class="tday__date"><span class="tday__d">${String(d.getUTCDate()).padStart(2, '0')}</span><span class="tday__m"><b>${VN_DOW[d.getUTCDay()]}</b><span>${String(d.getUTCMonth() + 1).padStart(2, '0')}.${d.getUTCFullYear()}</span></span></p>
  <div class="tday__txt"><p class="tday__k">Lời chúc hôm nay</p>
  <p class="tday__q">${esc(TODAY_QUOTE)}</p></div>
  <a class="tday__pick" href="/san-pham/${p.id}/"><img src="/assets/img/products/${p.images[0]}-400.webp?v=${IMGV}" width="400" height="500" alt="" loading="lazy" decoding="async"><span><small>Mẫu hoa của hôm nay</small><b>${esc(p.name)}</b></span></a>
</aside>`;
})();

/* ---- Trang chủ: thanh kéo "Ngân sách của bạn" – dữ liệu tools/data/bang-gia.json (tên, giá bán tham khảo, nghìn đồng), ảnh assets/img/gia/ (main.js: initPrice) ---- */
/* ---- Trang chủ: dải mốc giá nhỏ dưới đầu trang – bấm một mốc thì cuộn xuống "Trưng bày" đúng tầm giá (main.js: initPrice) ---- */
const PRICE_STOPS = [265, 300, 350, 400, 450, 500];
// Bảng giá: tools/data/bang-gia.json – mỗi bó {id, name, price (nghìn đồng), note, cut}. Sửa giá/tên ngay trong file này.
// cut = true: có ảnh đã tách nền trong assets/img/gia-cut/ (đặt lên bục); false: hiện ảnh thật trong assets/img/gia/
const BANG_GIA = JSON.parse(read('tools/data/bang-gia.json'));
const money = (v) => v == null ? 'Hỏi giá qua Zalo' : v >= 1000 ? `${Math.floor(v / 1000)}.${String(v % 1000).padStart(3, '0')}.000đ` : `${v}.000đ`;
const PRICE_BAR = BANG_GIA.length ? `<nav class="pstrip" aria-label="Xem mẫu theo tầm giá">
  <span class="pstrip__k">Xem mẫu theo tầm giá</span>
  <ol class="pstrip__l">${PRICE_STOPS.map((v, i) => `<li><a href="#tn-show" data-stop="${i}">${v}k${i === PRICE_STOPS.length - 1 ? '+' : ''}</a></li>`).join('')}</ol>
</nav>` : '';

/* ---- Trang chủ: "Trưng bày hôm nay" – thước giá + sân khấu (bó tách nền trên bục xoay, kính lúp) + ảnh thật + ảnh cận + hàng mẫu (main.js: initShow, initSpin) ---- */
const SHOWCASE = BANG_GIA.length >= 4 ? (() => {
  const day = Math.floor((Date.now() + 7 * 3600e3) / 864e5), N = 4;
  // bó có pin (vd. bó có video xoay của tiệm) luôn đứng đầu; còn lại xoay vòng theo ngày
  const pins = BANG_GIA.filter((g) => g.pin), rest = BANG_GIA.filter((g) => !g.pin), M = N - pins.length;
  const order = [...rest.filter((g) => g.cut), ...rest.filter((g) => !g.cut)];
  const cutN = rest.filter((g) => g.cut).length || rest.length;
  const pick = [...pins, ...Array.from({ length: M }, (_, i) => order[(day * M + i) % cutN])];
  const hasReal = (g) => fs.existsSync(path.join(ROOT, `assets/img/gia/${g.id}-800.webp`));
  // Không đưa giá chi tiết ra trang: chỉ số tầm giá (0…5) để lọc theo mốc, khách hỏi giá qua Zalo
  const tier = (v) => v == null ? null : Math.max(0, PRICE_STOPS.filter((x, i) => i === 0 || v >= x).length - 1);
  const tierLab = (v) => { const t = tier(v), n = PRICE_STOPS.length; return t == null ? 'Mẫu mới' : t === 0 ? `Tầm dưới ${PRICE_STOPS[1]}k` : t === n - 1 ? `Tầm từ ${PRICE_STOPS[n - 1]}k` : `Tầm ${PRICE_STOPS[t]}k – ${PRICE_STOPS[t + 1]}k`; };
  const pool = BANG_GIA.map((g) => [g.id, g.name, tier(g.price), g.note || '', g.cut ? 1 : 0, g.vid ? 1 : 0, g.pin ? 1 : 0, hasReal(g) ? 1 : 0]);
  const hasNew = BANG_GIA.some((g) => g.price == null);
  const zmsg = (g) => `Mình muốn hỏi giá mẫu “${g.name}” trên web Quỳnh Như Florist. Mình tặng…, cần ngày…`;
  const src = (g, w) => g.cut ? `/assets/img/gia-cut/${g.id}-${w}.webp?v=${IMGV}` : `/assets/img/gia/${g.id}-${w}.webp?v=${IMGV}`;
  const tile = (g, i) => `<li><button type="button" class="show__tile${i ? '' : ' is-on'}" role="tab" aria-selected="${i ? 'false' : 'true'}" data-id="${g.id}"><span class="show__ti${g.cut ? '' : ' is-photo'}"><img src="${src(g, 400)}" width="400" height="500" alt="" loading="lazy" decoding="async"></span><span class="show__tn">${esc(g.name)}</span><b class="show__tp is-ask">${tierLab(g.price)}</b></button></li>`;
  const g0 = pick[0];
  return `<section class="show" id="tn-show" aria-labelledby="show-title" data-pool="${esc(JSON.stringify(pool))}" data-stops="${PRICE_STOPS.join(',')}" data-v="${IMGV}">
  <div class="show__head">
    <h2 id="show-title" class="show__t">Trưng bày hôm nay</h2>
    <div class="show__rule" role="group" aria-label="Chọn theo tầm giá">
      <button type="button" class="show__all is-on" data-stop="-1">Tất cả</button>${hasNew ? '<button type="button" class="show__new" data-stop="-2">Mẫu mới</button>' : ''}
      <div class="show__scale" style="--p:0">
        <ol class="show__marks">${PRICE_STOPS.map((v, i) => `<li><button type="button" data-stop="${i}"><b>${v}</b><small>k${i === PRICE_STOPS.length - 1 ? '+' : ''}</small></button></li>`).join('')}</ol>
        <div class="show__track"><span class="show__fill"></span><span class="show__knob"></span><input class="show__in" type="range" min="0" max="${PRICE_STOPS.length - 1}" step="1" value="0" aria-label="Tầm giá" aria-valuetext="Tất cả tầm giá"></div>
      </div>
    </div>
    <p class="show__cnt" aria-live="polite">4 bó hôm nay · đổi mỗi ngày</p>
  </div>
  <div class="show__main">
    <figure class="show__stage${g0.cut ? '' : ' is-photo'}${g0.vid ? ' is-vid' : ''}" data-id="${g0.id}" data-spin="0" data-vid="${g0.vid ? 1 : 0}">
      <video class="show__vid" muted playsinline loop preload="none" disablepictureinpicture aria-hidden="true"${g0.vid ? ` poster="/assets/video/xoay/${g0.id}.webp?v=${IMGV}"` : ''}></video>
      <div class="show__pod" aria-hidden="true"><span class="show__disc"></span></div>
      <span class="show__lens" aria-hidden="true"></span>
      <span class="show__hint" aria-hidden="true">Kéo để xoay · rê chuột hoặc giữ ngón tay để phóng to</span>
      <img class="show__cut" src="${src(g0, 800)}" data-big="${src(g0, 800)}" draggable="false" width="800" height="1000" alt="Bó hoa sáp ${esc(g0.name)}" loading="lazy" decoding="async">
      <figcaption class="show__cap"><span class="show__k">Hoa sáp · ${tierLab(g0.price).toLowerCase()}</span><span class="show__n">${esc(g0.name)}</span><span class="show__price is-ask">Hỏi giá qua Zalo</span><span class="show__note"${g0.note ? '' : ' hidden'}>${esc(g0.note || '')}</span>
        <span class="show__acts"><a class="show__z" href="${C.ZALO_URL}" target="_blank" rel="noopener" data-zmsg="${esc(zmsg(g0))}">Hỏi mẫu này qua Zalo</a><a class="show__more" href="/san-pham/">Xem tất cả mẫu</a></span></figcaption>
    </figure>
    <div class="show__side">
      <figure class="show__ph"><img class="show__real" src="${hasReal(g0) ? `/assets/img/gia/${g0.id}-800.webp` : `/assets/video/xoay/${g0.id}-a.webp`}?v=${IMGV}" width="800" height="1000" alt="" loading="lazy" decoding="async"><figcaption>${hasReal(g0) ? 'Ảnh thật' : 'Mặt trước'}</figcaption></figure>
      <figure class="show__ph show__ph--zoom"><img class="show__zoom" src="${hasReal(g0) ? `/assets/img/gia/${g0.id}-800.webp` : `/assets/video/xoay/${g0.id}-b.webp`}?v=${IMGV}" width="800" height="1000" alt="" loading="lazy" decoding="async"><figcaption>Cận chi tiết</figcaption></figure>
    </div>
  </div>
  <ul class="show__grid" role="tablist" aria-label="Chọn mẫu">${pick.map(tile).join('')}</ul>
  <div class="show__end"><p class="show__foot">Chọn mốc giá để xem các mẫu trong tầm đó. Giá chi tiết từng mẫu, tiệm báo qua Zalo theo lượng hoa và kích thước. Tiệm gửi ảnh bó thật trước khi giao.</p><a class="v3-btn show__cta" href="/san-pham/">Xem mẫu hoa</a></div>
</section>`;
})() : '';

/* ---- Trang chủ: "Sau bó hoa" – khối kiểu tạp chí thay cho "Mẫu đang có": bài viết của tiệm + cảm nhận khách (khi có ảnh tin nhắn đã che tên trong tools/data/feedback.json) ---- */
const FEEDBACK = fs.existsSync(path.join(ROOT, 'tools/data/feedback.json')) ? JSON.parse(read('tools/data/feedback.json')).filter((f) => f.img && fs.existsSync(path.join(ROOT, f.img.replace(/^\//, '')))) : [];
if (!FEEDBACK.length) HIDDEN.push('Trang chủ – ô cảm nhận khách trong khối "Sau bó hoa" (chờ ảnh tin nhắn khách đã che tên: tools/data/feedback.json)');
const GIAO = fs.existsSync(path.join(ROOT, 'assets/img/giao')) ? [...new Set(fs.readdirSync(path.join(ROOT, 'assets/img/giao')).map((f) => f.split('-')[0]))].sort() : [];
const MAGAZINE = POSTS.length >= 2 ? (() => {
  const [lead, ...rest] = POSTS.slice(0, 3);
  const exc = (p) => esc(String(p.desc || '').slice(0, 150));
  return `<section class="mag" id="tn-01" aria-labelledby="mag-title">
  <div class="mag__head"><h2 id="mag-title" class="mag__t">Sau bó hoa</h2><p class="mag__sub">Chuyện về những bó hoa tiệm đã làm, và lúc hoa đến tay người nhận.</p><a class="v3-link" href="/blog/">Đọc tất cả bài viết</a></div>
  <div class="mag__grid reveal">
    <a class="mag__lead" href="/blog/${lead.slug}/"><span class="mag__img">${blogImg(lead.cover, altOf(lead, lead.cover), '(min-width:960px) 55vw, 100vw', true)}</span><span class="mag__kick">Câu chuyện từ tiệm</span><span class="mag__h">${esc(lead.h1)}</span><span class="mag__p">${exc(lead)}</span><span class="mag__go">Đọc bài</span></a>
    <div class="mag__col">${rest.map((p) => `<a class="mag__it" href="/blog/${p.slug}/"><span class="mag__img">${blogImg(p.cover, altOf(p, p.cover), '(min-width:960px) 18vw, 40vw', true)}</span><span class="mag__tx"><span class="mag__kick">Câu chuyện từ tiệm</span><span class="mag__h">${esc(p.h1)}</span><span class="mag__go">Đọc bài</span></span></a>`).join('')}
</div>
  </div>
  ${GIAO.length ? `<div class="mag__fbw gv"><div class="gv__head"><p class="mag__fbt">Lúc bó hoa đến tay</p><p class="gv__s">Ảnh thật tiệm chụp lúc trao hoa. Gần 500 bó trong năm đầu tiên.</p><a class="v3-link" href="${C.TIKTOK_URL}" target="_blank" rel="noopener">Xem thêm trên TikTok</a></div><div class="gv__row"><ul class="gv__track">${(() => { const li = (g, h) => `<li${h ? ' aria-hidden="true"' : ''}><img src="/assets/img/giao/${g}-360.webp" srcset="/assets/img/giao/${g}-360.webp 360w, /assets/img/giao/${g}-640.webp 640w" sizes="200px" width="360" height="450" alt="${h ? '' : 'Bó hoa sáp trong túi giấy lúc trao cho người nhận'}" loading="lazy" decoding="async"></li>`; return GIAO.map((g) => li(g, 0)).join('') + GIAO.map((g) => li(g, 1)).join(''); })()}</ul></div></div>` : ''}
</section>`;
})() : '';

/* ---- Các trang (tiêu đề, mô tả lấy từ tools/i18n/<lang>.json) ---- */
const PAGE_DEFS = [
  { key: 'home', path: '' },
  { key: 'gioi-thieu', path: 'gioi-thieu/' },
  { key: 'san-pham', path: 'san-pham/' },
  { key: 'tro-giup', path: 'tro-giup/', fresh: true },
  ...(POLICY_ON ? [{ key: 'chinh-sach', path: 'chinh-sach/', fresh: true }] : []),
  { key: 'lien-he', path: 'lien-he/' },
];
for (const L of LANGS) if (hasPlaceholder(I18N[L].lang_note)) HIDDEN.push(`Bản ${L}: dòng "tiệm trả lời tin nhắn bằng thứ tiếng nào"`);
if (!POLICY_ON) HIDDEN.push('Trang Chính sách (chưa có mục nào đủ thông tin)');
if (!FEEDBACK_ON) HIDDEN.push('Trang Feedback + mục Feedback trên menu (chờ ảnh tin nhắn khách — đợt 2)');
if (!WISH_ON) HIDDEN.push('Nút tim yêu thích (chờ mẫu thật có ảnh — đợt 2)');
// Bản tiếng Anh: chỉ các trang đã ổn định. Trang chưa dịch thì link về bản tiếng Việt.
const PAGE_DEFS_EN = [
  { key: 'home', path: 'en/', tpl: 'en/home' },
  { key: 'gioi-thieu', path: 'en/about/', tpl: 'en/gioi-thieu' },
  { key: 'lien-he', path: 'en/contact/', tpl: 'en/lien-he' },
];
const mkPages = (L, defs) => defs.map((d) => ({ ...d, lang: L, tpl: d.tpl || d.key, name: I18N[L][`page_${d.key}_name`], title: I18N[L][`page_${d.key}_title`], desc: I18N[L][`page_${d.key}_desc`] }));
const BLOG_PAGES = BLOG_ON ? [
  { key: 'blog', path: 'blog/', lang: 'vi', name: 'Câu chuyện từ tiệm', title: 'Câu chuyện từ tiệm hoa sáp – Quỳnh Như Florist', desc: 'Câu chuyện từ tiệm hoa sáp Quỳnh Như Florist tại Thủ Dầu Một: cận cảnh từng mẫu hoa sáp thật, cách phối màu, cách gói và cách đặt mẫu tương tự.', content: BLOG_LIST },
  ...POSTS.map((p) => ({ key: 'blog-' + p.slug, path: `blog/${p.slug}/`, lang: 'vi', name: p.title, title: p.title, desc: p.desc, content: postHTML(p), post: p })),
] : [];
const PAGES_BY_LANG = { vi: [...mkPages('vi', PAGE_DEFS), ...PRODUCT_PAGES, ...GROUP_PAGES, ...BLOG_PAGES], en: mkPages('en', PAGE_DEFS_EN) };
const PAGES = PAGES_BY_LANG.vi;
const ALL_PAGES = LANGS.flatMap((L) => PAGES_BY_LANG[L]);
const VI_PATH = { feedback: 'feedback/', ...Object.fromEntries(PAGE_DEFS.map((d) => [d.key, d.path])) };
function urlOf(L, key) {
  const pg = (PAGES_BY_LANG[L] || []).find((p) => p.key === key);
  return '/' + (pg ? pg.path : VI_PATH[key] || '');
}
for (const pg of ALL_PAGES) {
  const tl = [...pg.title].length, dl = [...pg.desc].length;
  if (tl > 60) console.warn('⚠ Tiêu đề dài hơn 60 ký tự:', pg.title);
  if (dl > 160) console.warn('⚠ Mô tả dài hơn 160 ký tự:', pg.desc);
  if (pg.fresh && (dl < 120 || dl > 155)) console.warn(`⚠ Mô tả trang ${pg.key} nên dài 120–155 ký tự (đang ${dl})`);
}

// /san-pham/ để noindex cho tới khi có mẫu thật (đang là 20 mẫu tham khảo)
const noindex = (pg) => NOINDEX_LANGS.includes(pg.lang) || (pg.key === 'san-pham' && !HAS_REAL_PRODUCTS);

/* ---- JSON-LD ---- */
const sameAs = [C.TIKTOK_URL, C.FACEBOOK_URL, C.INSTAGRAM_URL];
const florist = {
  '@type': 'Florist',
  '@id': CANONICAL + '#florist',
  name: C.SHOP_NAME,
  url: CANONICAL,
  image: SITE + '/assets/img/og-cover.jpg',
  logo: SITE + '/apple-touch-icon.png',
  telephone: C.PHONE_INTL,
  address: {
    '@type': 'PostalAddress',
    streetAddress: C.ADDRESS_STREET,
    addressLocality: C.ADDRESS_WARD,
    addressRegion: C.ADDRESS_CITY,
    addressCountry: 'VN',
  },
  areaServed: ['Thủ Dầu Một', 'Bình Dương', 'Thành phố Hồ Chí Minh'],
  sameAs,
  hasMap: MAPS_URL,
};
if (HOURS_M) florist.openingHoursSpecification = [{
  '@type': 'OpeningHoursSpecification',
  dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  opens: HOURS_M[1].padStart(5, '0'), closes: HOURS_M[2].padStart(5, '0'),
}];
if (!missing(C.EMAIL)) florist.email = C.EMAIL;
const website = { '@type': 'WebSite', '@id': CANONICAL + '#website', url: CANONICAL, name: C.SHOP_NAME, inLanguage: 'vi', publisher: { '@id': CANONICAL + '#florist' } };
function jsonld(pg) {
  const url = CANONICAL + pg.path;
  const crumbs = [{ '@type': 'ListItem', position: 1, name: I18N[pg.lang].nav_home, item: CANONICAL + (pg.lang === 'vi' ? '' : pg.lang + '/') }];
  if (pg.parent) crumbs.push({ '@type': 'ListItem', position: 2, name: pg.parent[0], item: CANONICAL + pg.parent[1] });
  if (pg.key !== 'home') crumbs.push({ '@type': 'ListItem', position: crumbs.length + 1, name: pg.name, item: url });
  const pageType = { 'gioi-thieu': 'AboutPage', 'lien-he': 'ContactPage' }[pg.key] || (pg.items ? 'CollectionPage' : 'WebPage');
  const graph = [
    florist, website,
    { '@type': pageType, '@id': url + '#webpage', url, name: pg.title, description: pg.desc, inLanguage: pg.lang, isPartOf: { '@id': CANONICAL + '#website' }, about: { '@id': CANONICAL + '#florist' } },
    { '@type': 'BreadcrumbList', itemListElement: crumbs },
  ];
  if (pg.post) graph.push({
    '@type': 'BlogPosting', '@id': url + '#post', headline: pg.post.title, description: pg.post.desc, inLanguage: 'vi',
    image: `${SITE}/assets/img/blog/${pg.post.cover}-800.webp`, mainEntityOfPage: { '@id': url + '#webpage' },
    author: { '@id': CANONICAL + '#florist' }, publisher: { '@id': CANONICAL + '#florist' },
    ...(pg.post.date ? { datePublished: pg.post.date } : {}),
  });
  // Sản phẩm: chưa có giá nên không có offers (không đủ điều kiện kết quả nhiều định dạng, nhưng giúp Google hiểu trang)
  if (pg.product) { const p = pg.product; graph.push({
    '@type': 'Product', '@id': url + '#product', name: p.name, url, sku: p.id.toUpperCase(),
    description: productLead(p),
    image: [800, 1200].filter((w) => fs.existsSync(path.join(ROOT, `assets/img/products/${p.images[0]}-${w}.webp`))).map((w) => `${SITE}/assets/img/products/${p.images[0]}-${w}.webp?v=${IMGV}`),
    category: cap(kindOf(p)), color: (p.colors || []).join(', '), material: 'Hoa sáp',
    brand: { '@type': 'Brand', name: C.SHOP_NAME }, manufacturer: { '@id': CANONICAL + '#florist' },
    mainEntityOfPage: { '@id': url + '#webpage' },
  }); }
  // FAQPage chỉ gồm các câu đang hiện trên trang
  if (pg.key === 'tro-giup' && FAQ.length) graph.push({
    '@type': 'FAQPage', '@id': url + '#faq',
    mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  });
  // Trang nhóm: CollectionPage + danh sách mẫu trong nhóm
  if (pg.items) graph.push({
    '@type': 'ItemList', '@id': url + '#danh-sach', name: pg.name, numberOfItems: pg.items.length,
    itemListElement: pg.items.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name, url: `${CANONICAL}san-pham/${p.id}/` })),
  });
  // Danh sách sản phẩm chỉ gồm mẫu thật (có ảnh)
  if (pg.key === 'san-pham' && REAL.length) graph.push({
    '@type': 'ItemList', '@id': url + '#danh-sach', name: 'Sản phẩm – Quỳnh Như Florist',
    numberOfItems: REAL.length,
    itemListElement: REAL.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name, url: `${CANONICAL}san-pham/${p.id}/` })),
  });
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}

/* ---- Ghép trang ---- */
const critical = read('assets/css/critical.css')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\.\.\/fonts\//g, '/assets/fonts/')
  .replace(/\s*\n\s*/g, '')
  .replace(/\s*([{};,>])\s*/g, '$1');

const EMAIL_ROW = missing(C.EMAIL) ? '' : `          <div><dt>EMAIL</dt><dd><a href="mailto:${esc(C.EMAIL)}">${esc(C.EMAIL)}</a></dd></div>`;
const ver = (p) => crypto.createHash('md5').update(fs.readFileSync(path.join(ROOT, p))).digest('hex').slice(0, 8);

const common = {
  SITE_URL: SITE,
  SITE_HOST: SITE.replace(/^https?:\/\//, ''),
  HERO_SRCSET, HERO_SIZES,
  CRITICAL_CSS: critical,
  PRODUCT_CARDS, FAQ_ITEMS, EMAIL_ROW, FILTERS,
  POLICY_TOC, POLICY_SECTIONS,
  GROUP_LINK: GROUP_ON ? `<p class="sec-sub"><a class="mlink" href="/hoa-sap/">Xem theo màu, loại hoa, kiểu →</a></p>` : '',
  TODAY_QUOTE: esc(TODAY_QUOTE), TODAY_CARD, SHOWCASE, PRICE_BAR, MAGAZINE,
  PHONE: C.PHONE, PHONE_DISPLAY: C.PHONE_DISPLAY, ZALO_URL: C.ZALO_URL,
  ADDRESS_FULL: esc(C.ADDRESS_FULL), HOURS: esc(C.HOURS),
  TIKTOK_URL: C.TIKTOK_URL, FACEBOOK_URL: C.FACEBOOK_URL, INSTAGRAM_URL: C.INSTAGRAM_URL,
  MAPS_URL: esc(MAPS_URL),
  ORDER_FORM: FORM_ON ? read('tools/partials/order-form.html') : '',
  STEP_ONE_CHANNEL: FORM_ON ? 'qua Zalo hoặc form' : 'qua Zalo',
};
const STYLE_ASYNC = '<link rel="stylesheet" href="/assets/css/style.css" media="print" onload="this.media=\'all\'">\n<noscript><link rel="stylesheet" href="/assets/css/style.css"></noscript>';
const STYLE_BLOCK = '<link rel="stylesheet" href="/assets/css/style.css">';

// Quét chữ khách nhìn thấy: không được còn chữ giữ chỗ, "Đang cập nhật", "hoa tươi", từ cấm
const BANNED = ['[CHƯA CÓ', 'đang cập nhật', 'hoa tươi', 'rẻ nhất', 'tốt nhất', 'số 1', 'duy nhất', '100%', 'cam kết tuyệt đối',
  'bảo hành trọn đời', 'giá sốc', 'miễn phí 100%', 'chữa lành', 'may mắn tài lộc chắc chắn'];
function scan(name, html) {
  const text = html.replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<script(?![^>]*ld\+json)[\s\S]*?<\/script>/g, ' ')
    .replace(/<[^>]+?(?:alt|title|content|aria-label|placeholder)="([^"]*)"[^>]*>/g, ' $1 ').replace(/<[^>]+>/g, ' ').toLowerCase();
  const bad = BANNED.filter((w) => text.includes(w.toLowerCase()));
  if (bad.length) throw new Error(`Trang ${name} có chữ không được hiện cho khách: ${bad.join(', ')}`);
}

const CHROME = Object.fromEntries(LANGS.map((L) => [L, chromeFor(L)]));
// Nút đổi ngôn ngữ: sang đúng trang tương ứng, chưa dịch thì về trang chủ của ngôn ngữ đó
const LANG_NAMES = { vi: 'Tiếng Việt', en: 'English', zh: '中文', ko: '한국어', ja: '日本語' };
function langLinks(pg) {
  return LANGS.map((L) => {
    const twin = PAGES_BY_LANG[L].find((p) => p.key === pg.key) || PAGES_BY_LANG[L][0];
    return `<li><a href="/${twin.path}" hreflang="${L}" lang="${L}"${L === pg.lang ? ' aria-current="true"' : ''}>${LANG_NAMES[L]}</a></li>`;
  }).join('');
}
// hreflang chỉ cho các ngôn ngữ được index
function hreflang(pg) {
  const langs = LANGS.filter((L) => !NOINDEX_LANGS.includes(L));
  if (langs.length < 2 || NOINDEX_LANGS.includes(pg.lang)) return '';
  return langs.map((L) => PAGES_BY_LANG[L].find((p) => p.key === pg.key)).filter(Boolean)
    .map((p) => `<link rel="alternate" hreflang="${p.lang}" href="${CANONICAL + p.path}">`).join('\n')
    + `\n<link rel="alternate" hreflang="x-default" href="${CANONICAL + (PAGES_BY_LANG.vi.find((p) => p.key === pg.key) || PAGES_BY_LANG.vi[0]).path}">`;
}

for (const pg of ALL_PAGES) {
  const ch = CHROME[pg.lang];
  const tokens = {
    ...common,
    ...tTokensOf(ch.T),
    UBAR: ch.UBAR, RAIL: ch.RAIL, NAV_UTIL: ch.NAV_UTIL + `\n      <ul class="nav__langs" aria-label="${esc(ch.T.lang_label)}">${langLinks(pg)}</ul>`,
    MEGA_PANELS: ch.MEGA_PANELS, WISH_BTN: ch.WISH_BTN, WISH_PANEL: ch.WISH_PANEL,
    FOOT_MENU: ch.FOOT_MENU, FOOT_HOURS: ch.FOOT_HOURS, CONTACT_HOURS: ch.CONTACT_HOURS,
    HOME_URL: ch.U('home'),
    LANG_SWITCH: `      <details class="lang"><summary class="lang__btn" aria-label="${esc(ch.T.lang_label)}: ${LANG_NAMES[pg.lang]}">${esc(ch.T.lang_cur)}<svg aria-hidden="true"><use href="#i-arrow"/></svg></summary><ul class="lang__list">${langLinks(pg)}</ul></details>`,
    HREFLANG: hreflang(pg),
    ANALYTICS: ANALYTICS_TAGS,
    IMGV,
    LANG_NOTE: ch.T.lang_note && !hasPlaceholder(ch.T.lang_note) ? `<p class="lang-note">${esc(ch.T.lang_note)}</p>` : '',
    PAGE: pg.key,
    ROBOTS: noindex(pg) ? 'noindex, follow' : 'index, follow, max-image-preview:large',
    TITLE: esc(pg.title), DESC: esc(pg.desc), CANONICAL: CANONICAL + pg.path,
    JSONLD: jsonld(pg),
    NAV_ITEMS: ch.navItems(pg.navKey || pg.key),
    QLINKS: ch.qLinks(pg.navKey || pg.key),
    // Trang chủ: CSS phần dưới tải sau (hero nằm trong CSS quan trọng); trang con: tải ngay để không nháy giao diện
    STYLE_LINK: pg.key === 'home' ? STYLE_ASYNC : STYLE_BLOCK,
    HERO_PRELOAD: pg.key === 'home' && pg.lang !== 'vi' ? `<link rel="preload" as="image" imagesrcset="${HERO_SRCSET}" imagesizes="${HERO_SIZES}" fetchpriority="high">
` : '',
    HOME_STORIES: pg.key === 'home' ? HOME_STORY : '',
    HOME_FEATURED: pg.key === 'home' && pg.lang === 'vi' ? HOME_FEATURED : '',
    HOME_SPOTLIGHT: pg.key === 'home' && pg.lang === 'vi' ? HOME_SPOTLIGHT : '',
    HOME_BAND_A, HOME_BAND_B,
    V3_GRID: pg.key === 'home' ? V3_GRID : '', V3_TRIO: pg.key === 'home' ? V3_TRIO : '',
    // Bản thử nghiệm trang chủ (mẫu chủ tiệm gửi 27/12): viên thuốc chỉ đoạn đang xem + nút Zalo trên thanh menu
    TN_PILLS: pg.key === 'home' && pg.lang === 'vi' ? `      <p class="tn-sec" aria-hidden="true"><i></i><b>00</b><span>Trang chủ</span></p>
      <a class="tn-zalo" href="${C.ZALO_URL}" target="_blank" rel="noopener">Nhắn Zalo<svg aria-hidden="true"><use href="#i-arrow"/></svg></a>
` : '',
    TN_COUNT: String(REAL.length),
    PAGE_EXTRA: pg.key === 'san-pham' ? '\n' + read('tools/partials/product-modal.html') : '',
  };
  // Bản V3: mọi trang mang lớp v3 (giao diện trắng đen tối giản)
  const headHtml = read('tools/partials/head.html').replace('class="no-js"', pg.key === 'home' && pg.lang === 'vi' ? 'class="no-js tn v3"' : 'class="no-js v3"');
  const raw = headHtml + read('tools/partials/top.html') + (pg.content || read(`tools/pages/${pg.tpl}.html`)) + read('tools/partials/bottom.html');
  // Thay nhiều lượt: phần chèn vào (popup sản phẩm, form) cũng chứa token như {{ZALO_URL}}
  let out = raw;
  for (let pass = 0; pass < 3 && /\{\{[A-Za-z0-9_-]+\}\}/.test(out); pass++) {
    out = out.replace(/\{\{([A-Za-z0-9_-]+)\}\}/g, (m, k) => {
      if (!(k in tokens)) throw new Error(`Thiếu token ${k} (${pg.key})`);
      return tokens[k];
    });
  }
  if (out.includes('{{')) throw new Error(`Còn token chưa thay trong trang ${pg.key}: ` + out.match(/\{\{[^}]*\}\}/)[0]);
  scan(pg.path || 'home', out);
  // Gắn ?v=<mã> vào file tĩnh để cache dài hạn mà vẫn cập nhật ngay khi sửa
  for (const f of ['assets/css/style.css', 'assets/js/config.js', 'assets/js/products.js', 'assets/js/main.js', 'assets/data/loi-chuc.json']) {
    out = out.split(`"/${f}"`).join(`"/${f}?v=${ver(f)}"`);
  }
  if (pg.path) fs.mkdirSync(path.join(ROOT, pg.path), { recursive: true });
  write(pg.path + 'index.html', out);
}

/* ---- Trang cũ /giai-phap/ → /tro-giup/ ---- */
// Chuyển hướng 301 phía máy chủ bằng _redirects (Cloudflare Workers static assets);
// tệp HTML dưới đây chỉ là dự phòng nếu _redirects không chạy.
write('_redirects', `/giai-phap /tro-giup/ 301
/giai-phap/ /tro-giup/ 301
`);
fs.mkdirSync(path.join(ROOT, 'giai-phap'), { recursive: true });
write('giai-phap/index.html', `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<title>Trợ giúp – Quỳnh Như Florist</title>
<meta name="robots" content="noindex, follow">
<link rel="canonical" href="${CANONICAL}tro-giup/">
<meta http-equiv="refresh" content="0; url=/tro-giup/">
<script>location.replace('/tro-giup/' + location.hash);</script>
</head>
<body><p><a href="/tro-giup/">Trang Giải pháp đã chuyển sang Trợ giúp</a></p></body>
</html>
`);
if (!POLICY_ON && fs.existsSync(path.join(ROOT, 'chinh-sach/index.html'))) fs.rmSync(path.join(ROOT, 'chinh-sach/index.html'));

const today = new Date().toISOString().slice(0, 10);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${ALL_PAGES.filter((pg) => !noindex(pg)).map((pg) => `  <url>
    <loc>${CANONICAL + pg.path}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${pg.path ? '0.8' : '1.0'}</priority>
  </url>`).join('\n')}
</urlset>
`);
// IndexNow: tệp khoá ở gốc web (tools/indexnow.mjs gửi danh sách URL trong sitemap)
for (const f of fs.readdirSync(ROOT)) if (/^[a-f0-9]{32}\.txt$/.test(f) && f !== `${C.INDEXNOW_KEY}.txt`) fs.unlinkSync(path.join(ROOT, f));
if (/^[a-f0-9]{32}$/.test(C.INDEXNOW_KEY || '')) write(`${C.INDEXNOW_KEY}.txt`, C.INDEXNOW_KEY);
write('robots.txt', `User-agent: *
Allow: /

Sitemap: ${SITE}/sitemap.xml
`);

// 404 dùng chung CSS quan trọng
const page404 = read('tools/404.template.html').replace('{{CRITICAL_CSS}}', critical).replace(/\{\{ZALO_URL\}\}/g, C.ZALO_URL).replace(/\{\{PHONE_DISPLAY\}\}/g, C.PHONE_DISPLAY);
scan('404', page404);
write('404.html', page404);

if (!FORM_ON) console.log('ℹ Form đặt hoa đang TẠM ẨN (ORDER_FORM_ENABLED: false)');
if (missing(C.SITE_URL) || /example\.com/.test(C.SITE_URL)) console.warn('⚠ Chưa có tên miền thật — đang dùng', C.SITE_URL);
console.log(`ℹ Ngôn ngữ: ${LANGS.join(', ')} (noindex: ${NOINDEX_LANGS.join(', ') || 'không'})`);
if (SEO_REPORT.length) {
  console.log('\nℹ Checklist SEO 8 bước cho bài blog:');
  for (const [p, r] of SEO_REPORT) {
    console.log(`   ${r.every((x) => x.ok) ? '✅' : '❌'} ${p.slug}`);
    r.forEach((x, i) => console.log(`      ${x.ok ? '✓' : '✗'} ${i + 1}. ${SEO_STEPS[i]}${x.ok ? '' : ' — ' + x.why}`));
  }
}
if (HIDDEN.length) {
  console.log(`\nℹ ${HIDDEN.length} khối đang ẨN vì thiếu thông tin (xem MISSING-INFO.md):`);
  HIDDEN.forEach((h) => console.log('   – ' + h));
}
