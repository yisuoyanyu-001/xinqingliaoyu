import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const CHROME =
  process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE = 'http://localhost:3100/xinqingliaoyu';
const OUT = 'ui-shots';
const PROFILE = path.resolve('.chrome-ui');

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
    '--remote-debugging-port=9341',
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
      const list = await (await fetch('http://127.0.0.1:9341/json/list')).json();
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
await cdp.send('Network.enable');

const ev = async (expression) => {
  const r = await cdp.send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? 'eval error');
  return r.result?.value;
};

async function viewport(width, height, mobile) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: mobile ? 2 : 1,
    mobile,
  });
}

async function goto(url, wait = 3000) {
  await cdp.send('Page.navigate', { url });
  await sleep(wait);
}

async function shot(name, fullPage = false) {
  let params = { format: 'png' };
  if (fullPage) {
    const height = Math.min(await ev('document.documentElement.scrollHeight'), 12000);
    const width = await ev('window.innerWidth');
    params = {
      format: 'png',
      captureBeyondViewport: true,
      clip: { x: 0, y: 0, width, height, scale: 1 },
    };
  }
  const { data } = await cdp.send('Page.captureScreenshot', params);
  fs.writeFileSync(`${OUT}/${name}.png`, Buffer.from(data, 'base64'));
  console.log('shot', name);
}

function seed(conversationOnly = false) {
  const minutesAgo = (m) => new Date(Date.now() - m * 60000).toISOString();
  const convs = [
    {
      id: 'c3',
      wisemanType: 'wangyangming',
      title: '明知道该行动，却一直拖着',
      updatedAt: new Date().toISOString(),
      messageCount: 5,
    },
    {
      id: 'c1',
      wisemanType: 'default',
      title: '面试没过，觉得自己很失败',
      updatedAt: new Date(Date.now() - 86400000).toISOString(),
      messageCount: 4,
    },
  ];
  const msgs = [
    { id: 'm1', conversationId: 'c3', role: 'user', content: '我知道该开始准备了，但每天都在拖，越拖越焦虑。', createdAt: minutesAgo(10), emotionTags: ['焦虑', '自我怀疑'] },
    { id: 'm2', conversationId: 'c3', role: 'assistant', content: '你说"知道该做"，又说"每天都在拖"。我想问一句：你真的知道吗，还是只是知道"应该"知道？\n\n拖延常常不是懒，而是怕。你怕的是哪一个？', createdAt: minutesAgo(9) },
    { id: 'm3', conversationId: 'c3', role: 'assistant', content: '补充一句：怕做不好，和怕开始之后发现自己不行，是两种不同的怕。', createdAt: minutesAgo(8) },
    { id: 'm4', conversationId: 'c3', role: 'user', content: '可能是怕做得不够好。', createdAt: minutesAgo(7), emotionTags: ['自我怀疑'] },
    { id: 'm5', conversationId: 'c3', role: 'assistant', content: '那就先别做"好"。做五分钟最丑的版本：打开文档，写三行，写完就允许自己关掉。\n\n你愿意试这五分钟吗？', createdAt: minutesAgo(6) },
  ];
  const days = [];
  const scores = [4, 5, 4, 6, 5, 7, 6, 7, 8, 7, 8, 9];
  const tags = [['挫败感', '焦虑'], ['疲惫', '压力'], ['悲伤', '自我怀疑'], ['焦虑', '迷茫'], ['平静'], ['希望', '感激'], ['平静', '疲惫'], ['希望'], ['喜悦', '感激'], ['平静'], ['喜悦'], ['希望', '感激']];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const key = `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`;
    days.push({ date: key, moodScore: scores[11 - i], samples: 1, emotionTags: tags[11 - i] });
  }
  const memories = [{ id: 'mem1', summary: '小林在准备一场重要面试，因拖延而焦虑', keywords: ['面试', '拖延'], emotion: '焦虑', significance: 4, createdAt: new Date().toISOString() }];

  return `(() => {
    localStorage.setItem('zhixin_conversations', ${JSON.stringify(JSON.stringify(convs))});
    localStorage.setItem('zhixin_msgs_c3', ${JSON.stringify(JSON.stringify(msgs))});
    localStorage.setItem('zhixin_msgs_c1', '[]');
    localStorage.setItem('zhixin_memories', ${JSON.stringify(JSON.stringify(memories))});
    ${conversationOnly ? "localStorage.removeItem('zhixin_moods');" : `localStorage.setItem('zhixin_moods', ${JSON.stringify(JSON.stringify(days))});`}
    localStorage.setItem('zhixin_active_conv', 'c3');
    return true;
  })()`;
}

const checks = [];
const check = (name, ok, detail = '') => {
  checks.push({ name, ok, detail: String(detail).slice(0, 300) });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + String(detail).slice(0, 140) : ''}`);
};

// ---------- 桌面 ----------
await viewport(1440, 900, false);
await goto(`${BASE}/`, 2500);
await shot('01-landing-desktop');
await shot('01b-landing-full', true);
await ev(`localStorage.setItem('zhixin_user', JSON.stringify({id:'ui', username:'小林'}))`);

await goto(`${BASE}/login/`, 2200);
await shot('02-login');

await goto(`${BASE}/chat/`, 2600);
await shot('03-chat-empty-desktop');

// 桌面端：打开人格选择器并截图
await ev(`document.querySelector('button[aria-haspopup="listbox"]')?.click()`);
await sleep(400);
await shot('03b-chat-picker-desktop');
await ev(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`);
await sleep(200);

