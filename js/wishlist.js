/* ==========================================================================
   NOVA — wishlist.js
   Wishlist state and the wishlist.html UI.
   Clicks on [data-wishlist] are handled by the delegated handler in main.js
   (one handler only, so a click cannot toggle twice).
   Depends on: storage.js, ui.js, data.js, cart.js
   ========================================================================== */

(function () {
  'use strict';

  const { qs, formatPrice, toast, escapeHtml, safeImageUrl } = window.NovaUI;
  const storage = window.NovaStorage;
  const data = window.NovaData;

  const WISHLIST_KEY = 'wishlist';

  /* ---------- Core Logic ---------- */

  function findProduct(id) {
    return data.products.find((p) => p.id === id);
  }

  // Keep only known, unique product ids.
  function getWishlist() {
    const raw = storage.get(WISHLIST_KEY, []);
    if (!Array.isArray(raw)) return [];
    const seen = new Set();
    return raw.filter((id) => {
      if (typeof id !== 'string' || seen.has(id) || !findProduct(id)) return false;
      seen.add(id);
      return true;
    });
  }

  function saveWishlist(list) {
    storage.set(WISHLIST_KEY, list);
    if (window.NovaUI.updateHeaderCounters) window.NovaUI.updateHeaderCounters();
  }

  function toggleWishlist(productId) {
    if (!findProduct(productId)) return false;
    const list = getWishlist();
    const index = list.indexOf(productId);

    if (index > -1) {
      list.splice(index, 1);
      saveWishlist(list);
      return false;
    }
    list.push(productId);
    saveWishlist(list);
    return true;
  }

  function isInWishlist(productId) {
    return getWishlist().includes(productId);
  }

  function moveAllToCart() {
    const list = getWishlist();
    if (list.length === 0) return;

    let addedCount = 0;
    const remaining = [];
    list.forEach((id) => {
      const ok = window.NovaCart.addToCart(id, 1);
      if (ok) addedCount += 1;
      else remaining.push(id);
    });

    saveWishlist(remaining);

    if (addedCount > 0) {
      toast(`Moved ${addedCount} item${addedCount !== 1 ? 's' : ''} to bag`, { type: 'success' });
      renderWishlistPage();
    } else {
      toast('These items are sold out.', { type: 'warning' });
    }
  }

  /* ---------- UI Rendering ---------- */

  function renderWishlistPage() {
    const layout = qs('#wishlist-page-layout');
    if (!layout) return;

    const list = getWishlist();

    if (list.length === 0) {
      layout.innerHTML = `
        <div class="wishlist-empty cinematic-panel">
          <i class="fas fa-heart text-faint" aria-hidden="true"></i>
          <h2>Your wishlist is empty</h2>
          <p class="text-mute mt-2 mb-6">Save your favorite items here to buy them later.</p>
          <a href="shop.html" class="btn btn--primary">Explore products</a>
        </div>`;
      return;
    }

    const products = list.map(findProduct).filter(Boolean);
    const cardHtml = window.NovaProducts?.cardHtml;

    layout.innerHTML = `
      <div class="wishlist-toolbar">
        <span class="text-mute">${products.length} item${products.length !== 1 ? 's' : ''}</span>
        <button class="btn btn--secondary" id="move-all-btn" type="button">Move all to bag</button>
      </div>

      <div class="shop-grid">
        ${products.map((product) => {
          if (cardHtml) return cardHtml(product, { inWishlist: true });
          const img = safeImageUrl(product.images[0], 'images/banners/hero-banner.jpg');
          return `
            <article class="product-card" data-product-id="${escapeHtml(product.id)}" data-tilt>
              <div class="product-card__media">
                <a href="product.html?id=${encodeURIComponent(product.id)}">
                  <img src="${escapeHtml(img)}" alt="${escapeHtml(product.name)}" loading="lazy" />
                </a>
                <div class="product-card__actions" style="opacity: 1; transform: none;">
                  <button class="icon-btn is-active" data-wishlist data-product-id="${escapeHtml(product.id)}" aria-label="Remove from wishlist">
                    <i class="fas fa-heart" aria-hidden="true"></i>
                  </button>
                </div>
              </div>
              <div class="product-card__body">
                <span class="product-card__cat">${escapeHtml(product.category)}</span>
                <h3 class="product-card__title">
                  <a href="product.html?id=${encodeURIComponent(product.id)}" class="product-card__link">${escapeHtml(product.name)}</a>
                </h3>
                <div class="product-card__price-row">
                  <span class="product-card__price">${escapeHtml(formatPrice(product.price))}</span>
                </div>
              </div>
            </article>`;
        }).join('')}
      </div>
    `;

    qs('#move-all-btn')?.addEventListener('click', moveAllToCart);
    window.NovaCinematic?.refresh?.();
  }

  /* ---------- Global API ---------- */
  window.NovaWishlist = Object.freeze({
    getWishlist,
    toggleWishlist,
    isInWishlist,
    renderWishlistPage,
  });

  document.addEventListener('DOMContentLoaded', () => {
    renderWishlistPage();
  });
})();
