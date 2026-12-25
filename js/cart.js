/* ==========================================================================
   NOVA — cart.js
   Cart state, totals and the cart.html UI.
   Prices and stock are always re-read from the catalog, so a tampered
   localStorage entry cannot change what the customer pays.
   Depends on: storage.js, ui.js, data.js
   ========================================================================== */

(function () {
  'use strict';

  const { qs, qsa, formatPrice, toast, escapeHtml, safeImageUrl, clampInt } = window.NovaUI;
  const storage = window.NovaStorage;
  const data = window.NovaData;

  const CART_KEY = 'cart';
  const COUPON_KEY = 'coupon';
  const VALID_COUPON = 'WELCOME10';
  const FREE_SHIPPING_OVER = 150;
  const SHIPPING_FLAT = 15;

  /* ---------- Core Cart Logic ---------- */

  function findProduct(productId) {
    return data.products.find((p) => p.id === productId);
  }

  // Drop unknown products, clamp quantities and trust only catalog prices.
  function sanitizeCart(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    raw.forEach((entry) => {
      if (!entry || typeof entry !== 'object') return;
      const product = findProduct(entry.productId);
      if (!product || product.stock === 0) return;
      const color = product.colors && product.colors.includes(entry.color) ? entry.color : null;
      const size = product.sizes && product.sizes.includes(entry.size) ? entry.size : null;
      const variantId = `${product.id}-${color || 'default'}-${size || 'default'}`;
      const quantity = clampInt(entry.quantity, 1, product.stock, 1);
      const existing = out.find((i) => i.variantId === variantId);
      if (existing) {
        existing.quantity = Math.min(product.stock, existing.quantity + quantity);
      } else {
        out.push({
          variantId,
          productId: product.id,
          name: product.name,
          price: product.price,
          image: product.images[0],
          color,
          size,
          quantity,
        });
      }
    });
    return out;
  }

  function getCart() {
    return sanitizeCart(storage.get(CART_KEY, []));
  }

  function saveCart(cart) {
    const clean = sanitizeCart(cart);
    storage.set(CART_KEY, clean);
    if (window.NovaUI.updateHeaderCounters) window.NovaUI.updateHeaderCounters();
    if (document.getElementById('cart-page-layout')) renderCartPage();
  }

  function addToCart(productId, quantity = 1, color = null, size = null) {
    const product = findProduct(productId);
    if (!product || product.stock === 0) return false;

    const qty = clampInt(quantity, 1, product.stock, 1);
    const safeColor = product.colors && product.colors.includes(color) ? color : null;
    const safeSize = product.sizes && product.sizes.includes(size) ? size : null;

    const cart = getCart();
    const variantId = `${product.id}-${safeColor || 'default'}-${safeSize || 'default'}`;
    const existing = cart.find((item) => item.variantId === variantId);

    if (existing) {
      existing.quantity = Math.min(existing.quantity + qty, product.stock);
    } else {
      cart.push({
        variantId,
        productId: product.id,
        name: product.name,
        price: product.price,
        image: product.images[0],
        color: safeColor,
        size: safeSize,
        quantity: qty,
      });
    }

    saveCart(cart);
    return true;
  }

  function removeFromCart(variantId) {
    saveCart(getCart().filter((item) => item.variantId !== variantId));
  }

  function updateQuantity(variantId, newQty) {
    const cart = getCart();
    const item = cart.find((i) => i.variantId === variantId);
    if (!item) return;
    const product = findProduct(item.productId);
    const maxStock = product ? product.stock : 99;
    item.quantity = clampInt(newQty, 1, maxStock, 1);
    saveCart(cart);
  }

  function setCoupon(code) {
    if (code === VALID_COUPON) {
      storage.set(COUPON_KEY, code);
      return true;
    }
    if (!code) storage.remove(COUPON_KEY);
    return false;
  }

  function getCartTotals() {
    const cart = getCart();
    const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

    const coupon = storage.get(COUPON_KEY, null);
    const discount = coupon === VALID_COUPON ? subtotal * 0.10 : 0;

    const shipping = subtotal > FREE_SHIPPING_OVER || subtotal === 0 ? 0 : SHIPPING_FLAT;
    const total = Math.max(0, subtotal - discount + shipping);

    return { subtotal, discount, shipping, total, coupon: discount > 0 ? coupon : null };
  }

  /* ---------- UI Rendering ---------- */

  function renderCartPage() {
    const layout = qs('#cart-page-layout');
    if (!layout) return;

    const cart = getCart();

    if (cart.length === 0) {
      layout.innerHTML = `
        <div class="cart-empty cinematic-panel">
          <i class="fas fa-bag-shopping text-faint" aria-hidden="true"></i>
          <h2>Your bag is empty</h2>
          <p class="text-mute mt-2 mb-6">Looks like you haven't added anything yet.</p>
          <a href="shop.html" class="btn btn--primary">Continue shopping</a>
        </div>`;
      return;
    }

    const totals = getCartTotals();

    layout.innerHTML = `
      <div class="cart-items">
        ${cart.map((item, index) => `
          <div class="cart-item" style="--i:${index}">
            <div class="cart-item__media">
              <img src="${escapeHtml(safeImageUrl(item.image, 'images/banners/hero-banner.jpg'))}" alt="${escapeHtml(item.name)}" loading="lazy" />
            </div>
            <div class="cart-item__info">
              <a href="product.html?id=${encodeURIComponent(item.productId)}" class="cart-item__title">${escapeHtml(item.name)}</a>
              <div class="cart-item__variant">
                ${item.color ? `<span>Color: ${escapeHtml(item.color)}</span>` : ''}
                ${item.size ? `<span>Size: ${escapeHtml(item.size)}</span>` : ''}
              </div>
              <div class="cart-item__controls">
                <div class="quantity-selector">
                  <button type="button" data-action="decrease" data-id="${escapeHtml(item.variantId)}" aria-label="Decrease quantity"><i class="fas fa-minus" aria-hidden="true"></i></button>
                  <input type="number" value="${item.quantity}" readonly aria-label="Quantity" />
                  <button type="button" data-action="increase" data-id="${escapeHtml(item.variantId)}" aria-label="Increase quantity"><i class="fas fa-plus" aria-hidden="true"></i></button>
                </div>
                <button class="btn btn--ghost btn--sm" data-action="remove" data-id="${escapeHtml(item.variantId)}" style="color: var(--danger);">
                  <i class="fas fa-trash-can" aria-hidden="true"></i> Remove
                </button>
              </div>
            </div>
            <div class="cart-item__price">
              ${escapeHtml(formatPrice(item.price * item.quantity))}
            </div>
          </div>
        `).join('')}
      </div>

      <div class="cart-summary">
        <h3 class="cart-summary__title">Order Summary</h3>

        <div class="summary-row">
          <span>Subtotal</span>
          <span>${escapeHtml(formatPrice(totals.subtotal))}</span>
        </div>

        ${totals.discount > 0 ? `
          <div class="summary-row" style="color: var(--success);">
            <span>Discount (${escapeHtml(VALID_COUPON)})</span>
            <span>-${escapeHtml(formatPrice(totals.discount))}</span>
          </div>
        ` : ''}

        <div class="summary-row">
          <span>Shipping</span>
          <span>${totals.shipping === 0 ? 'Free' : escapeHtml(formatPrice(totals.shipping))}</span>
        </div>

        <div class="summary-row summary-row--total">
          <span>Total</span>
          <span>${escapeHtml(formatPrice(totals.total))}</span>
        </div>

        <div class="coupon-form mt-6">
          <input type="text" id="coupon-input" class="input" maxlength="24" autocomplete="off" placeholder="Coupon code (try WELCOME10)" value="${escapeHtml(totals.coupon || '')}" aria-label="Coupon code" />
          <button class="btn btn--secondary" id="apply-coupon" type="button">Apply</button>
        </div>

        <a href="checkout.html" class="btn btn--primary btn--block mt-6">Proceed to Checkout</a>
        <a href="shop.html" class="btn btn--ghost btn--block mt-2">Continue Shopping</a>
      </div>
    `;

    wireCartPageEvents();
  }

  function wireCartPageEvents() {
    qsa('#cart-page-layout [data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.action;
        const variantId = btn.dataset.id;
        const item = getCart().find((i) => i.variantId === variantId);
        if (!item) return;

        if (action === 'increase') updateQuantity(variantId, item.quantity + 1);
        if (action === 'decrease') updateQuantity(variantId, item.quantity - 1);
        if (action === 'remove') {
          removeFromCart(variantId);
          toast('Item removed from bag', { type: 'info' });
        }
      });
    });

    const applyBtn = qs('#apply-coupon');
    const couponInput = qs('#coupon-input');
    if (applyBtn && couponInput) {
      const apply = () => {
        const code = couponInput.value.trim().toUpperCase().slice(0, 24);
        if (code === VALID_COUPON) {
          setCoupon(code);
          toast('Coupon applied successfully', { type: 'success' });
          renderCartPage();
        } else if (code === '') {
          setCoupon('');
          renderCartPage();
        } else {
          toast('Invalid coupon code', { type: 'danger' });
        }
      };
      applyBtn.addEventListener('click', apply);
      couponInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') apply();
      });
    }
  }

  /* ---------- Global API ---------- */
  window.NovaCart = Object.freeze({
    getCart,
    addToCart,
    removeFromCart,
    updateQuantity,
    getCartTotals,
    renderCartPage,
  });

  document.addEventListener('DOMContentLoaded', () => {
    renderCartPage();
  });
})();
