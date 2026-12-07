// Các hàm render thuần (data -> chuỗi HTML). Dùng chung cho trình duyệt và scripts/build.mjs (prerender).

export const esc = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const vnd = (n) => new Intl.NumberFormat('vi-VN').format(n) + '₫';

export const discountPct = (p) => (p.compareAt && p.compareAt > p.price ? Math.round((1 - p.price / p.compareAt) * 100) : 0);

/** Ảnh: đường dẫn tương đối -> CDN Shopify cũ; '/assets/...' hoặc 'http...' dùng nguyên. */
export function imgUrl(site, src, width) {
  if (!src) return '';
  if (src.startsWith('/') || src.startsWith('http')) return src;
  const u = site.imageBase + src;
  return width ? u + (u.includes('?') ? '&' : '?') + 'width=' + width : u;
}

export function absUrl(site, src) {
  const u = imgUrl(site, src);
  return u.startsWith('http') ? u : site.url + u;
}

export function img(site, src, alt, { w = 600, h = 600, sizes = '(min-width:900px) 25vw, 50vw', eager = false } = {}) {
  let srcset = '';
  if (src.startsWith('/assets/') && src.endsWith('.webp')) {
    srcset = ` srcset="${src.replace('.webp', '-480.webp')} 480w, ${src} 1200w" sizes="${sizes}"`;
  } else if (!src.startsWith('/') && !src.startsWith('http')) {
    srcset = ` srcset="${imgUrl(site, src, 480)} 480w, ${imgUrl(site, src, 900)} 900w, ${imgUrl(site, src, 1400)} 1400w" sizes="${sizes}"`;
  }
  const loading = eager ? 'eager" fetchpriority="high' : 'lazy';
  return `<img src="${esc(imgUrl(site, src, w))}"${srcset} alt="${esc(alt)}" width="${w}" height="${h}" loading="${loading}" decoding="async">`;
}

const ICON = {
  facebook: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H7.9v3h2.6V21z"/></svg>',
  messenger: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M12 2C6.5 2 2 6.2 2 11.4c0 2.9 1.4 5.5 3.6 7.2V22l3.3-1.8c1 .3 2 .4 3.1.4 5.5 0 10-4.2 10-9.4S17.500 2 12 2zm1 12.600-2.500-2.700-4.900 2.700 5.400-5.700 2.600 2.700 4.800-2.700z"/></svg>',
  shopee: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M12 2a4 4 0 0 0-4 4H4.500l-1 15a1 1 0 0 0 1 1h15a1 1 0 0 0 1-1l-1-15H16a4 4 0 0 0-4-4zm0 2a2 2 0 0 1 2 2h-4a2 2 0 0 1 2-2zm.2 6c1.500 0 2.600.7 2.800 1.800h-1.500c-.1-.4-.6-.6-1.300-.6-.7 0-1.100.3-1.100.7 0 1 3.900.4 3.900 2.900 0 1.300-1.200 2.100-2.900 2.100-1.600 0-2.800-.7-3-2h1.500c.2.600.7.800 1.500.8.800 0 1.300-.3 1.300-.8 0-1.100-3.900-.4-3.900-2.800 0-1.200 1.100-2.100 2.700-2.100z"/></svg>',
  search: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="m20 20-3.5-3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  menu: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
};

/* ---------- Layout ---------- */

