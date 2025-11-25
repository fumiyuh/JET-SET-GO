/* ===== Defensive: block empty/hash anchors and accidental top-jumps =====
   This prevents stray <a href="#"> or <a href=""> from scrolling page to top.
   It's safe and preserves normal links (i.e., href="#some-id" or real URLs).
*/
(function blockEmptyAnchorsCapture() {
  // use capture=true so we intercept before any other click handlers
  document.addEventListener('click', function (e) {
    try {
      const a = e.target.closest && e.target.closest('a[href="#"], a[href=""]');
      if (a) {
        e.preventDefault();
        e.stopPropagation();
        // Optionally: run custom behavior here if those anchors should do something.
        return;
      }
      // Also block navigation when an element tries to set location.hash='' or similar:
      // (we can't intercept JS assignments here, but most accidental jumps are from anchors)
    } catch (err) {
      // defensive: ignore errors so this never breaks other code
      console.warn('anchor-block error', err);
    }
  }, { capture: true, passive: false });
})();


/* apps.js - cleaned & consolidated
   Replace the old apps.js with this file.
*/

(function () {
  'use strict';

  /* =========================
     HERO SLIDER
     ========================= */
  function heroSliderInit() {
    const slider = document.getElementById('heroSlider');
    if (!slider) { console.warn('heroSlider not found'); return; }

    const slides = Array.from(slider.querySelectorAll('.hero-slide'));
    const prevBtn = slider.querySelector('.hero-prev');
    const nextBtn = slider.querySelector('.hero-next');
    const dotsContainer = document.getElementById('heroDots');

    if (!dotsContainer) {
      console.warn('heroDots container missing');
      return;
    }

    // clear any existing dots to avoid duplicates
    dotsContainer.innerHTML = '';

    let idx = 0;
    const autoplay = true;
    const interval = 4500;
    let timer = null;

    // create dot buttons
    slides.forEach((slide, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      if (i === 0) b.classList.add('active');
      b.setAttribute('aria-label', `Go to slide ${i + 1}`);
      b.addEventListener('click', () => goTo(i));
      dotsContainer.appendChild(b);
    });
    const dots = Array.from(dotsContainer.children);

    function show(i) {
      slides.forEach(s => s.classList.remove('active'));
      dots.forEach(d => d.classList.remove('active'));
      if (slides[i]) slides[i].classList.add('active');
      if (dots[i]) dots[i].classList.add('active');
    }

    function next() {
      idx = (idx + 1) % slides.length;
      show(idx);
    }
    function prev() {
      idx = (idx - 1 + slides.length) % slides.length;
      show(idx);
    }
    function goTo(i) {
      idx = i;
      show(idx);
      restart();
    }

    function start() {
      stop();
      if (autoplay && slides.length > 1) timer = setInterval(next, interval);
    }
    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
    }
    function restart() { stop(); start(); }

    if (nextBtn) nextBtn.addEventListener('click', () => { next(); restart(); });
    if (prevBtn) prevBtn.addEventListener('click', () => { prev(); restart(); });

    slider.addEventListener('mouseenter', stop);
    slider.addEventListener('mouseleave', start);

    // keyboard support on slider
    slider.tabIndex = slider.tabIndex || -1;
    slider.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    });

    // touch (swipe) support
    (function addTouch() {
      let startX = 0;
      slider.addEventListener('touchstart', (e) => { startX = e.changedTouches[0].clientX; }, { passive: true });
      slider.addEventListener('touchend', (e) => {
        const endX = e.changedTouches[0].clientX;
        const delta = endX - startX;
        if (Math.abs(delta) > 40) {
          if (delta < 0) { next(); }
          else { prev(); }
          restart();
        }
      }, { passive: true });
    })();

    show(idx);
    start();

    // expose small API
    window._heroSlider = { next, prev, goTo, start, stop, slidesCount: slides.length };
  }

  /* =========================
     GUEST PICKER
     ========================= */
  function guestPickerInit() {
    const toggle = document.getElementById('guestToggle');
    
    const panel = document.getElementById('guestPanel');
    const summary = document.getElementById('guestSummary');
    if (!toggle || !panel || !summary) {
      // Not fatal — just skip guest picker
      console.warn('Guest picker elements missing (toggle/panel/summary).');
      return;
    }

    // ensure +/- buttons are type=button in markup (to avoid submitting forms)
    Array.from(panel.querySelectorAll('button')).forEach(b => {
      if (!b.hasAttribute('type')) b.setAttribute('type', 'button');
    });

    // counts
    let adults = 1;
    let children = 0;

    const countAdultEl = document.getElementById('count-adult');
    const countChildEl = document.getElementById('count-child');

    function updateUI() {
      if (countAdultEl) countAdultEl.textContent = String(adults);
      if (countChildEl) countChildEl.textContent = String(children);
      const parts = [];
      if (adults) parts.push(`${adults} Adult${adults > 1 ? 's' : ''}`);
      if (children) parts.push(`${children} Child${children > 1 ? 'ren' : ''}`);
      summary.textContent = parts.length ? parts.join(', ') : '0 Guests';
    }

    function openPanel() {
  panel.setAttribute('aria-hidden', 'false');
  panel.classList.add('open');
  toggle.setAttribute('aria-expanded', 'true');
  // after open, reposition if needed
  setTimeout(() => repositionGuestPanel(toggle, panel), 8);
  // focus a control for keyboard users WITHOUT scrolling the page
  panel.querySelector('.guest-increase')?.focus?.({ preventScroll: true });
}
function closePanel() {
  panel.setAttribute('aria-hidden', 'true');
  panel.classList.remove('open');
  toggle.setAttribute('aria-expanded', 'false');
  // return focus to toggle WITHOUT scrolling the page
  toggle.focus?.({ preventScroll: true });
}


    // Toggle open/close on click (stop event from bubbling to doc)
    toggle.addEventListener('click', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const open = panel.getAttribute('aria-hidden') === 'false';
      if (open) closePanel(); else openPanel();
    });

    // Delegate clicks inside panel for + / - and Done
    panel.addEventListener('click', (ev) => {
      // prevent clicks from bubbling (will keep doc click from immediately closing)
      ev.stopPropagation();
      const inc = ev.target.closest('.guest-increase');
      const dec = ev.target.closest('.guest-decrease');
      const done = ev.target.closest('.guest-done');

      if (inc) {
        const type = inc.dataset.type;
        if (type === 'adult') adults = Math.min(10, adults + 1);
        if (type === 'child') children = Math.min(10, children + 1);
        updateUI();
        return;
      }
      if (dec) {
        const type = dec.dataset.type;
        if (type === 'adult') adults = Math.max(1, adults - 1); // keep at least 1 adult
        if (type === 'child') children = Math.max(0, children - 1);
        updateUI();
        return;
      }
      if (done) {
        closePanel();
      }
    });

    // safe document click to close panel only when truly outside
    function docClickClose(e) {
      if (!panel.contains(e.target) && !toggle.contains(e.target)) {
        closePanel();
      }
    }
    document.addEventListener('click', docClickClose);

    // close on Esc
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePanel(); });

    // keep values in sync and init UI
    updateUI();

    // expose getter/setter for debugging/other scripts
    window._guestPicker = {
      get: () => ({ adults, children }),
      set: (a, c) => { adults = a; children = c; updateUI(); }
    };
  }

  /* =========================
     Guest panel reposition helper (flip above if not enough space)
     ========================= */
  function repositionGuestPanel(toggle, panel) {
    if (!toggle || !panel) return;
    panel.classList.remove('open-up');

    const tRect = toggle.getBoundingClientRect();
    // compute panel height even when hidden
    let panelHeight = panel.offsetHeight;
    if (!panelHeight) {
      // temporarily reveal for measurement
      const prev = panel.style.display;
      panel.style.visibility = 'hidden';
      panel.style.display = 'block';
      panelHeight = panel.offsetHeight || panel.getBoundingClientRect().height || 220;
      panel.style.display = prev;
      panel.style.visibility = '';
    }
    const viewportH = window.innerHeight || document.documentElement.clientHeight;
    const spaceBelow = viewportH - tRect.bottom;
    const spaceAbove = tRect.top;

    if (spaceBelow < panelHeight && spaceAbove > panelHeight) {
      // flip above
      panel.classList.add('open-up');
    } else {
      panel.classList.remove('open-up');
    }
  }

  /* attach observers for repositioning (resize/scroll) */
  function attachGuestReposition() {
    const t = document.getElementById('guestToggle');
    const p = document.getElementById('guestPanel');
    if (!t || !p) return;
    const observer = new MutationObserver(() => {
      if (p.getAttribute('aria-hidden') === 'false') setTimeout(() => repositionGuestPanel(t, p), 8);
    });
    observer.observe(p, { attributes: true, attributeFilter: ['aria-hidden', 'class'] });
    window.addEventListener('resize', () => repositionGuestPanel(t, p), { passive: true });
    window.addEventListener('scroll', () => repositionGuestPanel(t, p), { passive: true });
  }


  /* =========================
     NAV (mobile toggle)
     ========================= */
  function navInit() {
    const toggle = document.querySelector('.nav-toggle');
    const navList = document.getElementById('navlist');
    if (!toggle || !navList) return;
    toggle.addEventListener('click', () => {
      const open = navList.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  /* testimonialInit() — add this to apps.js before boot() runs */
function testimonialInit() {
  if (window.__testimonialInitDone) return;
  window.__testimonialInitDone = true;

  // render star ratings
  (function renderStars() {
    const cards = document.querySelectorAll('.testi-card[data-rating]');
    if (!cards.length) return;
    cards.forEach(card => {
      const score = Math.max(0, Math.min(5, parseInt(card.getAttribute('data-rating'), 10) || 0));
      let container = card.querySelector('.testi-rating');
      if (!container) {
        container = document.createElement('div');
        container.className = 'testi-rating';
        const name = card.querySelector('.testi-name');
        if (name && name.parentNode) name.parentNode.appendChild(container);
        else card.insertBefore(container, card.firstChild);
      } else {
        container.innerHTML = '';
      }
      for (let i = 1; i <= 5; i++) {
        const span = document.createElement('span');
        span.className = 'star' + (i <= score ? ' filled' : '');
        span.textContent = '★';
        container.appendChild(span);
      }
      container.setAttribute('aria-label', `${score} out of 5 stars`);
    });
  })();

  // continuous loop scroller
  (function setupLoop() {
    let root = document.getElementById('testiSlider') || document.querySelector('.testimonials');
    if (!root) return;
    let track = root.querySelector('.testi-track') || (root.classList.contains('testi-track') ? root : null);
    if (!track) track = document.querySelector('.testi-track');
    if (!track) { console.warn('Testimonials: no .testi-track found.'); return; }

    if (track.__loopInit) return;
    track.__loopInit = true;

    const cards = Array.from(track.querySelectorAll('.testi-card'));
    if (!cards.length) return;

    const scroller = document.createElement('div');
    scroller.className = 'testi-scroller';
    cards.forEach(c => scroller.appendChild(c));

    const clone = scroller.cloneNode(true);
    const inner = document.createElement('div');
    inner.className = 'testi-inner';
    inner.appendChild(scroller);
    inner.appendChild(clone);

    track.innerHTML = '';
    track.appendChild(inner);

    let offset = 0;
    let lastTs = null;
    let paused = false;
    const speed = 0.18;

    const pause = () => { paused = true; track.classList.add('paused'); };
    const unpause = () => { paused = false; track.classList.remove('paused'); lastTs = null; };

    track.addEventListener('mouseenter', pause, { passive: true });
    track.addEventListener('mouseleave', unpause, { passive: true });
    track.addEventListener('touchstart', pause, { passive: true });
    track.addEventListener('touchend', unpause, { passive: true });
    track.addEventListener('pointerdown', pause, { passive: true });
    document.addEventListener('pointerup', unpause);

    if (!track.hasAttribute('tabindex')) track.setAttribute('tabindex', '-1');

    function computeInitialOffset() {
      const scWidth = scroller.getBoundingClientRect().width || 1;
      const tW = track.getBoundingClientRect().width || 1;
      return Math.min(Math.max((scWidth - tW) / 2, 0), scWidth - 1);
    }
    offset = computeInitialOffset();

    function step(ts) {
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(60, ts - lastTs);
      lastTs = ts;
      if (!paused) {
        offset += speed * dt;
        const w = scroller.getBoundingClientRect().width || 1;
        if (offset >= w) offset -= w;
        inner.style.transform = `translate3d(${-offset}px, 0, 0)`;
      }
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);

    let resizeTO;
    window.addEventListener('resize', () => {
      lastTs = null;
      clearTimeout(resizeTO);
      resizeTO = setTimeout(() => {
        const w = scroller.getBoundingClientRect().width || 1;
        if (offset >= w) offset %= w;
      }, 120);
    }, { passive: true });
  })();
}


  /* =========================
     Boot/Init
     ========================= */
  function boot() {
    heroSliderInit();
    guestPickerInit();
    attachGuestReposition();
    testimonialInit();
    navInit();

    // ensure hero booking layout correct on load/resizes
    function heroBookingPlacement() {
      const booking = document.querySelector('.hero-booking');
      if (!booking) return;
      if (window.innerWidth > 760) {
        booking.style.position = 'absolute';
        booking.style.left = '50%';
        booking.style.transform = 'translateX(-50%)';
        booking.style.bottom = '8%';
      } else {
        booking.style.position = 'static';
        booking.style.transform = 'none';
      }
    }
    heroBookingPlacement();
    window.addEventListener('resize', heroBookingPlacement, { passive: true });
  }

  // run when DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();

// Scroll-to-top behavior
(function () {
  const btn = document.getElementById('scrollTopBtn');
  if (!btn) return;

  // show button after user scrolls down this many pixels
  const showAfter = 240;

  function onScroll() {
    if (window.scrollY > showAfter) btn.classList.add('visible');
    else btn.classList.remove('visible');
  }

  // smooth scroll to top
  function scrollToTop(e) {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    btn.blur();
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  btn.addEventListener('click', scrollToTop);
  btn.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); scrollToTop(e); }});

  // init state
  onScroll();
})();


