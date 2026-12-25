/* ==========================================================================
   NOVA — order.js
   Order confirmation and order tracking pages.
   The tracking page can show the last order or any order number saved on
   this device (?order=NOVA-XXXXXXXX). All stored values are escaped.
   ========================================================================== */

(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const { qs, formatPrice, escapeHtml, safeImageUrl } = window.NovaUI;
    const storage = window.NovaStorage;

    function isOrder(o) {
      return !!(o && typeof o === 'object' && typeof o.orderNumber === 'string' && o.orderNumber);
    }

    function readOrders() {
      const raw = storage.get('orders', []);
      const list = Array.isArray(raw) ? raw.filter(isOrder) : [];
      const last = storage.get('last_order', null);
      if (isOrder(last) && !list.some((o) => o.orderNumber === last.orderNumber)) {
        list.unshift(last);
      }
      return list;
    }

    function findOrder(code) {
      const wanted = String(code || '').trim().toUpperCase();
      if (!wanted) return null;
      return readOrders().find((o) => String(o.orderNumber).toUpperCase() === wanted) || null;
    }

    function formatDate(value) {
      const d = new Date(value);
      return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString();
    }

    const lastRaw = storage.get('last_order', null);
    const lastOrder = isOrder(lastRaw) ? lastRaw : null;

    /* ---------- Order confirmation ---------- */
    const details = qs('#order-details');
    if (details) {
      if (!lastOrder) {
        details.innerHTML = '<p class="text-mute text-center">No recent order found.</p>';
      } else {
        const customer = lastOrder.customer || {};
        const totals = lastOrder.totals || {};
        const items = Array.isArray(lastOrder.items) ? lastOrder.items : [];
        const discount = Number(totals.discount) || 0;
        const shipping = Number(totals.shipping) || 0;

        details.innerHTML = `
          <div class="detail-row">
            <span class="text-mute">Order Number</span>
            <strong class="detail-strong">${escapeHtml(lastOrder.orderNumber)}</strong>
          </div>
          <div class="detail-row">
            <span class="text-mute">Date</span>
            <span>${escapeHtml(formatDate(lastOrder.date))}</span>
          </div>
          <div class="detail-row">
            <span class="text-mute">Email</span>
            <span>${escapeHtml(customer.email || '')}</span>
          </div>
          <div class="detail-row detail-row--last">
            <span class="text-mute">Shipping To</span>
            <span>${escapeHtml([customer.address, customer.city, customer.zip].filter(Boolean).join(', '))}</span>
          </div>

          <div class="detail-heading">Items</div>
          ${items.map((item) => {
            const qty = Math.max(1, parseInt(item.quantity, 10) || 1);
            const price = Number(item.price) || 0;
            return `
              <div class="detail-row detail-row--item">
                <span>${qty}x ${escapeHtml(item.name || 'Product')}</span>
                <span>${escapeHtml(formatPrice(price * qty))}</span>
              </div>`;
          }).join('')}

          <div class="detail-row">
            <span class="text-mute">Subtotal</span>
            <span>${escapeHtml(formatPrice(Number(totals.subtotal) || 0))}</span>
          </div>
          ${discount > 0 ? `
          <div class="detail-row">
            <span class="text-mute">Discount</span>
            <span>-${escapeHtml(formatPrice(discount))}</span>
          </div>` : ''}
          <div class="detail-row">
            <span class="text-mute">Shipping</span>
            <span>${shipping === 0 ? 'Free' : escapeHtml(formatPrice(shipping))}</span>
          </div>
          <div class="detail-row detail-row--total">
            <span>Total</span>
            <span>${escapeHtml(formatPrice(Number(totals.total) || 0))}</span>
          </div>`;
      }
    }

    /* ---------- Order tracking ---------- */
    const trackingDetails = qs('#tracking-details');
    const timelineEl = qs('#timeline');
    if (!trackingDetails || !timelineEl) return;

    const params = new URLSearchParams(window.location.search);
    const requested = (params.get('order') || '').trim();
    const input = qs('#track-order-input');
    const trackForm = qs('#track-form');

    if (input) {
      const initialCode = requested || (lastOrder ? lastOrder.orderNumber : '');
      if (initialCode) input.value = initialCode;
    }

    trackForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const code = String(input ? input.value : '').trim().toUpperCase();
      if (!code) {
        trackingDetails.innerHTML = '<p class="text-center text-mute">Enter an order number to track it.</p>';
        timelineEl.style.display = 'none';
        input?.focus();
        return;
      }
      window.location.href = 'order-tracking.html?order=' + encodeURIComponent(code);
    });

    let order = null;
    if (requested) {
      order = findOrder(requested);
      if (!order) {
        trackingDetails.innerHTML = `<p class="text-center text-mute">No order found with number "<strong>${escapeHtml(requested)}</strong>". Check the number and try again.</p>`;
        timelineEl.style.display = 'none';
        window.NovaCinematic?.refresh?.();
        return;
      }
    } else {
      order = lastOrder;
      if (!order) {
        trackingDetails.innerHTML = '<p class="text-center text-mute">No recent order on this device. Enter an order number above to track it.</p>';
        timelineEl.style.display = 'none';
        window.NovaCinematic?.refresh?.();
        return;
      }
    }

    const dateText = formatDate(order.date);
    const items = Array.isArray(order.items) ? order.items : [];
    const thumb = items[0] ? safeImageUrl(items[0].image, '') : '';
    const status = String(order.status || 'processing');

    trackingDetails.innerHTML = `
      <div class="tracking-card cinematic-panel">
        ${thumb ? `<img src="${escapeHtml(thumb)}" alt="" class="tracking-card__thumb" />` : ''}
        <div>
          <span class="tracking-card__label">Order Number</span>
          <strong class="tracking-card__number">${escapeHtml(order.orderNumber)}</strong>
        </div>
        <div class="tracking-card__status">
          <span class="tracking-card__label">Status</span>
          <span class="badge badge--warning">${escapeHtml(status.charAt(0).toUpperCase() + status.slice(1))}</span>
        </div>
      </div>`;

    const steps = [
      { title: 'Order Placed', desc: `We received your order on ${dateText}`, status: 'done' },
      { title: 'Processing', desc: 'Preparing your items for shipment', status: 'active' },
      { title: 'Shipped', desc: 'Your package is on the way', status: 'pending' },
      { title: 'Delivered', desc: 'Package delivered to your address', status: 'pending' },
    ];

    timelineEl.style.display = '';
    timelineEl.innerHTML = steps.map((step, i) => `
      <div class="timeline-step is-${step.status}" data-reveal style="--reveal-delay:${i * 110}ms">
        <div class="timeline-icon">
          ${step.status === 'done' ? '<i class="fas fa-check" aria-hidden="true"></i>' : '<i class="fas fa-circle" aria-hidden="true"></i>'}
        </div>
        <div class="timeline-content">
          <h4>${escapeHtml(step.title)}</h4>
          <p>${escapeHtml(step.desc)}</p>
        </div>
      </div>`).join('');

    window.NovaCinematic?.refresh?.();
  });
})();