export function layout(site, collections, main) {
  const s = site.social;
  const navCols = collections.map((c) => `<li><a href="/collections/${c.slug}">${esc(c.title)}</a></li>`).join('');
  return `
<a class="skip" href="#main">Chuyển đến nội dung</a>
<div class="announce">${esc(site.announcement)}</div>
<header class="site-header">
  <div class="wrap header-row">
    <button class="icon-btn menu-btn" type="button" data-toggle-menu aria-label="Mở menu" aria-expanded="false" aria-controls="nav">${ICON.menu}</button>
    <a class="logo" href="/" aria-label="${esc(site.name)} – Trang chủ"><img src="${esc(site.logo)}" alt="${esc(site.name)}" width="64" height="64" decoding="async"></a>
    <nav id="nav" class="nav" aria-label="Chính">
      <ul>
        <li><a href="/" data-nav="/">Trang chủ</a></li>
        <li><a href="/collections/all" data-nav="/collections">Catalog</a></li>
        <li><a href="/pages/contact" data-nav="/pages/contact">Liên hệ</a></li>
        <li><a href="${esc(s.shopee)}" rel="noopener nofollow" target="_blank">Shopee ↗</a></li>
      </ul>
    </nav>
    <form class="search" action="/search" method="get" role="search">
      <label class="sr" for="q">Tìm kiếm sản phẩm</label>
      <input id="q" name="q" type="search" placeholder="Tìm sản phẩm…" autocomplete="off">
      <button class="icon-btn" type="submit" aria-label="Tìm kiếm">${ICON.search}</button>
    </form>
  </div>
</header>
<main id="main" tabindex="-1">${main}</main>
<footer class="site-footer">
  <div class="wrap footer-grid">
    <div>
      <p class="footer-title">${esc(site.name)}</p>
      <p>${esc(site.tagline)}. Tận tâm chăm sóc, trọn vẹn niềm tin.</p>
    </div>
    <div>
      <p class="footer-title">Danh mục</p>
      <ul>${navCols}</ul>
    </div>
    <div>
      <p class="footer-title">Liên hệ</p>
      <ul class="social">
        <li><a href="${esc(s.facebook)}" rel="noopener" target="_blank" aria-label="Facebook" title="Facebook">${ICON.facebook}</a></li>
        <li><a href="${esc(s.messenger)}" rel="noopener" target="_blank" aria-label="Messenger" title="Messenger">${ICON.messenger}</a></li>
        <li><a href="${esc(s.shopee)}" rel="noopener nofollow" target="_blank" aria-label="Shopee" title="Shopee">${ICON.shopee}</a></li>
      </ul>
      <p><a href="/policies/privacy-policy">Chính sách quyền riêng tư</a></p>
    </div>
  </div>
  <div class="wrap copy">© ${new Date().getFullYear()} <a href="/">${esc(site.name)}</a>. Sản phẩm mỹ phẩm không phải là thuốc và không có tác dụng thay thế thuốc chữa bệnh.</div>
</footer>`;
}

/* ---------- Thành phần ---------- */

export function priceBlock(p) {
  const pct = discountPct(p);
  return `<span class="price">
    <span class="price-now">${vnd(p.price)}</span>
    ${pct ? `<s class="price-old">${vnd(p.compareAt)}</s>` : ''}
  </span>`;
}

export function productCard(site, p) {
  const pct = discountPct(p);
  const badge = !p.available ? '<span class="badge badge-out">Đã bán hết</span>' : pct ? `<span class="badge">-${pct}%</span>` : '';
  const second = p.images[1];
  return `<article class="card${p.available ? '' : ' is-out'}">
  <a class="card-media" href="/products/${p.slug}" aria-label="${esc(p.title)}">
    ${img(site, p.images[0], p.title)}
    ${second ? `<span class="card-alt">${img(site, second, '', { })}</span>` : ''}
    ${badge}
  </a>
  <h3 class="card-title"><a href="/products/${p.slug}">${esc(p.title)}</a></h3>
  ${priceBlock(p)}
</article>`;
}

const grid = (site, products) => `<div class="grid">${products.map((p) => productCard(site, p)).join('')}</div>`;

function sectionHead(title, link) {
  return `<div class="section-head"><h2>${esc(title)}</h2>${link ? `<a class="more" href="${link}">Xem tất cả →</a>` : ''}</div>`;
}

function collectionCard(site, c) {
  return `<a class="cat" href="/collections/${c.slug}">
    ${img(site, c.image, c.title, { w: 600, h: 400, sizes: '(min-width:900px) 20vw, 50vw' })}
    <span class="cat-title">${esc(c.title)}</span>
  </a>`;
}

const breadcrumbs = (items) =>
  `<nav class="crumbs" aria-label="Breadcrumb"><ol>${items
    .map((i, n) => (n === items.length - 1 ? `<li aria-current="page">${esc(i.name)}</li>` : `<li><a href="${i.url}">${esc(i.name)}</a></li>`))
    .join('')}</ol></nav>`;

const orderCtas = (site, p, { large = false } = {}) =>
  p.available
    ? `<div class="cta-row">
        <a class="btn btn-primary${large ? ' btn-lg' : ''}" href="${esc(site.social.shopee)}" target="_blank" rel="noopener nofollow">Mua trên Shopee</a>
        <a class="btn btn-ghost${large ? ' btn-lg' : ''}" href="${esc(site.social.messenger)}" target="_blank" rel="noopener">Nhắn Messenger để đặt hàng</a>
      </div>`
    : `<div class="cta-row"><a class="btn btn-ghost btn-lg" href="${esc(site.social.messenger)}" target="_blank" rel="noopener">Nhắn Messenger hỏi ngày có hàng</a></div>`;

/* ---------- Views (trả về HTML của <main>) ---------- */