/* =========================
   ABOUT SLIDER (like hero slider) — FIXED
   ========================= */

(function aboutSliderInit() {
  const slider = document.getElementById('aboutSlider');
  if (!slider) return;

  // the visible arrows/dots sit in the wrapper, not inside #aboutSlider
  const wrap = slider.closest('.about-slider-wrap') || document;

  const slides = Array.from(slider.querySelectorAll('.about-slide'));
  const prevBtn = wrap.querySelector('.about-prev');
  const nextBtn = wrap.querySelector('.about-next');
  const dotsContainer = wrap.querySelector('#aboutDots') || document.getElementById('aboutDots');

  // ensure buttons are non-submit
  if (prevBtn) prevBtn.type = prevBtn.type || 'button';
  if (nextBtn) nextBtn.type = nextBtn.type || 'button';

  let idx = 0;
  let dots = [];

  // safe attach
  function safeClick(btn, handler) {
    if (!btn) return;
    // remove any previously attached default handlers (defensive)
    btn.addEventListener('click', (e) => {
      // no page navigation / jumps
      e.preventDefault();
      e.stopPropagation();
      handler();
    }, { passive: false });
  }

  // create dots safely (populate `dots` before any show() call)
  if (dotsContainer) {
    dotsContainer.innerHTML = '';
    slides.forEach((_, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      if (i === 0) dot.classList.add('active');
      dot.setAttribute('aria-label', `Go to slide ${i + 1}`);
      dot.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); goTo(i); });
      dotsContainer.appendChild(dot);
    });
    dots = Array.from(dotsContainer.children);
  } else {
    dots = [];
  }

  function show(i) {
    slides.forEach(s => s.classList.remove('active'));
    if (slides[i]) slides[i].classList.add('active');

    if (dots && dots.length) {
      dots.forEach(d => d.classList.remove('active'));
      if (dots[i]) dots[i].classList.add('active');
    }
  }

  function next() {
    idx = (idx + 1) % slides.length;
    show(idx);
  }

  function prev() {
    idx = (idx - 1 + slides.length) % slides.length;
    show(idx);
  }

  function goTo(i) {
    idx = i;
    show(idx);
  }

  safeClick(nextBtn, next);
  safeClick(prevBtn, prev);

  // keyboard
  slider.tabIndex = slider.tabIndex || -1;
  slider.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') prev();
    if (e.key === 'ArrowRight') next();
  });

  // swipe
  (function swipe() {
    let startX = 0;
    slider.addEventListener('touchstart', (e) => { startX = e.changedTouches[0].clientX; }, { passive: true });
    slider.addEventListener('touchend', (e) => {
      const endX = e.changedTouches[0].clientX;
      const delta = endX - startX;
      if (Math.abs(delta) > 40) {
        if (delta < 0) next(); else prev();
      }
    }, { passive: true });
  })();

  // initial render
  show(idx);  
})();

