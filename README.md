# NOVA — Premium Tech E-Commerce Template

A modern, fully responsive, multi-page storefront template. Pure HTML5, CSS3 and
vanilla JavaScript (ES6+). No build step, no framework, no remote images.

Included pages: Home, Shop, Product, Cart, Checkout, Order Confirmed, Order
Tracking, Wishlist, Login / Register, Account, About, Contact, FAQ and 404.

---

## Features

### Storefront
- 12-product catalog from one file (`js/data.js`) with categories, variants
  (color, size), stock, ratings, old prices and feature lists.
- Shop filters (category, price, in-stock), sorting and URL pre-filter
  (`shop.html?category=audio`, `shop.html?sort=newest`).
- Quick add, wishlist, cart with quantity limits, coupon `WELCOME10` (10% off),
  free shipping over $150, flat $15 shipping otherwise.
- Checkout with validation (email, address, Luhn card number, expiry, CVC).
  Card data is never stored. Guest checkout works; signed-in users get their
  details prefilled and the order is linked to their account.
- Order confirmation, order tracking (by last order or by order number) and
  account order history filtered by the signed-in email.
- Login / Register with salted PBKDF2-SHA-256 password hashes and a working
  "Remember me" option.
- Search overlay (Ctrl/Cmd + K), wishlist counter, cart counter, dark / light
  theme with system preference, dismissible announcement bar.
- 404 page, skip-to-content link, keyboard focus styles, ARIA labels and
  reduced-motion support.

### Cinematic 3D UI/UX
- Hero: 3D perspective stage, pointer parallax, floating glass chips, animated
  headline words, slow image zoom, light sweep, animated metric counters,
  particle canvas and an infinite feature marquee.
- Ambient film layer: animated light orbs, grid, film grain, cursor spotlight
  (desktop) and gradient scroll progress bar.
- 3D tilt product cards and category cards with moving glare.
- Scroll reveals with stagger, magnetic primary buttons, page transitions.
- Product page: tilting gallery with shine sweep, animated price gradient,
  feature checklist, stock badge and related products.
- Login page: 3D depth particle field and 3D flip card.
- `prefers-reduced-motion: reduce` turns all motion off.

---

## Security

- **All dynamic output is escaped** before it touches `innerHTML`
  (`NovaUI.escapeHtml`), including search, cart, wishlist, account, checkout
  and order pages. Image URLs are limited to local paths or `https`.
- **Cart and wishlist are sanitized on every read**: prices and stock always
  come from the catalog, so a tampered `localStorage` entry cannot change the
  total.
- **Passwords are hashed** with PBKDF2-SHA-256 and a random salt per user
  (Web Crypto). Older plain-text demo accounts are migrated on next login.
- **No inline scripts or inline event handlers.** Every script is external.
- **Strict Content Security Policy**:
  - Every page includes a CSP `<meta>` tag (works on any host).
  - `_headers` adds headers for Netlify and Cloudflare Pages (CSP, HSTS,
    `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`,
    `Permissions-Policy`, COOP, CORP policy).
- **Font Awesome 6.5.1 is pinned with Subresource Integrity (SRI)** on every
  page.
- **Order numbers** use `crypto.getRandomValues`, not `Math.random`.
- External social links use `rel="noopener noreferrer"`.

### Demo limits (read before selling as a live store)
This is a front-end template. There is no server.
- Payments are simulated. Do not take real payments without a payment
  provider and a server.
- Accounts, orders, cart and wishlist live in `localStorage`
  (`nova:<name>:v1` keys). Clearing browser data clears them.
- Password hashing protects against casual plain-text exposure only, not
  against an attacker with access to the device.
- The contact form and newsletter show a demo toast. Connect them to a real
  service before launch.
- Opening pages with `file://` is not supported because the CSP and Web Crypto
  need an `http://` or `https://` origin. Use a local server (see Setup).

---

## Setup

Open a local server in the `ecommerce -store` folder:

```bash
cd "ecommerce -store"
python -m http.server 8123 --bind 127.0.0.1
```

Open `http://127.0.0.1:8123/index.html`.
VS Code **Live Server** also works.

