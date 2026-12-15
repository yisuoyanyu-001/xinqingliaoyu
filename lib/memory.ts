// ============================================================
// 知心 (ZhiXin) — 长期记忆
// 对话结束后异步提取，下一次对话拼进 system prompt。
// ============================================================

import { requestJSON } from '@/lib/ai/client';
import { MEMORY_EXTRACTION_PROMPT } from '@/lib/ai/prompts';
import { addMemory, listMemories } from '@/lib/storage';
import type { MemoryEntry, MemoryExtraction, Message } from '@/lib/types';

export async function extractMemory(messages: Message[]): Promise<void> {
  const recent = messages.filter((m) => m.role !== 'system').slice(-6);
  if (recent.length < 2) return;

  const transcript = recent
    .map((m) => `${m.role === 'user' ? '用户' : '知心'}：${m.content}`)
    .join('\n')
    .slice(-4000);
  if (transcript.length < 30) return;

  const raw = await requestJSON<Partial<MemoryExtraction>>(MEMORY_EXTRACTION_PROMPT, transcript);
  if (!raw || typeof raw.summary !== 'string' || !raw.summary.trim()) return;

  const significance = Math.min(5, Math.max(1, Math.round(Number(raw.significance) || 1)));
  // 只保留值得记的，避免把寒暄塞满记忆
  if (significance < 3) return;

  addMemory({
    summary: raw.summary.trim().slice(0, 120),
    keywords: Array.isArray(raw.keywords)
      ? raw.keywords.filter((k): k is string => typeof k === 'string').slice(0, 4)
      : [],
    emotion: typeof raw.emotion === 'string' ? raw.emotion.slice(0, 12) : '',
    significance,
  });
}

/** 取最相关的一批记忆（重要度优先，其次新近） */
export function memoriesForPrompt(limit = 5): MemoryEntry[] {
  return listMemories().slice(0, limit);
}
