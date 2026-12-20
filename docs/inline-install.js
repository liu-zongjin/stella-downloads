(() => {
  const frame = document.querySelector('.inline-install-frame');
  if (!frame) return;
  let observer;
  let pendingHash = '';
  const clearPendingHash = () => { pendingHash = ''; };
  const rememberHash = () => { pendingHash = location.hash; };
  const realignPendingHash = () => {
    if (!pendingHash || pendingHash !== location.hash) return;
    let id;
    try { id = decodeURIComponent(pendingHash.slice(1)); } catch (_) { return; }
    const target = document.getElementById(id);
    // The guide's size only shifts targets that follow the iframe. Never pull
    // the page back after the visitor has started scrolling or interacting.
    if (target && (frame.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING)) {
      target.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  };
  rememberHash();
  // The story can grow before the lazy guide is close enough to load. Settle
  // an initial deep link after layout, then use measured guide heights below.
  if (pendingHash) window.addEventListener('load', () => requestAnimationFrame(realignPendingHash), { once: true });
  window.addEventListener('hashchange', rememberHash);
  ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(type =>
    window.addEventListener(type, clearPendingHash, { passive: true })
  );
  function resizeFrame(height) {
    if (Math.abs(frame.getBoundingClientRect().height - height) < 1) return;
    frame.style.height = `${height}px`;
    requestAnimationFrame(realignPendingHash);
  }
  if (location.protocol === 'file:') {
    window.addEventListener('message', event => {
      if (event.source !== frame.contentWindow || event.origin !== 'null') return;
      const { type, height } = event.data || {};
      if (type === 'apex:install-height' && Number.isSafeInteger(height) && height > 0) resizeFrame(height);
    });
    return;
  }
  frame.addEventListener('load', () => {
    try {
      const doc = frame.contentDocument;
      if (!doc || !doc.documentElement.classList.contains('embedded-guide')) return;
      const resize = () => resizeFrame(Math.ceil(doc.querySelector('main').getBoundingClientRect().bottom + frame.contentWindow.scrollY));
      if (observer) observer.disconnect();
      observer = new ResizeObserver(resize);
      observer.observe(doc.body);
      resize();
    } catch (_) { /* The independent guide link remains available. */ }
  });
})();
