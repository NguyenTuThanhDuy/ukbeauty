# UK Beauty – website tĩnh (HTML/CSS/JS thuần)

SPA không framework, không dependency, host miễn phí trên Cloudflare Pages.
Mỗi URL được **prerender thành HTML đầy đủ** lúc build (SEO tốt, Google đọc ngay không cần chạy JS), sau đó JS tiếp quản để chuyển trang tức thì như SPA.

## Cấu trúc

```
src/
  index.html           khung HTML dùng chung
  css/styles.css       toàn bộ giao diện (đổi màu/font ở :root)
  js/main.js           router History API, tìm kiếm, menu, gallery
  js/routes.js         URL -> {title, description, canonical, JSON-LD, nội dung}
  js/views.js          các hàm render HTML (trang chủ, danh mục, sản phẩm…)
  data/site.json       tên shop, liên hệ, link Shopee/Messenger, hero, trang chủ
  data/products.json   14 sản phẩm (giá, ảnh, mô tả)
  data/collections.json 6 danh mục
  public/              _headers, favicon… (copy nguyên vào dist/)
scripts/
  build.mjs            prerender + sitemap.xml + robots.txt + _redirects
  dev.mjs              server dev tự build lại khi sửa
  download_images.py   tải ảnh từ Shopify về, nén WebP, sửa đường dẫn JSON
```

## Chạy local

```bash
node scripts/dev.mjs        # hoặc: npm run dev  → http://localhost:8788
```

## Việc cần làm TRƯỚC khi tắt Shopify

1. **Tải ảnh về** (ảnh đang trỏ vào CDN Shopify, sẽ mất khi đóng shop):
   ```bash
   uv run scripts/download_images.py
   ```
   Script tạo `src/public/assets/…` (WebP 1200px + 480px) và tự sửa JSON.
2. Kiểm tra lại giá, tồn kho, mô tả trong `src/data/*.json`.
3. Cập nhật link Shopee từng sản phẩm nếu muốn (hiện dùng link gian hàng chung).

## Deploy Cloudflare Pages

- Kết nối repo Git → Framework preset: **None**
- Build command: `node scripts/build.mjs` · Output directory: `dist`
- Hoặc CLI: `npm run deploy` (cần `wrangler login`)
- Sau đó gắn domain `ukbeauty.org` (đổi nameserver/DNS về Cloudflare). File `_redirects` đã chuyển hướng 301 các URL Shopify cũ (`/products/<handle có dấu>`, `/collections/<handle>`) sang URL mới để giữ thứ hạng SEO.

## Thêm / sửa sản phẩm

Sửa `src/data/products.json` (thêm object mới, thêm `slug` vào `collections.json`). Mô tả dùng HTML đơn giản (`<p> <h3> <ul> <li> <strong>`). Build lại là có trang mới, có trong sitemap và JSON-LD.

## SEO đã làm sẵn

- HTML prerender từng trang; `<title>`, meta description, canonical, Open Graph, Twitter Card riêng cho mỗi URL
- JSON-LD: `Store`, `WebSite`, `Product` (giá VND, còn/hết hàng), `BreadcrumbList`
- `sitemap.xml` (kèm ảnh sản phẩm), `robots.txt`, trang 404 trả đúng HTTP 404, `/search` đặt noindex
- Ảnh có `alt`, `width/height`, lazy-load, `srcset`; không font/JS bên thứ ba → điểm Lighthouse cao
- Header bảo mật + CSP trong `src/public/_headers`

## Khác biệt so với Shopify

Không còn giỏ hàng/thanh toán, form nhận email, trang FAQ (app Avada). Khách mua qua **Shopee** hoặc **nhắn Messenger**. Cần giỏ hàng/đặt hàng trực tiếp → có thể thêm Cloudflare Pages Functions + form đặt hàng sau.

## Cần bạn kiểm tra

- Chính sách quyền riêng tư (`views.js → privacyView`) là bản mình soạn lại cho site tĩnh, thay cho bản mẫu Shopify – nên xem lại.
- Mô tả danh mục (trừ MYDAYBE) và tiêu đề SEO danh mục là nội dung mới viết.
- Slug danh mục "Others / Sản phẩm khác" đổi thành `/collections/san-pham-khac`; Ecto Toner được thêm vào danh mục MYDAYBE.
