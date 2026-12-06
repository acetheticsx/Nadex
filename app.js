(() => {
  // Accessible live region for clipboard copy announcements.
  let statusRegion = document.querySelector('[data-copy-status]');
  if (!statusRegion) {
    statusRegion = document.createElement('div');
    statusRegion.setAttribute('data-copy-status', '');
    statusRegion.setAttribute('role', 'status');
    statusRegion.setAttribute('aria-live', 'polite');
    statusRegion.className = 'sr-only';
    document.body.appendChild(statusRegion);
  }
  const announce = message => {
    statusRegion.textContent = '';
    requestAnimationFrame(() => { statusRegion.textContent = message; });
  };

  // Copy Free Fire IDs without navigating away from the page.
  document.querySelectorAll('[data-copy-uid]').forEach(button => {
    const copyGlyph = '<svg class="copy-icon-svg" viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true"><rect x="7" y="3" width="10" height="12" rx="1" stroke="currentColor" stroke-width="1.6"/><path d="M4 7H3v10h10v-1" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
    const original = `<span>${button.querySelector('span')?.textContent || ''}</span><span class="copy-icon" aria-hidden="true">${copyGlyph}</span>`;
    let resetTimer;
    let copySequence = 0;
    button.addEventListener('click', async () => {
      const sequence = ++copySequence;
      const uid = button.getAttribute('data-copy-uid');
      if (!uid) return;
      window.clearTimeout(resetTimer);
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(uid);
        } else {
          const field = document.createElement('textarea');
          field.value = uid; field.setAttribute('readonly', '');
          field.style.position = 'fixed'; field.style.opacity = '0';
          document.body.appendChild(field); field.select();
          const copied = document.execCommand('copy'); field.remove();
          if (!copied) throw new Error('Clipboard unavailable');
        }
        if (sequence !== copySequence) return;
        button.classList.add('is-copied');
        button.innerHTML = '<span>Copied!</span><span aria-hidden="true">✓</span>';
        button.setAttribute('aria-label', 'Free Fire ID copied');
        announce(`Free Fire ID ${uid} copied`);
        resetTimer = window.setTimeout(() => { if (sequence !== copySequence) return; button.innerHTML = original; button.classList.remove('is-copied'); button.setAttribute('aria-label', `Copy Free Fire ID ${uid}`); }, 1400);
      } catch {
        if (sequence !== copySequence) return;
        button.classList.remove('is-copied');
        button.innerHTML = '<span>Copy failed</span><span aria-hidden="true">!</span>';
        button.setAttribute('aria-label', `Failed to copy Free Fire ID ${uid}`);
        announce('Failed to copy Free Fire ID');
        resetTimer = window.setTimeout(() => { if (sequence !== copySequence) return; button.innerHTML = original; button.classList.remove('is-copied'); button.setAttribute('aria-label', `Copy Free Fire ID ${uid}`); }, 1400);
      }
    });
  });

  const toggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#primary-nav');
  const year = document.querySelector('#year');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (window.lucide && typeof window.lucide.createIcons === 'function') { window.lucide.createIcons({ attrs: { 'stroke-width': 1.55, 'stroke-linecap': 'square', 'stroke-linejoin': 'miter' } }); }

  // Lightweight interaction feedback; no dependencies and no layout-affecting listeners.
  const interactiveSurfaces = document.querySelectorAll('.feature-card, .contact-list a, .button, .nav-cta, .back-top');
  interactiveSurfaces.forEach(surface => {
    let pointerFrame = 0;
    let latestPointer = null;
    surface.addEventListener('pointermove', event => {
      if (event.pointerType === 'touch' || reduceMotion) return;
      latestPointer = event;
      if (pointerFrame) return;
      pointerFrame = requestAnimationFrame(() => {
        pointerFrame = 0;
        const current = latestPointer;
        latestPointer = null;
        if (!current) return;
        const rect = surface.getBoundingClientRect();
        surface.style.setProperty('--pointer-x', `${current.clientX - rect.left}px`);
        surface.style.setProperty('--pointer-y', `${current.clientY - rect.top}px`);
      });
    }, { passive: true });
    surface.addEventListener('pointerleave', () => {
      if (pointerFrame) cancelAnimationFrame(pointerFrame);
      pointerFrame = 0;
      latestPointer = null;
      surface.style.removeProperty('--pointer-x');
      surface.style.removeProperty('--pointer-y');
    }, { passive: true });
  });

  document.addEventListener('click', event => {
    const target = event.target.closest('a,button,summary,[role="button"]');
    if (!target || reduceMotion) return;
    target.classList.remove('interaction-pulse');
    requestAnimationFrame(() => {
      target.classList.add('interaction-pulse');
      window.setTimeout(() => target.classList.remove('interaction-pulse'), 260);
    });
  });

  const header = document.querySelector('.site-header');
  document.querySelectorAll('main section[id], #top').forEach(section => {
    section.style.scrollMarginTop = 'calc(var(--site-header-height, 78px) + 16px)';
  });
  const syncHeaderHeight = () => {
    if (header) document.documentElement.style.setProperty('--site-header-height', `${Math.ceil(header.getBoundingClientRect().height)}px`);
  };
  syncHeaderHeight();
  window.addEventListener('resize', syncHeaderHeight, { passive: true });

  // Native anchor scrolling plus a sticky-header offset; preserve modified/non-primary clicks.
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const href = link.getAttribute('href');
      if (!href || href === '#') return;
      let target;
      try { target = document.querySelector(href); } catch { return; }
      if (!target) return;
      event.preventDefault();
      const headerHeight = header ? header.getBoundingClientRect().height : 0;
      const top = target.getBoundingClientRect().top + window.scrollY - headerHeight - 12;
      window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? 'auto' : 'smooth' });
      if (!target.matches('a,button,input,select,textarea,summary,[tabindex]')) target.setAttribute('tabindex', '-1');
      window.setTimeout(() => { try { target.focus({ preventScroll: true }); } catch {} }, reduceMotion ? 0 : 350);
      if (window.history && window.history.replaceState) window.history.replaceState(null, '', href);
    });
  });
  if (year) year.textContent = String(new Date().getFullYear());

  // Cached scroll & parallax targets in a single rAF pass (reads batched before writes).
  const heroMark = document.querySelector('.hero-mark');
  const hero = document.querySelector('.hero');
  const artFrame = document.querySelector('.art-frame');
  const parallaxTargets = reduceMotion
    ? []
    : [...document.querySelectorAll('.hero-art,.section-heading,.feature-card,.rules-layout > div,.rules-list li,.requirement-item,.join-layout > div,.contact-list a')]
        .map(element => ({ element, strength: element.matches('.hero-art,.section-heading') ? 15 : 8 }));

  let scrollFrame = 0;
  const runScrollFrame = () => {
    scrollFrame = 0;
    const doc = document.documentElement;
    const viewport = window.innerHeight || 1;
    const maxScroll = Math.max(1, doc.scrollHeight - viewport);
    const y = Math.max(0, window.scrollY || doc.scrollTop || 0);
    const heroHeight = hero ? hero.offsetHeight : 0;
    const parallaxMeasurements = parallaxTargets.map(item => ({
      item,
      rect: item.element.getBoundingClientRect()
    }));

    if (header) {
      header.classList.toggle('is-scrolled', y > 18);
      header.style.setProperty('--scroll-progress', `${Math.min(100, y / maxScroll * 100)}%`);
    }
    if (reduceMotion) return;
    if (heroMark && hero) {
      const range = Math.max(1, heroHeight * .9);
      const progress = Math.max(0, Math.min(1, y / range));
      heroMark.style.setProperty('--hero-scale', (1.055 - progress * .12).toFixed(3));
      if (artFrame) artFrame.style.setProperty('--frame-scale', (1 + progress * .06).toFixed(3));
    }
    parallaxMeasurements.forEach(({ item, rect }) => {
      if (rect.bottom < -100 || rect.top > viewport + 100) return;
      const centerOffset = (rect.top + rect.height / 2 - viewport / 2) / viewport;
      item.element.style.setProperty('--parallax-y', `${Math.max(-item.strength, Math.min(item.strength, centerOffset * -item.strength))}px`);
    });
  };
  const scheduleScrollFrame = () => {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(runScrollFrame);
  };
  window.addEventListener('scroll', scheduleScrollFrame, { passive: true });
  window.addEventListener('resize', scheduleScrollFrame, { passive: true });
  runScrollFrame();

  const closeMenu = () => {
    if (!toggle || !nav) return;
    nav.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open navigation');
  };
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
      nav.classList.toggle('is-open', open);
    });
    nav.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || toggle.getAttribute('aria-expanded') !== 'true') return;
      closeMenu();
      if (toggle.getClientRects().length) toggle.focus();
    });
    document.addEventListener('click', event => {
      if (!nav.contains(event.target) && !toggle.contains(event.target)) closeMenu();
    });
  }
  if (reduceMotion || !('IntersectionObserver' in window)) return;

  const selectors = [
    '.hero-copy > .eyebrow', '.hero-copy > h1', '.hero-copy > .hero-subtitle',
    '.hero-copy > .hero-actions', '.hero-copy > .hero-stats', '.hero-art',
    '.section-heading', '.feature-card', '.rules-layout > div', '.rules-list li',
    '.requirement-item', '.join-layout > div', '.faq-list details', '.footer-main > *'
  ];
  const targets = [...new Set(selectors.flatMap(selector => [...document.querySelectorAll(selector)]))];
  targets.forEach(element => {
    element.setAttribute('data-reveal', element.matches('.hero-art') ? 'scale' : 'up');
    const siblings = [...(element.parentElement?.children || [])].filter(child => targets.includes(child));
    element.style.setProperty('--reveal-delay', `${Math.min(Math.max(0, siblings.indexOf(element)) * 75, 300)}ms`);
  });

  // Animate a decorative aria-hidden clone while keeping the real authored text intact for AT, find-in-page, and copy/paste.
  const scrambleNodes = element => {
    if (element.dataset.scrambleDone || element.dataset.scrambling) return;
    if (!element.matches('.eyebrow,.card-meta,.requirement-value,.contact-role')) return;
    const originalHTML = element.innerHTML;
    const plainText = element.textContent.replace(/\s+/g, ' ').trim();
    if (!plainText) return;
    element.dataset.scrambling = 'true';
    const sr = document.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = plainText;
    const visual = document.createElement('span');
    visual.setAttribute('aria-hidden', 'true');
    visual.innerHTML = originalHTML;
    element.textContent = '';
    element.append(sr, visual);

    const walker = document.createTreeWalker(visual, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.nodeValue.trim()) nodes.push({ node, final: node.nodeValue });
    }
    if (!nodes.length) {
      element.innerHTML = originalHTML;
      delete element.dataset.scrambling;
      element.dataset.scrambleDone = 'true';
      return;
    }
    const glyphs = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789/+-';
    const length = nodes.reduce((sum, item) => sum + item.final.length, 0);
    const start = performance.now();
    const duration = Math.min(780, 340 + length * 5);
    let rafId = 0;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      if (rafId) cancelAnimationFrame(rafId);
      element.innerHTML = originalHTML;
      delete element.dataset.scrambling;
      element.dataset.scrambleDone = 'true';
      document.removeEventListener('visibilitychange', onVis);
    };
    const onVis = () => { if (document.hidden) finish(); };
    document.addEventListener('visibilitychange', onVis);
    const paint = now => {
      if (finished) return;
      const progress = Math.min(1, (now - start) / duration);
      let position = 0;
      nodes.forEach(({ node, final }) => {
        let output = '';
        for (let i = 0; i < final.length; i++, position++) {
          const char = final[i];
          if (char === ' ' || /[.,:!?/+-]/.test(char) || progress >= Math.min(1, (position / Math.max(1, length)) * .72 + .28)) output += char;
          else output += glyphs[Math.floor(Math.random() * glyphs.length)];
        }
        node.nodeValue = output;
      });
      if (progress < 1) rafId = requestAnimationFrame(paint);
      else finish();
    };
    rafId = requestAnimationFrame(paint);
  };

  requestAnimationFrame(() => document.documentElement.classList.add('motion-ready'));
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    const element = entry.target;
    element.classList.add('is-visible');
    scrambleNodes(element);
    element.querySelectorAll('.eyebrow,.card-meta,.requirement-value,.contact-role').forEach(scrambleNodes);
    observer.unobserve(element);
  }), { threshold: 0.12, rootMargin: '0px 0px -42px 0px' });
  targets.forEach(element => observer.observe(element));
})();
