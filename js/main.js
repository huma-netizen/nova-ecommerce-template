/* ==========================================================================
   NOVA — main.js
   Shared shell: skip link, mobile drawer, search overlay, announcement bar,
   live counters, delegated wishlist / quick-add / form handlers.
   Depends on: storage.js, ui.js, data.js (catalog scripts load after this)
   ========================================================================== */

(function () {
  'use strict';

  function getProductId(el) {
    if (!el) return null;
    if (el.dataset.productId) return el.dataset.productId;
    const card = el.closest('[data-product-id]');
    if (card) return card.dataset.productId;
    const link = el.closest('.product-card')?.querySelector('a[href^="product.html"]');
    if (!link) return null;
    return new URLSearchParams(link.search).get('id');
  }

  document.addEventListener('DOMContentLoaded', () => {
    const { qs, qsa, toast, formatPrice, escapeHtml, safeImageUrl } = window.NovaUI;
    const storage = window.NovaStorage;
    const data = window.NovaData;

    /* ---------- 1. Skip-to-content link ---------- */
    if (!qs('.skip-link')) {
      const skip = document.createElement('a');
      skip.href = '#main-content';
      skip.className = 'skip-link';
      skip.textContent = 'Skip to main content';
      document.body.insertBefore(skip, document.body.firstChild);
    }

    /* ---------- 2. Mobile Drawer ---------- */
    const drawer = qs('#mobile-drawer');
    const drawerBackdrop = qs('#mobile-drawer-backdrop');
    const openDrawerBtn = qs('#mobile-menu-btn');
    const closeDrawerBtn = qs('#mobile-drawer-close');

    function openDrawer() {
      if (!drawer) return;
      drawer.classList.add('is-open');
      drawerBackdrop?.classList.add('is-open');
      drawer.setAttribute('aria-hidden', 'false');
      openDrawerBtn?.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
      closeDrawerBtn?.focus();
    }

    function closeDrawer() {
      if (!drawer) return;
      drawer.classList.remove('is-open');
      drawerBackdrop?.classList.remove('is-open');
      drawer.setAttribute('aria-hidden', 'true');
      openDrawerBtn?.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
      openDrawerBtn?.focus();
    }

    openDrawerBtn?.addEventListener('click', openDrawer);
    closeDrawerBtn?.addEventListener('click', closeDrawer);
    drawerBackdrop?.addEventListener('click', closeDrawer);
    qsa('.drawer__link').forEach((link) => link.addEventListener('click', closeDrawer));

    /* ---------- 3. Search Overlay (safe rendering) ---------- */
    const searchOverlay = qs('#search-overlay');
    const searchTriggers = qsa('[data-search-trigger]');
    const searchCloseBtn = qs('#search-close');
    const searchInput = qs('#search-input');
    let searchBody = searchOverlay?.querySelector('.search-overlay__body');

    // Older pages did not ship a results container.
    if (searchOverlay && !searchBody) {
      searchBody = document.createElement('div');
      searchBody.className = 'search-overlay__body';
      searchOverlay.appendChild(searchBody);
    }

    let searchPreviousFocus = null;

    function openSearch() {
      if (!searchOverlay) return;
      searchPreviousFocus = document.activeElement;
      searchOverlay.classList.add('is-open');
      searchOverlay.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      setTimeout(() => searchInput?.focus(), 100);
      renderSearchResults(searchInput?.value || '');
    }

    function closeSearch() {
      if (!searchOverlay) return;
      searchOverlay.classList.remove('is-open');
      searchOverlay.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (searchInput) searchInput.value = '';
      searchPreviousFocus?.focus();
    }

    function productResultCard(p) {
      const img = safeImageUrl(p.images && p.images[0], '');
      return `
        <a href="product.html?id=${encodeURIComponent(p.id)}" class="search-result">
          <img src="${escapeHtml(img)}" alt="" loading="lazy" />
          <div class="search-result__meta">
            <div class="search-result__name">${escapeHtml(p.name)}</div>
            <div class="search-result__price">${escapeHtml(formatPrice(p.price))}</div>
          </div>
        </a>`;
    }

    function renderSearchResults(term) {
      if (!searchBody || !data) return;

      const trimmed = String(term || '').trim().toLowerCase();

      // Default state — show category shortcuts and trending products.
      if (!trimmed) {
        const cats = data.categories.map((c) =>
          `<a href="shop.html?category=${encodeURIComponent(c.id)}" class="badge badge--accent search-chip">${escapeHtml(c.name)}</a>`
        ).join('');
        const trending = data.products.filter((p) => p.isBestSeller).slice(0, 4).map(productResultCard).join('');
        searchBody.innerHTML = `
          <div class="search-panel">
            <p class="eyebrow mb-4">Popular categories</p>
            <div class="search-chips">${cats}</div>
            <p class="eyebrow mb-4">Trending products</p>
            <div class="search-grid">${trending}</div>
          </div>`;
        return;
      }

      const results = data.products.filter((p) =>
        p.name.toLowerCase().includes(trimmed) ||
        p.category.toLowerCase().includes(trimmed) ||
        p.description.toLowerCase().includes(trimmed)
      );

      const safeTerm = escapeHtml(term);

      if (results.length === 0) {
        searchBody.innerHTML = `
          <div class="search-empty">
            <i class="fas fa-search text-faint" aria-hidden="true"></i>
            <p class="text-mute">No products found for "<strong>${safeTerm}</strong>"</p>
            <p class="text-faint">Try a different keyword or browse all products.</p>
            <a href="shop.html" class="btn btn--primary mt-6">Browse all products</a>
          </div>`;
        return;
      }

      searchBody.innerHTML = `
        <div class="search-panel">
          <p class="text-mute mb-6 search-count">${results.length} result${results.length !== 1 ? 's' : ''} for "<strong>${safeTerm}</strong>"</p>
          <div class="search-grid">${results.map(productResultCard).join('')}</div>
        </div>`;
    }

    const debouncedRender = window.NovaUI.debounce((term) => renderSearchResults(term), 150);

    searchInput?.addEventListener('input', (e) => debouncedRender(e.target.value));
    searchTriggers.forEach((btn) => btn.addEventListener('click', openSearch));
    searchCloseBtn?.addEventListener('click', closeSearch);

    /* ---------- 4. Global keyboard shortcuts ---------- */
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (searchOverlay?.classList.contains('is-open')) {
          closeSearch();
          e.preventDefault();
        } else if (drawer?.classList.contains('is-open')) {
          closeDrawer();
          e.preventDefault();
        }
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openSearch();
      }
    });

    /* ---------- 5. Announcement bar ---------- */
    const announcementBar = qs('#announcement-bar');
    const announcementClose = qs('#announcement-close');
    const dismissedKey = 'announcement_dismissed';

    if (announcementBar && storage.get(dismissedKey)) {
      announcementBar.style.display = 'none';
    }

    announcementClose?.addEventListener('click', () => {
      if (announcementBar) announcementBar.style.display = 'none';
      storage.set(dismissedKey, true);
    });

    /* ---------- 6. Live counter updates ---------- */
    function updateHeaderCounters() {
      const cartCount = qs('#header-cart-count');
      const wishlistCount = qs('#header-wishlist-count');

      if (cartCount) {
        const cart = storage.get('cart', []);
        const totalItems = Array.isArray(cart)
          ? cart.reduce((sum, item) => sum + (parseInt(item.quantity, 10) || 0), 0)
          : 0;
        cartCount.textContent = totalItems;
        cartCount.style.display = totalItems > 0 ? 'inline-block' : 'none';
      }

      if (wishlistCount) {
        const wishlist = storage.get('wishlist', []);
        wishlistCount.textContent = Array.isArray(wishlist) ? wishlist.length : 0;
        wishlistCount.style.display = Array.isArray(wishlist) && wishlist.length > 0 ? 'inline-block' : 'none';
      }
    }

    updateHeaderCounters();
    window.NovaUI.setHeaderCounterUpdater(updateHeaderCounters);

    /* ---------- 7. Dropdown navigation ---------- */
    qsa('[data-dropdown-toggle]').forEach((toggle) => {
      const parent = toggle.closest('.dropdown');
      if (!parent) return;
      toggle.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const open = parent.classList.toggle('is-open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    });
    document.addEventListener('click', (e) => {
      if (e.target.closest('.dropdown')) return;
      qsa('.dropdown.is-open').forEach((dd) => {
        dd.classList.remove('is-open');
        dd.querySelector('[data-dropdown-toggle]')?.setAttribute('aria-expanded', 'false');
      });
    });

    /* ---------- 8. Demo links (only intercept placeholder links) ---------- */
    document.addEventListener('click', (e) => {
      const link = e.target.closest('[data-demo-link]');
      if (!link) return;
      const href = link.getAttribute('href');
      // Real pages keep working even if an old template still marks them as demo.
      if (href && href !== '#' && href !== 'javascript:void(0)') return;
      e.preventDefault();
      toast('This feature is coming soon.', { type: 'info' });
    });

    /* ---------- 9. Delegated product actions (wishlist + quick add) ---------- */
    document.addEventListener('click', (e) => {
      const wishBtn = e.target.closest('[data-wishlist]');
      if (wishBtn) {
        e.preventDefault();
        const id = getProductId(wishBtn);
        if (!id || !window.NovaWishlist) return;
        const isAdded = window.NovaWishlist.toggleWishlist(id);
        wishBtn.classList.toggle('is-active', isAdded);
        wishBtn.setAttribute('aria-pressed', isAdded ? 'true' : 'false');
        toast(isAdded ? 'Added to wishlist' : 'Removed from wishlist', { type: isAdded ? 'success' : 'info' });
        if (document.getElementById('wishlist-page-layout')) window.NovaWishlist.renderWishlistPage();
        return;
      }

      const addBtn = e.target.closest('[data-quick-add]');
      if (addBtn) {
        e.preventDefault();
        const id = getProductId(addBtn);
        if (!id || !window.NovaCart) return;
        const ok = window.NovaCart.addToCart(id, 1);
        if (ok) {
          toast('Added to bag', { type: 'success' });
          addBtn.classList.add('is-added');
          setTimeout(() => addBtn.classList.remove('is-added'), 900);
        } else {
          toast('This item is sold out.', { type: 'warning' });
        }
      }
    });

    /* ---------- 10. Delegated forms and small widgets ---------- */
    document.addEventListener('submit', (e) => {
      const form = e.target;
      if (!(form instanceof HTMLFormElement)) return;

      if (form.classList.contains('newsletter-form')) {
        e.preventDefault();
        const email = form.querySelector('input[type="email"]');
        if (email && email.checkValidity() && email.value.trim()) {
          toast('Subscribed successfully. Welcome to NOVA.', { type: 'success' });
          form.reset();
        } else {
          email?.reportValidity();
        }
        return;
      }

      if (form.id === 'contact-form') {
        e.preventDefault();
        if (!form.checkValidity()) {
          form.reportValidity();
          return;
        }
        toast("Message sent. We'll get back to you soon. (Demo)", { type: 'success' });
        form.reset();
      }
    });

    document.addEventListener('click', (e) => {
      const closeSidebar = e.target.closest('[data-close-sidebar]');
      if (closeSidebar) {
        closeSidebar.closest('.shop-sidebar')?.classList.remove('is-open');
      }
    });

    /* ---------- 11. Header scrolled state ---------- */
    const header = qs('.site-header');
    if (header) {
      const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 12);
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
    }
  });
})();
