/* ==========================================================================
   NOVA — product.js
   Product detail page: gallery, variants, quantity, wishlist and add to bag.
   ========================================================================== */

(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const { qs, qsa, formatPrice, toast, escapeHtml, safeImageUrl, clampInt } = window.NovaUI;
    const data = window.NovaData;
    if (!data) return;

    const container = qs('#product-container');
    if (!container) return;

    const breadcrumbTitle = qs('#breadcrumb-title');
    const productId = new URLSearchParams(window.location.search).get('id');
    const product = data.products.find((p) => p.id === productId);

    if (!product) {
      container.innerHTML = `
        <div class="product-missing">
          <h2>Product not found</h2>
          <p class="text-mute">The product you asked for does not exist or was removed.</p>
          <a href="shop.html" class="btn btn--primary mt-6">Back to Shop</a>
        </div>`;
      return;
    }

    document.title = `${product.name} — NOVA`;
    if (breadcrumbTitle) breadcrumbTitle.textContent = product.name;

    const images = (product.images || []).map((img) => safeImageUrl(img, 'images/banners/hero-banner.jpg'));
    const colors = Array.isArray(product.colors) ? product.colors : [];
    const sizes = Array.isArray(product.sizes) ? product.sizes : [];

    let selectedColor = colors.length ? colors[0] : null;
    let selectedSize = sizes.length ? sizes[0] : null;

    const rating = Number(product.rating) || 0;
    const full = Math.floor(rating);
    const stars = '★'.repeat(full) + '☆'.repeat(Math.max(0, 5 - full));
    const inStock = product.stock > 0;
    const inWishlist = window.NovaWishlist ? window.NovaWishlist.isInWishlist(product.id) : false;

    container.innerHTML = `
      <div class="product-gallery" data-hero-stage>
        <div class="product-gallery__main" data-depth="14">
          <img src="${escapeHtml(images[0])}" alt="${escapeHtml(product.name)}" id="main-image" />
          <div class="product-gallery__shine" aria-hidden="true"></div>
          <span class="badge ${inStock ? 'badge--success' : 'badge--danger'} product-gallery__stock">
            ${inStock ? `In stock · ${product.stock} left` : 'Sold out'}
          </span>
        </div>
        ${images.length > 1 ? `
          <div class="product-gallery__thumbs">
            ${images.map((img, i) => `
              <button type="button" class="product-gallery__thumb ${i === 0 ? 'is-active' : ''}" data-img="${escapeHtml(img)}" aria-label="View image ${i + 1}">
                <img src="${escapeHtml(img)}" alt="" loading="lazy" />
              </button>`).join('')}
          </div>` : ''}
      </div>

      <div class="product-info">
        <span class="badge badge--accent mb-2">${escapeHtml(product.category)}</span>
        <h1>${escapeHtml(product.name)}</h1>

        <div class="product-card__rating mb-4">
          <span class="stars" aria-hidden="true">${stars}</span>
          <span>${rating.toFixed(1)} · ${escapeHtml(product.reviewCount)} reviews</span>
        </div>

        <div class="product-info__price-row">
          <span class="product-info__price">${escapeHtml(formatPrice(product.price))}</span>
          ${product.oldPrice ? `<span class="product-info__old-price">${escapeHtml(formatPrice(product.oldPrice))}</span>` : ''}
        </div>

        <p class="text-mute">${escapeHtml(product.description)}</p>

        ${colors.length ? `
          <div class="option-group">
            <span class="option-label">Color: <span id="selected-color">${escapeHtml(selectedColor)}</span></span>
            <div class="option-swatches" id="color-options">
              ${colors.map((c, i) => `<button type="button" class="swatch-btn ${i === 0 ? 'is-active' : ''}" data-option="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join('')}
            </div>
          </div>` : ''}

        ${sizes.length ? `
          <div class="option-group">
            <span class="option-label">Size: <span id="selected-size">${escapeHtml(selectedSize)}</span></span>
            <div class="option-swatches" id="size-options">
              ${sizes.map((s, i) => `<button type="button" class="swatch-btn ${i === 0 ? 'is-active' : ''}" data-option="${escapeHtml(s)}">${escapeHtml(s)}</button>`).join('')}
            </div>
          </div>` : ''}

        <div class="add-to-cart-row">
          <div class="quantity-selector">
            <button type="button" id="qty-minus" aria-label="Decrease quantity"${inStock ? '' : ' disabled'}><i class="fas fa-minus" aria-hidden="true"></i></button>
            <input type="number" id="qty-input" value="1" min="1" max="${product.stock}" aria-label="Quantity" ${inStock ? '' : 'disabled'} />
            <button type="button" id="qty-plus" aria-label="Increase quantity"${inStock ? '' : ' disabled'}><i class="fas fa-plus" aria-hidden="true"></i></button>
          </div>
          <button class="btn btn--primary btn--lg" id="add-to-cart-btn" type="button" ${inStock ? '' : 'disabled'}>
            ${inStock ? 'Add to Bag' : 'Sold Out'}
          </button>
          <button class="btn btn--secondary btn--lg wishlist-toggle ${inWishlist ? 'is-active' : ''}" id="wishlist-btn" type="button" aria-label="Add to wishlist" aria-pressed="${inWishlist ? 'true' : 'false'}">
            <i class="fas fa-heart" aria-hidden="true"></i>
          </button>
        </div>

        <ul class="product-features">
          ${(product.features || []).map((f) => `<li><i class="fas fa-circle-check" aria-hidden="true"></i> ${escapeHtml(f)}</li>`).join('')}
        </ul>

        <div class="product-perks">
          <span><i class="fas fa-truck-fast" aria-hidden="true"></i> Free shipping over $150</span>
          <span><i class="fas fa-rotate-left" aria-hidden="true"></i> 30-day easy returns</span>
          <span><i class="fas fa-shield-halved" aria-hidden="true"></i> 2-year warranty</span>
        </div>
      </div>
    `;

    /* ---------- Gallery ---------- */
    const mainImg = qs('#main-image');
    qsa('.product-gallery__thumb', container).forEach((thumb) => {
      thumb.addEventListener('click', () => {
        if (mainImg) mainImg.src = thumb.dataset.img;
        qsa('.product-gallery__thumb', container).forEach((t) => t.classList.remove('is-active'));
        thumb.classList.add('is-active');
      });
    });

    /* ---------- Variants ---------- */
    function wireOptions(groupSelector, onSelect) {
      const buttons = qsa(`${groupSelector} .swatch-btn`, container);
      buttons.forEach((btn) => {
        btn.addEventListener('click', () => {
          onSelect(btn.dataset.option);
          buttons.forEach((b) => b.classList.remove('is-active'));
          btn.classList.add('is-active');
        });
      });
    }

    if (colors.length) {
      wireOptions('#color-options', (value) => {
        selectedColor = value;
        const label = qs('#selected-color');
        if (label) label.textContent = value;
      });
    }

    if (sizes.length) {
      wireOptions('#size-options', (value) => {
        selectedSize = value;
        const label = qs('#selected-size');
        if (label) label.textContent = value;
      });
    }

    /* ---------- Quantity ---------- */
    const qtyInput = qs('#qty-input');
    qs('#qty-minus')?.addEventListener('click', () => {
      if (qtyInput) qtyInput.value = clampInt(Number(qtyInput.value) - 1, 1, product.stock, 1);
    });
    qs('#qty-plus')?.addEventListener('click', () => {
      if (qtyInput) qtyInput.value = clampInt(Number(qtyInput.value) + 1, 1, product.stock, 1);
    });
    qtyInput?.addEventListener('change', () => {
      qtyInput.value = clampInt(qtyInput.value, 1, product.stock, 1);
    });

    /* ---------- Actions ---------- */
    const addBtn = qs('#add-to-cart-btn');
    addBtn?.addEventListener('click', () => {
      const qty = clampInt(qtyInput?.value, 1, product.stock, 1);
      const ok = window.NovaCart.addToCart(product.id, qty, selectedColor, selectedSize);
      if (ok) {
        toast('Added to bag', { type: 'success' });
        addBtn.classList.add('is-added');
        setTimeout(() => addBtn.classList.remove('is-added'), 900);
      } else {
        toast('This item is sold out.', { type: 'warning' });
      }
    });

    const wishBtn = qs('#wishlist-btn');
    wishBtn?.addEventListener('click', () => {
      const isAdded = window.NovaWishlist.toggleWishlist(product.id);
      wishBtn.classList.toggle('is-active', isAdded);
      wishBtn.setAttribute('aria-pressed', isAdded ? 'true' : 'false');
      toast(isAdded ? 'Added to wishlist' : 'Removed from wishlist', { type: isAdded ? 'success' : 'info' });
    });

    /* ---------- Related products ---------- */
    const relatedSection = qs('#related-section');
    const relatedGrid = qs('#related-grid');
    const cardHtml = window.NovaProducts?.cardHtml;
    if (relatedSection && relatedGrid && cardHtml) {
      const wishlist = window.NovaWishlist ? window.NovaWishlist.getWishlist() : [];
      let related = data.products.filter((p) => p.id !== product.id && p.category === product.category);
      if (related.length < 4) {
        const extra = data.products.filter((p) => p.id !== product.id && p.isBestSeller && !related.includes(p));
        related = related.concat(extra);
      }
      related = related.slice(0, 4);
      if (related.length) {
        relatedGrid.innerHTML = related
          .map((p) => cardHtml(p, { inWishlist: wishlist.includes(p.id) }))
          .join('');
        relatedSection.hidden = false;
      }
    }

    window.NovaCinematic?.refresh?.();
  });
})();
