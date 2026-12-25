/* ==========================================================================
   NOVA — storage.js
   Safe, versioned, namespaced LocalStorage wrapper.
   All keys are prefixed with `nova:` and suffixed with a schema version.
   Exposes: window.NovaStorage
   ========================================================================== */

(function () {
  'use strict';

  const NAMESPACE = 'nova';
  const VERSION = 'v1';

  function makeKey(name) {
    return `${NAMESPACE}:${name}:${VERSION}`;
  }

  function isStorageAvailable() {
    try {
      const t = '__nova_test__';
      window.localStorage.setItem(t, '1');
      window.localStorage.removeItem(t);
      return true;
    } catch {
      return false;
    }
  }

  const available = isStorageAvailable();

  function get(name, fallback = null) {
    if (!available) return fallback;
    try {
      const raw = window.localStorage.getItem(makeKey(name));
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch (err) {
      console.warn(`[storage] failed to read "${name}"`, err);
      return fallback;
    }
  }

  function set(name, value) {
    if (!available) return false;
    try {
      window.localStorage.setItem(makeKey(name), JSON.stringify(value));
      return true;
    } catch (err) {
      console.warn(`[storage] failed to write "${name}"`, err);
      return false;
    }
  }

  function remove(name) {
    if (!available) return;
    try {
      window.localStorage.removeItem(makeKey(name));
    } catch (err) {
      console.warn(`[storage] failed to remove "${name}"`, err);
    }
  }

  function clearAll() {
    if (!available) return;
    try {
      const prefix = `${NAMESPACE}:`;
      Object.keys(window.localStorage).forEach((k) => {
        if (k.startsWith(prefix)) window.localStorage.removeItem(k);
      });
    } catch (err) {
      console.warn('[storage] failed to clear', err);
    }
  }

  window.NovaStorage = Object.freeze({
    available,
    get,
    set,
    remove,
    clearAll,
  });
})();