export function homeView({ site, products, collections }) {
  const bySlug = Object.fromEntries(products.map((p) => [p.slug, p]));
  const pick = (slugs) => slugs.map((s) => bySlug[s]).filter(Boolean);
  const cats = site.home.featuredCollections.map((s) => collections.find((c) => c.slug === s)).filter(Boolean);
  const h = site.hero;
  return `
<section class="hero">
  ${img(site, h.image, h.badge, { w: 1600, h: 596, sizes: '100vw', eager: true })}
  <div class="hero-copy wrap">
    <span class="hero-badge">${esc(h.badge)}</span>
    <h1>${esc(h.title)}</h1>
    <p>${esc(h.subtitle)}</p>
    <a class="btn btn-primary btn-lg" href="/collections/mydaybe">Khám phá Mydaybe</a>
  </div>
</section>

<section class="wrap section brand">
  <h2>Mydaybe – dược mỹ phẩm Việt</h2>
  <p>${esc(site.brand.text)}</p>
</section>

<section class="wrap section">
  ${sectionHead('Bán chạy nhất', '/collections/mydaybe')}
  ${grid(site, pick(site.home.bestSellers))}
</section>

<section class="wrap section">
  ${sectionHead('Danh mục hàng đầu')}
  <div class="cats">${cats.map((c) => collectionCard(site, c)).join('')}</div>
</section>

<section class="wrap section">
  ${sectionHead('Hàng mới về', '/collections/all')}
  ${grid(site, pick(site.home.newArrivals))}
</section>

<section class="band">
  <div class="wrap band-row">
    <div><h2>Cần tư vấn chọn sản phẩm?</h2><p>Nhắn UK Beauty để được gợi ý quy trình phù hợp với làn da của bạn.</p></div>
    <a class="btn btn-light btn-lg" href="${esc(site.social.messenger)}" target="_blank" rel="noopener">Chat Messenger</a>
  </div>
</section>`;
}

export function collectionView({ site, products }, collection) {
  const list = collection.slug === 'all' ? products : collection.products.map((s) => products.find((p) => p.slug === s)).filter(Boolean);
  return `
<div class="wrap section">
  ${breadcrumbs([{ name: 'Trang chủ', url: '/' }, { name: collection.title }])}
  <header class="page-head">
    <h1>${esc(collection.title)}</h1>
    ${collection.description ? `<p class="lead">${esc(collection.description)}</p>` : ''}
    <p class="muted">${list.length} sản phẩm</p>
  </header>
  ${grid(site, list)}
</div>`;
}

export function productView({ site, products, collections }, p) {
  const crumbCol = collections.find((c) => c.slug !== 'mydaybe' && c.products.includes(p.slug)) || collections[0];
  const related = (collections.find((c) => c.slug === crumbCol.slug)?.products || [])
    .filter((s) => s !== p.slug)
    .map((s) => products.find((x) => x.slug === s))
    .filter(Boolean)
    .slice(0, 4);
  const pct = discountPct(p);
  return `
<div class="wrap section product">
  ${breadcrumbs([{ name: 'Trang chủ', url: '/' }, { name: crumbCol.title, url: '/collections/' + crumbCol.slug }, { name: p.title }])}
  <div class="product-grid">
    <div class="gallery" data-gallery>
      <div class="gallery-main">${img(site, p.images[0], p.title, { w: 900, h: 900, sizes: '(min-width:900px) 50vw, 100vw', eager: true })}</div>
      ${p.images.length > 1 ? `<ul class="thumbs">${p.images
        .map(
          (src, i) => `<li><button type="button" class="thumb${i === 0 ? ' is-active' : ''}" data-full="${esc(imgUrl(site, src, 900))}" data-src-set="${esc(src.startsWith('/') ? src : '')}" aria-label="Xem ảnh ${i + 1}">${img(site, src, '', { w: 120, h: 120, sizes: '80px' })}</button></li>`
        )
        .join('')}</ul>` : ''}
    </div>
    <div class="info">
      <p class="eyebrow">Mydaybe · ${esc(p.type)}</p>
      <h1>${esc(p.title)}</h1>
      <div class="price-line">${priceBlock(p)}${pct ? `<span class="badge badge-inline">Giảm ${pct}%</span>` : ''}</div>
      <p class="stock ${p.available ? 'in' : 'out'}">${p.available ? 'Còn hàng' : 'Đã bán hết'}</p>
      <p class="lead">${esc(p.summary)}</p>
      ${orderCtas(site, p, { large: true })}
      <ul class="trust">
        <li>Phân phối chính hãng bởi UK Beauty – Gia Lai</li>
        <li>Tư vấn quy trình chăm sóc da qua Messenger</li>
      </ul>
    </div>
  </div>
  <section class="prose" aria-label="Mô tả sản phẩm">
    <h2>Mô tả sản phẩm</h2>
    ${p.description}
  </section>
  ${related.length ? `<section class="section">${sectionHead('Sản phẩm liên quan')}${grid(site, related)}</section>` : ''}
</div>`;
}

