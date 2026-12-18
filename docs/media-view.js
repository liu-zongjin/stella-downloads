/* In-place, zoomable media for narrow viewports. Keep direct links available. */
(() => {
  const viewer = document.querySelector('.media-view');
  if (!viewer?.showModal) return;

  const content = viewer.querySelector('.media-content');
  const zoom = viewer.querySelector('[data-zoom]');
  const file = viewer.querySelector('[data-media-file]');
  const title = viewer.querySelector('#media-title');

  function setZoom(enlarged) {
    zoom.textContent = enlarged ? '适应窗口' : '放大';
    content.classList.toggle('enlarged', enlarged);
    content.scrollLeft = (content.scrollWidth - content.clientWidth) / 2;
    content.scrollTop = (content.scrollHeight - content.clientHeight) / 2;
  }

  function open(media, name) {
    const video = media instanceof HTMLVideoElement;
    const item = document.createElement(video ? 'video' : 'img');
    if (video) {
      item.muted = true;
      item.controls = item.playsInline = item.loop = true;
      item.poster = media.poster;
    } else {
      item.alt = media.alt || name;
    }
    title.textContent = name;
    item.src = media.dataset.src || media.dataset.carouselSrc || media.src;
    file.href = item.src;
    file.textContent = video ? '原视频 ↗' : '原图 ↗';
    content.replaceChildren(item);
    viewer.showModal();
    setZoom(false);
    document.dispatchEvent(new Event('stella:preview'));
    if (video) item.play().catch(() => { /* Controls stay available. */ });
  }

  zoom.addEventListener('click', () => setZoom(!content.classList.contains('enlarged')));
  content.addEventListener('click', event => {
    if (event.target.tagName === 'IMG') zoom.click();
    if (event.target === content) viewer.close();
  });
  viewer.querySelector('[data-close]').addEventListener('click', () => viewer.close());
  viewer.addEventListener('close', () => {
    content.querySelector('video')?.pause();
    content.replaceChildren();
    document.dispatchEvent(new Event('stella:preview'));
  });

  const reel = document.querySelector('.reel-open');
  reel.hidden = false;
  function openSlide() {
    const slide = document.querySelector('.hero-slide.is-active');
    open(slide, slide.dataset.caption || slide.dataset.label);
  }
  reel.addEventListener('click', openSlide);
  document.querySelector('.hero-showreel').addEventListener('click', openSlide);

  document.querySelectorAll('.story-figure').forEach(figure => {
    const art = figure.querySelector('.story-art');
    const media = art.querySelector('img, video');
    if (!media) return;
    const name = figure.querySelector('figcaption').firstChild.textContent.trim();
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'media-open';
    button.textContent = media.tagName === 'VIDEO' ? '放大播放' : '放大查看';
    button.setAttribute('aria-label', button.textContent + name);
    button.addEventListener('click', () => open(media, name));
    figure.querySelector('figcaption').append(button);
    art.addEventListener('click', () => {
      if (!media.controls) open(media, name);
    });
  });
})();
