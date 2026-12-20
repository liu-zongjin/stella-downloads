/* Autoplay visible silent excerpts in both layouts. Hidden originals stay paused. */
(() => {
  const story = document.querySelector('[data-scroll-story]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const videos = [...document.querySelectorAll('video[data-inline-film]')]
    .filter(video => !video.closest('.story-screen'));
  const visible = new Set();
  const active = new Set();

  const load = video => {
    if (!video.getAttribute('src')) video.src = video.dataset.src;
  };
  const sync = video => {
    const pinnedOriginal = video.closest('.story-figure') && story?.classList.contains('is-pinned');
    if (pinnedOriginal) video.controls = false;
    if (!pinnedOriginal && visible.has(video) && !document.hidden && !document.querySelector('.media-view[open]')?.open) {
      // A resize while the clip is on screen must not undo a manual pause.
      if (active.has(video)) return;
      active.add(video);
      video.controls = reduced.matches && !video.closest('a');
      load(video);
      video.play().catch(error => {
        // Autoplay may be blocked (for example in low-power mode). Let the
        // viewer start the visible inline film using native controls instead.
        if (error?.name !== 'AbortError' && active.has(video)) video.controls = true;
      });
    } else {
      active.delete(video);
      video.pause();
    }
  };
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(({ target, isIntersecting }) => {
        if (isIntersecting) visible.add(target); else visible.delete(target);
        sync(target);
      });
    });
    videos.forEach(video => observer.observe(video));
  } else {
    videos.forEach(video => { load(video); video.controls = !video.closest('a'); });
  }
  // Changing motion settings can switch the desktop story between pinned and inline.
  reduced.addEventListener('change', () => videos.forEach(sync));
  document.addEventListener('visibilitychange', () => videos.forEach(sync));
  document.addEventListener('stella:preview', () => videos.forEach(sync));
  window.addEventListener('resize', () => videos.forEach(sync), { passive: true });
  videos.forEach(sync);
})();
