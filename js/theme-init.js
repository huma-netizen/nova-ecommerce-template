/* ==========================================================================
   NOVA — theme-init.js
   Loaded in <head> before the stylesheets. Applies the saved theme (or the
   system preference when nothing is saved) before the first paint, so dark
   mode users do not see a flash of the light theme.
   ========================================================================== */
(function () {
  'use strict';
  try {
    var raw = window.localStorage.getItem('nova:theme:v1');
    var theme = raw ? JSON.parse(raw) : null;
    if (theme !== 'light' && theme !== 'dark') {
      theme = (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
    }
    document.documentElement.setAttribute('data-theme', theme);
  } catch (err) {
    /* Storage blocked: keep the default light theme. */
  }
})();
