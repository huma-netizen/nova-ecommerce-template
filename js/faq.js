/* ==========================================================================
   NOVA — faq.js
   FAQ accordion and live search filter.
   ========================================================================== */

(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const { qs, qsa } = window.NovaUI;
    const question = qs('.faq-question');
    if (!question) return;

    qsa('.faq-question').forEach((btn) => {
      btn.setAttribute('aria-expanded', 'false');
      btn.addEventListener('click', () => {
        const item = btn.closest('.faq-item');
        if (!item) return;
        const open = item.classList.toggle('is-open');
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    });

    const searchInput = qs('#faq-search');
    const noResults = qs('#faq-no-results');
    const categories = qsa('.faq-category');

    searchInput?.addEventListener('input', (e) => {
      const term = e.target.value.toLowerCase().trim();
      let totalVisible = 0;

      categories.forEach((cat) => {
        const items = cat.querySelectorAll('.faq-item');
        let visibleInCat = 0;

        items.forEach((item) => {
          const text = item.textContent.toLowerCase();
          if (term === '' || text.includes(term)) {
            item.style.display = 'block';
            visibleInCat++;
            totalVisible++;
          } else {
            item.style.display = 'none';
          }
        });

        cat.style.display = visibleInCat > 0 ? 'block' : 'none';
      });

      if (noResults) noResults.style.display = totalVisible === 0 ? 'block' : 'none';
    });
  });
})();
