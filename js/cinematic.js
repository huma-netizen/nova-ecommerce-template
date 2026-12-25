/* ==========================================================================
   NOVA — cinematic.js
   3D & motion layer: ambient light, cursor glow, scroll progress, scroll
   reveals, 3D tilt cards, hero parallax stage, magnetic buttons, counters,
   marquee, particle canvases and page transitions.
   Everything is progressive: no script = no hidden content.
   Respects prefers-reduced-motion.
   ========================================================================== */

(function () {
  'use strict';

  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  let revealObserver = null;
  let counterObserver = null;
  let particleFrames = new Map();
  let refreshQueued = false;

  /* ---------- Ambient background layers ---------- */
  function initAmbient() {
    if (document.querySelector('.cinematic-bg')) return;

    const bg = document.createElement('div');
    bg.className = 'cinematic-bg';
    bg.setAttribute('aria-hidden', 'true');
    bg.innerHTML = `
      <span class="cinematic-bg__orb cinematic-bg__orb--1"></span>
      <span class="cinematic-bg__orb cinematic-bg__orb--2"></span>
      <span class="cinematic-bg__orb cinematic-bg__orb--3"></span>
      <span class="cinematic-bg__grid"></span>`;
    document.body.prepend(bg);

    const grain = document.createElement('div');
    grain.className = 'cinematic-grain';
    grain.setAttribute('aria-hidden', 'true');
    document.body.appendChild(grain);

    const progress = document.createElement('div');
    progress.className = 'scroll-progress';
    progress.setAttribute('aria-hidden', 'true');
    progress.innerHTML = '<span></span>';
    document.body.appendChild(progress);

    if (finePointer && !reducedMotion) {
      const glow = document.createElement('div');
      glow.className = 'cursor-glow';
      glow.setAttribute('aria-hidden', 'true');
      document.body.appendChild(glow);
      initCursorGlow(glow);
    }
  }

  function initCursorGlow(glow) {
    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let x = targetX;
    let y = targetY;

    window.addEventListener('pointermove', (e) => {
      targetX = e.clientX;
      targetY = e.clientY;
    }, { passive: true });

    (function loop() {
      x += (targetX - x) * 0.12;
      y += (targetY - y) * 0.12;
      glow.style.transform = `translate3d(${x - 260}px, ${y - 260}px, 0)`;
      requestAnimationFrame(loop);
    })();
  }

  /* ---------- Scroll progress + parallax ---------- */
  function initScrollEffects() {
    const bar = document.querySelector('.scroll-progress > span');
    const parallaxEls = Array.from(document.querySelectorAll('[data-parallax]'));
    let ticking = false;

    function update() {
      ticking = false;
      if (bar) {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
        bar.style.transform = `scaleX(${ratio})`;
      }
      if (!reducedMotion) {
        const vh = window.innerHeight;
        parallaxEls.forEach((el) => {
          const rect = el.getBoundingClientRect();
          if (rect.bottom < -200 || rect.top > vh + 200) return;
          const speed = parseFloat(el.dataset.parallax) || 0.08;
          const offset = (rect.top + rect.height / 2 - vh / 2) * -speed;
          el.style.setProperty('--parallax-y', `${offset.toFixed(1)}px`);
        });
      }
    }

    function requestUpdate() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    }

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);
    update();
  }

  /* ---------- Scroll reveal ---------- */
  function initRevealObserver() {
    if (!('IntersectionObserver' in window)) return;
    revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
  }

  function observeReveals() {
    if (!revealObserver) return;
    const selector = [
      '[data-reveal]',
      '.section',
      '.product-card',
      '.cat-card',
      '.testimonial-card',
      '.benefit-item',
      '.promo-banner',
      '.cart-item',
      '.cart-summary',
      '.checkout-section',
      '.checkout-summary',
      '.about-split > *',
      '.stat-item',
      '.account-order',
      '.ds-panel',
      '.faq-item',
      '.timeline-step',
      '.product-gallery',
      '.product-info',
    ].join(',');

    const nodes = Array.from(document.querySelectorAll(selector));
    nodes.forEach((el) => {
      if (el.dataset.cineReady === '1') return;
      el.dataset.cineReady = '1';

      // Stagger siblings inside grids.
      const parent = el.parentElement;
      if (parent && !el.style.getPropertyValue('--reveal-delay')) {
        const peers = Array.from(parent.children).filter((c) => c.nodeType === 1);
        const idx = peers.indexOf(el);
        if (idx > 0) el.style.setProperty('--reveal-delay', `${Math.min(idx, 8) * 70}ms`);
      }

      el.classList.add('reveal');
      if (reducedMotion || !revealObserver) {
        el.classList.add('is-visible');
        return;
      }
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.95 && rect.bottom > 0) {
        // Already on screen: reveal on the next frame so the transition plays.
        requestAnimationFrame(() => el.classList.add('is-visible'));
      } else {
        revealObserver.observe(el);
      }
    });
  }

  /* ---------- 3D tilt cards ---------- */
  function initTilt() {
    if (!finePointer || reducedMotion) return;
    let activeCard = null;

    function reset(card) {
      if (!card) return;
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
      card.classList.remove('is-tilting');
    }

    document.addEventListener('pointermove', (e) => {
      const card = e.target.closest('.product-card, .cat-card, [data-tilt]');
      if (!card) {
        if (activeCard) { reset(activeCard); activeCard = null; }
        return;
      }
      if (activeCard && activeCard !== card) reset(activeCard);
      activeCard = card;

      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;
      const max = card.classList.contains('cat-card') ? 7 : 9;

      card.style.setProperty('--rx', `${((0.5 - y) * max).toFixed(2)}deg`);
      card.style.setProperty('--ry', `${((x - 0.5) * max).toFixed(2)}deg`);
      card.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
      card.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
      card.style.setProperty('--lift', '-8px');
      card.classList.add('is-tilting');
    }, { passive: true });

    document.documentElement.addEventListener('pointerleave', () => {
      if (activeCard) { reset(activeCard); activeCard = null; }
    }, { passive: true });
  }

  /* ---------- Hero stage: split text + pointer parallax ---------- */
  function initHero() {
    // Split headline into animated words.
    document.querySelectorAll('[data-split]').forEach((el) => {
      if (el.dataset.splitDone === '1') return;
      el.dataset.splitDone = '1';
      const words = el.textContent.trim().split(/\s+/);
      el.textContent = '';
      words.forEach((word, i) => {
        const outer = document.createElement('span');
        outer.className = 'split-word';
        const inner = document.createElement('span');
        inner.className = 'split-word__inner';
        inner.style.setProperty('--d', `${i * 70}ms`);
        inner.textContent = word;
        outer.appendChild(inner);
        el.appendChild(outer);
        if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
      });
    });

    // 3D pointer parallax on stages.
    document.querySelectorAll('[data-hero-stage]').forEach((stage) => {
      if (stage.dataset.stageReady === '1') return;
      stage.dataset.stageReady = '1';
      if (!finePointer || reducedMotion) return;

      const update = (e) => {
        const rect = stage.getBoundingClientRect();
        const px = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width - 0.5) * 2));
        const py = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height - 0.5) * 2));
        stage.style.setProperty('--px', px.toFixed(3));
        stage.style.setProperty('--py', py.toFixed(3));
        stage.style.setProperty('--tilt-x', `${(py * -6).toFixed(2)}deg`);
        stage.style.setProperty('--tilt-y', `${(px * 8).toFixed(2)}deg`);
      };

      stage.addEventListener('pointermove', update, { passive: true });
      stage.addEventListener('pointerleave', () => {
        stage.style.setProperty('--px', '0');
        stage.style.setProperty('--py', '0');
        stage.style.setProperty('--tilt-x', '0deg');
        stage.style.setProperty('--tilt-y', '0deg');
      });
    });
  }

  /* ---------- Magnetic buttons ---------- */
  function initMagnetic() {
    if (!finePointer || reducedMotion) return;
    const selector = '[data-magnetic], .btn--primary';
    let bound = new WeakSet();

    function bind() {
      document.querySelectorAll(selector).forEach((btn) => {
        if (bound.has(btn)) return;
        bound.add(btn);
        btn.addEventListener('pointermove', (e) => {
          const rect = btn.getBoundingClientRect();
          const x = (e.clientX - rect.left) / rect.width - 0.5;
          const y = (e.clientY - rect.top) / rect.height - 0.5;
          btn.style.setProperty('--mag-x', (x * 10).toFixed(1));
          btn.style.setProperty('--mag-y', (y * 6).toFixed(1));
        });
        btn.addEventListener('pointerleave', () => {
          btn.style.setProperty('--mag-x', '0');
          btn.style.setProperty('--mag-y', '0');
        });
      });
    }

    bind();
    initMagnetic.bind = bind;
  }

  /* ---------- Animated counters ---------- */
  function animateCount(el) {
    const target = parseFloat(el.dataset.count) || 0;
    const prefix = el.dataset.prefix || '';
    const suffix = el.dataset.suffix || '';
    const decimals = (el.dataset.count.split('.')[1] || '').length;
    const duration = 1300;
    const start = performance.now();

    if (reducedMotion) {
      el.textContent = prefix + target.toFixed(decimals) + suffix;
      return;
    }

    function frame(now) {
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      const eased = 1 - Math.pow(1 - t, 3);
      const value = target * eased;
      el.textContent = prefix + value.toFixed(decimals) + suffix;
      if (t < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function initCounters() {
    const els = Array.from(document.querySelectorAll('[data-count]'));
    if (!els.length) return;

    if (!('IntersectionObserver' in window) || reducedMotion) {
      els.forEach(animateCount);
      return;
    }

    if (!counterObserver) {
      counterObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          animateCount(entry.target);
          counterObserver.unobserve(entry.target);
        });
      }, { threshold: 0.4 });
    }
    els.forEach((el) => {
      if (el.dataset.countReady === '1') return;
      el.dataset.countReady = '1';
      counterObserver.observe(el);
    });
  }

  /* ---------- Marquee ---------- */
  function initMarquee() {
    document.querySelectorAll('[data-marquee]').forEach((track) => {
      if (track.dataset.marqueeDone === '1') return;
      track.dataset.marqueeDone = '1';
      if (reducedMotion) return;
      track.innerHTML += track.innerHTML;
    });
  }

  /* ---------- Particle canvases (hero + auth) ---------- */
  function initCanvas(canvas, opts) {
    if (!canvas || particleFrames.has(canvas)) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const mode = opts.mode || 'dust';
    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let particles = [];
    let mouseX = 0;
    let mouseY = 0;
    let targetRotX = 0;
    let targetRotY = 0;
    let rotX = 0;
    let rotY = 0;
    let visible = true;
    let rafId = null;

    function createParticles() {
      const area = width * height;
      const count = mode === 'depth' ? 80 : Math.min(70, Math.max(24, Math.round(area / 26000)));
      particles = [];
      for (let i = 0; i < count; i++) {
        if (mode === 'depth') {
          particles.push({
            x: (Math.random() - 0.5) * 2000,
            y: (Math.random() - 0.5) * 2000,
            z: Math.random() * 1000,
            size: Math.random() * 2 + 1,
          });
        } else {
          particles.push({
            x: Math.random() * width,
            y: Math.random() * height,
            z: Math.random() * 0.8 + 0.2,
            vx: (Math.random() - 0.5) * 0.18,
            vy: -(Math.random() * 0.28 + 0.06),
            size: Math.random() * 2.2 + 0.6,
          });
        }
      }
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      width = rect.width || window.innerWidth;
      height = rect.height || window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      createParticles();
      if (reducedMotion) draw();
    }

    function isDark() {
      return root.getAttribute('data-theme') === 'dark';
    }

    function draw() {
      ctx.clearRect(0, 0, width, height);

      if (mode === 'depth') {
        const cx = width / 2;
        const cy = height / 2;
        rotX += (targetRotX - rotX) * 0.06;
        rotY += (targetRotY - rotY) * 0.06;
        ctx.fillStyle = isDark() ? 'rgba(139, 151, 255, 0.75)' : 'rgba(67, 83, 255, 0.55)';

        particles.forEach((p) => {
          const x1 = p.x * Math.cos(rotY) - p.z * Math.sin(rotY);
          const z1 = p.x * Math.sin(rotY) + p.z * Math.cos(rotY);
          const y1 = p.y * Math.cos(rotX) - z1 * Math.sin(rotX);
          const z2 = p.y * Math.sin(rotX) + z1 * Math.cos(rotX);
          const scale = 600 / (600 + z2);
          if (scale <= 0) return;
          const sx = cx + x1 * scale;
          const sy = cy + y1 * scale;
          if (sx < -40 || sx > width + 40 || sy < -40 || sy > height + 40) return;
          ctx.globalAlpha = Math.max(0.15, Math.min(1, scale));
          ctx.beginPath();
          ctx.arc(sx, sy, p.size * scale, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.globalAlpha = 1;
        return;
      }

      const dark = isDark();
      const accent = dark ? '139, 151, 255' : '67, 83, 255';
      const px = mouseX / Math.max(width, 1) - 0.5;
      const py = mouseY / Math.max(height, 1) - 0.5;

      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -12) { p.y = height + 12; p.x = Math.random() * width; }
        if (p.x < -12) p.x = width + 12;
        if (p.x > width + 12) p.x = -12;

        const sx = p.x + px * 28 * p.z;
        const sy = p.y + py * 28 * p.z;
        const r = p.size * p.z * (dark ? 1.3 : 1);

        ctx.fillStyle = `rgba(${accent}, ${(0.12 + p.z * 0.3).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();

        if (dark) {
          ctx.fillStyle = `rgba(${accent}, 0.05)`;
          ctx.beginPath();
          ctx.arc(sx, sy, r * 4, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }

    function loop() {
      if (!visible || document.hidden) {
        rafId = null;
        return;
      }
      draw();
      rafId = requestAnimationFrame(loop);
    }

    function start() {
      if (reducedMotion || rafId !== null) return;
      rafId = requestAnimationFrame(loop);
    }

    if (mode === 'depth') {
      window.addEventListener('pointermove', (e) => {
        targetRotY = (e.clientX / Math.max(width, 1) - 0.5) * 0.4;
        targetRotX = (e.clientY / Math.max(height, 1) - 0.5) * 0.4;
      }, { passive: true });
    } else {
      canvas.parentElement?.addEventListener('pointermove', (e) => {
        const rect = canvas.getBoundingClientRect();
        mouseX = e.clientX - rect.left;
        mouseY = e.clientY - rect.top;
      }, { passive: true });
    }

    resize();
    window.addEventListener('resize', window.NovaUI?.debounce(resize, 150) || resize);

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          visible = entry.isIntersecting;
          if (visible) start();
        });
      }, { threshold: 0.01 });
      io.observe(canvas);
    } else {
      visible = true;
      start();
    }

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) start();
    });

    new MutationObserver(() => {
      if (reducedMotion) draw();
    }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

    particleFrames.set(canvas, { start, resize });
  }

  function initCanvases() {
    const heroCanvas = document.getElementById('hero-canvas');
    if (heroCanvas) initCanvas(heroCanvas, { mode: 'dust' });

    const authCanvas = document.getElementById('bg-canvas');
    if (authCanvas) initCanvas(authCanvas, { mode: 'depth' });
  }

  /* ---------- Page transitions ---------- */
  function initPageTransitions() {
    if (reducedMotion) return;

    document.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target.closest('a[href]');
      if (!link) return;
      if (link.target === '_blank' || link.hasAttribute('download')) return;
      const href = link.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('http')) return;
      if (!/\.html(\?.*)?$/i.test(href)) return;

      e.preventDefault();
      document.body.classList.add('is-page-leaving');
      setTimeout(() => { window.location.href = link.href; }, 180);
    });

    window.addEventListener('pageshow', () => {
      document.body.classList.remove('is-page-leaving');
    });
  }

  /* ---------- Refresh (dynamic content) ---------- */
  function refresh() {
    if (refreshQueued) return;
    refreshQueued = true;
    requestAnimationFrame(() => {
      refreshQueued = false;
      observeReveals();
      initMagnetic.bind?.();
      initCounters();
      initMarquee();
      // Re-scan stages that were rendered after load.
      document.querySelectorAll('[data-hero-stage]').forEach((stage) => {
        if (stage.dataset.stageReady === '1') return;
        // Reset flag so initHero can bind new stages without re-splitting.
        initHeroStage(stage);
      });
    });
  }

  function initHeroStage(stage) {
    if (stage.dataset.stageReady === '1') return;
    stage.dataset.stageReady = '1';
    if (!finePointer || reducedMotion) return;
    stage.addEventListener('pointermove', (e) => {
      const rect = stage.getBoundingClientRect();
      const px = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width - 0.5) * 2));
      const py = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height - 0.5) * 2));
      stage.style.setProperty('--px', px.toFixed(3));
      stage.style.setProperty('--py', py.toFixed(3));
      stage.style.setProperty('--tilt-x', `${(py * -6).toFixed(2)}deg`);
      stage.style.setProperty('--tilt-y', `${(px * 8).toFixed(2)}deg`);
    }, { passive: true });
    stage.addEventListener('pointerleave', () => {
      stage.style.setProperty('--px', '0');
      stage.style.setProperty('--py', '0');
      stage.style.setProperty('--tilt-x', '0deg');
      stage.style.setProperty('--tilt-y', '0deg');
    });
  }

  /* ---------- Init ---------- */
  function init() {
    if (!document.body) return;
    root.classList.add('js-cinematic');

    initAmbient();
    initRevealObserver();
    initHero();
    initTilt();
    initMagnetic();
    initCounters();
    initMarquee();
    initCanvases();
    initScrollEffects();
    initPageTransitions();

    refresh();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.NovaCinematic = { refresh };
})();
