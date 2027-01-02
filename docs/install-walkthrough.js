(() => {
  const root = document.querySelector('[data-walkthrough]');
  const tools = window.StellaScrollPreview;
  if (document.documentElement.classList.contains('embedded-guide') || !root || !tools) return;

  const excerpt = '请在这台 Mac 上安装 Stella 源码版。<span class="walk-repository">国内优先使用 gitee.com/liuzongjin/apex-legal-os 的稳定版。</span>先检查本机环境和已有安装，按指引完成验证……';
  const stage = document.createElement('div');
  stage.className = 'walk-stage';
  stage.hidden = true;
  stage.innerHTML = `
    <div class="walk-lead">
      <div><p class="walk-eyebrow">AI 助手安装</p><h3>复制指令，交给你的 <span class="walk-nowrap">AI 助手。</span></h3>
        <p class="walk-description">选择能操作本机的助手，让它按指引检查、安装并<span class="walk-nowrap">打开 Stella。</span></p></div>
      <div class="walk-example">过程演示 <span>·</span> 以 Mac 为例</div>
    </div>
    <div class="walk-supported" aria-label="AI 助手示例"><span>例如</span><strong>WorkBuddy</strong><i></i><strong>豆包工作</strong><i></i><strong>千问办公</strong><i></i><strong>Codex</strong></div>
    <div class="walk-canvas" data-walk-canvas data-phase="0" aria-hidden="true">
      <div class="walk-window walk-browser">
        <div class="walk-window-top"><div class="walk-window-dots"><i></i><i></i><i></i></div><div class="walk-address"><span>⌕</span> liu-zongjin.github.io/stella-downloads/</div><div class="walk-window-tools">＋ &nbsp; ···</div></div>
        <div class="walk-browser-page">
          <div class="walk-site-header"><img src="assets/stella-brand.svg" alt=""><span>安装指引</span></div>
          <div class="walk-site-content"><h4>安装 Stella</h4><div class="walk-site-subtitle">Mac 使用桌面版，Windows 从本机浏览器打开。</div>
            <div class="walk-system-cards">
              <div class="walk-system-card is-selected"><div class="walk-system-top"><span class="walk-device">⌘</span><span>MAC</span></div><strong>Mac</strong><small>Apple 芯片或 Intel</small><div class="walk-copy-button">复制 Mac 安装指令
          <svg class="walk-pointer" data-pointer viewBox="0 0 28 34"><path d="M3 2 3 26l6-5 4 10 5-2-4-10 8-1z" fill="#232222" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>
          <div class="walk-click-ring" data-click-ring></div>
          </div></div>
              <div class="walk-system-card"><div class="walk-system-top"><span class="walk-device">⊞</span><span>WINDOWS</span></div><strong>Windows</strong><small>Windows 10 / 11</small><div class="walk-copy-button is-muted">复制 Windows 安装指令</div></div>
            </div>
          </div>
          <div class="walk-copy-toast" data-copy-feedback><span>✓</span> 安装指令已复制</div>
        </div>
      </div>
      <div class="walk-window walk-agent">
        <div class="walk-window-top"><div class="walk-window-dots"><i></i><i></i><i></i></div><div class="walk-app-title">AI 工作助手 <span>·</span> 本机任务</div><div class="walk-window-tools">⌘ &nbsp; ···</div></div>
        <div class="walk-agent-body">
          <aside class="walk-agent-sidebar"><div class="walk-agent-brand"><span>✦</span><b>工作空间</b></div><div class="walk-agent-new">＋ &nbsp; 新建任务</div><div class="walk-agent-sidebar-label">最近任务</div><div class="walk-agent-selected">安装 Stella</div><div class="walk-agent-sidebar-bottom">⚙ &nbsp; 设置</div></aside>
          <div class="walk-agent-main"><div class="walk-agent-heading"><div><span class="walk-agent-heading-icon">✦</span><strong>安装 Stella</strong></div><span class="walk-local-tag"><i></i> 本机工作</span></div>
            <div class="walk-conversation">
              <div class="walk-user-message" data-chat-message><span>${excerpt}</span><small>安装指令节选</small></div>
              <div class="walk-assistant-message" data-assistant-message><div class="walk-assistant-avatar">✦</div><div class="walk-assistant-response"><p>我会先检查环境和现有安装，按指引准备并验证，不覆盖已有资料。</p>
                <div class="walk-task-card"><div class="walk-task-head"><strong>安装 Stella</strong><span data-task-status>正在处理</span></div>
                  <ol class="walk-task-list"><li><span class="walk-task-icon"></span><div><strong>检查电脑环境</strong><small>确认系统、依赖与现有安装</small></div></li><li><span class="walk-task-icon"></span><div><strong>获取源码并核对版本</strong><small>确认来源与提交信息</small></div></li><li><span class="walk-task-icon"></span><div><strong>准备依赖并构建</strong><small>按照部署文档执行</small></div></li><li><span class="walk-task-icon"></span><div><strong>启动并验证</strong><small>检查窗口与工作台</small></div></li></ol>
                  <div class="walk-tool-line"><span>⌁</span><span data-tool-status>检查本机环境</span><span class="walk-spinner"></span></div>
                </div>
              </div></div>
            </div>
            <div class="walk-compose"><div class="walk-compose-placeholder" data-composer-placeholder>给助手发送消息…</div><div class="walk-compose-text" data-composer-text>${excerpt}</div><div class="walk-compose-bottom"><span>＋ &nbsp; 本机工作</span><b data-send>↑</b></div><div class="walk-paste-key" data-paste-key><span>⌘</span><span>V</span></div><svg class="walk-send-pointer" data-send-pointer viewBox="0 0 28 34"><path d="M3 2 3 26l6-5 4 10 5-2-4-10 8-1z" fill="#232222" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg></div>
          </div>
        </div>
      </div>
      <div class="walk-window walk-stella"><div class="walk-window-top"><div class="walk-window-dots"><i></i><i></i><i></i></div><div class="walk-app-title">Stella <span>·</span> 工作台</div><div class="walk-window-tools">⌘ &nbsp; ···</div></div><div class="walk-stella-screen"><img src="assets/stella-workspace-case.webp" alt=""></div><div class="walk-success"><span>✓</span><div><strong>Stella 已打开</strong><small>完成启动与基本验证</small></div></div></div>
    </div>
    <div class="walk-controls" role="group" aria-label="安装演示步骤">
      <button type="button" data-walk-step="0"><span>01</span><strong>复制指令</strong></button>
      <button type="button" data-walk-step="1"><span>02</span><strong>粘贴发送</strong></button>
      <button type="button" data-walk-step="2"><span>03</span><strong>助手执行</strong></button>
      <button type="button" data-walk-step="3"><span>04</span><strong>打开 Stella</strong></button>
    </div>
    <p class="walk-step-description" role="status"></p>
    <div class="walk-guide-note">演示画面 · 实际安装指令可在下方复制</div>`;

  const fallback = root.querySelector('.walk-fallback');
  const stepDescription = stage.querySelector('.walk-step-description');
  const explanations = [...fallback.querySelectorAll('li')].map(item => item.lastChild.textContent.trim());
  root.append(stage);
  const scrollMode = matchMedia('(min-width: 761px) and (min-height: 650px) and (prefers-reduced-motion: no-preference)');
  const canvas = stage.querySelector('[data-walk-canvas]');
  const buttons = [...stage.querySelectorAll('[data-walk-step]')];
  const copy = stage.querySelector('[data-copy-feedback]');
  const pointer = stage.querySelector('[data-pointer]');
  const ring = stage.querySelector('[data-click-ring]');
  const message = stage.querySelector('[data-chat-message]');
  const assistant = stage.querySelector('[data-assistant-message]');
  const placeholder = stage.querySelector('[data-composer-placeholder]');
  const composed = stage.querySelector('[data-composer-text]');
  const send = stage.querySelector('[data-send]');
  const pasteKey = stage.querySelector('[data-paste-key]');
  const sendPointer = stage.querySelector('[data-send-pointer]');
  const tasks = [...stage.querySelectorAll('.walk-task-list li')];
  const status = stage.querySelector('[data-task-status]');
  const toolStatus = stage.querySelector('[data-tool-status]');
  const toolLabels = ['检查本机环境', '核对源码来源与版本', '准备依赖并构建', '正在启动与验证'];
  let manualStep = 0;
  let manualFrame = 0;
  let hasEntered = false;
  let current = -1;
  const ramp = tools.ramp;
  const canTrack = 'IntersectionObserver' in window && window.CSS?.supports('position', 'sticky');
  const useScroll = () => scrollMode.matches && canTrack;

  function renderScene(index, within) {
    if (current !== index) {
      current = index;
      canvas.dataset.phase = String(index);
      stepDescription.textContent = explanations[index];
      buttons.forEach((button, i) => {
        button.classList.toggle('is-current', i === index);
        button.classList.toggle('is-complete', i < index);
        button.setAttribute('aria-pressed', String(i === index));
      });
    }
    const move = index === 0 ? ramp(within, .05, .37) : 1;
    pointer.style.transform = `translate(${(1 - move) * 100}px, ${(1 - move) * 38}px)`;
    const clicked = index === 0 ? ramp(within, .38, .48) : 1;
    copy.style.opacity = clicked;
    ring.style.opacity = index === 0 ? ramp(within, .34, .4) * (1 - ramp(within, .48, .62)) : 0;
    ring.style.transform = `translate(-50%, -50%) scale(${.7 + .55 * ramp(within, .34, .62)})`;

    const paste = index === 1 ? ramp(within, .16, .21) : Number(index > 1);
    const sent = index === 1 ? ramp(within, .62, .78) : Number(index > 1);
    placeholder.style.opacity = 1 - paste;
    composed.style.opacity = paste * (1 - sent);
    composed.style.clipPath = `inset(0 ${(1 - paste) * 100}% 0 0)`;
    message.style.opacity = sent;
    message.style.transform = `translateY(${(1 - sent) * 8}px)`;
    send.classList.toggle('is-ready', paste > .3 && sent < 1);
    pasteKey.style.opacity = index === 1 ? ramp(within, .06, .12) * (1 - ramp(within, .29, .38)) : 0;
    const sendMove = index === 1 ? ramp(within, .41, .62) : 1;
    sendPointer.style.opacity = index === 1 ? ramp(within, .39, .44) * (1 - ramp(within, .79, .9)) : 0;
    sendPointer.style.transform = `translate(${(1 - sendMove) * -45}px, ${(1 - sendMove) * -20}px)`;
    assistant.style.opacity = index >= 2 ? 1 : 0;
    const taskIndex = index >= 3 ? tasks.length : index === 2 ? Math.min(tasks.length - 1, Math.floor(within * tasks.length)) : 0;
    tasks.forEach((task, i) => {
      task.classList.toggle('is-done', i < taskIndex);
      task.classList.toggle('is-working', i === taskIndex && index === 2);
    });
    status.textContent = index >= 3 ? '示例完成' : '正在处理';
    toolStatus.textContent = toolLabels[Math.min(taskIndex, toolLabels.length - 1)];
  }

  function render(progress) {
    if (!useScroll()) return;
    const position = progress * buttons.length;
    const index = Math.min(buttons.length - 1, Math.floor(position));
    renderScene(index, position - index);
  }
  let refresh = () => {};
  if (canTrack) refresh = tools.track(root, stage, render);

  function playManual(index) {
    manualStep = index;
    cancelAnimationFrame(manualFrame);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { renderScene(index, .95); return; }
    let start;
    const duration = index === 2 ? 2200 : 1400;
    function frame(now) {
      if (start === undefined) start = now;
      const progress = Math.min(1, (now - start) / duration);
      renderScene(index, progress * .95);
      if (progress < 1 && !useScroll()) manualFrame = requestAnimationFrame(frame);
    }
    manualFrame = requestAnimationFrame(frame);
  }

  buttons.forEach((button, i) => button.addEventListener('click', () => {
    if (!useScroll()) { playManual(i); return; }
    const top = parseFloat(getComputedStyle(stage).top) || 0;
    const start = window.scrollY + root.getBoundingClientRect().top - top;
    const range = Math.max(1, root.offsetHeight - stage.offsetHeight);
    window.scrollTo({ top: start + range * (i + .55) / buttons.length, behavior: 'smooth' });
  }));
  function sync() {
    root.classList.toggle('is-scroll-walk', useScroll());
    stage.hidden = false;
    fallback?.classList.add('walk-fallback-sr');
    cancelAnimationFrame(manualFrame);
    if (useScroll()) refresh(); else renderScene(manualStep, 0);
  }
  scrollMode.addEventListener('change', sync);
  if (canTrack) new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !useScroll() && !hasEntered) { hasEntered = true; playManual(manualStep); }
  }, { threshold: .15 }).observe(root);
  sync();
})();
