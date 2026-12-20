const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../docs/film-story-20261129.js'), 'utf8');

async function attempt(name, pinned = false, reduced = false) {
  const handlers = {};
  const video = {
    controls: false, dataset: { src: 'clip.mp4' }, plays: 0, paused: true,
    closest: selector => selector === '.story-figure' ? {} : null,
    getAttribute(key) { return this[key]; },
    pause() { this.paused = true; },
    async play() {
      this.plays++;
      if (name) throw { name };
      this.paused = false;
    }
  };
  const document = {
    hidden: false,
    querySelector: () => ({ classList: { contains: () => pinned } }),
    querySelectorAll: () => [video], addEventListener() {}
  };
  class Observer {
    constructor(callback) { this.callback = callback; }
    observe(target) {
      handlers.visible = isIntersecting => this.callback([{ target, isIntersecting }]);
      handlers.visible(true);
    }
  }
  vm.runInNewContext(source, {
    document, window: { IntersectionObserver: Observer, addEventListener(key, fn) { handlers[key] = fn; } },
    IntersectionObserver: Observer, matchMedia: query => ({
      matches: query.includes(': reduce)') ? reduced : !reduced, addEventListener() {}
    })
  });
  await new Promise(setImmediate);
  return { video, handlers };
}

test('visible clips autoplay with either motion preference and pause out of view', async () => {
  for (const reduced of [true, false]) {
    const { video, handlers } = await attempt(null, false, reduced);
    assert.equal(video.src, 'clip.mp4');
    assert.equal(video.paused, false);
    video.pause();
    handlers.resize();
    assert.equal(video.paused, true);
    handlers.visible(false);
    handlers.visible(true);
    assert.equal(video.plays, 2);
    handlers.visible(false);
    assert.equal(video.paused, true);
    assert.equal((await attempt(null, true, reduced)).video.plays, 0);
  }
});

test('blocked inline autoplay exposes controls on the visible video', async () => {
  assert.equal((await attempt('NotAllowedError')).video.controls, true);
});

test('interrupted or pinned playback does not expose inaccessible duplicate controls', async () => {
  assert.equal((await attempt('AbortError')).video.controls, false);
  assert.equal((await attempt('NotAllowedError', true)).video.controls, false);
});
