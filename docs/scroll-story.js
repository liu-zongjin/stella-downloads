(() => {
  'use strict';

  const layout = document.querySelector('[data-scroll-story]');
  if (!layout || !('IntersectionObserver' in window) || !window.CSS?.supports('position', 'sticky')) return;

  const guide = layout.closest('.scroll-story');
  const introSlot = guide.querySelector('.story-intro-slot');
  const intro = introSlot.querySelector('.story-intro');
  const primaryHeader = document.querySelector('.site-header');
  const primaryNav = primaryHeader.querySelector('.header-inner');
  const canPin = matchMedia('screen and (min-width: 1000px) and (min-height: 690px) and (prefers-reduced-motion: no-preference)');
  const links = [...intro.querySelectorAll('.story-nav a')];
  const chapterLabel = intro.querySelector('.chapter-toggle span');
  const chapters = links.map(link => document.getElementById(link.hash.slice(1)));
  const visual = layout.querySelector('.story-visual');
  const screen = visual.querySelector('.story-screen');
  const caption = visual.querySelector('[data-story-caption]');
  const kind = visual.querySelector('[data-story-kind]');
  const note = visual.querySelector('[data-story-note]');
  const view = visual.querySelector('[data-story-view]');
  const original = visual.querySelector('[data-story-original]');
  const progress = visual.querySelector('.story-progress');
  const position = visual.querySelector('[data-story-position]');
  const previous = visual.querySelector('[data-scene-prev]');
  const next = visual.querySelector('[data-scene-next]');
  const focusLine = () => Math.min(Math.round(document.documentElement.clientHeight * .48), 475);
  // Keep the first and last steps visible while their heading enters and leaves the viewport.
  const flowInset = .2;
  const compactFlow = matchMedia('screen and (max-width: 760px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)');
  const pipeline = layout.querySelector('#ai-pipeline .pipeline');
  const example = layout.querySelector('#ai-pipeline .flow-example');
  const mobileSteps = [...pipeline.querySelectorAll('.story-flow li')];
  let mobileStep = -1;

  let scenes;
  let active = -1;
  let frame = 0;
  let inView = false;
  let fullImage = false;
  let directionY = window.scrollY;
  let scrollingDown = true;

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  function prepareScenes() {
    // Static figures provide the same content when pinning or motion is unavailable.
    scenes = [...layout.querySelectorAll('.story-scene')].map(section => {
      const figure = section.querySelector('.story-figure');
      const art = figure.querySelector('.story-art').cloneNode(true);
      const image = art.querySelector('img');
      const video = art.querySelector('video[data-src]');
      const url = image?.getAttribute('src') || video?.dataset.src;
      const viewport = image ? document.createElement('div') : null;
      const blueprint = figure.querySelector('template[data-story-detail]');
      const detail = blueprint ? document.createElement('div') : null;
      const delivery = section.hasAttribute('data-story-delivery') ? {
        beats: [...section.querySelectorAll('[data-delivery-step]')],
        models: [...art.querySelectorAll('.delivery-model')],
        words: [...art.querySelectorAll('.delivery-morph span')],
        route: [...art.querySelectorAll('.delivery-route li')],
        current: -1,
        morphTimer: 0
      } : null;
      if (delivery) {
        delivery.syncIndex = delivery.beats.findIndex(beat => beat.dataset.deliveryStep === 'sync');
        delivery.verifyIndex = delivery.beats.findIndex(beat => beat.dataset.deliveryStep === 'verify');
      }

      if (viewport) {
        image.alt = '';
        image.removeAttribute('src');
        viewport.className = 'story-image-viewport';
        viewport.append(image);
        art.append(viewport);
      }

      if (detail) {
        detail.className = 'story-detail-viewport';
        detail.append(blueprint.content.cloneNode(true));
        art.append(detail);
      }
      const assets = [...art.querySelectorAll('img')].map(img => {
        const src = img === image ? url : img.getAttribute('src');
        img.removeAttribute('src');
        img.loading = 'eager';
        return { img, src };
      });

      return {
        section, art, image, video, url, detail, assets, delivery,
        detailNote: blueprint?.dataset.note,
        note: figure.querySelector('.story-figure-note')?.textContent,
        steps: [...art.querySelectorAll('.story-flow li')],
        examples: [...figure.querySelectorAll('.flow-example p')],
        step: -1,
        title: figure.querySelector('figcaption').firstChild.textContent.trim(),
        kind: figure.querySelector('figcaption span').textContent,
        chapter: section.parentElement.id,
        segment: document.createElement('span')
      };
    });

    screen.append(...scenes.map(scene => scene.art));
    progress.append(...scenes.map(scene => scene.segment));
  }

  function show(index) {
    if (index === active) return;
    active = index;
    const current = scenes[index];
    current.step = -1;
    if (current.delivery) current.delivery.current = -1;

    scenes.forEach(({ art, segment, section, video }, i) => {
      art.classList.toggle('is-current', i === index);
      if (i !== index) section.classList.remove('is-current');
      if (video && i !== index) video.pause();
      segment.classList.toggle('is-past', i < index);
      segment.classList.toggle('is-current', i === index);
    });

    const chapter = ({ 'case-more': 'cases', delivery: 'messages', fada: 'knowledge', tour: 'office' })[current.chapter] || current.chapter;
    markChapter(links.findIndex(link => link.hash === '#' + chapter));

    caption.textContent = current.title;
    position.textContent = String(index + 1).padStart(2, '0') + ' / ' + scenes.length;
    previous.disabled = index === 0;
    next.disabled = index === scenes.length - 1;
    kind.textContent = current.kind;
    note.textContent = current.note || '继续滚动，查看流程的下一步。';
    current.art.classList.remove('is-detail');
    view.hidden = !current.detail;
    original.hidden = !current.url;
    if (current.url) {
      original.href = current.url;
      original.textContent = current.video ? '打开演示' : '查看原图';
      original.setAttribute('aria-label', current.video ? '打开演示视频（新标签页）' : '查看原图（新标签页）');
    }
    if (current.video && inView && !document.hidden) playVideo(current.video);

    // Only the current screenshot and its immediate neighbors are needed.
    scenes.slice(Math.max(0, index - 1), index + 2).forEach(({ assets }) => {
      assets.forEach(({ img, src }) => {
        if (!src || img.hasAttribute('src')) return;
        img.addEventListener('load', queueUpdate, { once: true });
        img.src = src;
      });
    });
  }

  function playVideo(video) {
    if (!video || !canPin.matches || document.hidden) return;
    if (!video.src) video.src = video.dataset.src;
    video.play().catch(() => { /* A poster remains visible when autoplay is unavailable. */ });
  }

  function renderDetail(scene, progress) {
    const ready = [...scene.detail.querySelectorAll('img')].every(image => image.naturalWidth > 0);
    const showing = scene.art.classList.contains('is-detail');
    const showDetail = ready && !fullImage && progress >= (showing ? .44 : .56);
    if (showDetail === showing) return;
    scene.art.classList.toggle('is-detail', showDetail);
    note.textContent = showDetail ? scene.detailNote : scene.note;
  }

  function renderFlow(scene, progress) {
    const position = clamp((progress - flowInset) / (1 - 2 * flowInset), 0, 1);
    const step = Math.min(scene.steps.length - 1, Math.floor(position * scene.steps.length));
    if (step === scene.step) return;
    scene.step = step;
    scene.steps.forEach((item, i) => {
      item.classList.toggle('is-current', i === step);
      item.classList.toggle('is-past', i < step);
    });
    note.textContent = scene.examples[step]?.textContent ||
      scene.steps[step].querySelector('strong').textContent + ' · ' + scene.steps[step].querySelector('span').textContent;
  }

  function updateCompactFlow() {
    const bounds = example.getBoundingClientRect();
    if (bounds.top > innerHeight || bounds.bottom < 0) return;
    const line = innerHeight * .73;
    const phase = clamp((line - bounds.top) / bounds.height, 0, 1);
    pipeline.style.setProperty('--phase', phase.toFixed(3));
    let index = 0;
    while (index + 1 < mobileSteps.length && example.children[index + 1].getBoundingClientRect().top <= line) index++;
    if (index === mobileStep) return;
    mobileStep = index;
    mobileSteps.forEach((item, i) => {
      item.classList.toggle('is-current', i === index);
      item.classList.toggle('is-past', i < index);
      example.children[i].classList.toggle('is-current', i === index);
    });
  }

  function fitCompactFlow() {
    // A short viewport or larger type must leave room to read the example below the chart.
    const fits = compactFlow.matches && pipeline.offsetHeight + intro.offsetHeight + 7 < innerHeight * .63;
    layout.classList.toggle('has-pinned-flow', fits);
    if (!fits && mobileStep !== -1) {
      mobileStep = -1;
      mobileSteps.forEach((item, i) => {
        item.classList.remove('is-current', 'is-past');
        example.children[i].classList.remove('is-current');
      });
      pipeline.style.removeProperty('--phase');
    }
    queueUpdate();
  }

  function renderDelivery({ delivery, art }, line) {
    const { beats, models, words, route } = delivery;
    let phase = 0;
    let bounds = beats[0].getBoundingClientRect();

    for (let i = 1; i < beats.length && line >= bounds.bottom; i++) {
      const next = beats[i].getBoundingClientRect();
      if (next.top > line) break;
      phase = i;
      bounds = next;
    }

    const depth = clamp((line - bounds.top) / bounds.height, 0, 1);
    const syncIndex = delivery.syncIndex;
    const verifyIndex = delivery.verifyIndex;

    if (phase !== delivery.current) {
      const previous = delivery.current;
      delivery.current = phase;
      const morph = previous !== -1 && Math.abs(phase - previous) === 1;

      clearTimeout(delivery.morphTimer);
      art.classList.toggle('is-morphing', morph);
      if (morph) {
        // Let a word finish changing even if the user pauses on the step boundary.
        delivery.morphTimer = setTimeout(() => art.classList.remove('is-morphing'), 440);
      }

      models.forEach((model, i) => model.classList.toggle('is-current', i === phase));
      words.forEach((word, i) => {
        word.classList.toggle('is-current', i === phase);
        word.classList.toggle('is-previous', morph && i === previous);
      });
      route.forEach((step, i) => {
        step.classList.toggle('is-past', i < phase);
        step.classList.toggle('is-current', i === phase);
      });
      note.textContent = models[phase].dataset.deliveryCaption;
    }

    art.style.setProperty('--delivery-received', phase === 0 ? clamp(depth * 3, 0, 1) : 1);
    art.style.setProperty('--delivery-phone-shift', phase > 0 ? '-4px' : '0px');
    const syncProgress = phase === syncIndex ? clamp((depth + 0.12) / 0.78, 0, 1) : Number(phase > syncIndex);
    art.style.setProperty('--delivery-sync-progress', syncProgress);
    art.style.setProperty('--delivery-listed', clamp((syncProgress - 0.30) * 1.5, 0, 1));
    art.classList.toggle('is-synced', syncProgress >= 0.68);
    art.style.setProperty('--delivery-completion', clamp((depth - 0.08) / 0.62, 0, 1));
    art.classList.toggle('is-verified', phase > verifyIndex || (phase === verifyIndex && depth >= 0.64));
  }

  let currentChapter = -1;
  function markChapter(index) {
    if (index === currentChapter) return;
    currentChapter = index;
    links.forEach((link, i) => {
      if (i === index) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    if (chapterLabel) chapterLabel.textContent = links[index]?.textContent || '全部章节';
  }

  function updateNavigation() {
    const y = Math.max(0, window.scrollY);
    if (Math.abs(y - directionY) >= 5) {
      scrollingDown = y > directionY;
      directionY = y;
    }

    const headerHeight = primaryHeader.offsetHeight;
    const guideBounds = guide.getBoundingClientRect();
    const docked = introSlot.getBoundingClientRect().top <= headerHeight &&
      guideBounds.bottom > headerHeight;
    const visible = docked && scrollingDown;
    if (!canPin.matches && docked) {
      const line = Math.min(innerHeight * .38, 360);
      const progress = clamp((line - guideBounds.top) / guideBounds.height, 0, 1);
      intro.style.setProperty('--guide-progress', progress.toFixed(4));
      let index = chapters.length - 1;
      while (index > 0 && chapters[index].getBoundingClientRect().top > line) index--;
      markChapter(index);
    }
    intro.classList.toggle('is-docked', docked);
    intro.classList.toggle('is-visible', visible);
    intro.inert = docked && !visible;
    primaryHeader.classList.toggle('is-story-nav-hidden', visible);
    primaryNav.inert = visible;
  }

  function measureNavigation() {
    const height = `${intro.offsetHeight}px`;
    guide.style.setProperty('--story-nav-height', height);
    if (!intro.classList.contains('is-docked')) introSlot.style.setProperty('--story-intro-space', height);
    fitCompactFlow();
  }

  function update() {
    frame = 0;
    updateNavigation();
    if (layout.classList.contains('has-pinned-flow')) updateCompactFlow();
    if (!canPin.matches || !inView) return;

    const line = focusLine();
    // Most frames stay in the same scene; cross a boundary before checking the other text blocks.
    let bounds = scenes[active].section.getBoundingClientRect();
    if (line < bounds.top || line >= bounds.bottom) {
      const next = scenes.findIndex(({ section }) => {
        bounds = section.getBoundingClientRect();
        return bounds.top <= line && line < bounds.bottom;
      });
      if (next === -1) return;
      show(next);
    }

    const scene = scenes[active];
    scene.section.classList.add('is-current');
    const progress = clamp((line - bounds.top) / bounds.height, 0, 1);
    scene.segment.style.setProperty('--scene-progress', progress);
    if (scene.art.classList.contains('exhibit')) {
      scene.art.style.setProperty('--phase', progress.toFixed(3));
    }
    if (scene.detail) renderDetail(scene, progress);
    if (scene.delivery) renderDelivery(scene, line);
    if (scene.steps.length) renderFlow(scene, progress);
  }

  function queueUpdate() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  // Move the document itself. Buttons, native scrolling and trackpads all use the same trigger line.
  function moveBy(delta) {
    if (!canPin.matches || active < 0) return;
    let scene = scenes[active];
    let beat = scene.delivery?.beats[scene.delivery.current + delta];
    let step = scene.step + delta;
    if (!beat && !scene.steps[step]) {
      scene = scenes[active + delta];
      if (!scene) return;
      if (scene.delivery) beat = scene.delivery.beats.at(delta > 0 ? 0 : -1);
      step = delta > 0 ? 0 : scene.steps.length - 1;
    }
    const rect = (beat || scene.section).getBoundingClientRect();
    const fraction = scene.steps.length ? flowInset + (1 - 2 * flowInset) * (step + .5) / scene.steps.length : .5;
    window.scrollTo({ top: scrollY + rect.top + rect.height * fraction - focusLine(), behavior: 'smooth' });
  }

  const visibility = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (active >= 0 && scenes?.[active]?.video) {
      if (inView) playVideo(scenes[active].video);
      else scenes[active].video.pause();
    }
    queueUpdate();
  }, { rootMargin: '120px 0px' });

  function addInlineDetails() {
    layout.querySelectorAll('template[data-story-detail]').forEach(template => {
      if (template.parentElement.querySelector('.story-inline-detail')) return;
      const details = document.createElement('details');
      details.className = 'story-details story-inline-detail';
      const summary = document.createElement('summary');
      summary.textContent = '查看特写';
      details.append(summary, template.content.cloneNode(true));
      template.parentElement.append(details);
    });
  }

  function syncLayout() {
    layout.classList.toggle('is-compact-flow', compactFlow.matches);
    layout.classList.toggle('is-pinned', canPin.matches);
    fitCompactFlow();
    visual.hidden = !canPin.matches;

    if (!canPin.matches) {
      visibility.disconnect();
      scenes?.forEach(({ video }) => video?.pause());
      addInlineDetails();
      inView = false;
      markChapter(-1);
      queueUpdate();
      return;
    }

    if (!scenes) prepareScenes();
    active = -1;
    show(0);
    visibility.observe(layout);
  }

  view.addEventListener('click', () => {
    fullImage = !fullImage;
    view.setAttribute('aria-pressed', String(fullImage));
    view.textContent = fullImage ? '自动特写' : '固定全图';
    queueUpdate();
  });
  previous.addEventListener('click', () => moveBy(-1));
  next.addEventListener('click', () => moveBy(1));
  window.addEventListener('scroll', queueUpdate, { passive: true });
  window.addEventListener('resize', measureNavigation);
  window.addEventListener('pageshow', queueUpdate);
  document.addEventListener('visibilitychange', () => {
    if (active < 0 || !scenes?.[active]?.video) return;
    if (document.hidden) scenes[active].video.pause();
    else if (inView) playVideo(scenes[active].video);
  });
  if ('ResizeObserver' in window) {
    new ResizeObserver(measureNavigation).observe(intro);
    new ResizeObserver(fitCompactFlow).observe(pipeline);
  }
  canPin.addEventListener('change', syncLayout);
  compactFlow.addEventListener('change', syncLayout);
  measureNavigation();
  syncLayout();
})();
