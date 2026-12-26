/* Keep content and navigation usable without JavaScript. */
(() => {
  const header = document.querySelector('.site-header');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let scheduled = false;
  const updateHeader = () => {
    const y = window.scrollY;
    // Separate thresholds prevent flicker near the top of the page.
    if (header) {
      if (y > 64) header.classList.add('is-compact');
      else if (y < 16) header.classList.remove('is-compact');
    }
    scheduled = false;
  };
  window.addEventListener('scroll', () => {
    if (!scheduled) {
      scheduled = true;
      window.requestAnimationFrame(updateHeader);
    }
  }, { passive: true });
  window.addEventListener('pageshow', updateHeader);
  updateHeader();

  const links = [...document.querySelectorAll('.site-header nav a')];
  function setupMenu(container, toggle, breakpoint) {
    if (!container || !toggle) return;
    const menu = document.getElementById(toggle.getAttribute('aria-controls'));
    const setOpen = open => {
      menu.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', (open ? '收起' : '展开') + menu.getAttribute('aria-label'));
    };
    toggle.hidden = false;
    toggle.addEventListener('click', event => {
      const open = !menu.classList.contains('is-open');
      setOpen(open);
      if (open && !event.detail) menu.querySelector('a').focus();
    });
    document.addEventListener('click', event => {
      if (menu.classList.contains('is-open') && !toggle.contains(event.target)) setOpen(false);
    });
    container.addEventListener('focusout', event => {
      if (event.relatedTarget && !container.contains(event.relatedTarget)) setOpen(false);
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && menu.classList.contains('is-open')) {
        setOpen(false);
        toggle.focus();
      }
    });
    matchMedia(breakpoint).addEventListener('change', () => setOpen(false));
    new MutationObserver(() => {
      if (container.inert && menu.classList.contains('is-open')) setOpen(false);
    }).observe(container, { attributes: true, attributeFilter: ['inert'] });
  }
  setupMenu(header?.querySelector('.header-inner'), header?.querySelector('.nav-toggle'), '(max-width: 800px)');
  setupMenu(document.querySelector('.story-intro'), document.querySelector('.chapter-toggle'), '(max-width: 960px)');
  // Keep the release readable as native disclosures without scripting.
  for (const button of document.querySelectorAll('[data-toggle-release]')) {
    const groups = [...button.closest('.release').querySelectorAll('details')];
    const allOpen = () => groups.every(group => group.open);
    const syncLabel = () => { button.textContent = allOpen() ? '收起全部' : '展开全部'; };
    button.addEventListener('click', () => {
      const open = !allOpen();
      for (const group of groups) group.open = open;
      syncLabel();
    });
    for (const group of groups) group.addEventListener('toggle', syncLabel);
    syncLabel();
    button.hidden = false;
  }
  const sections = links.map(link => document.querySelector(link.getAttribute('href'))).filter(Boolean);
  if (!('IntersectionObserver' in window)) return;
  const visible = new Set();
  const navigation = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    });
    const current = sections.filter(section => visible.has(section)).pop();
    links.forEach(link => {
      if (current && link.hash === `#${current.id}`) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }, { rootMargin: '-96px 0px -45% 0px' });
  sections.forEach(section => navigation.observe(section));

  if (motion.matches) return;
  const elements = document.querySelectorAll('.updates-intro, .updates-list > .update-entry, .download-inner');
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
      } else if (entry.boundingClientRect.top > 0) {
        entry.target.classList.remove('revealed');
      }
    });
  }, { threshold: 0, rootMargin: '0px 0px -12% 0px' });
  elements.forEach(element => { element.classList.add('reveal'); observer.observe(element); });
  motion.addEventListener('change', event => {
    if (event.matches) {
      observer.disconnect();
      elements.forEach(element => element.classList.add('revealed'));
    }
  });
})();
