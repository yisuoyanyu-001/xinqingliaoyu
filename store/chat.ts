'use client';

// ============================================================
// 知心 (ZhiXin) — 对话状态（Zustand）
// 所有持久化都走 lib/storage，组件不再各写一份。
// ============================================================

import { create } from 'zustand';
import {
  getActiveConversationId,
  getConversation,
  loadMessages,
  saveMessages,
  setActiveConversationId,
  deleteConversationData,
  upsertConversation,
} from '@/lib/storage';
import type { Message, WisemanType } from '@/lib/types';

interface ChatState {
  conversationId: string | null;
  messages: Message[];
  wisemanType: WisemanType;
  isStreaming: boolean;
  streamBuffer: string;
  stopped: boolean;
  crisis: boolean;
  hydrated: boolean;

  setConversationId: (id: string | null) => void;
  setMessages: (messages: Message[]) => void;
  addMessage: (message: Message) => void;
  updateMessage: (id: string, patch: Partial<Message>) => void;
  setWisemanType: (type: WisemanType) => void;
  setCrisis: (value: boolean) => void;

  startStreaming: () => void;
  appendStreamChunk: (chunk: string) => void;
  finalizeStream: (id: string, failed: boolean) => void;
  markStopped: () => void;

  resetChat: () => void;
  loadConversation: (id: string) => void;
  restoreLastSession: () => void;
  deleteConversation: (id: string) => void;
}

let activeAbort: AbortController | null = null;

export function setActiveAbort(controller: AbortController | null): void {
  activeAbort = controller;
}

export function abortActiveStream(): void {
  activeAbort?.abort();
  activeAbort = null;
}

function titleFor(messages: Message[]): string {
  const firstUser = messages.find((m) => m.role === 'user');
  const text = firstUser?.content.replace(/\s+/g, ' ').trim() ?? '';
  return text.length > 30 ? `${text.slice(0, 30)}…` : text || '新对话';
}

function persist(state: {
  conversationId: string | null;
  messages: Message[];
  wisemanType: WisemanType;
}): void {
  if (!state.conversationId || state.messages.length === 0) return;
  saveMessages(state.conversationId, state.messages);
  upsertConversation({
    id: state.conversationId,
    wisemanType: state.wisemanType,
    title: titleFor(state.messages),
    updatedAt: new Date().toISOString(),
    messageCount: state.messages.length,
  });
  setActiveConversationId(state.conversationId);
}

export const useChatStore = create<ChatState>((set, get) => ({
  conversationId: null,
  messages: [],
  wisemanType: 'default',
  isStreaming: false,
  streamBuffer: '',
  stopped: false,
  crisis: false,
  hydrated: false,

  setConversationId: (id) => set({ conversationId: id }),

  setMessages: (messages) => set({ messages }),

  addMessage: (message) => set((state) => ({ messages: [...state.messages, message] })),

  updateMessage: (id, patch) =>
    set((state) => {
      const messages = state.messages.map((m) => (m.id === id ? { ...m, ...patch } : m));
      persist({ ...state, messages });
      return { messages };
    }),

  setWisemanType: (type) => {
    const state = get();
    set({ wisemanType: type });
    // 切换人格不再清空对话：上下文和情绪记录都应当延续
    persist({ conversationId: state.conversationId, messages: state.messages, wisemanType: type });
  },

  setCrisis: (value) => set({ crisis: value }),

  startStreaming: () => set({ isStreaming: true, streamBuffer: '', stopped: false }),

  appendStreamChunk: (chunk) =>
    set((state) => ({ streamBuffer: state.streamBuffer + chunk })),

  finalizeStream: (id, failed) =>
    set((state) => {
      const text = state.streamBuffer;
      const shouldAdd = !(state.stopped && text.trim().length === 0);
      const assistant: Message | null = shouldAdd
        ? {
            id,
            conversationId: state.conversationId ?? '',
            role: 'assistant',
            content: text,
            createdAt: new Date().toISOString(),
            failed: failed || undefined,
          }
        : null;

      const messages = assistant ? [...state.messages, assistant] : state.messages;
      const next = {
        ...state,
        isStreaming: false,
        streamBuffer: '',
        stopped: false,
        messages,
      };
      persist({
        conversationId: next.conversationId,
        messages: next.messages,
        wisemanType: next.wisemanType,
      });
      return { isStreaming: false, streamBuffer: '', stopped: false, messages };
    }),

  markStopped: () => set({ stopped: true }),

  resetChat: () => {
    const state = get();
    persist({ conversationId: state.conversationId, messages: state.messages, wisemanType: state.wisemanType });
    setActiveConversationId(null);
    set({
      conversationId: null,
      messages: [],
      streamBuffer: '',
      isStreaming: false,
      stopped: false,
      crisis: false,
    });
  },

  loadConversation: (id) => {
    const state = get();
    if (state.conversationId && state.conversationId !== id) {
      persist({ conversationId: state.conversationId, messages: state.messages, wisemanType: state.wisemanType });
    }
    const messages = loadMessages(id);
    const meta = getConversation(id);
    setActiveConversationId(id);
    set({
      conversationId: id,
      messages,
      wisemanType: (meta?.wisemanType as WisemanType) ?? 'default',
      streamBuffer: '',
      isStreaming: false,
      stopped: false,
      crisis: false,
      hydrated: true,
    });
  },

  restoreLastSession: () => {
    if (get().hydrated) return;
    const activeId = getActiveConversationId();
    if (!activeId) {
      set({ hydrated: true });
      return;
    }
    const messages = loadMessages(activeId);
    if (messages.length === 0) {
      set({ hydrated: true });
      return;
    }
    const meta = getConversation(activeId);
    set({
      conversationId: activeId,
      messages,
      wisemanType: (meta?.wisemanType as WisemanType) ?? 'default',
      hydrated: true,
    });
  },

  deleteConversation: (id) => {
    deleteConversationData(id);
    if (get().conversationId === id) {
      set({
        conversationId: null,
        messages: [],
        streamBuffer: '',
        isStreaming: false,
        stopped: false,
        crisis: false,
      });
    }
  },
}));
