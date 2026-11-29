const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../docs/film-story-20261129.js'), 'utf8');

async function attempt(name, pinned = false) {
  const video = {
    controls: false, dataset: { src: 'clip.mp4' },
    closest: selector => selector === '.story-figure' ? {} : null,
    getAttribute: () => null, pause() {}, play: () => Promise.reject({ name })
  };
  const document = {
    hidden: false,
    querySelector: () => ({ classList: { contains: () => pinned } }),
    querySelectorAll: () => [video], addEventListener() {}
  };
  class Observer {
    constructor(callback) { this.callback = callback; }
    observe(target) { this.callback([{ target, isIntersecting: true }]); }
  }
  vm.runInNewContext(source, {
    document, window: { IntersectionObserver: Observer, addEventListener() {} },
    IntersectionObserver: Observer, matchMedia: () => ({ matches: true, addEventListener() {} })
  });
  await new Promise(setImmediate);
  return video;
}

test('blocked inline autoplay exposes controls on the visible video', async () => {
  assert.equal((await attempt('NotAllowedError')).controls, true);
});

test('interrupted or pinned playback does not expose inaccessible duplicate controls', async () => {
  assert.equal((await attempt('AbortError')).controls, false);
  assert.equal((await attempt('NotAllowedError', true)).controls, false);
});
