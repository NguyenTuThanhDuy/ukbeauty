#!/usr/bin/env node
// Build tĩnh không phụ thuộc thư viện: prerender từng route thành HTML đầy đủ (SEO) + sitemap, robots, _redirects.
// Chạy: node scripts/build.mjs   →  thư mục dist/ (Cloudflare Pages: build command `node scripts/build.mjs`, output `dist`)

import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'src');
const dist = join(root, 'dist');

const readJson = async (f) => JSON.parse(await readFile(join(src, 'data', f), 'utf8'));
const { resolveRoute, headTags, layout, listRoutes } = await import(pathToFileURL(join(src, 'js', 'routes.js')).href);

const [site, products, collections] = await Promise.all([readJson('site.json'), readJson('products.json'), readJson('collections.json')]);
const data = { site, products, collections };

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
for (const dir of ['css', 'js', 'data']) await cp(join(src, dir), join(dist, dir), { recursive: true });
await cp(join(src, 'public'), dist, { recursive: true });

let shell = await readFile(join(src, 'index.html'), 'utf8');
const cssHash = createHash('sha1').update(await readFile(join(src, 'css', 'styles.css'))).digest('hex').slice(0, 8);
shell = shell.replace('__CSS_HASH__', cssHash);

function page(r, routeKey) {
  return shell
    .replace('<!--HEAD-->', headTags(r, site))
    .replace('<!--ROUTE-->', routeKey)
    .replace('<!--APP-->', layout(site, collections, r.main));
}

const routes = listRoutes(data);
for (const path of routes) {
  const r = resolveRoute(path, new URLSearchParams(), data);
  if (r.status !== 200) throw new Error(`Route ${path} không resolve được`);
  const out = path === '/' ? join(dist, 'index.html') : join(dist, path, 'index.html');
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, page(r, path));
}

// /search: shell rỗng (noindex), client tự điền kết quả theo ?q=
{
  const r = resolveRoute('/search', new URLSearchParams(), data);
  await mkdir(join(dist, 'search'), { recursive: true });
  await writeFile(join(dist, 'search', 'index.html'), page(r, '/search'));
}

// 404.html: Cloudflare Pages trả đúng HTTP 404; client router vẫn tự render route thật nếu URL hợp lệ (vd. link cũ chưa kịp redirect).
await writeFile(join(dist, '404.html'), page(resolveRoute('/__404__', new URLSearchParams(), data), '404'));

// sitemap.xml
const today = new Date().toISOString().slice(0, 10);
const prio = (p) => (p === '/' ? '1.0' : p.startsWith('/products/') ? '0.8' : p.startsWith('/collections/') ? '0.7' : '0.4');
const xmlEsc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const imgsFor = (p) => {
  const prod = p.startsWith('/products/') && products.find((x) => `/products/${x.slug}` === p);
  if (!prod) return '';
  return prod.images
    .map((i) => {
      const u = i.startsWith('http') ? i : i.startsWith('/') ? site.url + i : site.imageBase + i.split('?')[0];
      return `<image:image><image:loc>${xmlEsc(u)}</image:loc><image:title>${xmlEsc(prod.title)}</image:title></image:image>`;
    })
    .join('');
};
await writeFile(
  join(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${routes
    .map((p) => `  <url><loc>${site.url}${p === '/' ? '/' : p}</loc><lastmod>${today}</lastmod><priority>${prio(p)}</priority>${imgsFor(p)}</url>`)
    .join('\n')}\n</urlset>\n`
);

await writeFile(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /search\n\nSitemap: ${site.url}/sitemap.xml\n`);

// _redirects: giữ SEO từ URL Shopify cũ (handle có dấu tiếng Việt) sang slug mới
const lines = ['# Tự sinh bởi scripts/build.mjs – đừng sửa tay, hãy sửa src/redirects.extra.txt', ''];
for (const p of products) {
  if (p.legacyHandle && p.legacyHandle !== p.slug) {
    lines.push(`/products/${p.legacyHandle} /products/${p.slug} 301`);
    lines.push(`/products/${encodeURIComponent(p.legacyHandle)} /products/${p.slug} 301`);
  }
}
for (const c of collections) {
  for (const h of c.legacyHandles || []) {
    if (h !== c.slug) {
      lines.push(`/collections/${h} /collections/${c.slug} 301`);
      lines.push(`/collections/${encodeURIComponent(h)} /collections/${c.slug} 301`);
    }
  }
}
lines.push('/collections /collections/all 301', '/cart /collections/all 302', '/pages/avada-faqs /pages/contact 301');
try {
  lines.push('', await readFile(join(src, 'redirects.extra.txt'), 'utf8'));
} catch { /* tùy chọn */ }
await writeFile(join(dist, '_redirects'), lines.join('\n') + '\n');

console.log(`✓ Build xong: ${routes.length + 2} trang HTML → ${dist}`);
