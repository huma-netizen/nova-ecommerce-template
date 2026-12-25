/* ==========================================================================
   NOVA — auth.js
   Demo authentication with a 3D flip card.
   Passwords are salted and hashed (PBKDF2-SHA-256 via Web Crypto) before they
   are saved. "Remember me" keeps the session in localStorage; otherwise the
   session lives in sessionStorage and ends when the tab closes.
   This is still a client-side demo only: there is no server, so it must not
   be used for real accounts.
   ========================================================================== */

(function () {
  'use strict';

  const USER_KEY = 'user';
  const USERS_DB_KEY = 'users_db';
  const SESSION_KEY = 'nova:user:v1';
  const PBKDF2_ITERATIONS = 120000;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  /* ---------- Crypto helpers ---------- */

  function toHex(bytes) {
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }

  function randomSaltHex() {
    const bytes = new Uint8Array(16);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    return toHex(bytes);
  }

  function hexToBytes(hex) {
    const out = new Uint8Array(hex.length / 2);
    for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
    return out;
  }

  // Fallback hash for browsers without SubtleCrypto (weak; demo only).
  function fallbackHash(password, saltHex) {
    let h1 = 0x811c9dc5;
    let h2 = 0x01000193;
    const input = saltHex + '|' + password;
    for (let round = 0; round < 2000; round++) {
      for (let i = 0; i < input.length; i++) {
        h1 = Math.imul(h1 ^ input.charCodeAt(i), 16777619) >>> 0;
        h2 = Math.imul(h2 + h1 + i, 2246822519) >>> 0;
      }
    }
    return 'fb$' + h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
  }

  async function hashPassword(password, saltHex, algo) {
    if (algo !== 'fallback' && window.crypto && window.crypto.subtle) {
      try {
        const enc = new TextEncoder();
        const keyMaterial = await window.crypto.subtle.importKey(
          'raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']
        );
        const bits = await window.crypto.subtle.deriveBits(
          { name: 'PBKDF2', salt: hexToBytes(saltHex), iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
          keyMaterial,
          256
        );
        return 'pbkdf2$' + toHex(new Uint8Array(bits));
      } catch (err) {
        console.warn('[auth] SubtleCrypto failed, using fallback hash', err);
      }
    }
    return fallbackHash(password, saltHex);
  }

  // Length-independent, constant-time string compare.
  function safeEqual(a, b) {
    a = String(a);
    b = String(b);
    let diff = a.length ^ b.length;
    const len = Math.max(a.length, b.length);
    for (let i = 0; i < len; i++) {
      diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
    }
    return diff === 0;
  }

  /* ---------- Session helpers ---------- */

  function sanitizeUser(user) {
    if (!user || typeof user !== 'object' || typeof user.email !== 'string') return null;
    return { name: String(user.name || ''), email: String(user.email || '') };
  }

  function readSessionUser() {
    try {
      const raw = window.sessionStorage.getItem(SESSION_KEY);
      return raw ? sanitizeUser(JSON.parse(raw)) : null;
    } catch {
      return null;
    }
  }

  function saveSession(user, remember) {
    const clean = sanitizeUser(user);
    if (!clean) return;
    if (remember) {
      window.NovaStorage.set(USER_KEY, clean);
      try { window.sessionStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
    } else {
      window.NovaStorage.remove(USER_KEY);
      try { window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(clean)); } catch { /* ignore */ }
    }
  }

  /* ---------- Core Logic ---------- */

  function getCurrentUser() {
    return sanitizeUser(window.NovaStorage.get(USER_KEY, null)) || readSessionUser();
  }

  function isLoggedIn() {
    return getCurrentUser() !== null;
  }

  function logout() {
    window.NovaStorage.remove(USER_KEY);
    try { window.sessionStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
    window.NovaUI.toast('Logged out successfully', { type: 'info' });
    setTimeout(() => { window.location.href = 'index.html'; }, 800);
  }

  function readUsers() {
    const users = window.NovaStorage.get(USERS_DB_KEY, []);
    return Array.isArray(users) ? users.filter((u) => u && typeof u.email === 'string') : [];
  }

  async function login(email, password, remember = true) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const users = readUsers();
    const user = users.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (!user) return false;

    // Migrate accounts created by older versions that stored plain passwords.
    if (!user.hash && typeof user.password === 'string') {
      if (!safeEqual(user.password, password)) return false;
      const salt = randomSaltHex();
      const algo = (window.crypto && window.crypto.subtle) ? 'pbkdf2' : 'fallback';
      user.salt = salt;
      user.algo = algo;
      user.hash = await hashPassword(password, salt, algo);
      delete user.password;
      window.NovaStorage.set(USERS_DB_KEY, users);
      saveSession({ name: user.name, email: user.email }, remember);
      return true;
    }

    const candidate = await hashPassword(password, user.salt || '', user.algo || 'pbkdf2');
    if (!safeEqual(candidate, user.hash)) return false;

    saveSession({ name: user.name, email: user.email }, remember);
    return true;
  }

  async function register(name, email, password, remember = true) {
    const cleanName = String(name || '').trim().replace(/\s+/g, ' ');
    const cleanEmail = String(email || '').trim().toLowerCase();
    const rawPassword = String(password || '');

    if (cleanName.length < 2 || cleanName.length > 60) {
      return { success: false, message: 'Please enter your full name (2-60 characters).' };
    }
    if (cleanEmail.length > 120 || !EMAIL_RE.test(cleanEmail)) {
      return { success: false, message: 'Please enter a valid email address.' };
    }
    if (rawPassword.length < 8 || rawPassword.length > 128) {
      return { success: false, message: 'Password must be between 8 and 128 characters.' };
    }

    const users = readUsers();
    if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      return { success: false, message: 'An account with this email already exists.' };
    }

    const salt = randomSaltHex();
    const algo = (window.crypto && window.crypto.subtle) ? 'pbkdf2' : 'fallback';
    const hash = await hashPassword(rawPassword, salt, algo);

    users.push({ name: cleanName, email: cleanEmail, salt, algo, hash, createdAt: new Date().toISOString() });
    window.NovaStorage.set(USERS_DB_KEY, users);
    saveSession({ name: cleanName, email: cleanEmail }, remember);
    return { success: true };
  }

  /* ---------- UI Updates ---------- */

  function updateAuthUI() {
    const user = getCurrentUser();
    const accountLinks = document.querySelectorAll('a[aria-label="Account"]');

    accountLinks.forEach((link) => {
      link.classList.toggle('is-logged-in', !!user);
      if (user) {
        link.href = 'account.html';
        link.setAttribute('title', `My Account (${user.name})`);
        link.innerHTML = '<i class="fas fa-user-check" aria-hidden="true"></i>';
      } else {
        link.href = 'login.html';
        link.setAttribute('title', 'Login / Register');
        link.innerHTML = '<i class="fas fa-user" aria-hidden="true"></i>';
      }
    });
  }

  /* ---------- Page-Specific Handlers ---------- */

  function initAuthPage() {
    const flipContainer = window.NovaUI.qs('#auth-flip-container');
    if (!flipContainer) return;

    if (isLoggedIn()) {
      window.location.href = 'account.html';
      return;
    }

    const { qs, toast } = window.NovaUI;

    qs('#flip-to-register')?.addEventListener('click', (e) => {
      e.preventDefault();
      flipContainer.classList.add('is-flipped');
      qs('#reg-name')?.focus();
    });
    qs('#flip-to-login')?.addEventListener('click', (e) => {
      e.preventDefault();
      flipContainer.classList.remove('is-flipped');
      qs('#login-email')?.focus();
    });

    qs('[data-forgot-password]')?.addEventListener('click', (e) => {
      e.preventDefault();
      toast('Password reset needs a real backend. Contact support@nova.store for help.', { type: 'info' });
    });

    const loginForm = qs('#login-form');
    loginForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = qs('#login-email').value.trim();
      const password = qs('#login-password').value;
      const remember = !!qs('#remember-me')?.checked;
      const btn = loginForm.querySelector('button[type="submit"]');
      const label = btn.innerHTML;

      btn.innerHTML = '<i class="fas fa-circle-notch fa-spin" aria-hidden="true"></i> Signing in...';
      btn.disabled = true;

      const ok = await login(email, password, remember);
      if (ok) {
        toast('Welcome back!', { type: 'success' });
        setTimeout(() => { window.location.href = 'account.html'; }, 700);
      } else {
        toast('Invalid email or password', { type: 'danger' });
        btn.innerHTML = label;
        btn.disabled = false;
      }
    });

    const registerForm = qs('#register-form');
    registerForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = qs('#reg-name').value.trim();
      const email = qs('#reg-email').value.trim();
      const password = qs('#reg-password').value;
      const btn = registerForm.querySelector('button[type="submit"]');
      const label = btn.innerHTML;

      btn.innerHTML = '<i class="fas fa-circle-notch fa-spin" aria-hidden="true"></i> Creating...';
      btn.disabled = true;

      const result = await register(name, email, password, true);
      if (result.success) {
        toast('Account created successfully!', { type: 'success' });
        setTimeout(() => { window.location.href = 'account.html'; }, 700);
      } else {
        toast(result.message, { type: 'danger' });
        btn.innerHTML = label;
        btn.disabled = false;
      }
    });
  }

  /* ---------- Init ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    updateAuthUI();
    initAuthPage();
  });

  window.NovaAuth = Object.freeze({ getCurrentUser, isLoggedIn, logout });
})();
