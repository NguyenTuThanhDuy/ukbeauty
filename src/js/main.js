// Điểm vào phía trình duyệt: SPA router (History API) + tương tác nhỏ.
// Trang đã được prerender (xem scripts/build.mjs) nên nội dung hiện ngay; JS chỉ tiếp quản việc điều hướng.

import { resolveRoute, headTags, layout, normalizePath } from './routes.js';

const app = document.getElementById('app');
let data = null;
let dataPromise = null;

function loadData() {
  dataPromise ||= Promise.all(['site', 'products', 'collections'].map((n) => fetch(`/data/${n}.json`).then((r) => r.json()))).then(
    ([site, products, collections]) => (data = { site, products, collections })
  );
  return dataPromise;
}

function applyHead(r) {
  document.head.querySelectorAll('[data-seo]').forEach((el) => el.remove());
  document.head.insertAdjacentHTML('beforeend', headTags(r, data.site));
}

function markActiveNav(path) {
  document.querySelectorAll('[data-nav]').forEach((a) => {
    const key = a.dataset.nav;
    const on = key === '/' ? path === '/' : path.startsWith(key);
    if (on) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
}

function closeMenu() {
  document.body.classList.remove('menu-open');
  document.querySelector('[data-toggle-menu]')?.setAttribute('aria-expanded', 'false');
}

async function render(url, { replace = false, scroll = true, initial = false } = {}) {
  await loadData();
  const u = new URL(url, location.origin);
  const r = resolveRoute(u.pathname, u.searchParams, data);

  if (r.redirect) return render(r.redirect, { replace: true, scroll });

  const canonicalPath = u.pathname.length > 1 ? u.pathname.replace(/\/+$/, '') : u.pathname;
  if (!initial) {
    const next = canonicalPath + u.search + u.hash;
    if (replace) history.replaceState(null, '', next);
    else if (next !== location.pathname + location.search + location.hash) history.pushState(null, '', next);
  } else if (canonicalPath !== location.pathname) {
    history.replaceState(null, '', canonicalPath + u.search + u.hash);
  }

  const main = document.getElementById('main');
  if (!main) app.innerHTML = layout(data.site, data.collections, r.main);
  else if (!(initial && app.dataset.prerendered === normalizePath(u.pathname))) main.innerHTML = r.main;

  applyHead(r);
  markActiveNav(u.pathname);
  closeMenu();
  const input = document.querySelector('.search input');
  if (input && u.pathname === '/search') input.value = u.searchParams.get('q') || '';
  if (scroll && !initial) {
    if (u.hash) document.getElementById(u.hash.slice(1))?.scrollIntoView();
    else window.scrollTo({ top: 0 });
  }
}

/* ---------- Điều hướng ---------- */

function isInternalNav(a, e) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
  if (a.target && a.target !== '_self') return false;
  if (a.hasAttribute('download') || a.origin !== location.origin) return false;
  if (/\.[a-z0-9]{2,5}$/i.test(a.pathname)) return false; // file tĩnh: sitemap.xml, ảnh…
  if (a.pathname === location.pathname && a.search === location.search && a.hash) return false; // anchor trong trang
  return true;
}

document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href]');
  if (a && isInternalNav(a, e)) {
    e.preventDefault();
    render(a.pathname + a.search + a.hash);
    return;
  }

  if (e.target.closest('[data-toggle-menu]')) {
    const open = document.body.classList.toggle('menu-open');
    document.querySelector('[data-toggle-menu]').setAttribute('aria-expanded', String(open));
    return;
  }

  const thumb = e.target.closest('.thumb');
  if (thumb) {
    const gallery = thumb.closest('[data-gallery]');
    const main = gallery.querySelector('.gallery-main img');
    main.removeAttribute('srcset');
    main.src = thumb.dataset.full;
    gallery.querySelectorAll('.thumb').forEach((t) => t.classList.toggle('is-active', t === thumb));
  }
});

document.addEventListener('submit', (e) => {
  const form = e.target.closest('form[action="/search"]');
  if (!form) return;
  e.preventDefault();
  const q = new FormData(form).get('q')?.toString().trim() || '';
  render('/search' + (q ? '?q=' + encodeURIComponent(q) : ''));
});

window.addEventListener('popstate', () => render(location.pathname + location.search + location.hash, { scroll: false }));

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeMenu();
});

// Khởi động: nếu HTML đã prerender thì chỉ nạp dữ liệu & gắn router; ngược lại (vd. 404.html) tự render theo URL hiện tại.
render(location.pathname + location.search + location.hash, { initial: true, replace: true });