// Prevent guest-toggle auto-focus from scrolling the page
(function(){
  const gt = document.getElementById('guestToggle');
  if (!gt) return;

  // prevent scroll when GT somehow gets focused
  gt.addEventListener('focus', (e) => {
    e.preventDefault();
    gt.blur();  // remove focus instantly so browser won't scroll
  }, true);
})();

// Unified flip-card handler (replaces duplicate in apps.js)
(function packageFlipInit() {
  const cards = document.querySelectorAll('.pkg-flip-card');
  if (!cards.length) return;

  // toggle flip when clicking card (but ignore Book buttons)
  cards.forEach(card => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('.btn-primary')) return;
      card.classList.toggle('is-flipped');

      // small repaint trick for some browsers to ensure back content renders
      const back = card.querySelector('.pkg-back');
      if (back) {
        back.style.transform = getComputedStyle(back).transform + ' translateZ(0.0001px)';
        void back.offsetHeight; // force reflow
      }
    }, { passive: false });
  });

  // close any flipped card when clicking outside (single doc listener)
  document.addEventListener('click', (e) => {
    // if click is inside any flipped card, do nothing
    if (e.target.closest('.pkg-flip-card')) return;
    document.querySelectorAll('.pkg-flip-card.is-flipped').forEach(c => c.classList.remove('is-flipped'));
  });

  // close on ESC
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.pkg-flip-card.is-flipped').forEach(c => c.classList.remove('is-flipped'));
    }
  });
})();