export function searchView({ site, products }, q) {
  const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  const terms = norm(q).split(/\s+/).filter(Boolean);
  const results = terms.length
    ? products.filter((p) => {
        const hay = norm([p.title, p.summary, p.type, ...(p.tags || [])].join(' '));
        return terms.every((t) => hay.includes(t));
      })
    : [];
  return `
<div class="wrap section">
  <header class="page-head">
    <h1>Tìm kiếm</h1>
    <form class="search-page" action="/search" method="get" role="search">
      <label class="sr" for="q2">Từ khóa</label>
      <input id="q2" name="q" type="search" value="${esc(q)}" placeholder="Ví dụ: retinol, kem chống nắng…">
      <button class="btn btn-primary" type="submit">Tìm</button>
    </form>
    ${terms.length ? `<p class="muted">${results.length} kết quả cho “${esc(q)}”</p>` : ''}
  </header>
  ${results.length ? grid(site, results) : terms.length ? '<p>Không tìm thấy sản phẩm phù hợp. Hãy thử từ khóa khác hoặc xem <a href="/collections/all">toàn bộ catalog</a>.</p>' : ''}
</div>`;
}

export function contactView({ site }) {
  const c = site.contact;
  const s = site.social;
  return `
<div class="wrap section narrow">
  ${breadcrumbs([{ name: 'Trang chủ', url: '/' }, { name: 'Liên hệ' }])}
  <header class="page-head"><h1>Liên hệ UK Beauty</h1><p class="lead">${esc(site.tagline)} – Chăm sóc làn da khỏe đẹp cùng tinh hoa mỹ phẩm Việt.</p></header>
  <div class="contact-grid">
    <div class="contact-card"><h2>Email</h2><p><a href="mailto:${esc(c.email)}">${esc(c.email)}</a></p></div>
    <div class="contact-card"><h2>Nhắn tin</h2><p><a href="${esc(s.messenger)}" target="_blank" rel="noopener">Messenger</a><br><a href="${esc(s.facebook)}" target="_blank" rel="noopener">Facebook Mydaybe Gia Lai</a></p></div>
    <div class="contact-card"><h2>Mua online</h2><p><a href="${esc(s.shopee)}" target="_blank" rel="noopener nofollow">Gian hàng Shopee</a></p></div>
  </div>
</div>`;
}

export function privacyView({ site }) {
  return `
<div class="wrap section narrow">
  ${breadcrumbs([{ name: 'Trang chủ', url: '/' }, { name: 'Chính sách quyền riêng tư' }])}
  <article class="prose">
    <h1>Chính sách quyền riêng tư</h1>
    <p><em>Cập nhật lần cuối: 6 tháng 12, 2026</em></p>
    <p>Website ${esc(site.name)} (${esc(site.url.replace('https://', ''))}) là trang giới thiệu sản phẩm. Trang không có tài khoản người dùng, giỏ hàng hay thanh toán trực tuyến.</p>
    <h2>Thông tin chúng tôi thu thập</h2>
    <p>Chúng tôi không trực tiếp thu thập thông tin cá nhân qua website. Máy chủ lưu trữ (Cloudflare) có thể ghi nhận dữ liệu kỹ thuật tiêu chuẩn như địa chỉ IP, loại trình duyệt và thời gian truy cập để vận hành và bảo vệ dịch vụ.</p>
    <h2>Khi bạn liên hệ hoặc đặt hàng</h2>
    <p>Khi bạn nhắn tin qua Messenger, Facebook, Shopee hoặc gửi email cho chúng tôi, thông tin bạn cung cấp (tên, số điện thoại, địa chỉ giao hàng…) được dùng để tư vấn, xử lý đơn hàng và chăm sóc sau bán. Các nền tảng đó có chính sách quyền riêng tư riêng của họ.</p>
    <h2>Liên kết bên thứ ba</h2>
    <p>Website có liên kết đến Facebook, Messenger và Shopee. Chúng tôi không kiểm soát và không chịu trách nhiệm về nội dung hay chính sách của các trang này.</p>
    <h2>Quyền của bạn</h2>
    <p>Bạn có thể yêu cầu truy cập, chỉnh sửa hoặc xóa thông tin cá nhân mà chúng tôi lưu giữ khi liên hệ qua email <a href="mailto:${esc(site.contact.email)}">${esc(site.contact.email)}</a>.</p>
    <h2>Liên hệ</h2>
    <p>Mọi thắc mắc về chính sách này, vui lòng gửi email tới <a href="mailto:${esc(site.contact.email)}">${esc(site.contact.email)}</a>.</p>
  </article>
</div>`;
}

export function notFoundView() {
  return `
<div class="wrap section narrow center">
  <h1>Không tìm thấy trang</h1>
  <p class="lead">Đường dẫn bạn truy cập không tồn tại hoặc đã được chuyển đi.</p>
  <p><a class="btn btn-primary" href="/">Về trang chủ</a> <a class="btn btn-ghost" href="/collections/all">Xem catalog</a></p>
</div>`;
}
