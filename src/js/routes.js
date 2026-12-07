// Bộ định tuyến thuần: (pathname, query, data) -> { status, redirect?, title, description, canonical, robots, ogImage, jsonld[], main }
// Dùng chung cho trình duyệt (SPA) và scripts/build.mjs (prerender cho SEO).

import { absUrl, esc, homeView, collectionView, productView, searchView, contactView, privacyView, notFoundView, layout } from './views.js';

export { layout };

const ALL = {
  slug: 'all',
  title: 'Catalog',
  seoTitle: 'Catalog sản phẩm Mydaybe',
  description: 'Toàn bộ sản phẩm chăm sóc da Mydaybe tại UK Beauty – serum, kem dưỡng, sữa rửa mặt, tẩy trang, chống nắng và nhiều hơn nữa.',
};

export function normalizePath(p) {
  let path = p.split('?')[0].split('#')[0];
  try { path = decodeURIComponent(path); } catch { /* giữ nguyên */ }
  if (path.length > 1) path = path.replace(/\/+$/, '');
  return path || '/';
}

const clip = (s, n = 158) => (s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…');

export function listRoutes({ products, collections }) {
  return [
    '/',
    '/collections/all',
    ...collections.map((c) => `/collections/${c.slug}`),
    ...products.map((p) => `/products/${p.slug}`),
    '/pages/contact',
    '/policies/privacy-policy',
  ];
}

export function resolveRoute(rawPath, query, data) {
  const { site, products, collections } = data;
  const path = normalizePath(rawPath);
  const base = { status: 200, robots: 'index,follow,max-image-preview:large', ogType: 'website', jsonld: [], ogImage: absUrl(site, site.ogImage) };
  const org = {
    '@context': 'https://schema.org',
    '@type': 'Store',
    '@id': site.url + '/#store',
    name: site.name,
    url: site.url,
    description: site.description,
    image: absUrl(site, site.logo),
    email: site.contact.email,
    address: { '@type': 'PostalAddress', streetAddress: site.contact.street, addressRegion: site.contact.region, addressCountry: site.contact.country },
    sameAs: [site.social.facebook],
  };
  const crumbsLd = (items) => ({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: site.url + it.url })),
  });

  if (path === '/') {
    return {
      ...base,
      title: `${site.name} – ${site.tagline} | Mỹ phẩm Mydaybe chính hãng`,
      description: site.description,
      canonical: site.url + '/',
      jsonld: [org, { '@context': 'https://schema.org', '@type': 'WebSite', name: site.name, url: site.url, potentialAction: { '@type': 'SearchAction', target: site.url + '/search?q={search_term_string}', 'query-input': 'required name=search_term_string' } }],
      main: homeView(data),
    };
  }

  if (path === '/collections' || path === '/collections/all') {
    return {
      ...base,
      title: `${ALL.seoTitle} | ${site.name}`,
      description: ALL.description,
      canonical: site.url + '/collections/all',
      jsonld: [crumbsLd([{ name: 'Trang chủ', url: '/' }, { name: ALL.title, url: '/collections/all' }])],
      main: collectionView(data, ALL),
    };
  }

  let m = path.match(/^\/collections\/(.+)$/);
  if (m) {
    const c = collections.find((x) => x.slug === m[1]);
    if (c) {
      return {
        ...base,
        title: `${c.seoTitle} | ${site.name}`,
        description: clip(c.description),
        canonical: `${site.url}/collections/${c.slug}`,
        ogImage: absUrl(site, c.image),
        jsonld: [crumbsLd([{ name: 'Trang chủ', url: '/' }, { name: c.title, url: `/collections/${c.slug}` }])],
        main: collectionView(data, c),
      };
    }
    const legacy = collections.find((x) => x.legacyHandles?.includes(m[1]));
    if (legacy) return { redirect: `/collections/${legacy.slug}` };
  }

  m = path.match(/^\/products\/(.+)$/);
  if (m) {
    const p = products.find((x) => x.slug === m[1]);
    if (p) {
      const url = `${site.url}/products/${p.slug}`;
      const col = collections.find((c) => c.slug !== 'mydaybe' && c.products.includes(p.slug)) || collections[0];
      const ld = {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: p.title,
        description: p.summary,
        image: p.images.map((i) => absUrl(site, i)),
        brand: { '@type': 'Brand', name: 'Mydaybe' },
        category: p.type,
        url,
        offers: {
          '@type': 'Offer',
          url,
          priceCurrency: 'VND',
          price: String(p.price),
          availability: p.available ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          itemCondition: 'https://schema.org/NewCondition',
          seller: { '@type': 'Organization', name: site.name },
        },
      };
      return {
        ...base,
        title: `${p.title} | ${site.name}`,
        description: clip(p.summary),
        canonical: url,
        ogType: 'product',
        ogImage: absUrl(site, p.images[0]),
        jsonld: [ld, crumbsLd([{ name: 'Trang chủ', url: '/' }, { name: col.title, url: `/collections/${col.slug}` }, { name: p.title, url: `/products/${p.slug}` }])],
        main: productView(data, p),
      };
    }
    const legacy = products.find((x) => x.legacyHandle === m[1] || x.legacyHandle === m[1].normalize('NFC'));
    if (legacy) return { redirect: `/products/${legacy.slug}` };
  }

  if (path === '/pages/contact') {
    return {
      ...base,
      title: `Liên hệ | ${site.name}`,
      description: `Liên hệ ${site.name} – ${site.tagline}. Liên hệ qua Facebook, Messenger và Shopee.`,
      canonical: site.url + '/pages/contact',
      jsonld: [org, crumbsLd([{ name: 'Trang chủ', url: '/' }, { name: 'Liên hệ', url: '/pages/contact' }])],
      main: contactView(data),
    };
  }

  if (path === '/policies/privacy-policy') {
    return {
      ...base,
      title: `Chính sách quyền riêng tư | ${site.name}`,
      description: `Chính sách quyền riêng tư của ${site.name}.`,
      canonical: site.url + '/policies/privacy-policy',
      main: privacyView(data),
    };
  }

  if (path === '/search') {
    const q = (query?.get ? query.get('q') : query?.q) || '';
    return {
      ...base,
      robots: 'noindex,follow',
      title: q ? `Tìm kiếm: ${q} | ${site.name}` : `Tìm kiếm | ${site.name}`,
      description: `Tìm kiếm sản phẩm tại ${site.name}.`,
      canonical: site.url + '/search',
      main: searchView(data, q),
    };
  }

  return {
    ...base,
    status: 404,
    robots: 'noindex,follow',
    title: `Không tìm thấy trang | ${site.name}`,
    description: 'Trang không tồn tại.',
    canonical: null,
    main: notFoundView(),
  };
}