// 只有对话、没有心情记录 → 看板引导态
await ev(seed(true));
await goto(`${BASE}/dashboard/`, 3200);
const semiText = await ev('document.body.innerText');
await shot('04-dashboard-semi-empty');
check('半空看板走引导态', semiText.includes('心情记录还没开始'), semiText.slice(0, 120));
check('半空看板不显示假趋势', !semiText.includes('比较平稳') && !semiText.includes('—/10'));

// 有数据看板
await ev(seed(false));
await goto(`${BASE}/dashboard/`, 3500);
await shot('05-dashboard');
const dashText = await ev('document.body.innerText');
check('看板有图表说明', dashText.includes('心情分（1–10）'), dashText.match(/心情分（1–10）[^\n]*/)?.[0] ?? '');
check('看板不再重复标题', (await ev(`document.querySelectorAll('h1').length`)) === 1);

await goto(`${BASE}/privacy/`, 2200);
await shot('06-privacy');

// ---------- 移动端 ----------
await viewport(390, 844, true);
await goto(`${BASE}/`, 2500);
await shot('07-mobile-landing');
await goto(`${BASE}/chat/`, 3000);

const chipInfo = await ev(`(() => {
  const trigger = document.querySelector('button[aria-haspopup="listbox"]');
  const tr = trigger ? trigger.getBoundingClientRect() : null;
  const mood = [...document.querySelectorAll('[aria-pressed]')].map((el) => { const r = el.getBoundingClientRect(); return { label: el.innerText.trim(), w: Math.round(r.width), h: Math.round(r.height) }; });
  const send = document.querySelector('button[aria-label="发送"]');
  const sr = send ? send.getBoundingClientRect() : null;
  const menu = document.querySelector('button[aria-label="打开侧边栏"]');
  const mr = menu ? menu.getBoundingClientRect() : null;
  return {
    trigger: tr ? { w: Math.round(tr.width), h: Math.round(tr.height) } : null,
    overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
    mood,
    send: sr ? { w: Math.round(sr.width), h: Math.round(sr.height) } : null,
    menu: mr ? { w: Math.round(mr.width), h: Math.round(mr.height) } : null,
    logLive: document.querySelector('[role="log"]')?.getAttribute('aria-live'),
    hasLiveStatus: !!document.querySelector('[aria-live="polite"].sr-only'),
  };
})()`);
check('移动端无横向溢出', chipInfo.overflowX === false);
check('发送按钮 ≥44', !!chipInfo.send && chipInfo.send.w >= 44 && chipInfo.send.h >= 44, JSON.stringify(chipInfo.send));
check('对话流式不重复播报', chipInfo.logLive === 'off' && chipInfo.hasLiveStatus, `aria-live=${chipInfo.logLive}`);
check('人格选择器 ≥44', !!chipInfo.trigger && chipInfo.trigger.h >= 44, JSON.stringify(chipInfo.trigger));
await shot('08-mobile-chat-history');

// 打开人格选择器，检查 9 个人格是否全部可见、可切换
await ev(`document.querySelector('button[aria-haspopup="listbox"]')?.click()`);
await sleep(400);
const picker = await ev(`(() => {
  const list = document.querySelector('#persona-listbox');
  const box = list ? list.getBoundingClientRect() : null;
  const options = [...document.querySelectorAll('[role="option"]')].map((el) => {
    const r = el.getBoundingClientRect();
    return {
      label: el.innerText.trim().split(String.fromCharCode(10))[0],
      visible: !!box && r.top >= box.top - 1 && r.bottom <= box.bottom + 1 && r.left >= 0 && r.right <= window.innerWidth + 1,
    };
  });
  return {
    count: options.length,
    allVisible: options.length > 0 && options.every((o) => o.visible),
    labels: options.map((o) => o.label),
    overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
  };
})()`);
check('人格列表有 9 项', picker.count === 9, `count=${picker.count} ${JSON.stringify(picker.labels)}`);
check('9 个人格全部在视口内', picker.allVisible, JSON.stringify(picker.labels));
check('打开列表不产生横向溢出', picker.overflowX === false);
await shot('08b-mobile-picker');

await ev(`(() => {
  const el = [...document.querySelectorAll('[role="option"]')].find((x) => x.innerText.includes('孔子'));
  el?.click();
})()`);
await sleep(300);
const selectedLabel = await ev(`document.querySelector('button[aria-haspopup="listbox"]')?.innerText || ''`);
check('可切换人格（孔子）', selectedLabel.includes('孔子'), selectedLabel.slice(0, 40));

// 侧栏抽屉
await ev(`document.querySelector('button[aria-label="打开侧边栏"]')?.click()`);
await sleep(600);
const drawer = await ev(`(() => {
  const aside = document.querySelector('aside');
  const r = aside.getBoundingClientRect();
  return { x: Math.round(r.x), w: Math.round(r.width), inert: aside.hasAttribute('inert'), open: r.x >= -1 };
})()`);
check('移动端侧栏可打开且聚焦', drawer.open, JSON.stringify(drawer));
await shot('09-mobile-sidebar');

await goto(`${BASE}/dashboard/`, 3200);
await shot('10-mobile-dashboard');

await viewport(360, 800, true);
await goto(`${BASE}/chat/`, 2600);
const overflow360 = await ev('document.documentElement.scrollWidth > window.innerWidth + 1');
check('360px 无横向溢出', overflow360 === false);

fs.writeFileSync('ui-checks.json', JSON.stringify(checks, null, 2));
console.log('\n' + checks.filter((c) => c.ok).length + '/' + checks.length + ' passed');

ws.close();
chrome.kill();
process.exit(checks.every((c) => c.ok) ? 0 : 1);
