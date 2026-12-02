/* Scroll motion — smooth scrolling + scroll-linked effects (GSAP ScrollTrigger, SplitText, Lenis).
   Everything is driven by data attributes in index.html:
     [data-words]     heading lights up word by word as it scrolls through the viewport
     [data-lag]       children rise from below, each one lagging a little behind the previous
     [data-parallax]  image drifts inside its frame
   plus the hero parallax.
   With reduced motion (or if the libraries fail to load) nothing here runs and the page reads normally. */
(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { gsap, ScrollTrigger, SplitText, Lenis } = window;
  if (reduceMotion || !gsap || !ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger, ...(SplitText ? [SplitText] : []));

  /* ---------- Smooth scroll ---------- */
  if (Lenis) {
    const lenis = new Lenis({ lerp: 0.1, smoothWheel: true, anchors: true });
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


  // Positions depend on image heights; recalculate once everything has loaded
  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
