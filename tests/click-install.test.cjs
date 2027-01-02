const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = name => fs.readFileSync(path.join(__dirname, '../docs', name), 'utf8');
const js = read('click-install.js');
const html = read('download.html');
const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const stamp = 1780000000;
const revision = 'a'.repeat(40);

function signed(overrides = {}) {
  const zip = Buffer.concat([Buffer.from('PK\x03\x04'), Buffer.alloc(24)]).toString('base64');
  const data = Buffer.from(JSON.stringify({role:'stella-first-install-v1', revision,
    issued:stamp - 10, expires:stamp + 60, mac:zip, windows:zip, ...overrides}));
  return {payload:data.toString('base64'), signature:crypto.sign('sha256', data, privateKey).toString('base64')};
}

function render(initial, navigator = {}) {
  const link = system => ({
    dataset:{system}, setAttribute(k,v){this[k]=v;}, removeAttribute(k){delete this[k];},
    hasAttribute(k){return Object.hasOwn(this,k);}, addEventListener(k,callback){this[k]=callback;}
  });
  const links = [link('windows'), link('mac')];
  let next = initial, now = stamp, done, fetches = 0;
  const pending = () => new Promise(resolve => {done=resolve;});
  const first = pending();
  const message = {set textContent(v){this.value=v;if (/已核验|未能核实|尚未开放|暂时连不上/.test(v)) done();},
                   get textContent(){return this.value;}};
  const retry = {addEventListener(k,callback){this[k]=callback;}};
  const panel = {dataset:{stable:revision}, querySelectorAll(){return links;}, classList:{add(){},remove(){}}};
  const highlights = [];
  panel.querySelector = selector => ({classList:{add(name){if (name === 'this-device') highlights.push(selector);}}});
  const nodes = {'delivery-message':message,'delivery-retry':retry,'support-copy':{addEventListener(){}}};
  const document = {getElementById:id=>nodes[id],querySelector:()=>panel,addEventListener(){}};
  const url = {createObjectURL:()=> 'blob:fixture',revokeObjectURL(){}};
  const context = {document, location:{protocol:'https:',hash:''}, navigator, window:{isSecureContext:true,
    crypto:crypto.webcrypto, addEventListener(){}}, Date:{now:()=>now*1000}, crypto:crypto.webcrypto,
    atob, Blob, TextDecoder, TextEncoder, AbortController, URL:url,
    setTimeout:(action,ms)=>{if([1500,4000,8000].includes(ms)) queueMicrotask(action);return ms;},clearTimeout:()=>{},
    fetch:async (url,opts) => {
      fetches++;
      assert.equal(url,'./stella-first-install.json');
      assert.equal(opts.redirect,'error');
      assert.equal(opts.mode,'same-origin');
      const value = Array.isArray(next) ? next.shift() : next;
      if (value instanceof Error) throw value;
      return new Response(JSON.stringify(value));
    }};
  const key = publicKey.export({format:'der',type:'spki'}).toString('base64');
  vm.runInNewContext(js.replace(/const trustedKey = '[^']+';/, "const trustedKey = '"+key+"';"),context);
  return {links, message, first, highlights, fetches:()=>fetches, advance:(seconds=61)=>{now+=seconds;}, retry: data => {next=data;return retry.click();}};
}

test('interrupted connections recover automatically but a bad signature never retries',async()=>{
  const state=render([new Error('offline'),new Error('reset'),signed()]);
  await state.first;
  assert.equal(state.fetches(),3);
  assert.match(state.message.textContent,/已核验/);
  const bad=render([{...signed(),signature:'bad'},signed()]);
  await bad.first;
  assert.equal(bad.fetches(),1);
  assert.ok(bad.links.every(l=>!l.href));
});

test('offline signatures cover 365 days and cannot be swapped between windows',async()=>{
  const d=86400;
  const {mac,windows,role}=JSON.parse(Buffer.from(signed().payload,'base64'));
  const grant={issued:stamp,expires:stamp+365*d};
  const renewals=Array.from({length:22},(_,i)=>{
    const issued=stamp+i*16*d;
    const payload=JSON.stringify({expires:Math.min(grant.expires,issued+30*d),issued,mac,revision,role,windows});
    return crypto.sign('sha256',Buffer.from(payload),privateKey).toString('base64');
  });
  const record=signed({...grant,renewals});
  const state=render(record);
  await state.first;
  assert.ok(state.links.every(l=>l.href));
  state.advance(336*d);
  await state.retry(record);
  assert.ok(state.links.every(l=>l.href));
  await state.retry(signed({...grant,renewals:renewals.slice().reverse()}));
  assert.ok(state.links.every(l=>!l.href));
  state.advance(29*d);
  await state.retry(record);
  assert.ok(state.links.every(l=>!l.href));
});

test('no unverified download target or mandatory assistant on either entry', () => {
  const section=html.split('class="first-install"')[1].split('id="assisted-install"')[0];
  assert.equal((section.match(/aria-disabled="true"/g)||[]).length,2);
  assert.ok(!/data-copy-prompt|href="[^"]+\.zip/.test(section));
  assert.match(section,/全部提取/);
  assert.match(section,/打开 Stella/);
  const siteRevision = section.match(/data-stable="([0-9a-f]{40})"/)[1];
  assert.equal(html.split('首次安装备用提交 '+siteRevision).length,3);
  assert.doesNotMatch(read('index.html'),/复制安装指令/);
});

test('missing, altered, expired or mismatched first-install records cannot enable either button', async () => {
  const state=render(null);
  await state.first;
  assert.match(state.message.textContent,/尚未开放/);
  const tampered=signed();
  tampered.payload='AAAA'+tampered.payload.slice(4);
  for (const record of [tampered, signed({revision:'b'.repeat(40)}),signed({role:'other'}),
    signed({issued:stamp+1}),signed({expires:stamp}),signed({mac:'WA=='}),signed({windows:null})]) {
    await state.retry(record);
    for(const link of state.links)assert.equal(link.href,undefined);
    assert.match(state.message.textContent,/未能核实/);
  }
});

test('network recovery verifies both downloads and an open tab blocks expired downloads', async () => {
  const state=render(new Error('offline'));
  await state.first;
  assert.match(state.message.textContent,/连不上/);
  await state.retry(signed());
  assert.match(state.message.textContent,/已核验/);
  assert.ok(state.links.every(l=>l.href==='blob:fixture'));
  state.advance();
  let prevented=false;
  state.links[0].click({preventDefault(){prevented=true;}});
  assert.ok(prevented);
  assert.ok(state.links.every(l=>!l.href));
  assert.match(state.message.textContent,/过期/);
});

test('highlight macOS and Windows, keeping touch tablets neutral', async () => {
  for (const [navigator, expected] of [
    [{userAgentData:{platform:'macOS'}, maxTouchPoints:0}, 'mac'],
    [{platform:'MacIntel', maxTouchPoints:0}, 'mac'],
    [{platform:'MacIntel', maxTouchPoints:5}, ''],
    [{userAgentData:{platform:'Windows'}}, 'windows'],
  ]) {
    const state = render(null, navigator);
    await state.first;
    assert.deepEqual(state.highlights, expected ? ['[data-device="' + expected + '"]'] : []);
  }
});