## Demo flow

1. Home -> Shop -> filter by category -> quick add or open a product.
2. Product -> choose color / size -> Add to Bag.
3. Cart -> apply coupon `WELCOME10` -> Proceed to Checkout.
4. Checkout -> use any valid format. For the card use a Luhn-valid test number
   such as `4242 4242 4242 4242`, a future expiry (`12/29`) and any 3-digit CVC.
5. Order Confirmed -> Track Order -> enter the order number if asked.
6. Login -> Create one -> register with 8+ characters -> Account shows the
   orders placed with that email.

---

## Customize

| What | Where |
| --- | --- |
| Products, categories, prices, stock, images | `js/data.js` |
| Brand colors, fonts, spacing, radii, shadows | `css/style.css` (`:root` tokens) |
| Motion and 3D layer | `css/cinematic.css`, `js/cinematic.js` |
| Coupon code, shipping, free-shipping threshold | `js/cart.js` (`VALID_COUPON`, `FREE_SHIPPING_OVER`, `SHIPPING_FLAT`) |
| Store name / logo | Search for `NOVA` in the `.html` files and `favicon.svg` |
| Contact details, social links, footer | Footer block of each `.html` file |
| Images | Replace files in `images/products`, `images/categories`, `images/banners` |
| Security headers | `_headers` (Netlify/Cloudflare Pages) |

If you add a new third-party script, font, style or image host, update both
the CSP `<meta>` tag in each page and the policy in `_headers`.

### Deploy
Upload the `ecommerce -store` folder to any static host: Netlify, Cloudflare
Pages, Vercel, GitHub Pages, cPanel / shared hosting.
- Netlify / Cloudflare Pages read `_headers` automatically.
- On Apache, add the same headers in `.htaccess` or ask your host to enable
  them. Meta CSP tags already work on every host.
- Serve over HTTPS.

---

## Project structure

```text
ecommerce -store/
├── index.html                 # Homepage (cinematic hero)
├── shop.html                  # Shop / Collection (?category=&sort=&q=)
├── product.html               # Product detail (?id=...) + related products
├── cart.html                  # Shopping bag
├── checkout.html              # Checkout
├── wishlist.html              # Saved items
├── about.html                 # Brand story
├── contact.html               # Contact form
├── faq.html                   # Searchable FAQ
├── login.html                 # 3D flip login / register
├── account.html               # Account dashboard
├── order-success.html         # Order confirmation
├── order-tracking.html        # Order tracking (?order=NOVA-...)
├── 404.html                   # Page not found
├── _headers                   # Security headers for static hosts
├── LICENSE.txt                # Template license
├── css/
│   ├── style.css              # Tokens, reset, components
│   ├── pages.css              # Page layouts + shared panels
│   ├── responsive.css         # Breakpoints
│   └── cinematic.css          # 3D & motion layer
├── js/
│   ├── data.js                # Product catalog
│   ├── theme-init.js          # Applies saved theme before first paint
│   ├── storage.js             # Namespaced localStorage wrapper
│   ├── ui.js                  # Toasts, modal, theme, escaping helpers
│   ├── main.js                # Shell: drawer, search, counters, delegated handlers
│   ├── home.js                # Homepage sections from catalog
│   ├── products.js            # Shop filters, sorting, shared product card
│   ├── product.js             # Product detail page
│   ├── cart.js                # Cart state and cart page
│   ├── wishlist.js            # Wishlist state and page
│   ├── checkout.js            # Validation and order creation
│   ├── order.js               # Order success and tracking pages
│   ├── auth.js                # Demo auth with salted password hashing
│   ├── account.js             # Account dashboard
│   ├── faq.js                 # FAQ accordion and search
│   └── cinematic.js           # Tilt, reveal, parallax, canvas, transitions
└── images/                    # Local product, category and banner images
```

---

## License

Single-use commercial template license. See `LICENSE.txt`.
Third-party assets: Font Awesome Free 6.5.1 (icons/fonts via cdnjs), Google
Fonts (DM Sans, Manrope under SIL OFL 1.1).
