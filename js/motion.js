/* Scroll motion — smooth scrolling + scroll-linked effects (GSAP ScrollTrigger, SplitText, Lenis).
   Everything is driven by data attributes in index.html:
     [data-words]     heading lights up word by word as it scrolls through the viewport
     [data-lag]       children rise from below, each one lagging a little behind the previous
     [data-parallax]  image drifts inside its frame
   plus the hero parallax and the footer pull (spectrum bars stretch past the end of the page).
   With reduced motion (or if the libraries fail to load) nothing here runs and the page reads normally. */
(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { gsap, ScrollTrigger, SplitText, Lenis } = window;
  if (reduceMotion || !gsap || !ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger, ...(SplitText ? [SplitText] : []));

  /* ---------- Smooth scroll ---------- */
  let lenis = null;
  if (Lenis) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true, anchors: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
    // Freeze page scrolling while the slide-out menu is open
    new MutationObserver(() => {
      document.body.classList.contains('menu-open') ? lenis.stop() : lenis.start();
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }

  const scrub = (trigger, start, end) => ({ trigger, start, end, scrub: true });

  /* ---------- Hero: background drifts slower than the page, copy lifts away ---------- */
  const hero = document.querySelector('.hero');
  if (hero) {
    gsap.to('.hero__media', { yPercent: 16, ease: 'none', scrollTrigger: scrub(hero, 'top top', 'bottom top') });
    gsap.to('.hero__copy', {
      y: () => -hero.offsetHeight * 0.2, opacity: 0.15, ease: 'none',
      scrollTrigger: scrub(hero, 'top top', 'bottom top'),
    });
  }

  /* ---------- Headlines read in word by word ---------- */
  if (SplitText) {
    document.querySelectorAll('[data-words]').forEach((el) => {
      const split = SplitText.create(el, { type: 'words', wordsClass: 'word' });
      gsap.fromTo(split.words, { opacity: 0.18 }, {
        opacity: 1, ease: 'none', stagger: 0.1,
        scrollTrigger: scrub(el, 'top 85%', 'bottom 45%'),
      });
    });
  }

  /* ---------- Card rows rise with a lag per card ---------- */
  // data-lag="fast": shorter rise that settles soon after the row enters the screen
  document.querySelectorAll('[data-lag]').forEach((row) => {
    const fast = row.dataset.lag === 'fast';
    const tl = gsap.timeline({ scrollTrigger: scrub(row, 'top bottom', fast ? 'top 80%' : 'top 35%') });
    [...row.children].forEach((item, i) => {
      tl.fromTo(item, { y: fast ? '3em' : '10em' }, { y: 0, ease: 'none', duration: 1 }, i * (fast ? 0.08 : 0.22));
    });
  });

  /* ---------- Images drift inside their frames ---------- */
  document.querySelectorAll('[data-parallax]').forEach((img) => {
    gsap.fromTo(img, { yPercent: -8 }, {
      yPercent: 8, ease: 'none',
      scrollTrigger: scrub(img.closest(':not(picture, img)'), 'top bottom', 'bottom top'),
    });
  });

  /* ---------- Footer pull: scroll past the end and the spectrum bars stretch, then spring back ---------- */
  const pull = document.querySelector('[data-pull]');
  const space = document.querySelector('[data-pull-space]');
  const strip = pull && pull.querySelector('[data-pull-bars]');
  const bars = strip ? [...strip.children] : [];
  if (bars.length > 1 && space) {
    const touch = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    const mid = (bars.length - 1) / 2;
    const weights = bars.map((_, i) => 0.2 + 0.8 * (1 - Math.abs(i - mid) / mid)); // middle bar tallest
    const setters = bars.map((b) => gsap.quickSetter(b, 'scaleY'));
    let barH = 12, maxPull = 0;
    const measure = () => {
      barH = bars[0].offsetHeight || 12;
      maxPull = Math.max((touch ? window.innerHeight * 0.28 : space.offsetHeight) - barH, 0);
    };
    const stretch = (p) => { const d = p * maxPull; setters.forEach((set, i) => set(1 + (d * weights[i]) / barH)); };
    const pin = (on) => strip.classList.toggle('is-pinned', on);

    if (!touch) {
      // Desktop: a strip of extra scroll room under the footer; scrolling into it stretches the bars,
      // and shortly after the wheel stops the page glides back to the real end.
      document.documentElement.classList.add('has-pull');
      measure();
      const st = ScrollTrigger.create({
        trigger: space, start: 'top bottom', end: 'bottom bottom', invalidateOnRefresh: true,
        onRefresh: measure,
        onUpdate: (self) => stretch(self.progress),
        onEnter: () => pin(true), onEnterBack: () => pin(true), onLeaveBack: () => { pin(false); stretch(0); },
      });
      let timer = null, returning = false;
      const release = () => {
        clearTimeout(timer);
        if (returning || st.progress <= 0.001) return;
        returning = true;
        const done = () => { returning = false; };
        const ease = (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));
        if (lenis) lenis.scrollTo(st.start, { duration: 0.8, easing: ease, onComplete: done });
        else { window.scrollTo({ top: st.start, behavior: 'smooth' }); setTimeout(done, 800); }
      };
      window.addEventListener('wheel', () => { returning = false; clearTimeout(timer); timer = setTimeout(release, 100); }, { passive: true });
      window.addEventListener('keyup', release);
      window.addEventListener('pointerup', release);
    } else {
      // Touch: at the very bottom, dragging up pulls the bars with increasing resistance; letting go springs them back.
      let pulling = false, originY = 0, progress = { v: 0 }, spring = null;
      const atBottom = () => window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      const resist = (d) => (maxPull ? 1 - Math.exp((-d * 0.75) / maxPull) : 0);
      const end = () => {
        if (!pulling) return;
        pulling = false;
        spring = gsap.to(progress, { v: 0, duration: 0.9, ease: 'elastic.out(1, 0.55)', onUpdate: () => stretch(progress.v), onComplete: () => pin(false) });
      };
      window.addEventListener('touchstart', (e) => { pulling = false; originY = e.touches[0].clientY; }, { passive: true });
      window.addEventListener('touchmove', (e) => {
        if (e.touches.length > 1) { end(); return; }
        const y = e.touches[0].clientY;
        if (!pulling) {
          if (originY - y <= 0 || !atBottom()) { originY = y; return; }
          if (spring) spring.kill();
          measure(); pin(true); pulling = true; originY = y;
          return;
        }
        e.preventDefault();
        progress.v = resist(Math.max(originY - y, 0));
        stretch(progress.v);
      }, { passive: false });
      window.addEventListener('touchend', end, { passive: true });
      window.addEventListener('touchcancel', end, { passive: true });
    }
  }

  // Positions depend on image heights; recalculate once everything has loaded
  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
