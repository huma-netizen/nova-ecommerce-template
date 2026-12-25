/* ==========================================================================
   NOVA — account.js
   Renders the account dashboard and order history.
   Only orders that belong to the signed-in email are shown.
   Every stored value is escaped before it touches innerHTML.
   Depends on: storage.js, ui.js, auth.js, data.js
   ========================================================================== */

(function () {
  'use strict';

  const MAX_ORDERS_SHOWN = 20;

  document.addEventListener('DOMContentLoaded', () => {
    const container = document.getElementById('account-dashboard');
    if (!container) return;

    const { qs, qsa, formatPrice, escapeHtml, safeImageUrl } = window.NovaUI;
    const storage = window.NovaStorage;
    const auth = window.NovaAuth;

    if (!auth || !auth.isLoggedIn()) {
      window.location.href = 'login.html';
      return;
    }

    const user = auth.getCurrentUser();
    const userEmail = String(user.email || '').toLowerCase();

    function belongsToUser(order) {
      const owner = order.accountEmail || (order.customer && order.customer.email) || '';
      return String(owner).toLowerCase() === userEmail;
    }

    /* ---------- Collect orders for this account ---------- */
    let allOrders = storage.get('orders', []);
    if (!Array.isArray(allOrders)) allOrders = [];
    allOrders = allOrders.filter((o) => o && typeof o === 'object' && o.orderNumber && belongsToUser(o));

    const lastOrder = storage.get('last_order', null);
    if (lastOrder && lastOrder.orderNumber && belongsToUser(lastOrder) && !allOrders.some((o) => o.orderNumber === lastOrder.orderNumber)) {
      allOrders.unshift(lastOrder);
    }
    allOrders = allOrders.slice(0, MAX_ORDERS_SHOWN);

    function renderOrder(order) {
      const items = Array.isArray(order.items) ? order.items : [];
      const total = Number(order.totals && order.totals.total) || 0;
      const date = new Date(order.date);
      const dateText = Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString();

      return `
        <div class="ds-panel account-order">
          <div class="account-order__head">
            <div>
              <span class="account-order__label">Order Number</span>
              <strong class="account-order__number">${escapeHtml(order.orderNumber)}</strong>
            </div>
            <div>
              <span class="account-order__label">Date</span>
              <span class="account-order__value">${escapeHtml(dateText)}</span>
            </div>
            <div>
              <span class="account-order__label">Total</span>
              <strong class="account-order__value">${escapeHtml(formatPrice(total))}</strong>
            </div>
            <div>
              <span class="badge badge--warning">${escapeHtml(order.status || 'Processing')}</span>
            </div>
          </div>

          <div class="account-order__items">
            ${items.map((item) => {
              const qty = Math.max(1, parseInt(item.quantity, 10) || 1);
              const price = Number(item.price) || 0;
              const img = safeImageUrl(item.image, 'images/banners/hero-banner.jpg');
              const variant = [item.color, item.size].filter(Boolean).map(escapeHtml).join(' · ');
              return `
                <div class="account-order__item">
                  <img src="${escapeHtml(img)}" alt="" loading="lazy" />
                  <div class="account-order__item-info">
                    <a href="product.html?id=${encodeURIComponent(String(item.productId || ''))}" class="account-order__item-name">${escapeHtml(item.name || 'Product')}</a>
                    <div class="account-order__item-meta">Qty: ${qty}${variant ? ` · ${variant}` : ''}</div>
                  </div>
                  <div class="account-order__item-price">${escapeHtml(formatPrice(price * qty))}</div>
                </div>`;
            }).join('')}
          </div>

          <div class="account-order__foot">
            <a href="order-tracking.html?order=${encodeURIComponent(order.orderNumber)}" class="btn btn--secondary btn--sm">Track Order</a>
          </div>
        </div>`;
    }

    /* ---------- Render dashboard ---------- */
    container.innerHTML = `
      <div class="account-header">
        <div>
          <h1 class="display account-title">My Account</h1>
          <p class="text-mute">Welcome back, ${escapeHtml(user.name.split(' ')[0] || 'there')}.</p>
        </div>
        <button class="btn btn--secondary" id="logout-btn" type="button"><i class="fas fa-arrow-right-from-bracket" aria-hidden="true"></i> Sign Out</button>
      </div>

      <div class="account-grid">
        <div class="ds-panel account-sidebar">
          <nav class="account-nav" aria-label="Account sections">
            <a href="#orders" class="account-nav-link is-active" data-tab="orders">Order History</a>
            <a href="#profile" class="account-nav-link" data-tab="profile">Profile Settings</a>
            <a href="wishlist.html" class="account-nav-link">My Wishlist</a>
          </nav>
        </div>

        <div>
          <div id="profile" class="ds-panel mb-6 account-profile" hidden>
            <h2 class="account-section-title">Profile Settings</h2>
            <div class="field">
              <label class="field__label" for="profile-name">Full Name</label>
              <input type="text" class="input" id="profile-name" value="${escapeHtml(user.name)}" disabled />
            </div>
            <div class="field">
              <label class="field__label" for="profile-email">Email Address</label>
              <input type="email" class="input" id="profile-email" value="${escapeHtml(user.email)}" disabled />
            </div>
            <p class="text-mute account-note">Profile editing is disabled in this demo. It needs a backend to save changes.</p>
          </div>

          <div id="orders">
            <h2 class="account-section-title">Order History</h2>
            ${allOrders.length === 0 ? `
              <div class="ds-panel account-empty">
                <i class="fas fa-box-open text-faint" aria-hidden="true"></i>
                <p class="text-mute">You haven't placed any orders with this email yet.</p>
                <a href="shop.html" class="btn btn--primary mt-4">Start Shopping</a>
              </div>
            ` : `
              <div class="account-orders">
                ${allOrders.map(renderOrder).join('')}
              </div>
            `}
          </div>
        </div>
      </div>
    `;

    /* ---------- Sidebar tabs ---------- */
    const navLinks = qsa('.account-nav-link[data-tab]', container);
    const profileSection = qs('#profile', container);
    const ordersSection = qs('#orders', container);

    navLinks.forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        navLinks.forEach((l) => l.classList.remove('is-active'));
        link.classList.add('is-active');

        const showProfile = link.dataset.tab === 'profile';
        profileSection.hidden = !showProfile;
        ordersSection.hidden = showProfile;
      });
    });

    qs('#logout-btn', container)?.addEventListener('click', () => auth.logout());
    window.NovaCinematic?.refresh?.();
  });
})();
