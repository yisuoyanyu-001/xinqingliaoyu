// ============================================================
// 知心 (ZhiXin) — AI 客户端
// 只与自己的代理通信（NEXT_PUBLIC_AI_PROXY_URL），
// 浏览器里不存在任何模型服务商的密钥。
// ============================================================

const RAW_BASE = (process.env.NEXT_PUBLIC_AI_PROXY_URL ?? '').trim();
export const AI_PROXY_URL = RAW_BASE.replace(/\/+$/, '');

export function isAIConfigured(): boolean {
  return AI_PROXY_URL.length > 0;
}

export class AIError extends Error {
  status: number;
  constructor(message: string, status = 0) {
    super(message);
    this.name = 'AIError';
    this.status = status;
  }
}

async function toError(res: Response): Promise<AIError> {
  let detail = '';
  try {
    const body = (await res.json()) as { error?: string };
    detail = body?.error ?? '';
  } catch {
    /* ignore */
  }
  const map: Record<number, string> = {
    400: '请求格式有问题，换个说法再试试。',
    413: '这段话太长了，先说说最想说的部分吧。',
    429: '说得有点快，我喘口气，稍等十几秒再发。',
    502: '连接服务时出了点问题，稍后再试一次。',
    504: '服务响应超时了，稍后再试一次。',
  };
  return new AIError(map[res.status] ?? (detail || '服务暂时不可用，请稍后再试。'), res.status);
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface StreamHandlers {
  signal?: AbortSignal;
  onChunk: (chunk: string) => void;
  onDone: (fullText: string) => void;
  onError: (error: Error) => void;
}

export async function streamChat(messages: ChatMessage[], handlers: StreamHandlers): Promise<void> {
  const { signal, onChunk, onDone, onError } = handlers;

  if (!isAIConfigured()) {
    onError(new AIError('AI 代理未配置', 0));
    return;
  }

  let full = '';
  try {
    const res = await fetch(`${AI_PROXY_URL}/v1/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages }),
      signal,
    });

    if (!res.ok) throw await toError(res);

    const reader = res.body?.getReader();
    if (!reader) throw new AIError('没有收到响应内容');

    const decoder = new TextDecoder();
    let buffer = '';

    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const payload = trimmed.slice(5).trim();
        if (!payload) continue;
        if (payload === '[DONE]') {
          onDone(full);
          return;
        }
        try {
          const parsed = JSON.parse(payload) as {
            choices?: { delta?: { content?: string } }[];
          };
          const piece = parsed.choices?.[0]?.delta?.content;
          if (typeof piece === 'string' && piece.length > 0) {
            full += piece;
            onChunk(piece);
          }
        } catch {
          // 忽略不完整或非 JSON 的行
        }
      }
    }

    onDone(full);
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') {
      onDone(full);
      return;
    }
    onError(err instanceof Error ? err : new AIError(String(err)));
  }
}

function parseJSONObject<T>(text: string): T | null {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1)) as T;
  } catch {
    return null;
  }
}

/**
 * 非流式结构化请求：用于情绪分析、记忆提取、月度回顾。
 * 失败时返回 null（这些是增强功能，不能影响一次正常对话）。
 */
export async function requestJSON<T>(system: string, input: string): Promise<T | null> {
  if (!isAIConfigured()) return null;
  try {
    const res = await fetch(`${AI_PROXY_URL}/v1/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ system, input }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { text?: string };
    if (!data?.text) return null;
    return parseJSONObject<T>(data.text);
  } catch {
    return null;
  }
}

/** 纯文本生成（月度回顾） */
export async function requestText(system: string, input: string): Promise<string | null> {
  if (!isAIConfigured()) return null;
  try {
    const res = await fetch(`${AI_PROXY_URL}/v1/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ system, input, format: 'text' }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { text?: string };
    return data?.text?.trim() || null;
  } catch {
    return null;
  }
}
