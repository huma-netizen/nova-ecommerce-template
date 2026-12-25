/* ==========================================================================
   NOVA — ui.js
   Reusable interface utilities: theme, toast, modal, currency, safe helpers.
   Depends on: storage.js
   Exposes: window.NovaUI
   ========================================================================== */

(function () {
  'use strict';

  /* ---------- DOM helpers ---------- */
  const qs  = (sel, root = document) => root.querySelector(sel);
  const qsa = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function debounce(fn, wait = 200) {
    let t;
    return function debounced(...args) {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), wait);
    };
  }

  function createEl(html) {
    const tpl = document.createElement('template');
    tpl.innerHTML = html.trim();
    return tpl.content.firstElementChild;
  }

  /* ---------- Escaping (XSS defence) ---------- */
  const HTML_ESCAPES = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
    '`': '&#96;',
  };

  // Escape any value before it goes into innerHTML or an HTML attribute.
  function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value).replace(/[&<>"'`]/g, (ch) => HTML_ESCAPES[ch]);
  }

  // Only allow local image paths and https URLs. Blocks javascript:/data: URLs.
  function safeImageUrl(url, fallback = '') {
    if (typeof url !== 'string') return fallback;
    const trimmed = url.trim();
    if (/^images\/[A-Za-z0-9._\/-]+$/.test(trimmed)) return trimmed;
    if (/^https:\/\//i.test(trimmed)) return trimmed;
    return fallback;
  }

  // Clamp a number to a whole number inside a range.
  function clampInt(value, min, max, fallback = min) {
    const n = parseInt(value, 10);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  /* ---------- Currency ---------- */
  const DEFAULT_CURRENCY = { code: 'USD', symbol: '$', locale: 'en-US' };

  function getCurrency() {
    return (window.NovaStorage && window.NovaStorage.get('currency', null)) || DEFAULT_CURRENCY;
  }

  function setCurrency({ code, symbol, locale }) {
    if (!window.NovaStorage) return;
    window.NovaStorage.set('currency', {
      code: code || DEFAULT_CURRENCY.code,
      symbol: symbol || DEFAULT_CURRENCY.symbol,
      locale: locale || DEFAULT_CURRENCY.locale,
    });
  }

  function formatPrice(amount, override) {
    const cfg = Object.assign({}, getCurrency(), override || {});
    const num = Number(amount);
    if (!Number.isFinite(num)) return '—';
    try {
      return new Intl.NumberFormat(cfg.locale, {
        style: 'currency',
        currency: cfg.code,
        maximumFractionDigits: 2,
      }).format(num);
    } catch {
      return `${cfg.symbol}${num.toFixed(2)}`;
    }
  }

  /* ---------- Toast ---------- */
  function ensureToastStack() {
    let stack = qs('.toast-stack');
    if (!stack) {
      stack = createEl('<div class="toast-stack" role="region" aria-label="Notifications" aria-live="polite"></div>');
      document.body.appendChild(stack);
    }
    return stack;
  }

  const TOAST_ICONS = {
    success: 'fa-circle-check',
    danger:  'fa-circle-exclamation',
    info:    'fa-circle-info',
    warning: 'fa-triangle-exclamation',
  };

  function toast(message, opts) {
    opts = opts || {};
    const type = opts.type || 'success';
    const duration = opts.duration || 3200;
    const stack = ensureToastStack();
    const icon = TOAST_ICONS[type] || TOAST_ICONS.info;

    const el = createEl(
      '<div class="toast toast--' + type + '" role="status">' +
        '<i class="fas ' + icon + ' toast__icon" aria-hidden="true"></i>' +
        '<span></span>' +
      '</div>'
    );
    el.querySelector('span').textContent = message;
    stack.appendChild(el);

    const remove = () => {
      if (el.classList.contains('is-leaving')) return;
      el.classList.add('is-leaving');
      el.addEventListener('animationend', () => el.remove(), { once: true });
    };
    const timer = setTimeout(remove, duration);
    el.addEventListener('click', () => { clearTimeout(timer); remove(); });
  }

  /* ---------- Modal ---------- */
  const modalFocusReturn = new WeakMap();

  function openModal(modalEl) {
    if (!modalEl) return;
    modalFocusReturn.set(modalEl, document.activeElement);
    modalEl.classList.add('is-open');
    modalEl.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    const focusable = modalEl.querySelector(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    if (focusable) focusable.focus();

    const onKey = (e) => {
      if (e.key === 'Escape') closeModal(modalEl);
      if (e.key === 'Tab') trapFocus(e, modalEl);
    };
    modalEl._novaKeyHandler = onKey;
    document.addEventListener('keydown', onKey);

    const onBackdrop = (e) => {
      if (e.target === modalEl) closeModal(modalEl);
    };
    modalEl._novaBackdropHandler = onBackdrop;
    modalEl.addEventListener('click', onBackdrop);
  }

  function closeModal(modalEl) {
    if (!modalEl) return;
    modalEl.classList.remove('is-open');
    modalEl.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';

    if (modalEl._novaKeyHandler) {
      document.removeEventListener('keydown', modalEl._novaKeyHandler);
      delete modalEl._novaKeyHandler;
    }
    if (modalEl._novaBackdropHandler) {
      modalEl.removeEventListener('click', modalEl._novaBackdropHandler);
      delete modalEl._novaBackdropHandler;
    }
    const prev = modalFocusReturn.get(modalEl);
    if (prev && typeof prev.focus === 'function') prev.focus();
    modalFocusReturn.delete(modalEl);
  }

  function trapFocus(e, modalEl) {
    const focusables = qsa(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      modalEl
    ).filter((el) => el.offsetParent !== null);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  /* ---------- Theme ---------- */
  const THEME_KEY = 'theme';

  function getStoredTheme() {
    if (!window.NovaStorage) return null;
    const t = window.NovaStorage.get(THEME_KEY, null);
    return t === 'light' || t === 'dark' ? t : null;
  }

  function getPreferredTheme() {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    qsa('[data-theme-toggle]').forEach((btn) => {
      btn.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
      btn.setAttribute('title', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    });
  }

  function initTheme() {
    const stored = getStoredTheme();
    const theme = stored || getPreferredTheme();
    applyTheme(theme);

    qsa('[data-theme-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme') || 'light';
        const next = current === 'dark' ? 'light' : 'dark';
        applyTheme(next);
        if (window.NovaStorage) window.NovaStorage.set(THEME_KEY, next);
      });
    });

    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      if (!getStoredTheme()) applyTheme(e.matches ? 'dark' : 'light');
    });
  }

  /* ---------- Header counters bridge ---------- */
  let headerCounterUpdater = null;

  function setHeaderCounterUpdater(fn) {
    headerCounterUpdater = typeof fn === 'function' ? fn : null;
  }

  function updateHeaderCounters() {
    if (headerCounterUpdater) headerCounterUpdater();
  }

  /* ---------- Public API ---------- */
  window.NovaUI = Object.freeze({
    qs,
    qsa,
    debounce,
    createEl,
    escapeHtml,
    safeImageUrl,
    clampInt,
    formatPrice,
    getCurrency,
    setCurrency,
    toast,
    openModal,
    closeModal,
    initTheme,
    applyTheme,
    updateHeaderCounters,
    setHeaderCounterUpdater,
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTheme);
  } else {
    initTheme();
  }
})();
