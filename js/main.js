(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Header: solid after hero ---------- */
  const header = $('#siteHeader');
  const onScroll = () => header.classList.toggle('is-solid', window.scrollY > 40);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Slide-out menu ---------- */
  const menu = $('#siteMenu');
  const overlay = $('#menuOverlay');
  const openBtn = $('#menuOpen');
  const closeBtn = $('#menuClose');
  overlay.hidden = false;
  let lastFocus = null;

  const openMenu = () => {
    lastFocus = document.activeElement;
    document.body.classList.add('menu-open');
    menu.setAttribute('aria-hidden', 'false');
    openBtn.setAttribute('aria-expanded', 'true');
    setTimeout(() => closeBtn.focus(), 50);
  };
  const closeMenu = () => {
    document.body.classList.remove('menu-open');
    menu.setAttribute('aria-hidden', 'true');
    openBtn.setAttribute('aria-expanded', 'false');
    (lastFocus || openBtn).focus();
  };
  openBtn.addEventListener('click', openMenu);
  closeBtn.addEventListener('click', closeMenu);
  overlay.addEventListener('click', closeMenu);
  document.addEventListener('keydown', (e) => {
    if (!document.body.classList.contains('menu-open')) return;
    if (e.key === 'Escape') closeMenu();
    if (e.key === 'Tab') { // keep focus inside the panel
      const f = $$('button, a[href]', menu).filter((el) => el.offsetParent !== null);
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  // Accordion, same behaviour as farmminerals.com's menu:
  // - mouse: hovering an item opens it after 90ms (closing the others); leaving it closes it.
  //   Items without links (Our Blog, Contact us) still "open" so they slide right and dim the rest.
  // - touch / keyboard: tapping or pressing Enter on a group heading toggles it.
  const menuItems = $$('.menu__item');
  let lastPointer = 'mouse', hoverTimer = 0;
  document.addEventListener('pointerdown', (e) => { lastPointer = e.pointerType || 'mouse'; }, true);
  const setOpen = (item, open) => {
    if (open) menuItems.forEach((i) => { if (i !== item) setOpen(i, false); });
    item.classList.toggle('is-open', open);
    const b = $('button.menu__trigger', item); if (b) b.setAttribute('aria-expanded', String(open));
  };
  const closeAllGroups = () => { clearTimeout(hoverTimer); menuItems.forEach((i) => setOpen(i, false)); };
  menuItems.forEach((item) => {
    item.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => setOpen(item, true), 90);
    });
    item.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'mouse') return;
      clearTimeout(hoverTimer);
      setOpen(item, false);
    });
    const trigger = $('button.menu__trigger', item);
    if (!trigger) return;
    trigger.addEventListener('click', (e) => {
      // A real mouse click on an already-hovered heading just keeps it open
      if (lastPointer === 'mouse' && e.detail > 0) { setOpen(item, true); return; }
      setOpen(item, !item.classList.contains('is-open'));
    });
  });
  openBtn.addEventListener('click', closeAllGroups);
  closeBtn.addEventListener('click', closeAllGroups);
  overlay.addEventListener('click', closeAllGroups);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAllGroups(); });

  /* ---------- Hero slideshow (Lucid-style crossfade) ---------- */
  // Each slide has its own media layer: a poster (the video's exact first frame, or the photo)
  // plus its video, if it has one. Changing slide fades the new layer in on top over FADE_MS
  // while the old one stays fully visible underneath, so the picture never dips to black or
  // to another slide's photo. Once covered, the old layer is hidden and its video paused.
  const hero = $('#hero');
  const slides = $$('.hero__slide', hero);
  const layers = $$('.hero__layer', hero);
  const dots = $$('.dots button', hero);
  const SLIDE_MS = 6000, FADE_MS = 1000;
  hero.style.setProperty('--slide-ms', SLIDE_MS + 'ms');
  hero.style.setProperty('--fade-ms', FADE_MS + 'ms');
  const ring = $('.ring__progress', hero);
  let current = 0, timer = null, playing = !reduceMotion;
  let remaining = SLIDE_MS, startedAt = 0; // lets pause/resume continue mid-slide
  // Videos wait for the page (poster, fonts, scripts) to finish loading so they don't compete with it
  let pageLoaded = document.readyState === 'complete';

  const videoOf = (k) => $('video', layers[k]);
  // Attach a layer's video source the first time it's needed; each clip then stays buffered
  const loadVideo = (k) => {
    const v = videoOf(k);
    if (!v || reduceMotion || v.getAttribute('src')) return v;
    v.preload = 'auto';
    v.src = layers[k].dataset.video;
    v.addEventListener('playing', () => v.classList.add('is-on'), { once: true });
    return v;
  };
  const syncVideos = () => {
    layers.forEach((l, k) => {
      const v = videoOf(k);
      if (!v) return;
      if (k === current && playing && pageLoaded && !reduceMotion) loadVideo(k).play().catch(() => {});
      else if (k === current || !l.classList.contains('is-prev')) v.pause(); // the fading-out layer keeps moving
    });
    // Warm up the next slide's video so it's ready (first frame decoded) when we get there
    if (pageLoaded) loadVideo((current + 1) % slides.length);
  };
  if (!pageLoaded) window.addEventListener('load', () => { pageLoaded = true; syncVideos(); }, { once: true });

  const fadeTimers = new Map();
  const show = (i) => {
    const next = (i + slides.length) % slides.length;
    if (next !== current) {
      const old = layers[current];
      old.classList.remove('is-active');
      old.classList.add('is-prev');
      clearTimeout(fadeTimers.get(old));
      fadeTimers.set(old, setTimeout(() => { old.classList.remove('is-prev'); syncVideos(); }, FADE_MS));
      const v = videoOf(next);
      if (v && v.getAttribute('src')) try { v.currentTime = 0; } catch (e) { /* not seekable yet */ }
    }
    current = next;
    const layer = layers[current];
    clearTimeout(fadeTimers.get(layer));
    layer.classList.remove('is-prev');
    layer.classList.add('is-active');
    hero.classList.toggle('has-video', !!layer.dataset.video);
    slides.forEach((s, k) => {
      const on = k === current;
      s.classList.toggle('is-active', on);
      s.setAttribute('aria-hidden', String(!on));
      $$('a', s).forEach((a) => a.tabIndex = on ? 0 : -1);
    });
    dots.forEach((d) => d.classList.remove('is-active'));
    ring.style.animation = 'none';
    void hero.offsetWidth; // reflow so the dot + ring progress animations start over
    ring.style.animation = '';
    dots.forEach((d, k) => {
      d.classList.toggle('is-active', k === current);
      d.setAttribute('aria-selected', String(k === current));
    });
    remaining = SLIDE_MS;
    syncVideos();
    schedule();
  };
  const schedule = () => {
    clearTimeout(timer);
    if (!playing) return;
    startedAt = performance.now();
    timer = setTimeout(() => show(current + 1), remaining);
  };
  const setPlaying = (p) => {
    if (!p && playing) remaining = Math.max(0, remaining - (performance.now() - startedAt));
    playing = p;
    hero.classList.toggle('is-playing', p);
    $('#heroPause').setAttribute('aria-label', p ? 'Pause slideshow' : 'Play slideshow');
    syncVideos(); // pausing freezes the video frame too
    schedule();
  };
  dots.forEach((d, k) => d.addEventListener('click', () => show(k)));
  $('#heroPrev').addEventListener('click', () => show(current - 1));
  $('#heroNext').addEventListener('click', () => show(current + 1));
  $('#heroPause').addEventListener('click', () => setPlaying(!playing));
  setPlaying(playing);

  /* ---------- Horizontal carousels (programmes, news) ---------- */
  $$('[data-carousel]').forEach((ctrl) => {
    const track = document.getElementById(ctrl.dataset.carousel);
    const prev = $('[data-dir="-1"]', ctrl), next = $('[data-dir="1"]', ctrl);
    const pager = $('.pager', ctrl);
    const step = () => {
      const card = track.firstElementChild;
      const gap = parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap) || 0;
      return card.getBoundingClientRect().width + gap;
    };
    const pages = () => Math.max(1, Math.round((track.scrollWidth - track.clientWidth) / step()) + 1);
    const update = () => {
      const max = track.scrollWidth - track.clientWidth - 2;
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= max;
      if (pager) {
        const n = pages();
        if (pager.children.length !== n) pager.innerHTML = '<button tabindex="-1"></button>'.repeat(n);
        const idx = Math.round(track.scrollLeft / step());
        [...pager.children].forEach((b, k) => b.classList.toggle('is-active', k === idx));
      }
    };
    prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
    next.addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));
    track.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
    window.addEventListener('resize', update);
    update();
  });

  /* ---------- Latest news row ---------- */
  // The card at --i is featured (wider); the arrows move one story at a time and grey out at the ends.
  const ncar = $('#newsCarousel');
  if (ncar) {
    const cards = $$('.news-card', ncar);
    const prevN = $('[data-news="prev"]'), nextN = $('[data-news="next"]');
    let ni = 0;
    const goN = (n) => {
      ni = Math.max(0, Math.min(cards.length - 1, n));
      ncar.style.setProperty('--i', ni);
      cards.forEach((c, k) => c.classList.toggle('is-active', k === ni));
      prevN.disabled = ni === 0;
      nextN.disabled = ni === cards.length - 1;
    };
    // Lock the row to the tallest a featured card can get, so the section never changes height
    // (titles wrap to different line counts) and nothing below it jumps when the arrows are used.
    const lockHeight = () => {
      ncar.classList.add('is-measuring');
      ncar.style.minHeight = '';
      let max = 0;
      cards.forEach((c) => {
        const was = c.classList.contains('is-active');
        c.classList.add('is-active');
        max = Math.max(max, c.offsetHeight);
        c.classList.toggle('is-active', was);
      });
      ncar.style.minHeight = Math.ceil(max) + 'px';
      ncar.offsetHeight; // flush before re-enabling transitions
      ncar.classList.remove('is-measuring');
    };
    lockHeight();
    if (document.fonts) document.fonts.ready.then(lockHeight);
    let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(lockHeight, 150); });
    prevN.addEventListener('click', () => goN(ni - 1));
    nextN.addEventListener('click', () => goN(ni + 1));
    // Swipe / drag: a horizontal flick of 40px+ moves one story
    let sx = null, sy = 0, moved = false;
    ncar.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; moved = false; });
    ncar.addEventListener('pointermove', (e) => {
      if (sx === null || moved) return;
      const dx = e.clientX - sx;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - sy)) { moved = true; goN(ni + (dx < 0 ? 1 : -1)); }
    });
    const endN = () => { sx = null; setTimeout(() => { moved = false; }, 0); };
    ncar.addEventListener('pointerup', endN);
    ncar.addEventListener('pointercancel', endN);
    ncar.addEventListener('click', (e) => { if (moved) e.preventDefault(); }, true);
    ncar.addEventListener('dragstart', (e) => e.preventDefault());
    // Keyboard: tabbing onto a story brings it to the featured slot
    cards.forEach((c, k) => c.addEventListener('focus', () => goN(k)));
    goN(0);
  }

  /* ---------- Featured programmes carousel (Legora-style) ---------- */
  // The active card grows and the row slides to centre it (CSS, driven by --i).
  // Autoplay: every 5s the next programme moves to the centre,
  // rewinding to the first card after the last. Paused off screen, in a hidden tab,
  // or while keyboard (not mouse/touch) focus is inside. Arrows grey out at either end.
  const pcar = $('#programCarousel');
  if (pcar) {
    const section = pcar.closest('.programs');
    const items = $$('.pcar__item', pcar);
    const prevP = $('[data-pcar="prev"]', section), nextP = $('[data-pcar="next"]', section);
    let idx = items.findIndex((it) => it.classList.contains('is-active'));
    if (idx < 0) idx = 0;
    const go = (n) => {
      idx = Math.max(0, Math.min(items.length - 1, n));
      pcar.style.setProperty('--i', idx);
      items.forEach((it, k) => {
        const on = k === idx;
        it.classList.toggle('is-active', on);
        $('.pcar__card', it).tabIndex = on ? 0 : -1; // Tab reaches the active card; arrows move between them
      });
      prevP.disabled = idx === 0;
      nextP.disabled = idx === items.length - 1;
      schedule();
    };
    prevP.addEventListener('click', () => go(idx - 1));
    nextP.addEventListener('click', () => go(idx + 1));
    // Clicking a side card brings it to the centre instead of following its link
    items.forEach((it, k) => $('.pcar__card', it).addEventListener('click', (e) => {
      if (k !== idx || dragged) { e.preventDefault(); if (!dragged) go(k); }
    }));
    // Autoplay timer: restarts on every move; stopped while paused and with reduced motion
    let timer = null, inView = false, focused = false;
    function schedule() {
      clearTimeout(timer);
      if (reduceMotion || section.classList.contains('is-paused')) return;
      timer = setTimeout(() => go(idx === items.length - 1 ? 0 : idx + 1), 5000);
    }
    const syncPause = () => { section.classList.toggle('is-paused', !inView || focused || document.hidden); schedule(); };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => { inView = e.isIntersecting; syncPause(); }, { threshold: 0.35 }).observe(pcar);
    } else inView = true;
    // Clicking a card or arrow also focuses it, which used to pause autoplay. Now only
    // keyboard focus (:focus-visible) pauses; mouse and touch clicks keep the timer running.
    section.addEventListener('focusin', (e) => { focused = e.target.matches(':focus-visible'); syncPause(); });
    section.addEventListener('focusout', (e) => { if (!section.contains(e.relatedTarget)) { focused = false; syncPause(); } });
    document.addEventListener('visibilitychange', syncPause);
    // Swipe (touch and mouse drag): a horizontal flick of 40px+ moves one card
    let x0 = null, y0 = 0, dragged = false;
    pcar.addEventListener('pointerdown', (e) => { x0 = e.clientX; y0 = e.clientY; dragged = false; });
    pcar.addEventListener('pointermove', (e) => {
      if (x0 === null || dragged) return;
      const dx = e.clientX - x0;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - y0)) { dragged = true; go(idx + (dx < 0 ? 1 : -1)); }
    });
    const endDrag = () => { x0 = null; setTimeout(() => { dragged = false; }, 0); };
    pcar.addEventListener('pointerup', endDrag);
    pcar.addEventListener('pointercancel', endDrag);
    pcar.addEventListener('dragstart', (e) => e.preventDefault());
    syncPause();
    go(idx);
  }

  /* ---------- Count-up stats + reveal on scroll ---------- */
  const fmt = (n, el) => {
    const s = el.dataset.format === 'comma' ? n.toLocaleString('en-US') : String(n);
    return s + (el.dataset.suffix || '');
  };
  const countUp = (el) => {
    const target = +el.dataset.count;
    if (reduceMotion) { el.textContent = fmt(target, el); return; }
    const t0 = performance.now(), dur = 500;
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(Math.round(target * eased), el);
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-visible');
        $$('[data-count]', e.target).forEach(countUp);
        if (e.target.matches('[data-count]')) countUp(e.target);
        io.unobserve(e.target);
      });
    }, { threshold: 0.15 });
    $$('.reveal').forEach((el) => io.observe(el));
    // Each stat row counts up all at once when it comes into view
    $$('.stats, .regions__stats').forEach((el) => io.observe(el));
  } else {
    $$('.reveal').forEach((el) => el.classList.add('is-visible'));
  }

  /* ---------- Map pins: tapping a pin opens its card (Safari doesn't focus buttons on tap) ---------- */
  $$('.map__pin').forEach((pin) => pin.addEventListener('click', () => pin.focus()));

  /* ---------- Newsletter form (front-end only) ---------- */
  const form = $('#newsletterForm');
  const status = $('#nlStatus');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = form.email.value.trim();
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    status.classList.toggle('is-error', !ok);
    if (!ok) { status.textContent = 'Please enter a valid email address.'; form.email.focus(); return; }
    // TODO: connect to the Foundation's email service (e.g. Mailchimp) endpoint.
    status.textContent = 'Thank you — you’re subscribed.';
    form.reset();
  });
})();
