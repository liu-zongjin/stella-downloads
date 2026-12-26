const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, '..', 'docs', file), 'utf8');
const home = read('index.html');

test('task examples are reachable from the guide, current notes and film without JavaScript', () => {
  const guide = home.match(/<section id="task-center"[^>]*>([\s\S]*?)<\/section>/)[1];
  const notes = home.match(/<article [^>]*id="release-agents"[^>]*>([\s\S]*?)<\/article>/)[1];
  const hero = home.match(/<nav class="hero-latest"[\s\S]*?<\/nav>/)[0];
  for (const id of ['task-center', 'document-drafting']) {
    assert.ok(hero.includes('href="#' + id + '"'));
    assert.ok(read('watch.html').includes('href="index.html#' + id + '"'));
  }
  for (const id of ['task-center', 'task-files', 'document-drafting']) {
    assert.equal(home.split('id="' + id + '"').length, 2, id);
    assert.ok(notes.includes('href="#' + id + '"'), id);
  }
  assert.equal(guide.match(/<figcaption>[^<]+<span>[^<]+虚构资料/g).length, 3);
  assert.match(notes, /data-toggle-release hidden/);
  for (const [, body] of notes.matchAll(/<details\b[^>]*>([\s\S]*?)<\/details>/g)) {
    assert.match(body, /<summary>.+<\/summary>/);
    assert.match(body, /<li>.+<\/li>/);
  }
});

test('expand all stays local to each release and follows individual disclosure changes', () => {
  const listeners = new Map();
  function target() {
    const events = {};
    const node = {addEventListener(type, fn) { events[type] = fn; }};
    listeners.set(node, events);
    return node;
  }
  function release() {
    const groups = [target(), target()];
    groups[0].open = true;
    const button = target();
    button.hidden = true;
    button.closest = selector => selector === '.release' && {
      querySelectorAll: name => name === 'details' ? groups : [],
    };
    return { button, groups };
  }
  const first = release(), second = release();
  const document = {
    querySelector: () => null,
    querySelectorAll: selector => selector === '[data-toggle-release]' ? [first.button, second.button] : [],
  };
  const window = { matchMedia: () => ({ matches: true }), addEventListener() {} };
  vm.runInNewContext(read('site.js'), { document, window });
  const {button, groups} = first;
  assert.equal(button.hidden, false);
  assert.equal(button.textContent, '展开全部');
  listeners.get(button).click();
  assert.ok(groups.every(group => group.open));
  assert.equal(button.textContent, '收起全部');
  groups[0].open = false;
  listeners.get(groups[0]).toggle();
  assert.equal(button.textContent, '展开全部');
  listeners.get(button).click();
  listeners.get(button).click();
  assert.ok(groups.every(group => !group.open));
  assert.equal(second.groups.filter(group => group.open).length, 1);
});
