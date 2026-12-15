// ============================================================
// 知心 (ZhiXin) — AI 代理核心
// 运行在 Cloudflare Worker（也有一个 Node 版本用于本地开发）。
// 浏览器只和它说话；模型密钥只存在于运行时的环境变量里。
// ============================================================

const DEFAULT_MODEL = 'deepseek-v4-pro';
const MAX_BODY_BYTES = 48 * 1024;

const LIMITS = {
  maxMessages: 24,
  maxCharsPerMessage: 8000,
  maxAnalyzeChars: 6000,
  chatMaxTokens: 1400,
  analyzeMaxTokens: 1600,
};

const DEFAULT_ORIGINS = [
  'https://yisuoyanyu-001.github.io',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:8787',
];

function allowedOrigins(env) {
  const raw = (env.ALLOWED_ORIGINS || '').trim();
  if (!raw) return DEFAULT_ORIGINS;
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function corsHeaders(origin, env) {
  const allowed = allowedOrigins(env);
  const isDevLocalhost =
    env.ALLOW_LOCALHOST === 'true' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  const ok = origin && (allowed.includes(origin) || isDevLocalhost);
  const headers = {
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
  if (ok) headers['Access-Control-Allow-Origin'] = origin;
  return headers;
}

function json(body, status, origin, env) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...corsHeaders(origin, env),
    },
  });
}

// ---- 简易限流（单实例内存；生产建议换 KV / Durable Object）----
const buckets = new Map();

function clientIp(request) {
  return (
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown'
  );
}

function checkRateLimit(request, env) {
  const limit = Number(env.RATE_LIMIT || 40);
  const windowMs = Number(env.RATE_WINDOW_MS || 10 * 60 * 1000);
  const key = clientIp(request);
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || now > bucket.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    if (buckets.size > 5000) {
      for (const [k, v] of buckets) if (now > v.resetAt) buckets.delete(k);
    }
    return { ok: true, remaining: limit - 1 };
  }

  bucket.count += 1;
  if (bucket.count > limit) {
    return { ok: false, retryAfter: Math.ceil((bucket.resetAt - now) / 1000) };
  }
  return { ok: true, remaining: limit - bucket.count };
}

async function readJSON(request) {
  const length = Number(request.headers.get('content-length') || 0);
  if (length > MAX_BODY_BYTES) throw new Error('BODY_TOO_LARGE');
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) throw new Error('BODY_TOO_LARGE');
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('BAD_JSON');
  }
}

function sanitizeMessages(raw) {
  if (!Array.isArray(raw) || raw.length === 0) throw new Error('BAD_MESSAGES');
  const messages = raw
    .filter((m) => m && typeof m.content === 'string' && typeof m.role === 'string')
    .filter((m) => ['system', 'user', 'assistant'].includes(m.role))
    .map((m) => ({ role: m.role, content: m.content.slice(0, LIMITS.maxCharsPerMessage) }))
    .slice(-LIMITS.maxMessages);

  if (messages.length === 0) throw new Error('BAD_MESSAGES');
  if (messages[messages.length - 1].role !== 'user') throw new Error('BAD_MESSAGES');
  return messages;
}

async function callUpstream(env, payload) {
  const base = (env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com').replace(/\/+$/, '');
  return fetch(`${base}/v1/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.DEEPSEEK_API_KEY}`,
    },
    body: JSON.stringify(payload),
  });
}

async function handleChat(request, env, origin) {
  const body = await readJSON(request);
  const messages = sanitizeMessages(body.messages);

  const upstream = await callUpstream(env, {
    model: env.MODEL || DEFAULT_MODEL,
    messages,
    stream: true,
    temperature: 0.8,
    max_tokens: LIMITS.chatMaxTokens,
  });

  if (!upstream.ok || !upstream.body) {
    const detail = await upstream.text().catch(() => '');
    const status = upstream.status === 401 ? 502 : upstream.status;
    return json(
      {
        error:
          status === 502
            ? '模型服务鉴权失败，请联系维护者检查密钥。'
            : '模型服务暂时不可用，请稍后再试。',
        detail: detail.slice(0, 300),
      },
      status,
      origin,
      env,
    );
  }

  return new Response(upstream.body, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-store',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
      ...corsHeaders(origin, env),
    },
  });
}

async function handleAnalyze(request, env, origin) {
  const body = await readJSON(request);
  const system = typeof body.system === 'string' ? body.system.slice(0, 8000) : '';
  const input = typeof body.input === 'string' ? body.input.slice(0, LIMITS.maxAnalyzeChars) : '';
  if (!system || !input) {
    return json({ error: '缺少 system 或 input。' }, 400, origin, env);
  }

  const wantsText = body.format === 'text';
  const upstream = await callUpstream(env, {
    model: env.MODEL || DEFAULT_MODEL,
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: input },
    ],
    stream: false,
    temperature: wantsText ? 0.7 : 0.2,
    max_tokens: LIMITS.analyzeMaxTokens,
    ...(wantsText ? {} : { response_format: { type: 'json_object' } }),
  });

  if (!upstream.ok) {
    await upstream.text().catch(() => '');
    return json({ error: '分析服务暂时不可用。' }, 502, origin, env);
  }

  const data = await upstream.json().catch(() => null);
  const text = data?.choices?.[0]?.message?.content ?? '';
  return json(
    { text, finishReason: data?.choices?.[0]?.finish_reason ?? null },
    200,
    origin,
    env,
  );
}

export async function handleRequest(request, env) {
  const origin = request.headers.get('origin') || '';

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders(origin, env) });
  }

  const url = new URL(request.url);

  if (url.pathname === '/health') {
    return json({ ok: true, configured: Boolean(env.DEEPSEEK_API_KEY) }, 200, origin, env);
  }

  if (request.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405, origin, env);
  }

  if (!env.DEEPSEEK_API_KEY) {
    return json({ error: '服务端未配置模型密钥。' }, 500, origin, env);
  }

  if (!url.pathname.startsWith('/v1/')) {
    return json({ error: 'Not found' }, 404, origin, env);
  }

  const limited = checkRateLimit(request, env);
  if (!limited.ok) {
    return new Response(
      JSON.stringify({ error: '请求太频繁了，休息一下再来。' }),
      {
        status: 429,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Retry-After': String(limited.retryAfter ?? 60),
          ...corsHeaders(origin, env),
        },
      },
    );
  }

  try {
    if (url.pathname === '/v1/chat') return await handleChat(request, env, origin);
    if (url.pathname === '/v1/analyze') return await handleAnalyze(request, env, origin);
    return json({ error: 'Not found' }, 404, origin, env);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'UNKNOWN';
    if (message === 'BODY_TOO_LARGE') {
      return json({ error: '内容太长了。' }, 413, origin, env);
    }
    if (message === 'BAD_JSON' || message === 'BAD_MESSAGES') {
      return json({ error: '请求格式不对。' }, 400, origin, env);
    }
    return json({ error: '服务内部错误。' }, 500, origin, env);
  }
}
