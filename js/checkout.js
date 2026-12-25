/* ==========================================================================
   NOVA — checkout.js
   Checkout validation, order creation and cart clearing.
   Card data is validated in the browser and never stored.
   ========================================================================== */

(function () {
  'use strict';

  const MAX_ORDERS = 20;

  function randomOrderNumber() {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const bytes = new Uint8Array(8);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    let out = '';
    for (let i = 0; i < bytes.length; i++) out += alphabet[bytes[i] % alphabet.length];
    return 'NOVA-' + out;
  }

  function digitsOnly(value) {
    return String(value || '').replace(/\D/g, '');
  }

  // Luhn check for card numbers.
  function passesLuhn(number) {
    let sum = 0;
    let double = false;
    for (let i = number.length - 1; i >= 0; i--) {
      let n = parseInt(number[i], 10);
      if (double) {
        n *= 2;
        if (n > 9) n -= 9;
      }
      sum += n;
      double = !double;
    }
    return number.length >= 13 && number.length <= 19 && sum % 10 === 0;
  }

  function isValidExpiry(value) {
    const m = /^(0[1-9]|1[0-2])\s*\/\s*(\d{2})$/.exec(String(value || '').trim());
    if (!m) return false;
    const month = parseInt(m[1], 10);
    const year = 2000 + parseInt(m[2], 10);
    const now = new Date();
    const expiry = new Date(year, month, 1);
    return expiry > now;
  }

  function markInvalid(input, message, { toast, qs }) {
    const field = input.closest('.field') || input.parentElement;
    field?.classList.add('field--error');
    let err = field?.querySelector('.field__error--js');
    if (field && !err) {
      err = document.createElement('span');
      err.className = 'field__error field__error--js';
      err.setAttribute('role', 'alert');
      field.appendChild(err);
    }
    if (err) err.textContent = message;
    input.setAttribute('aria-invalid', 'true');
    toast(message, { type: 'danger' });
    input.focus();
  }

  function clearErrors(form) {
    form.querySelectorAll('.field--error').forEach((f) => f.classList.remove('field--error'));
    form.querySelectorAll('.field__error--js').forEach((e) => e.remove());
    form.querySelectorAll('[aria-invalid]').forEach((i) => i.removeAttribute('aria-invalid'));
  }

  document.addEventListener('DOMContentLoaded', () => {
    const { qs, formatPrice, toast, escapeHtml, safeImageUrl } = window.NovaUI;
    const storage = window.NovaStorage;

    const checkoutForm = qs('#checkout-form');
    if (!checkoutForm) return;

    /* ---------- Prefill for signed-in customers ---------- */
    const signedIn = window.NovaAuth?.getCurrentUser?.() || null;
    if (signedIn) {
      const emailEl = qs('#email');
      const fnameEl = qs('#fname');
      const lnameEl = qs('#lname');
      const parts = String(signedIn.name || '').trim().split(/\s+/);
      if (emailEl && !emailEl.value) emailEl.value = signedIn.email;
      if (fnameEl && !fnameEl.value) fnameEl.value = parts[0] || '';
      if (lnameEl && !lnameEl.value) lnameEl.value = parts.slice(1).join(' ') || '';
    }

    const cart = window.NovaCart.getCart();
    const totals = window.NovaCart.getCartTotals();

    if (cart.length === 0) {
      window.location.href = 'cart.html';
      return;
    }

    /* ---------- Order Summary ---------- */
    const itemsContainer = qs('#checkout-items');
    if (itemsContainer) {
      itemsContainer.innerHTML = cart.map((item) => `
        <div class="checkout-item">
          <div class="checkout-item__media">
            <img src="${escapeHtml(safeImageUrl(item.image, 'images/banners/hero-banner.jpg'))}" alt="${escapeHtml(item.name)}" loading="lazy" />
            <span class="badge badge--accent checkout-item__qty">${item.quantity}</span>
          </div>
          <div class="checkout-item__info">
            <div class="checkout-item__name">${escapeHtml(item.name)}</div>
            <div class="text-mute checkout-item__variant">${escapeHtml([item.color, item.size].filter(Boolean).join(' · '))}</div>
          </div>
          <div class="checkout-item__price">${escapeHtml(formatPrice(item.price * item.quantity))}</div>
        </div>
      `).join('');
    }

    const setSummary = (sel, text) => { const el = qs(sel); if (el) el.textContent = text; };
    setSummary('#checkout-subtotal', formatPrice(totals.subtotal));
    setSummary('#checkout-shipping', totals.shipping === 0 ? 'Free' : formatPrice(totals.shipping));
    setSummary('#checkout-total', formatPrice(totals.total));

    if (totals.discount > 0) {
      const row = qs('#checkout-discount-row');
      if (row) row.style.display = 'flex';
      if (qs('#checkout-discount')) qs('#checkout-discount').textContent = `-${formatPrice(totals.discount)}`;
    }

    /* ---------- Payment Method UI ---------- */
    const cardDetails = qs('#card-details');
    const radios = document.querySelectorAll('input[name="payment"]');

    function syncPaymentUI() {
      const selected = checkoutForm.querySelector('input[name="payment"]:checked');
      const method = selected ? selected.value : 'card';
      document.querySelectorAll('.payment-method').forEach((el) => {
        const input = el.querySelector('input[name="payment"]');
        el.classList.toggle('is-active', !!input && input.checked);
      });
      if (cardDetails) cardDetails.style.display = method === 'card' ? 'block' : 'none';
      cardDetails?.querySelectorAll('input').forEach((input) => {
        input.required = method === 'card';
      });
    }

    radios.forEach((radio) => radio.addEventListener('change', syncPaymentUI));
    syncPaymentUI();

    // Format card inputs as the customer types.
    const cardNum = qs('#card-num');
    const cardExp = qs('#card-exp');
    const cardCvc = qs('#card-cvc');

    cardNum?.addEventListener('input', () => {
      const digits = digitsOnly(cardNum.value).slice(0, 19);
      cardNum.value = digits.replace(/(.{4})/g, '$1 ').trim();
    });
    cardExp?.addEventListener('input', () => {
      let digits = digitsOnly(cardExp.value).slice(0, 4);
      if (digits.length >= 3) digits = digits.slice(0, 2) + '/' + digits.slice(2);
      cardExp.value = digits;
    });
    cardCvc?.addEventListener('input', () => {
      cardCvc.value = digitsOnly(cardCvc.value).slice(0, 4);
    });

    /* ---------- Form Submission ---------- */
    checkoutForm.addEventListener('submit', (e) => {
      e.preventDefault();
      clearErrors(checkoutForm);

      const fields = {
        email: qs('#email'),
        fname: qs('#fname'),
        lname: qs('#lname'),
        address: qs('#address'),
        city: qs('#city'),
        zip: qs('#zip'),
      };

      const checks = [
        [fields.email, () => { const v = fields.email.value.trim(); return v.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }, 'Enter a valid email address.'],
        [fields.fname, () => fields.fname.value.trim().length >= 2 && fields.fname.value.trim().length <= 60, 'Enter your first name.'],
        [fields.lname, () => fields.lname.value.trim().length >= 2 && fields.lname.value.trim().length <= 60, 'Enter your last name.'],
        [fields.address, () => fields.address.value.trim().length >= 5 && fields.address.value.trim().length <= 120, 'Enter a valid street address.'],
        [fields.city, () => fields.city.value.trim().length >= 2 && fields.city.value.trim().length <= 60, 'Enter your city.'],
        [fields.zip, () => /^[A-Za-z0-9 -]{3,10}$/.test(fields.zip.value.trim()), 'Enter a valid postal code.'],
      ];

      for (const [input, test, message] of checks) {
        if (!test()) {
          markInvalid(input, message, { toast, qs });
          return;
        }
      }

      const paymentMethod = checkoutForm.querySelector('input[name="payment"]:checked')?.value || 'card';
      if (paymentMethod === 'card') {
        if (!passesLuhn(digitsOnly(cardNum?.value))) {
          markInvalid(cardNum, 'Enter a valid card number.', { toast, qs });
          return;
        }
        if (!isValidExpiry(cardExp?.value)) {
          markInvalid(cardExp, 'Enter a valid expiry date (MM/YY).', { toast, qs });
          return;
        }
        if (!/^\d{3,4}$/.test(cardCvc?.value || '')) {
          markInvalid(cardCvc, 'Enter a valid CVC.', { toast, qs });
          return;
        }
      }

      const btn = qs('#place-order-btn');
      const originalLabel = btn.innerHTML;
      btn.innerHTML = '<i class="fas fa-circle-notch fa-spin" aria-hidden="true"></i> Processing...';
      btn.disabled = true;
      btn.setAttribute('aria-busy', 'true');

      setTimeout(() => {
        const orderData = {
          orderNumber: randomOrderNumber(),
          date: new Date().toISOString(),
          items: cart,
          totals: {
            subtotal: totals.subtotal,
            discount: totals.discount,
            shipping: totals.shipping,
            total: totals.total,
          },
          customer: {
            email: fields.email.value.trim().slice(0, 120),
            name: `${fields.fname.value.trim()} ${fields.lname.value.trim()}`.slice(0, 120),
            address: fields.address.value.trim().slice(0, 120),
            city: fields.city.value.trim().slice(0, 60),
            zip: fields.zip.value.trim().slice(0, 10),
          },
          payment: paymentMethod,
          accountEmail: signedIn ? signedIn.email : null,
          status: 'processing',
        };

        const orders = storage.get('orders', []);
        const list = Array.isArray(orders) ? orders.slice(0, MAX_ORDERS - 1) : [];
        list.unshift(orderData);
        storage.set('orders', list);
        storage.set('last_order', orderData);

        storage.remove('cart');
        storage.remove('coupon');

        btn.disabled = false;
        btn.removeAttribute('aria-busy');
        btn.innerHTML = originalLabel;
        window.location.href = 'order-success.html';
      }, 1200);
    });
  });
})();
