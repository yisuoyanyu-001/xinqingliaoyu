// ============================================================
// 本地开发代理：把 Cloudflare Worker 的核心逻辑跑在 Node 上。
// 用法：DEEPSEEK_API_KEY=sk-xxx npm run proxy:dev
// 前端 .env.local 里设置 NEXT_PUBLIC_AI_PROXY_URL=http://localhost:8787
// ============================================================

import http from 'node:http';
import fs from 'node:fs';
import { handleRequest } from '../worker/src/core.js';

// 本地开发时从 .env.local / .dev.vars 读取密钥，避免每次手动导出
function loadEnvFiles() {
  for (const file of ['.env.local', '.env', '.dev.vars']) {
    if (!fs.existsSync(file)) continue;
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
      if (!match) continue;
      const [, key, rawValue] = match;
      if (process.env[key]) continue;
      process.env[key] = rawValue.replace(/^["']|["']$/g, '');
    }
  }
}

loadEnvFiles();

const PORT = Number(process.env.PORT || 8787);

const env = {
  DEEPSEEK_API_KEY: process.env.DEEPSEEK_API_KEY || '',
  DEEPSEEK_BASE_URL: process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com',
  ALLOWED_ORIGINS:
    process.env.ALLOWED_ORIGINS ||
    'http://localhost:3000,http://127.0.0.1:3000,http://localhost:8787,http://localhost:3100',
  // 仅本地开发：允许任意 localhost 端口，方便静态预览
  ALLOW_LOCALHOST: 'true',
  RATE_LIMIT: process.env.RATE_LIMIT || '120',
};

if (!env.DEEPSEEK_API_KEY) {
  console.warn('[proxy] 未设置 DEEPSEEK_API_KEY，/v1/* 会返回 500。');
}

const server = http.createServer(async (req, res) => {
  try {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = Buffer.concat(chunks);

    const request = new Request(`http://localhost:${PORT}${req.url}`, {
      method: req.method,
      headers: new Headers(req.headers),
      body: req.method === 'GET' || req.method === 'HEAD' ? undefined : body,
    });

    const started = Date.now();
    const response = await handleRequest(request, env);
    if (process.env.PROXY_LOG !== '0') {
      console.log(`[proxy] ${req.method} ${req.url} -> ${response.status} ${Date.now() - started}ms`);
    }

    const headers = {};
    response.headers.forEach((value, key) => {
      headers[key] = value;
    });
    res.writeHead(response.status, headers);

    if (response.body) {
      const reader = response.body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        res.write(Buffer.from(value));
      }
    }
    res.end();
  } catch (error) {
    console.error('[proxy] error', error);
    if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('proxy error');
  }
});

server.listen(PORT, () => {
  console.log(`[proxy] listening on http://localhost:${PORT}`);
});
