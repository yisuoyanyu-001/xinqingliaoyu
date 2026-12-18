import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

// 线上/本地抽样验证新人格：切换 → 发送 → 读取本地持久化的回复
const CHROME =
  process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE = process.env.E2E_BASE || 'http://localhost:3100/xinqingliaoyu';
const PROFILE = path.resolve('.chrome-persona');
const OUT = 'ui-shots';

const CASES = [
  { persona: '孔子', message: '最近和家里人的关系有点僵，我不知道该怎么开口。' },
  { persona: '老子', message: '我一直在拼命争取一个机会，越用力越累，还是没成。' },
  { persona: '庄子', message: '我丢了工作，感觉整个人都被否定了。' },
  { persona: '陶渊明', message: '每天都很忙，但不知道自己在忙什么，停下来就慌。' },
  { persona: '鲁迅', message: '身边的人都说我太敏感，是不是我真的有问题？' },
];

fs.mkdirSync(OUT, { recursive: true });
fs.rmSync(PROFILE, { recursive: true, force: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(
  CHROME,
  [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--remote-debugging-port=9342',
    `--user-data-dir=${PROFILE}`,
    '--window-size=1440,900',
    '--lang=zh-CN',
    'about:blank',
  ],
  { stdio: 'ignore' },
);

async function targetWs() {
  for (let i = 0; i < 80; i++) {
    try {
      const list = await (await fetch('http://127.0.0.1:9342/json/list')).json();
      const page = list.find((t) => t.type === 'page');
      if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch {}
    await sleep(250);
  }
  throw new Error('chrome devtools not reachable');
}

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id) {
        const p = this.pending.get(m.id);
        if (p) {
          this.pending.delete(m.id);
          if (m.error) p.reject(new Error(JSON.stringify(m.error)));
          else p.resolve(m.result);
        }
      }
    };
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((res, rej) => {
      this.pending.set(id, { resolve: res, reject: rej });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
}

const ws = new WebSocket(await targetWs());
await new Promise((res, rej) => {
  ws.onopen = res;
  ws.onerror = rej;
});
const cdp = new CDP(ws);
await cdp.send('Page.enable');
await cdp.send('Runtime.enable');
await cdp.send('Emulation.setDeviceMetricsOverride', {
  width: 1440,
  height: 900,
  deviceScaleFactor: 1,
  mobile: false,
});

const ev = async (expression) => {
  const r = await cdp.send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? 'eval error');
  return r.result?.value;
};

async function shot(name) {
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${OUT}/${name}.png`, Buffer.from(data, 'base64'));
}

const readState = () =>
  ev(`(() => {
    const convs = JSON.parse(localStorage.getItem('zhixin_conversations') || '[]');
    convs.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    const id = convs[0] ? convs[0].id : null;
    const msgs = id ? JSON.parse(localStorage.getItem('zhixin_msgs_' + id) || '[]') : [];
    const last = msgs[msgs.length - 1];
    return {
      newestId: id,
      count: msgs.length,
      hasSend: !!document.querySelector('button[aria-label="发送"]'),
      lastRole: last ? last.role : null,
      lastText: last && last.role === 'assistant' ? last.content || '' : '',
    };
  })()`);

// 登录（直接写本地用户，跳过昵称表单）
await cdp.send('Page.navigate', { url: BASE + '/login/' });
await sleep(2500);
await ev(
  `localStorage.setItem('zhixin_user', JSON.stringify({id:'persona-check', username:'测试'}))`,
);
await cdp.send('Page.navigate', { url: BASE + '/chat/' });
await sleep(3000);

const results = [];

for (const { persona, message } of CASES) {
  const before = await readState();

  // 新对话（若在对话页桌面端，侧栏有按钮）
  await ev(`(() => {
    const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.includes('新对话'));
    if (btn) btn.click();
  })()`);
  await sleep(700);

  // 打开人格选择器并选中目标
  await ev(`document.querySelector('button[aria-haspopup="listbox"]')?.click()`);
  await sleep(350);
  await ev(`(() => {
    const el = [...document.querySelectorAll('[role="option"]')].find((x) => x.innerText.includes(${JSON.stringify(persona)}));
    el?.click();
  })()`);
  await sleep(400);
  const triggerText = await ev(
    `document.querySelector('button[aria-haspopup="listbox"]')?.innerText || ''`,
  );

  // 输入并发送
  const typed = await ev(`(() => {
    const ta = document.querySelector('textarea');
    if (!ta) return 'no-textarea';
    ta.focus();
    const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
    setter.call(ta, ${JSON.stringify(message)});
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    return ta.value;
  })()`);
  if (typed !== message) throw new Error('输入未写入');
  await sleep(200);
  await ev(`document.querySelector('button[aria-label="发送"]')?.click()`);

  // 等待新会话的助手回复
  const t0 = Date.now();
  let state = null;
  while (Date.now() - t0 < 120000) {
    await sleep(1200);
    state = await readState();
    if (
      state.newestId &&
      state.newestId !== before.newestId &&
      state.hasSend &&
      state.lastRole === 'assistant' &&
      state.lastText.length > 5
    ) {
      break;
    }
  }
  if (!state || !state.lastText) {
    console.log('WAIT FAILED for', persona, JSON.stringify(state));
    break;
  }
  results.push({ persona, triggerText: triggerText.replace(/\n/g, ' / '), message, reply: state.lastText });
  console.log(`\n=== ${persona} ===\n${state.lastText}`);
  if (persona === '孔子' || persona === '庄子') await shot(`persona-${persona === '孔子' ? 'kongzi' : 'zhuangzi'}`);
}

fs.writeFileSync('persona-report.json', JSON.stringify(results, null, 2));
console.log(`\n${results.length}/${CASES.length} persona checks done`);

ws.close();
chrome.kill();
process.exit(results.length === CASES.length ? 0 : 1);
