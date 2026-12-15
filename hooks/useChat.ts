'use client';

// ============================================================
// 知心 (ZhiXin) — 对话流程
// 发送 → 流式回复 →（并行）情绪分析 + 记忆提取
// ============================================================

import { useCallback } from 'react';
import { abortActiveStream, setActiveAbort, useChatStore } from '@/store/chat';
import { streamChat, type ChatMessage } from '@/lib/ai/client';
import { buildSystemPrompt } from '@/lib/ai/prompts';
import { analyzeEmotion } from '@/lib/emotion';
import { extractMemory, memoriesForPrompt } from '@/lib/memory';
import { detectCrisis } from '@/lib/crisis';
import type { Message } from '@/lib/types';

/** 传给模型的历史轮数（user + assistant 合计） */
const HISTORY_LIMIT = 12;

async function afterTurn(userMessage: Message): Promise<void> {
  try {
    const analysis = await analyzeEmotion(userMessage.content, userMessage.moodHint);
    if (analysis) {
      useChatStore.getState().updateMessage(userMessage.id, {
        emotionTags: [analysis.primaryEmotion, ...analysis.secondaryEmotions].slice(0, 3),
      });
    }
    await extractMemory(useChatStore.getState().messages);
  } catch {
    // 增强功能失败不影响对话
  }
}

async function streamReply(userMessage: Message, analyzeAfter = true): Promise<void> {
  const store = useChatStore.getState();
  if (!store.conversationId) return;

  const crisis = detectCrisis(userMessage.content);
  store.setCrisis(crisis);
  store.startStreaming();

  const controller = new AbortController();
  setActiveAbort(controller);

  const history: ChatMessage[] = store.messages
    .filter((m) => m.role !== 'system' && !m.failed && m.content.trim().length > 0)
    .slice(-HISTORY_LIMIT)
    .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));

  const system = buildSystemPrompt(store.wisemanType, {
    memories: crisis ? [] : memoriesForPrompt(),
    crisis,
  });

  await streamChat([{ role: 'system', content: system }, ...history], {
    signal: controller.signal,
    onChunk: (chunk) => useChatStore.getState().appendStreamChunk(chunk),
    onDone: () => {
      setActiveAbort(null);
      const state = useChatStore.getState();
      const failed = state.streamBuffer.trim().length === 0 && !state.stopped;
      state.finalizeStream(crypto.randomUUID(), failed);
      if (!crisis && analyzeAfter) void afterTurn(userMessage);
    },
    onError: () => {
      setActiveAbort(null);
      const state = useChatStore.getState();
      state.finalizeStream(crypto.randomUUID(), !state.stopped);
    },
  });
}

export function useChat() {
  const sendMessage = useCallback(
    async (raw: string, options: { moodHint?: string } = {}) => {
      const text = raw.trim();
      if (!text) return;

      const state = useChatStore.getState();
      if (state.isStreaming) return;

      const conversationId = state.conversationId ?? crypto.randomUUID();
      if (!state.conversationId) state.setConversationId(conversationId);

      const message: Message = {
        id: crypto.randomUUID(),
        conversationId,
        role: 'user',
        content: text.slice(0, 4000),
        createdAt: new Date().toISOString(),
        moodHint: options.moodHint,
      };

      state.addMessage(message);
      await streamReply(message);
    },
    [],
  );

  const stop = useCallback(() => {
    useChatStore.getState().markStopped();
    abortActiveStream();
  }, []);

  const retry = useCallback(async () => {
    const state = useChatStore.getState();
    if (state.isStreaming) return;

    const messages = [...state.messages];
    while (messages.length > 0 && messages[messages.length - 1].failed) messages.pop();
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    if (!lastUser) return;

    state.setMessages(messages);
    await streamReply(lastUser);
  }, []);

  /** 重新生成最后一条回复：不新增用户消息、不重复记一次情绪 */
  const regenerate = useCallback(async () => {
    const state = useChatStore.getState();
    if (state.isStreaming) return;

    const messages = [...state.messages];
    const last = messages[messages.length - 1];
    if (!last || last.role !== 'assistant') return;

    messages.pop();
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    if (!lastUser) return;

    state.setMessages(messages);
    await streamReply(lastUser, false);
  }, []);

  return { sendMessage, stop, retry, regenerate };
}
