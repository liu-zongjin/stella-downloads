const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const docs = path.join(__dirname, '..', 'docs');
const read = name => fs.readFileSync(path.join(docs, name), 'utf8');
const home = read('index.html');

test('homepage overview alternates images and video for the six requested functions', () => {
  const hero = home.match(/<section class="hero wrap"[\s\S]*?<\/section>/)?.[0];
  const markup = hero?.match(/<div class="hero-slides"[\s\S]*?<\/div>/)?.[0];
  assert.ok(markup);
  const slides = [...markup.matchAll(/<(img|video) class="hero-slide[^>]*data-label="([^"]+)"[^>]*>/g)];
  assert.deepEqual(slides.map(m => m[1]), ['img', 'video', 'img', 'video', 'img', 'video']);
  assert.deepEqual(slides.map(m => m[2]), ['案件工作台', '案件事实时间轴', '案件管理', '一张网自动立案', 'WorkBuddy 连接器', 'AI 增强 · 案件研究']);
  assert.ok(!home.includes('data-hero-count'));
  for (const [slide] of slides) {
    for (const [, file] of slide.matchAll(/(?:src|poster)="([^"]+)"/g)) {
      assert.ok(fs.existsSync(path.join(docs, file)), file);
    }
  }
});

test('the opening film fades into the page without masking its controls', () => {
  const reel = home.match(/<figure class="hero-feature"[\s\S]*?<\/figure>/)[0];
  const media = reel.match(/<div class="hero-slides"[\s\S]*?<\/div>/)[0];
  assert.match(media, /<video class="hero-slide is-active"[^>]*muted playsinline/);
  assert.doesNotMatch(media, /<button|<figcaption/);
  assert.match(reel, /data-hero-toggle/);
  assert.match(reel, /class="reel-open"/);
  const mask = read('film-story-20261129.css').match(/\.hero-slides\s*\{[^}]+\}/)[0];
  assert.match(mask, /mask-image:/);
  assert.match(mask, /mask-composite:\s*intersect/);
  assert.match(mask, /linear-gradient\(to right/);
  assert.match(mask, /linear-gradient\(to bottom/);
});

test('the opening reel scales only its soft backdrop and keeps each source frame intact', () => {
  const css = read('film-story-20261129.css') + '\n' + read('hero-20261126.css');
  const slides = [...css.matchAll(/\.hero-slide\b[^{}]*\{([^{}]*)\}/g)].map(match => match[1]).join('\n');
  assert.match(slides, /object-fit:\s*contain/);
  assert.doesNotMatch(slides, /object-fit:\s*cover|transform:\s*[^;}]*(?:scale|translate)/);
  assert.match(css, /\.reel-halo\s*\{[^}]*filter:\s*blur\(/);
});

test('each AI pipeline step has a matching example for the fixed and inline layouts', () => {
  const pipeline = home.match(/<article [^>]*id="ai-pipeline"[\s\S]*?<\/article>/)[0];
  const items = name => pipeline.match(new RegExp('<ol class="' + name + '"[\\s\\S]*?</ol>'))[0].match(/<li>/g);
  assert.equal(items('story-flow').length, 4);
  assert.equal(items('flow-example').length, items('story-flow').length);
  assert.match(home, /data-scene-prev/);
  assert.match(home, /data-scene-next/);
});

test('feature links and chapter navigation land on the same story in both layouts', () => {
  const features = home.match(/<nav class="highlights"[\s\S]*?<\/nav>/)[0];
  const chapters = home.match(/<nav class="story-nav"[\s\S]*?<\/nav>/)[0];
  const narrative = home.match(/<div class="story-track">([\s\S]*?)<section class="inline-install/)[1];
  for (const id of ['ai-architecture', 'case-home', 'knowledge', 'vector-search']) {
    assert.ok(features.includes(`href="#${id}"`));
  }
  for (const [, id] of (features + chapters).matchAll(/href="#([^"]+)"/g)) {
    assert.equal(narrative.split(`id="${id}"`).length, 2, id);
  }
  for (const [, scene] of narrative.matchAll(/<article class="story-scene[^>]*>([\s\S]*?)<\/article>/g)) {
    assert.ok(scene.includes('class="scene-copy'));
    assert.ok(scene.includes('class="story-art'));
    assert.match(scene, /<figcaption>[^<]+<span>/);
  }
});

test('each film excerpt appears once in the main narrative and older capabilities remain', () => {
  const narrative = home.match(/<div class="story-track">([\s\S]*?)<section class="inline-install/)?.[1];
  assert.ok(narrative);
  const films = [...narrative.matchAll(/<video[^>]+data-src="([^"]+)"/g)].map(match => match[1]);
  assert.equal(new Set(films).size, films.length);
  for (const [video] of narrative.matchAll(/<video\b[^>]+>/g)) {
    for (const key of ['data-src', 'poster']) {
      const file = video.match(new RegExp(key + '="([^"]+)"'))?.[1];
      assert.ok(file && fs.statSync(path.join(docs, file)).size > 0, video);
    }
  }
  for (const id of ['cases', 'case-research', 'messages', 'delivery', 'workflow', 'filing', 'case-more', 'knowledge', 'fada', 'office', 'tour', 'install', 'updates', 'questions', 'download']) {
    assert.ok(home.includes(`id="${id}"`), `missing section ${id}`);
  }
});

test('links from the film and update entries reach unique homepage sections', () => {
  const updates = home.match(/<div class="updates-list">[\s\S]*?<section class="faq-section/)[0];
  const groups = [
    [...updates.matchAll(/href="#([^"]+)"/g)],
    [...read('watch.html').matchAll(/href="index\.html#([^"]+)"/g)],
  ];
  for (const links of groups) {
    assert.ok(links.length > 0);
    for (const [, id] of links) assert.equal(home.split(`id="${id}"`).length, 2, id);
  }
});

test('film chapter buttons match the video chapter track', () => {
  const buttons = [...read('watch.html').matchAll(/data-seek="([\d.]+)"/g)].map(match => Number(match[1]));
  const starts = [...read('media/stella-introduction-chapters.vtt').matchAll(/^(\d+):(\d+):(\d+\.\d+) -->/gm)]
    .map(match => Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]));
  assert.deepEqual(buttons, starts);
  const categories = [...read('watch.html').matchAll(/data-seek="([\d.]+)" data-analytics-chapter="([a-z-]+)"/g)]
    .map(match => [Number(match[1]), match[2]]);
  assert.deepEqual(categories, [[0,'intro'],[4,'case-create'],[11.5,'case-timeline'],[14,'case-evidence'],
    [18,'case-research'],[22,'case-citation'],[24.5,'report-export'],[31.5,'reminders'],
    [38.5,'shortcuts'],[42.5,'workspace-ai'],[46.5,'auto-filing'],[57,'outro']]);
});

test('film excerpts and poster files come from the recorded source revision', () => {
  const manifest = JSON.parse(read('media/story-20261129/manifest.json'));
  const film = fs.readFileSync(path.join(docs, 'media', manifest.source));
  assert.equal(crypto.createHash('sha256').update(film).digest('hex'), manifest.source_sha256);
  for (const { name } of manifest.clips) {
    for (const ext of ['mp4', 'webp']) assert.ok(fs.existsSync(path.join(docs, 'media', 'story-20261129', `${name}.${ext}`)));
  }
});

test('installation walkthrough preserves the real platform prompts and identifies its example', () => {
  const guide = read('download.html');
  const walkthrough = read('install-walkthrough.js');
  const revisions = [];
  for (const platform of ['mac', 'windows']) {
    const prompt = guide.match(new RegExp('<textarea id="source-prompt-' + platform + '"[^>]*>([\\s\\S]*?)</textarea>'))?.[1];
    assert.ok(prompt?.includes('--branch stella-stable'));
    const revision = prompt.match(/首次安装备用提交 ([a-f0-9]{40})\b/)?.[1];
    assert.ok(revision);
    revisions.push(revision);
    assert.ok(guide.includes(`id="source-prompt-${platform}"`));
    assert.ok(guide.includes(`data-copy-prompt="source-prompt-${platform}"`));
  }
  assert.equal(revisions[0], revisions[1]);
  for (const assistant of ['workbuddy.cn', 'doubao.com', 'qwenwork.cn', 'openai.com/codex']) {
    assert.ok(guide.includes(assistant), `missing assistant link ${assistant}`);
  }
  assert.ok(walkthrough.includes('演示画面 · 实际安装指令可在下方复制'));
  assert.ok(walkthrough.includes('aria-label="安装演示步骤"'));
});

test('update log shows the December 1 and 2 changes in stable and retains older entries', () => {
  const updates = home.match(/<section class="updates-section wrap"[\s\S]*?<section class="faq-section/)?.[0];
  assert.ok(updates);
  assert.ok(updates.includes('https://github.com/liu-zongjin/apex-legal-os/blob/main/CHANGELOG.md'));
  assert.ok(updates.includes('https://github.com/liu-zongjin/apex-legal-os/blob/stella-stable/CHANGELOG.md'));
  const dates = [...updates.matchAll(/class="update-date">([^<]+)</g)].map(match => match[1]);
  assert.deepEqual(dates, [...dates].sort().reverse());
  const decemberEntries = [...updates.matchAll(/class="update-date">2026-12-0[12]<\/span>([\s\S]*?)<\/article>/g)];
  assert.ok(decemberEntries.length > 0);
  for (const [, entry] of decemberEntries) {
    assert.ok(entry.includes('class="update-badge">稳定通道'));
  }
  assert.ok(dates.includes('2026-11-17'));
});

test('portable domestic instructions match both copy buttons and preserve independent checks', () => {
  const page = read('download.html');
  const portable = read('stella-cn-install.txt');
  for (const platform of ['mac', 'windows']) {
    const text = page.match(new RegExp('<textarea id="source-prompt-' + platform + '"[^>]*>([\\s\\S]*?)</textarea>'))[1];
    assert.ok(portable.includes(text));
    assert.match(text, /source_routes\.py  [a-f0-9]{64}\nsource-release\.pub  [a-f0-9]{64}/);
    assert.ok(text.includes('-I -B -S source_routes.py --bootstrap'));
    assert.ok(!text.includes('https://github.com/'));
    assert.ok(text.includes('https://gitee.com/liuzongjin/apex-legal-os.git'));
    assert.ok(text.includes(platform === 'mac' ? 'bash scripts/macos/source-install.sh quick' : '-Channel stable -BrowserMode'));
    if (platform === 'windows') assert.match(text, /Get-FileHash -Algorithm SHA256 核对 [a-f0-9]{64}/);
  }
});