/* Promo video lightbox handler — lazy loads embed and stops playback on close */
(function promoVideoInit() {
  // require DOM ready
  function init() {
    const modal = document.getElementById('videoModal');
    if (!modal) return;
    const embedHolder = modal.querySelector('[data-embed]');
    const thumbBtn = document.querySelector('.promo-thumb');
    const closeEls = modal.querySelectorAll('[data-close]');
    let currentSrc = '';

    function openVideo(src) {
      if (!src) return;
      // avoid re-creating if same
      if (currentSrc !== src) {
        embedHolder.innerHTML = '';
        // If src looks like an embed URL (YouTube), create iframe
        if (src.startsWith('http')) {
          const iframe = document.createElement('iframe');
          iframe.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture');
          iframe.setAttribute('allowfullscreen', '');
          iframe.src = src;
          embedHolder.appendChild(iframe);
        } else {
          // fallback: if you pass a file path to data-video-id use HTML5 video
          const v = document.createElement('video');
          v.controls = true;
          v.autoplay = true;
          v.playsInline = true;
          v.src = src;
          v.style.width = '100%';
          v.style.height = '100%';
          embedHolder.appendChild(v);
        }
        currentSrc = src;
      }
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden'; // prevent background scroll
      // focus close button for keyboard users
      modal.querySelector('.video-close')?.focus?.();
    }

    function closeVideo() {
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      // stop playback: remove embed content (works for iframe & video)
      embedHolder.innerHTML = '';
      currentSrc = '';
    }

    // open when clicking thumbnail
    thumbBtn?.addEventListener('click', function (e) {
      e.preventDefault();
      const src = thumbBtn.getAttribute('data-video-id');
      openVideo(src);
    });

    // close handlers (backdrop, close button)
    closeEls.forEach(btn => btn.addEventListener('click', closeVideo));
    modal.querySelector('.video-modal-backdrop')?.addEventListener('click', closeVideo);

    // ESC closes
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modal.getAttribute('aria-hidden') === 'false') closeVideo();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/* ==========================
   TESTIMONIALS — robust continuous loop (final)
   Paste this once at the end of apps.js
   ========================== */
(function testimonialsLoopInit() {
  if (window.__testimonialsLoopInit) return;
  window.__testimonialsLoopInit = true;

  function renderStars() {
    const cards = document.querySelectorAll('.testi-card[data-rating]');
    if (!cards.length) return;
    cards.forEach(card => {
      const score = Math.max(0, Math.min(5, parseInt(card.getAttribute('data-rating'), 10) || 0));
      let container = card.querySelector('.testi-rating');
      if (!container) {
        container = document.createElement('div');
        container.className = 'testi-rating';
        const name = card.querySelector('.testi-name');
        if (name && name.parentNode) name.parentNode.appendChild(container);
        else card.insertBefore(container, card.firstChild);
      } else {
        container.innerHTML = '';
      }
      for (let i = 1; i <= 5; i++) {
        const span = document.createElement('span');
        span.className = 'star' + (i <= score ? ' filled' : '');
        span.textContent = '★';
        container.appendChild(span);
      }
      container.setAttribute('aria-label', `${score} out of 5 stars`);
    });
  }

  function setupLoop() {
    // locate track robustly
    let root = document.getElementById('testiSlider') || document.querySelector('.testimonials');
    if (!root) return;
    let track = root.querySelector('.testi-track') || (root.classList.contains('testi-track') ? root : null);
    if (!track) track = document.querySelector('.testi-track');
    if (!track) { console.warn('Testimonials: no .testi-track found.'); return; }

    if (track.__loopInit) return;
    track.__loopInit = true;

    // collect cards
    const cards = Array.from(track.querySelectorAll('.testi-card'));
    if (!cards.length) return;

    // build scroller and clone
    const scroller = document.createElement('div');
    scroller.className = 'testi-scroller';
    cards.forEach(c => scroller.appendChild(c));
    const clone = scroller.cloneNode(true);

    // inner wrapper to transform
    const inner = document.createElement('div');
    inner.className = 'testi-inner';
    inner.appendChild(scroller);
    inner.appendChild(clone);

    track.innerHTML = '';
    track.appendChild(inner);

    let offset = 0;
    let lastTs = null;
    let paused = false;
    let speed = 0.18; // px per ms

    const pause = () => { paused = true; track.classList.add('paused'); };
    const unpause = () => { paused = false; track.classList.remove('paused'); lastTs = null; };

    track.addEventListener('mouseenter', pause, { passive: true });
    track.addEventListener('mouseleave', unpause, { passive: true });
    track.addEventListener('touchstart', pause, { passive: true });
    track.addEventListener('touchend', unpause, { passive: true });
    track.addEventListener('pointerdown', pause, { passive: true });
    document.addEventListener('pointerup', unpause);

    if (!track.hasAttribute('tabindex')) track.setAttribute('tabindex', '-1');

    // center initially so cards are visible
    function computeInitialOffset() {
      const scWidth = scroller.getBoundingClientRect().width || 1;
      const tW = track.getBoundingClientRect().width || 1;
      return 0;
    }
    offset = computeInitialOffset();

    function step(ts) {
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(60, ts - lastTs);
      lastTs = ts;
      if (!paused) {
        offset += speed * dt;
        const w = scroller.getBoundingClientRect().width || 1;
        if (offset >= w) offset -= w;
        inner.style.transform = `translateX(${-offset}px)`;
      }
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);

    // resize handler
    let tO;
    window.addEventListener('resize', () => {
      lastTs = null;
      clearTimeout(tO);
      tO = setTimeout(() => {
        const w = scroller.getBoundingClientRect().width || 1;
        if (offset >= w) offset %= w;
      }, 120);
    }, { passive: true });
  }

  function init() {
    renderStars();
    setupLoop();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

// Scroll to top button
const scrollBtn = document.getElementById("scrollTopBtn");

window.addEventListener("scroll", () => {
  if (window.scrollY > 300) {
    scrollBtn.classList.add("show");
  } else {
    scrollBtn.classList.remove("show");
  }
});

scrollBtn.addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: "smooth" });
});

/* ===== Global smooth scroll + slide-in animation ===== */
(function () {

  // Smooth scroll that accounts for fixed header
  function initSmoothScroll() {
    const header = document.querySelector('.site-header');

    document.addEventListener('click', function (e) {
      const link = e.target.closest('a[href^="#"]');
      if (!link) return;

      const id = link.getAttribute('href');
      if (!id || id === '#') return;

      const target = document.querySelector(id);
      if (!target) return;

      e.preventDefault();

      const headerHeight = header ? header.getBoundingClientRect().height : 0;
      const y = target.getBoundingClientRect().top + window.scrollY - headerHeight - 10;

      window.scrollTo({
        top: y,
        behavior: 'smooth'
      });
    });
  }

  // Slide-in animation observer
  function initSlideIn() {
    const items = document.querySelectorAll('.slide-in');
    if (!items.length) return;

    const obs = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          obs.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.1
    });

    items.forEach(item => obs.observe(item));
  }

  // Boot
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      initSmoothScroll();
      initSlideIn();
    });
  } else {
    initSmoothScroll();
    initSlideIn();
  }

})();