/** Chuỗi các thẻ <head> do SPA quản lý (đều có data-seo để client thay thế khi điều hướng). */
export function headTags(r, site) {
  const t = [];
  t.push(`<title data-seo>${esc(r.title)}</title>`);
  t.push(`<meta data-seo name="description" content="${esc(r.description)}">`);
  t.push(`<meta data-seo name="robots" content="${esc(r.robots)}">`);
  if (r.canonical) t.push(`<link data-seo rel="canonical" href="${esc(r.canonical)}">`);
  t.push(`<meta data-seo property="og:site_name" content="${esc(site.name)}">`);
  t.push(`<meta data-seo property="og:locale" content="${esc(site.locale)}">`);
  t.push(`<meta data-seo property="og:type" content="${esc(r.ogType)}">`);
  t.push(`<meta data-seo property="og:title" content="${esc(r.title)}">`);
  t.push(`<meta data-seo property="og:description" content="${esc(r.description)}">`);
  if (r.canonical) t.push(`<meta data-seo property="og:url" content="${esc(r.canonical)}">`);
  if (r.ogImage) t.push(`<meta data-seo property="og:image" content="${esc(r.ogImage)}">`);
  t.push(`<meta data-seo name="twitter:card" content="summary_large_image">`);
  t.push(`<meta data-seo name="twitter:title" content="${esc(r.title)}">`);
  t.push(`<meta data-seo name="twitter:description" content="${esc(r.description)}">`);
  if (r.ogImage) t.push(`<meta data-seo name="twitter:image" content="${esc(r.ogImage)}">`);
  for (const ld of r.jsonld || []) t.push(`<script data-seo type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`);
  return t.join('\n');
}
