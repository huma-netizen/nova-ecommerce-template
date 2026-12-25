/* ==========================================================================
   NOVA — products.js
   Shop page rendering, filtering and sorting. Also exposes a shared
   product-card renderer (window.NovaProducts.cardHtml) used by home.js.
   ========================================================================== */

(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const { qs, qsa, formatPrice, escapeHtml, safeImageUrl } = window.NovaUI;
    const data = window.NovaData;
    if (!data) return;

    /* ---------- Shared card renderer ---------- */
    function cardHtml(product, opts) {
      opts = opts || {};
      const img = safeImageUrl(product.images && product.images[0], 'images/banners/hero-banner.jpg');
      const inWishlist = !!opts.inWishlist;
      const rating = Number(product.rating) || 0;
      const full = Math.floor(rating);
      const stars = '★'.repeat(full) + '☆'.repeat(Math.max(0, 5 - full));
      const id = escapeHtml(product.id);

      return `
        <article class="product-card" data-product-id="${id}" data-tilt>
          <div class="product-card__media">
            <a href="product.html?id=${encodeURIComponent(product.id)}" aria-label="${escapeHtml(product.name)}">
              <img src="${escapeHtml(img)}" alt="${escapeHtml(product.name)}" loading="lazy" />
            </a>
            <div class="product-card__glare" aria-hidden="true"></div>
            <div class="product-card__badges">
              ${product.isNew ? '<span class="badge badge--accent">New</span>' : ''}
              ${product.stock === 0 ? '<span class="badge badge--danger">Sold out</span>' : ''}
              ${product.isBestSeller ? '<span class="badge badge--ink">Best Seller</span>' : ''}
            </div>
            <div class="product-card__actions">
              <button class="icon-btn${inWishlist ? ' is-active' : ''}" data-wishlist data-product-id="${id}" aria-pressed="${inWishlist ? 'true' : 'false'}" aria-label="Add to wishlist">
                <i class="fas fa-heart" aria-hidden="true"></i>
              </button>
              ${product.stock > 0 ? `
                <button class="icon-btn" data-quick-add data-product-id="${id}" aria-label="Quick add to bag">
                  <i class="fas fa-plus" aria-hidden="true"></i>
                </button>
              ` : ''}
            </div>
          </div>
          <div class="product-card__body">
            <span class="product-card__cat">${escapeHtml(product.category)}</span>
            <h3 class="product-card__title">
              <a href="product.html?id=${encodeURIComponent(product.id)}" class="product-card__link">${escapeHtml(product.name)}</a>
            </h3>
            <div class="product-card__rating">
              <span class="stars" aria-hidden="true">${stars}</span>
              <span>${rating.toFixed(1)} · ${escapeHtml(product.reviewCount)} reviews</span>
            </div>
            <div class="product-card__price-row">
              <span class="product-card__price">${escapeHtml(formatPrice(product.price))}</span>
              ${product.oldPrice ? `<span class="product-card__price--old">${escapeHtml(formatPrice(product.oldPrice))}</span>` : ''}
            </div>
          </div>
        </article>`;
    }

    window.NovaProducts = window.NovaProducts || {};
    window.NovaProducts.cardHtml = cardHtml;

    /* ---------- Shop page only ---------- */
    const grid = qs('#shop-grid');
    if (!grid) return;

    const countEl = qs('#product-count');
    const sortSelect = qs('#sort-select');
    const catFilters = qsa('input[name="category"]');
    const priceFilters = qsa('input[name="price"]');
    const stockFilter = qs('#filter-instock');
    const clearBtn = qs('#clear-filters');

    const state = {
      category: 'all',
      price: 'all',
      sort: 'featured',
      inStockOnly: false,
    };

    // Pre-filter from URL: shop.html?category=audio
    const params = new URLSearchParams(window.location.search);
    const urlCategory = params.get('category');
    if (urlCategory && data.categories.some((c) => c.id === urlCategory)) {
      state.category = urlCategory;
      const radio = qs(`input[name="category"][value="${CSS.escape(urlCategory)}"]`);
      if (radio) radio.checked = true;
    }
    let urlSearch = (params.get('q') || '').trim().toLowerCase();
    const urlSort = params.get('sort');
    if (urlSort && ['featured', 'newest', 'price-asc', 'price-desc', 'rating'].includes(urlSort)) {
      state.sort = urlSort;
      if (sortSelect) sortSelect.value = urlSort;
    }

    function getFilteredProducts() {
      let result = [...data.products];

      if (state.category !== 'all') {
        result = result.filter((p) => p.category === state.category);
      }

      if (urlSearch) {
        result = result.filter((p) =>
          p.name.toLowerCase().includes(urlSearch) ||
          p.description.toLowerCase().includes(urlSearch) ||
          p.category.toLowerCase().includes(urlSearch)
        );
      }

      if (state.price !== 'all') {
        result = result.filter((p) => {
          if (state.price === 'under100') return p.price < 100;
          if (state.price === '100to300') return p.price >= 100 && p.price <= 300;
          if (state.price === 'over300') return p.price > 300;
          return true;
        });
      }

      if (state.inStockOnly) {
        result = result.filter((p) => p.stock > 0);
      }

      switch (state.sort) {
        case 'price-asc':
          result.sort((a, b) => a.price - b.price);
          break;
        case 'price-desc':
          result.sort((a, b) => b.price - a.price);
          break;
        case 'rating':
          result.sort((a, b) => b.rating - a.rating);
          break;
        case 'newest':
          result.sort((a, b) => (b.isNew === true) - (a.isNew === true));
          break;
        case 'featured':
        default:
          result.sort((a, b) => (b.isBestSeller === true) - (a.isBestSeller === true));
          break;
      }

      return result;
    }

    function renderProducts() {
      const products = getFilteredProducts();

      if (countEl) {
        countEl.textContent = `${products.length} product${products.length !== 1 ? 's' : ''}`;
      }

      if (products.length === 0) {
        grid.innerHTML = `
          <div class="shop-empty">
            <i class="fas fa-search text-faint" aria-hidden="true"></i>
            <h3>No products found</h3>
            <p class="text-mute">Try adjusting your filters to find what you're looking for.</p>
            <button class="btn btn--secondary mt-4" type="button" data-clear-filters>Clear all filters</button>
          </div>`;
        grid.querySelector('[data-clear-filters]')?.addEventListener('click', resetFilters);
        return;
      }

      const wishlist = window.NovaWishlist ? window.NovaWishlist.getWishlist() : [];
      grid.innerHTML = products
        .map((product) => cardHtml(product, { inWishlist: wishlist.includes(product.id) }))
        .join('');

      grid.classList.remove('is-entering');
      void grid.offsetWidth;
      grid.classList.add('is-entering');
      window.NovaCinematic?.refresh?.();
    }

    function resetFilters() {
      state.category = 'all';
      state.price = 'all';
      state.sort = 'featured';
      state.inStockOnly = false;
      urlSearch = '';
      if (window.history && window.history.replaceState) window.history.replaceState(null, '', window.location.pathname);

      const allCat = qs('input[name="category"][value="all"]');
      if (allCat) allCat.checked = true;
      const allPrice = qs('input[name="price"][value="all"]');
      if (allPrice) allPrice.checked = true;
      if (stockFilter) stockFilter.checked = false;
      if (sortSelect) sortSelect.value = 'featured';

      renderProducts();
    }

    catFilters.forEach((radio) => {
      radio.addEventListener('change', (e) => {
        state.category = e.target.value;
        renderProducts();
      });
    });

    priceFilters.forEach((radio) => {
      radio.addEventListener('change', (e) => {
        state.price = e.target.value;
        renderProducts();
      });
    });

    if (stockFilter) {
      stockFilter.addEventListener('change', (e) => {
        state.inStockOnly = e.target.checked;
        renderProducts();
      });
    }

    if (sortSelect) {
      sortSelect.addEventListener('change', (e) => {
        state.sort = e.target.value;
        renderProducts();
      });
    }

    clearBtn?.addEventListener('click', resetFilters);

    /* ---------- Mobile filter toggle ---------- */
    const mobileFilterBtn = qs('#mobile-filter-toggle');
    const sidebar = qs('#shop-sidebar');
    if (mobileFilterBtn && sidebar) {
      mobileFilterBtn.addEventListener('click', () => {
        sidebar.classList.toggle('is-open');
      });
    }

    renderProducts();
  });
})();
