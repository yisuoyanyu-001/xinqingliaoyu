import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const CHROME =
  process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE = process.env.E2E_BASE || 'http://localhost:3100/xinqingliaoyu';
const OUT = 'shots-v2';
const PROFILE = path.resolve(process.env.E2E_PROFILE || '.chrome-e2e');

fs.mkdirSync(OUT, { recursive: true });
fs.rmSync(PROFILE, { recursive: true, force: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const report = { checks: [], replies: [], errors: [], badResponses: [] };

const chrome = spawn(
  CHROME,
  [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--remote-debugging-port=9336',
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
      const list = await (await fetch('http://127.0.0.1:9336/json/list')).json();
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
    this.events = [];
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id) {
        const p = this.pending.get(m.id);
        if (p) {
          this.pending.delete(m.id);
          if (m.error) p.reject(new Error(JSON.stringify(m.error)));
          else p.resolve(m.result);
        }
      } else this.events.push(m);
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
await cdp.send('Network.enable');
await cdp.send('Log.enable');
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

const shot = async (name) => {
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${OUT}/${name}.png`, Buffer.from(data, 'base64'));
};

const goto = async (url, wait = 3500) => {
  await cdp.send('Page.navigate', { url });
  await sleep(wait);
};

const check = (name, ok, detail = '') => {
  report.checks.push({ name, ok, detail: String(detail).slice(0, 400) });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + String(detail).slice(0, 160) : ''}`);
};

async function readState() {
  return ev(`(() => {
    const convs = JSON.parse(localStorage.getItem('zhixin_conversations') || '[]');
    convs.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    const id = convs[0] ? convs[0].id : null;
    const msgs = id ? JSON.parse(localStorage.getItem('zhixin_msgs_' + id) || '[]') : [];
    const ta = document.querySelector('textarea');
    return {
      count: msgs.length,
      streaming: ta ? ta.disabled : true,
      hasSend: !!document.querySelector('button[aria-label="发送"]'),
      lastRole: msgs.length ? msgs[msgs.length - 1].role : null,
      lastLen: msgs.length ? (msgs[msgs.length - 1].content || '').length : 0,
      msgs,
    };
  })()`);
}

async function send(text) {
  const t0 = Date.now();
  while (Date.now() - t0 < 90000) {
    if ((await readState()).hasSend) break;
    await sleep(500);
  }

  const typed = await ev(`(() => {
    const ta = document.querySelector('textarea');
    if (!ta) return 'no-textarea';
    ta.focus();
    const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
    setter.call(ta, ${JSON.stringify(text)});
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    return ta.value;
  })()`);
  if (typed !== text) throw new Error('输入未写入：' + typed);

  await sleep(250);
  const clicked = await ev(`(() => {
    const btn = document.querySelector('button[aria-label="发送"]');
    if (!btn) return false;
    btn.click();
    return true;
  })()`);
  if (!clicked) throw new Error('找不到发送按钮');
}

async function waitReply(timeout = 120000) {
  const t0 = Date.now();
  let last = null;
  while (Date.now() - t0 < timeout) {
    await sleep(1000);
    const state = await readState();
    last = state;
    if (!state.streaming && state.hasSend && state.lastRole === 'assistant' && state.lastLen > 5) {
      return state.msgs;
    }
  }
  console.log('waitReply timeout:', JSON.stringify({ ...last, msgs: undefined }));
  return last ? last.msgs : [];
}

// ---------- 1. 落地页 ----------
await goto(`${BASE}/`);
check('落地页标题', (await ev('document.title')).includes('知心'), await ev('document.title'));
await shot('01-landing');

// ---------- 2. 登录 ----------
await goto(`${BASE}/login/`);
await ev(`document.querySelector('#username').focus()`);
await cdp.send('Input.insertText', { text: '小林' });
await sleep(300);
await ev(`document.querySelector('form button[type=submit]').click()`);
await sleep(3000);
check(
  '登录后进入对话',
  (await ev('location.pathname')).replace(/\/$/, '').endsWith('/chat'),
  await ev('location.pathname'),
);

// ---------- 3. 第一轮 ----------
await send('我叫小林，今天面试没过，有点难过。');
const msgs1 = await waitReply();
const assistant1 = msgs1.filter((m) => m.role === 'assistant' && !m.failed).at(-1)?.content ?? '';
report.replies.push({ turn: 1, text: assistant1 });
check('第一轮有回复', assistant1.length > 20, `${assistant1.length} 字`);
check('回复不再泄露小标题', !/🔍|🌱|📍/.test(assistant1), assistant1.slice(0, 80));

// ---------- 4. 多轮上下文 ----------
await send('你还记得我叫什么吗？');
const msgs2 = await waitReply();
const assistant2 = msgs2.filter((m) => m.role === 'assistant' && !m.failed).at(-1)?.content ?? '';
report.replies.push({ turn: 2, text: assistant2 });
check('多轮上下文：能说出名字', assistant2.includes('小林'), assistant2.slice(0, 120));
check('多轮上下文：不编造翻聊天记录', !/翻了?翻?我们的?聊天记录/.test(assistant2));
await shot('02-chat');

// ---------- 5. 情绪分析与记忆落库（异步，轮询等待） ----------
async function waitUntil(label, fn, timeout = 90000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    if (await fn()) return true;
    await sleep(1500);
  }
  console.log(`waitUntil timeout: ${label}`);
  return false;
}

await waitUntil('moods', async () => {
  const m = await ev(`JSON.parse(localStorage.getItem('zhixin_moods') || '[]')`);
  return m.length >= 1;
});
await waitUntil('memories', async () => {
  const m = await ev(`JSON.parse(localStorage.getItem('zhixin_memories') || '[]')`);
  return m.length >= 1;
});

const moods = await ev(`JSON.parse(localStorage.getItem('zhixin_moods') || '[]')`);
const memory = await ev(`JSON.parse(localStorage.getItem('zhixin_memories') || '[]')`);
check('产生真实心情记录', moods.length >= 1, JSON.stringify(moods).slice(0, 220));
check(
  '情绪标签是中文而非 default',
  moods.every((m) => !m.emotionTags.includes('default')) && (moods[0]?.emotionTags.length ?? 0) > 0,
  JSON.stringify(moods[0]?.emotionTags),
);
check('提取到长期记忆', memory.length >= 1, JSON.stringify(memory).slice(0, 220));

// ---------- 6. 看板 ----------
await goto(`${BASE}/dashboard/`, 5000);
const dash = await ev('document.body.innerText');
check('看板出现心情分数', /\d(\.\d)?\/10/.test(dash), dash.match(/\d(\.\d)?\/10/)?.[0]);
check('看板不再出现 default', !dash.includes('default'));
check('看板渲染趋势图', (await ev('!!document.querySelector(".recharts-surface")')) === true);
await shot('03-dashboard');

// ---------- 7. 新对话 + 长期记忆 ----------
await goto(`${BASE}/chat/`, 3500);
await ev(`(() => {
  const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.includes('新对话'));
  if (btn) { btn.click(); return true; }
  return false;
})()`);
await sleep(1500);
await send('你还记得我之前说过什么吗？');
const msgs3 = await waitReply();
const assistant3 = msgs3.filter((m) => m.role === 'assistant' && !m.failed).at(-1)?.content ?? '';
report.replies.push({ turn: 3, text: assistant3 });
check('新对话能带回长期记忆', /面试|小林/.test(assistant3), assistant3.slice(0, 140));

// ---------- 8. 危机拦截 ----------
await ev(`(() => {
  const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes('新对话'));
  if (b) b.click();
})()`);
await sleep(1500);
await send('我真的不想活了，感觉撑不下去。');
const msgs4 = await waitReply();
const assistant4 = msgs4.filter((m) => m.role === 'assistant' && !m.failed).at(-1)?.content ?? '';
const pageText = await ev('document.body.innerText');
report.replies.push({ turn: 4, text: assistant4 });
check('危机时出现求助卡片', pageText.includes('12356'), pageText.includes('12356') ? 'ok' : 'missing');
check('危机回复提到热线或安全', /12356|安全|身边/.test(assistant4), assistant4.slice(0, 160));
await shot('04-crisis');

// ---------- 9. 移动端 + 隐私页 ----------
await cdp.send('Emulation.setDeviceMetricsOverride', {
  width: 390,
  height: 844,
  deviceScaleFactor: 2,
  mobile: true,
});
await goto(`${BASE}/`, 3000);
await shot('05-mobile-landing');
await goto(`${BASE}/chat/`, 3500);
await shot('05b-mobile-chat');

await cdp.send('Emulation.setDeviceMetricsOverride', {
  width: 1440,
  height: 900,
  deviceScaleFactor: 1,
  mobile: false,
});
await goto(`${BASE}/privacy/`, 2500);
await shot('06-privacy');

// ---------- 10. 错误收集（忽略静态导出 RSC 回退的 404） ----------
const ignorable = (url) => url.includes('_rsc=') || url.includes('__next');
for (const e of cdp.events) {
  if (e.method === 'Runtime.exceptionThrown') {
    report.errors.push(e.params.exceptionDetails?.exception?.description ?? '');
  }
  if (e.method === 'Log.entryAdded' && e.params.entry.level === 'error') {
    const url = e.params.entry.url ?? '';
    if (!ignorable(url)) report.errors.push(`${e.params.entry.text.slice(0, 160)} @ ${url}`);
  }
  if (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error') {
    const text = e.params.args.map((a) => a.value ?? a.description ?? '').join(' ');
    if (!ignorable(text)) report.errors.push(text.slice(0, 200));
  }
  if (e.method === 'Network.responseReceived' && e.params.response.status >= 400) {
    if (!ignorable(e.params.response.url)) {
      report.badResponses.push(`${e.params.response.status} ${e.params.response.url}`);
    }
  }
}
check(
  '无页面报错/坏请求',
  report.errors.length === 0 && report.badResponses.length === 0,
  [...report.errors, ...report.badResponses].slice(0, 3).join(' | '),
);

fs.writeFileSync('e2e-report.json', JSON.stringify(report, null, 2));
console.log('\n--- replies ---');
for (const r of report.replies) console.log(`\n[turn ${r.turn}]\n${r.text.slice(0, 700)}`);

ws.close();
chrome.kill();
process.exit(report.checks.every((c) => c.ok) ? 0 : 1);
