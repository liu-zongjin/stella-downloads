/* Quiet overview: alternate real screenshots and short, silent film excerpts. */
(() => {
  const carousel = document.querySelector('[data-hero-carousel]');
  if (!carousel) return;
  const slides = [...carousel.querySelectorAll('.hero-slide')];
  const previous = carousel.querySelector('[data-hero-prev]');
  const next = carousel.querySelector('[data-hero-next]');
  const toggle = carousel.querySelector('[data-hero-toggle]');
  if (slides.length < 2 || !previous || !next || !toggle) return;

  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  let running = motion.matches;
  let current = 0;
  let visible = !('IntersectionObserver' in window);
  let hovered = false;
  let focused = false;
  let timer;

  const prepare = slide => {
    if (!(slide instanceof HTMLVideoElement) || slide.hasAttribute('src')) return;
    slide.preload = 'auto';
    slide.addEventListener('loadedmetadata', () => {
      const start = Number(slide.dataset.start || 0);
      if (Number.isFinite(start) && start < slide.duration) slide.currentTime = start;
    }, { once: true });
    slide.src = slide.dataset.carouselSrc;
    slide.load();
  };

  function refresh() {
    clearTimeout(timer);
    const active = slides[current];
    const activeVideo = active instanceof HTMLVideoElement ? active : null;
    slides.forEach((slide, index) => {
      slide.classList.toggle('is-active', index === current);
      if (slide instanceof HTMLVideoElement && index !== current) slide.pause();
    });
    carousel.setAttribute('aria-label', `Stella 功能概览：${active.dataset.label}`);
    toggle.setAttribute('aria-label', running ? '暂停轮播' : '播放轮播');
    toggle.textContent = running ? 'Ⅱ' : '▶';
    if (activeVideo) {
      prepare(activeVideo);
      if (running && visible && !document.hidden) activeVideo.play().catch(() => {});
      else activeVideo.pause();
    }
    if (running && visible && !document.hidden && !hovered && !focused) {
      prepare(slides[(current + 1) % slides.length]);
      timer = setTimeout(() => show(current + 1), 1800);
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
  carousel.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') { hovered = true; refresh(); }
  });
  carousel.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse') { hovered = false; refresh(); }
  });
  carousel.addEventListener('focusin', () => { focused = true; refresh(); });
  carousel.addEventListener('focusout', event => {
    if (!carousel.contains(event.relatedTarget)) { focused = false; refresh(); }
  });
  motion.addEventListener('change', () => { running = motion.matches; refresh(); });
  document.addEventListener('visibilitychange', refresh);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.isIntersecting);
      refresh();
    }, { threshold: .15 }).observe(carousel);
  }
  carousel.classList.add('is-ready');
  refresh();
})();
