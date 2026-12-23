// Gửi toàn bộ URL trong sitemap.xml cho IndexNow (Bing, Yandex, Naver, Seznam…).
// Chạy sau khi đã đẩy web lên và Cloudflare cập nhật xong: node tools/indexnow.mjs
// Google không dùng IndexNow — Google đọc sitemap qua robots.txt và Search Console.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'assets/js/config.js'), 'utf8'), sandbox);
const C = sandbox.window.QNF_CONFIG;
const key = C.INDEXNOW_KEY;
if (!/^[a-f0-9]{32}$/.test(key || '')) { console.error('Chưa có INDEXNOW_KEY hợp lệ trong assets/js/config.js'); process.exit(1); }
const site = C.SITE_URL.replace(/\/+$/, '');
const host = new URL(site).host;
const urlList = [...fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

// Tệp khoá phải có trên web thật trước khi gửi
const k = await fetch(`${site}/${key}.txt`);
if (!k.ok || (await k.text()).trim() !== key) { console.error(`Tệp khoá ${site}/${key}.txt chưa lên web (HTTP ${k.status}). Đẩy web lên rồi chạy lại.`); process.exit(1); }

const r = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host, key, keyLocation: `${site}/${key}.txt`, urlList }),
});
console.log(`IndexNow: gửi ${urlList.length} URL → HTTP ${r.status} ${r.statusText}`);
const body = await r.text(); if (body) console.log(body.slice(0, 500));
process.exit(r.ok ? 0 : 1);
