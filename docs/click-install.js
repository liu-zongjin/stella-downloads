(() => {
  'use strict';
  const panel = document.querySelector('.first-install');
  if (!panel) return;
  const trustedKey = 'MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEAsJep1ifUanwLw/HD/RhT/IDMxDhYA8ITt9dX5pOfCrIIyGGgLmH86FzrWjUv2G/BPmsK1IiljBruRv/y3PbP1IMbj81xnfMmDeLmiV54eIvZZ6u9JkF93E/yyptYB4JFGalO+kOPN40NemNm5qbUmvEBTXXbsxaFqNWnclJXpd+NuXp0xHr9sWqUdIh9CPi8K7OPRVdHlcLD6tUcgbmQsmEMAePsjHOczduP7pUS/if4TkH6oVvINFDS5BK9sQOG0Qd7RQLMe8fEPEw58lCIckssysnnsZ/KqM+5sk34/qdZcg0oUXsjlZD/5Fh08hYIW8AZvy+uF/ZO/02cKzfd+4oGWp9sydb/6GxUbUmTNq8TUg5Nst1gkG5YoxWJfIdN4TWNJ3u4918Uq8OdEoDFFAURaOr9vLsLi7BhmE9PKNO3z5mQuoiTVgxVDAxPOcUL6sMeRl5Io0WHtx4oPqEaTp34/b5fTyVLXUEqi3Tpon6lazaxjkg3A5SV3ilUGSRrAgMBAAE=';
  const links = Array.from(panel.querySelectorAll('[data-system]'));
  const message = document.getElementById('delivery-message');
  const retry = document.getElementById('delivery-retry');
  const support = document.getElementById('support-copy');
  const result = document.getElementById('support-result');
  const more = document.getElementById('assisted-install');
  const help = '您好，我从 Stella 官网下载并完整解压后，系统阻止了安装。请协助核对文件来源、发布者和电脑的软件运行权限。请保留现有的安全设置、Stella 应用和资料。';
  const limit = 256 * 1024;
  const agent = navigator.userAgentData?.platform || navigator.platform || '';
  const device = /^(Win32|Win64|Windows)$/.test(agent) ? 'windows' :
    (/^Mac/i.test(agent) && navigator.maxTouchPoints < 2 ? 'mac' : '');
  if (device) panel.querySelector('[data-device="' + device + '"]').classList.add('this-device');
  let pending = false;
  let expires = 0;
  let expireTimer;

  function decode(value) {
    if (typeof value !== 'string' || !value || value.length > limit) throw new Error('format');
    return Uint8Array.from(atob(value), c => c.charCodeAt(0));
  }

  async function verify(record) {
    const data = decode(record.payload);
    const algorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
    const key = await crypto.subtle.importKey('spki', decode(trustedKey), algorithm, false, ['verify']);
    if (!await crypto.subtle.verify(algorithm, key, decode(record.signature), data)) throw new Error('signature');
    const content = JSON.parse(new TextDecoder().decode(data));
    if (content.role !== 'stella-first-install-v1' || !/^[a-f0-9]{40}$/.test(content.revision) ||
        content.revision !== panel.dataset.stable || !Number.isSafeInteger(content.issued) ||
        !Number.isSafeInteger(content.expires) || content.expires - content.issued > 365 * 86400 ||
        content.issued * 1000 > Date.now() || content.expires * 1000 <= Date.now()) throw new Error('release');
    const files = links.map(link => {
      const bytes = decode(content[link.dataset.system]);
      if (bytes.length < 22 || bytes[0] !== 80 || bytes[1] !== 75 || bytes[2] !== 3 || bytes[3] !== 4)
        throw new Error('archive');
      return new Blob([bytes], { type: 'application/zip' });
    });
    return { files, expires: content.expires * 1000 };
  }

  function clearFiles() {
    clearTimeout(expireTimer);
    expires = 0;
    for (const link of links) {
      if (link.hasAttribute('href')) URL.revokeObjectURL(link.href);
      link.removeAttribute('href');
      link.setAttribute('aria-disabled', 'true');
    }
  }

  function notice(text, canRetry = true) {
    clearFiles();
    message.textContent = text;
    retry.hidden = !canRetry;
    panel.classList.remove('ready');
  }

  function checkAge() {
    if (!expires) return;
    clearTimeout(expireTimer);
    const wait = expires - Date.now();
    if (wait <= 0) notice('下载凭证已过期，请重新检查版本。');
    else expireTimer = setTimeout(checkAge, Math.min(wait, 86400000));
  }

  async function refresh() {
    if (pending) return;
    notice('正在核对安装文件…', false);
    if (!window.isSecureContext || !window.crypto?.subtle || location.protocol === 'file:') {
      notice('请用电脑上的新版浏览器打开 Stella 官网，才能安全下载。', false);
      return;
    }
    pending = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    let received = false;
    try {
      const response = await fetch('./stella-first-install.json', {
        cache: 'no-store', credentials: 'omit', redirect: 'error', mode: 'same-origin', signal: controller.signal
      });
      if (!response.ok) throw new Error('network');
      if (Number(response.headers.get('Content-Length')) > limit) throw new Error('size');
      const raw = await response.text();
      received = true;
      if (raw.length > limit) throw new Error('size');
      const record = JSON.parse(raw);
      if (record === null) {
        notice('直接下载尚未开放。请等待官网发布，已有的 Stella 可以继续使用。');
        return;
      }
      const checked = await verify(record);
      expires = checked.expires;
      links.forEach((link, i) => {
        link.href = URL.createObjectURL(checked.files[i]);
        link.removeAttribute('aria-disabled');
      });
      message.textContent = '安装文件已核验。选择下面的版本，按提示点击即可，无需 AI 助手或输入命令。';
      panel.classList.add('ready');
      checkAge();
    } catch (_) {
      notice(received ? '未能核实安装文件。请检查电脑日期和时间，再重新检查。' :
        '暂时连不上下载服务。请确认网络连接后重新检查。');
    } finally {
      pending = false;
      clearTimeout(timeout);
    }
  }

  retry.addEventListener('click', refresh);
  for (const link of links) link.addEventListener('click', event => {
    checkAge();
    if (!expires || !link.hasAttribute('href')) { event.preventDefault(); return; }
    message.textContent = '请在浏览器的「下载」中找到 ' + link.download +
      (link.dataset.system === 'windows' ? '，右键选择「全部解压缩」或「全部提取」。' : '，双击解压后打开 Stella-Mac。');
  });
  window.addEventListener('pageshow', checkAge);
  document.addEventListener('visibilitychange', checkAge);
  support.hidden = false;
  support.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(help);
      result.textContent = '已复制，可发给管理员或维护者。';
    } catch (_) { result.textContent = help; }
  });
  function openLegacyLink() {
    if (['#windows', '#mac', '#install-options', '#agent-install', '#assisted-install'].includes(location.hash)) {
      more.open = true;
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: 'start' });
    }
  }
  window.addEventListener('hashchange', openLegacyLink);
  openLegacyLink();
  refresh();
})();
