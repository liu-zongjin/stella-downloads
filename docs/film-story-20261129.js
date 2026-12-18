/* Play only visible, silent film excerpts; keep posters available without motion. */
(() => {
  const story = document.querySelector('[data-scroll-story]');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const videos = [...document.querySelectorAll('video[data-inline-film]')]
    .filter(video => !video.closest('.story-screen'));
  const visible = new Set();

  const load = video => {
    if (!video.getAttribute('src')) video.src = video.dataset.src;
  };
  const sync = video => {
    const pinnedOriginal = video.closest('.story-figure') && story?.classList.contains('is-pinned');
    if (!motion.matches) {
      video.pause();
      video.controls = !pinnedOriginal && !video.closest('a');
      if (video.controls) load(video);
      return;
    }
    video.controls = false;
    if (!pinnedOriginal && visible.has(video) && !document.hidden && !document.querySelector('.media-view[open]')?.open) {
      load(video);
      video.play().catch(error => {
        // Autoplay may be blocked (for example in low-power mode). Let the
        // viewer start the visible inline film using native controls instead.
        const pinned = video.closest('.story-figure') && story?.classList.contains('is-pinned');
        if (error?.name !== 'AbortError' && !pinned && visible.has(video) && !document.hidden) video.controls = true;
      });
    } else {
      video.pause();
    }
  };
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(({ target, isIntersecting }) => {
        if (isIntersecting) visible.add(target); else visible.delete(target);
        sync(target);
      });
    }, { threshold: .2, rootMargin: '80px 0px' });
    videos.forEach(video => observer.observe(video));
  } else {
    videos.forEach(video => { load(video); video.controls = !video.closest('a'); });
  }
  motion.addEventListener('change', () => videos.forEach(sync));
  document.addEventListener('visibilitychange', () => videos.forEach(sync));
  document.addEventListener('stella:preview', () => videos.forEach(sync));
  window.addEventListener('resize', () => videos.forEach(sync), { passive: true });
  videos.forEach(sync);
})();
