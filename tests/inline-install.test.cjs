const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../docs/inline-install.js'), 'utf8');

function setup({ hash = '#updates', targetFollows = true, protocol = 'https:' } = {}) {
  const handlers = {};
  const calls = [];
  let resize;
  const location = { hash, protocol };
  const target = { scrollIntoView: options => calls.push(options) };
  const doc = {
    documentElement: { classList: { contains: () => true } },
    body: {}, querySelector: () => ({ getBoundingClientRect: () => ({ bottom: 900 }) })
  };
  const frame = {
    style: {}, contentDocument: doc, contentWindow: { scrollY: 0 },
    getBoundingClientRect: () => ({ height: 1600 }),
    compareDocumentPosition: () => targetFollows ? 4 : 2,
    addEventListener: (name, fn) => { handlers[`frame:${name}`] = fn; }
  };
  class Observer { constructor(fn) { resize = fn; } observe() {} disconnect() {} }
  const document = { querySelector: () => frame, getElementById: () => target };
  const window = { addEventListener: (name, fn) => { handlers[name] = fn; } };
  vm.runInNewContext(source, {
    document, window, location, Node: { DOCUMENT_POSITION_FOLLOWING: 4 },
    ResizeObserver: Observer, requestAnimationFrame: fn => fn()
  });
  return { frame, handlers, calls, location, resize: () => resize() };
}

test('an initial updates link settles even before the lazy guide loads, unless the reader has moved', () => {
  const initial = setup();
  initial.handlers.load();
  assert.deepEqual(initial.calls.map(call => call.behavior), ['instant']);
  const scrolled = setup();
  scrolled.handlers.touchstart();
  scrolled.handlers.load();
  assert.equal(scrolled.calls.length, 0);
  const above = setup({hash: '#case-home', targetFollows: false});
  above.handlers.load();
  assert.equal(above.calls.length, 0);
});

test('resizing the embedded guide realigns a pending link below it', () => {
  const state = setup();state.handlers['frame:load']();
  assert.equal(state.frame.style.height, '900px');
  assert.equal(state.calls.length, 1);
  assert.equal(state.calls[0].block, 'start');
});

test('a local file uses only the embedded installation guide to measure its height', () => {
  const { frame, handlers, calls } = setup({ protocol: 'file:' });
  assert.equal(handlers['frame:load'], undefined);
  const message = { source: frame.contentWindow, origin: 'null', data: { type: 'apex:install-height', height: 886 } };
  handlers.message({ ...message, source: {} });
  handlers.message({ ...message, origin: 'https://example.org' });
  handlers.message({ ...message, data: { type: 'apex:install-height', height: -42 } });
  assert.equal(frame.style.height, undefined);
  handlers.message(message);
  assert.equal(frame.style.height, '886px');
  assert.equal(calls.length, 1);
});

test('resizing never overrides user input or a target above the guide', () => {
  const touched = setup();touched.handlers.wheel();touched.handlers['frame:load']();
  assert.equal(touched.calls.length, 0);
  const above = setup({ hash: '#cases', targetFollows: false });above.handlers['frame:load']();
  assert.equal(above.calls.length, 0);
});

test('a later hash navigation can be realigned after the embedded guide resizes', () => {
  const state = setup({ hash: '' });state.handlers['frame:load']();
  state.location.hash = '#questions';state.handlers.hashchange();state.resize();
  assert.equal(state.calls.length, 1);
});
