/* ==========================================================================
   NOVA — home.js
   Homepage sections rendered from the catalog (categories, best sellers,
   new arrivals) so images, prices and stock stay in sync with data.js.
   Depends on: data.js, products.js (cardHtml)
   ========================================================================== */

(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const { qs, escapeHtml, safeImageUrl } = window.NovaUI;
    const data = window.NovaData;
    if (!data) return;

    const cardHtml = window.NovaProducts?.cardHtml;
    const wishlist = window.NovaWishlist ? window.NovaWishlist.getWishlist() : [];

    /* ---------- Categories ---------- */
    const catGrid = qs('#home-categories');
    if (catGrid) {
      const featured = data.categories.filter((c) => ['audio', 'wearables', 'smarthome'].includes(c.id));
      catGrid.innerHTML = featured.map((c, i) => {
        const img = safeImageUrl(c.image, 'images/banners/hero-banner.jpg');
        return `
          <a href="shop.html?category=${encodeURIComponent(c.id)}" class="cat-card" data-tilt data-reveal style="--reveal-delay:${i * 90}ms">
            <img src="${escapeHtml(img)}" alt="${escapeHtml(c.name)} category" loading="lazy" />
            <div class="cat-card__content">
              <div>
                <h3 class="cat-card__title">${escapeHtml(c.name)}</h3>
                <p class="cat-card__blurb">${escapeHtml(c.blurb)}</p>
              </div>
              <div class="cat-card__icon"><i class="fas fa-arrow-right" aria-hidden="true"></i></div>
            </div>
          </a>`;
      }).join('');
    }

    /* ---------- Product grids ---------- */
    function renderGrid(selector, products) {
      const grid = qs(selector);
      if (!grid || !cardHtml) return;
      grid.innerHTML = products
        .map((p) => cardHtml(p, { inWishlist: wishlist.includes(p.id) }))
        .join('');
    }

    renderGrid('#home-bestsellers', data.products.filter((p) => p.isBestSeller).slice(0, 4));
    renderGrid('#home-new', data.products.filter((p) => p.isNew).slice(0, 4));

    window.NovaCinematic?.refresh?.();
  });
})();
