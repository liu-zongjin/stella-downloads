/* Quiet overview: alternate real screenshots and short, silent film excerpts. */
(() => {
  const carousel = document.querySelector('[data-hero-carousel]');
  if (!carousel) return;
  const slides = [...carousel.querySelectorAll('.hero-slide')];
  const previous = carousel.querySelector('[data-hero-prev]');
  const next = carousel.querySelector('[data-hero-next]');
  const toggle = carousel.querySelector('[data-hero-toggle]');
  const label = carousel.querySelector('[data-hero-label]');
  if (slides.length < 2 || !previous || !next || !toggle) return;

  const caption = slide => slide.dataset.caption || slide.dataset.label;
  // Feather a still behind the full frame. The video itself is decoded only once.
  const halos = slides.map(slide => {
    const halo = new Image();
    halo.className = 'reel-halo';
    halo.alt = '';
    halo.decoding = 'async';
    halo.src = slide.poster || slide.src;
    slide.before(halo);
    return halo;
  });
  const steps = slides.map((slide, index) => {
    const step = document.createElement('button');
    step.type = 'button';
    step.setAttribute('aria-label', '展示' + caption(slide));
    step.addEventListener('click', () => show(index));
    return step;
  });
  carousel.querySelector('.reel-steps').append(...steps);
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  let running = motion.matches;
  let current = running ? Math.max(0, slides.findIndex(slide => slide.classList.contains('is-active'))) : 0;
  let visible = !('IntersectionObserver' in window);
  let timer;

  const prepare = slide => {
    if (!(slide instanceof HTMLVideoElement) || slide.hasAttribute('src')) return;
    slide.preload = 'auto';
    slide.addEventListener('loadedmetadata', () => {
      const start = Number(slide.dataset.start || 0);
      if (Number.isFinite(start) && start < slide.duration) slide.currentTime = start;
    }, { once: true });
    // Dissolve into the next scene at the end of a short excerpt, without a jump cut back to frame one.
    slide.addEventListener('ended', () => {
      if (slide === slides[current] && running && visible && !document.hidden) show(current + 1);
    });
    slide.src = slide.dataset.carouselSrc;
    slide.load();
  };

  function refresh() {
    clearTimeout(timer);
    const playing = running && visible && !document.hidden && !document.querySelector('.media-view[open]');
    const active = slides[current];
    const activeVideo = active instanceof HTMLVideoElement ? active : null;
    slides.forEach((slide, index) => {
      slide.classList.toggle('is-active', index === current);
      halos[index].classList.toggle('is-lit', index === current);
      steps[index].setAttribute('aria-pressed', String(index === current));
      if (slide instanceof HTMLVideoElement && index !== current) slide.pause();
    });
    carousel.setAttribute('aria-label', `Stella 功能概览：${caption(active)}`);
    if (label) label.textContent = caption(active);
    toggle.setAttribute('aria-label', running ? '暂停轮播' : '播放轮播');
    toggle.textContent = running ? 'Ⅱ' : '▶';
    if (activeVideo) {
      prepare(activeVideo);
      if (playing) activeVideo.play().catch(() => {});
      else activeVideo.pause();
    }
    if (playing) {
      prepare(slides[(current + 1) % slides.length]);
      timer = setTimeout(() => show(current + 1), activeVideo ? 3200 : 2500);
    }
  }

  function show(index) {
    current = (index + slides.length) % slides.length;
    const slide = slides[current];
    if (slide instanceof HTMLVideoElement && slide.readyState >= 1) {
      const start = Number(slide.dataset.start || 0);
      if (Number.isFinite(start) && start < slide.duration) slide.currentTime = start;
    }
    refresh();
  }

  previous.addEventListener('click', () => show(current - 1));
  next.addEventListener('click', () => show(current + 1));
  toggle.addEventListener('click', () => { running = !running; refresh(); });
  // Keep vertical gestures native, including in iOS Safari.
  const viewer = carousel.querySelector('.hero-showreel');
  let touch;
  viewer.addEventListener('touchstart', event => {
    touch = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  viewer.addEventListener('touchend', event => {
    if (!touch) return;
    const dx = event.changedTouches[0].clientX - touch.clientX;
    const dy = event.changedTouches[0].clientY - touch.clientY;
    touch = null;
    if (Math.abs(dx) > Math.max(42, Math.abs(dy) * 1.5)) show(current + (dx < 0 ? 1 : -1));
  }, { passive: true });
  carousel.addEventListener('focusin', event => {
    if (event.target.matches(':focus-visible') && !carousel.contains(event.relatedTarget)) {
      running = false;
      refresh();
    }
  });
  motion.addEventListener('change', () => { running = motion.matches; refresh(); });
  document.addEventListener('visibilitychange', refresh);
  document.addEventListener('stella:preview', refresh);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.isIntersecting);
      refresh();
    }, { threshold: .15 }).observe(carousel);
  }
  carousel.classList.add('is-ready');
  refresh();
})();
