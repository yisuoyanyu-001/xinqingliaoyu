// ============================================================
// 知心 (ZhiXin) — localStorage 访问层
// 所有读写集中在这里，避免各个组件各写一份解析逻辑。
// 设计原则：读写永远 try/catch，配额不足时从最旧的对话开始丢弃。
// ============================================================

import type {
  ConversationMeta,
  DailyMood,
  MemoryEntry,
  Message,
  MonthlyReview,
  WisemanType,
} from '@/lib/types';
import { notifyStorage } from '@/lib/storage-events';

const KEYS = {
  user: 'zhixin_user',
  conversations: 'zhixin_conversations',
  activeConv: 'zhixin_active_conv',
  moods: 'zhixin_moods',
  memories: 'zhixin_memories',
  review: 'zhixin_review',
  messagesPrefix: 'zhixin_msgs_',
} as const;

const MAX_CONVERSATIONS = 100;
const MAX_MEMORIES = 120;

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function read<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): boolean {
  if (!isBrowser()) return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    notifyStorage();
    return true;
  } catch {
    return false;
  }
}

function remove(key: string): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(key);
    notifyStorage();
  } catch {
    /* ignore */
  }
}

// ------------------------------------------------------------
// 用户
// ------------------------------------------------------------

export interface StoredUser {
  id: string;
  username: string;
}

export function getUser(): StoredUser | null {
  const u = read<StoredUser | null>(KEYS.user, null);
  return u && typeof u.id === 'string' ? u : null;
}

export function setUser(name: string): StoredUser {
  const user: StoredUser = {
    id: crypto.randomUUID(),
    username: name.trim().slice(0, 20),
  };
  write(KEYS.user, user);
  return user;
}

export function clearUser(): void {
  remove(KEYS.user);
}

// ------------------------------------------------------------
// 对话元数据
// ------------------------------------------------------------

export function listConversations(): ConversationMeta[] {
  const list = read<ConversationMeta[]>(KEYS.conversations, []);
  return [...list].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );
}

export function getConversation(id: string): ConversationMeta | null {
  return listConversations().find((c) => c.id === id) ?? null;
}

export function upsertConversation(meta: ConversationMeta): void {
  const list = listConversations();
  const index = list.findIndex((c) => c.id === meta.id);
  if (index >= 0) list[index] = meta;
  else list.unshift(meta);

  const kept = list.slice(0, MAX_CONVERSATIONS);
  // 超出上限时，把被淘汰对话的消息一起清掉，避免存储无限膨胀
  for (const dropped of list.slice(MAX_CONVERSATIONS)) {
    remove(KEYS.messagesPrefix + dropped.id);
  }
  write(KEYS.conversations, kept);
}

export function deleteConversationData(id: string): void {
  const list = listConversations().filter((c) => c.id !== id);
  write(KEYS.conversations, list);
  remove(KEYS.messagesPrefix + id);
  if (getActiveConversationId() === id) remove(KEYS.activeConv);
}

// ------------------------------------------------------------
// 消息
// ------------------------------------------------------------

export function loadMessages(convId: string): Message[] {
  const msgs = read<Message[]>(KEYS.messagesPrefix + convId, []);
  return Array.isArray(msgs) ? msgs : [];
}

export function saveMessages(convId: string, messages: Message[]): boolean {
  if (write(KEYS.messagesPrefix + convId, messages)) return true;

  // 配额已满：丢掉最旧的一条对话再试，最多尝试 3 次
  const others = listConversations().filter((c) => c.id !== convId);
  for (const old of others.slice().reverse().slice(0, 3)) {
    remove(KEYS.messagesPrefix + old.id);
    write(KEYS.conversations, listConversations().filter((c) => c.id !== old.id));
    if (write(KEYS.messagesPrefix + convId, messages)) return true;
  }
  return false;
}

export function getActiveConversationId(): string | null {
  if (!isBrowser()) return null;
  try {
    return window.localStorage.getItem(KEYS.activeConv);
  } catch {
    return null;
  }
}

export function setActiveConversationId(id: string | null): void {
  if (!isBrowser()) return;
  try {
    if (id) window.localStorage.setItem(KEYS.activeConv, id);
    else window.localStorage.removeItem(KEYS.activeConv);
  } catch {
    /* ignore */
  }
}

// ------------------------------------------------------------
// 情绪记录（按天聚合，一天一条）
// ------------------------------------------------------------

export function listMoods(): DailyMood[] {
  const moods = read<DailyMood[]>(KEYS.moods, []);
  return [...moods].sort((a, b) => a.date.localeCompare(b.date));
}

export function todayKey(): string {
  const d = new Date();
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** 同一天多次对话：分数取平均，标签去重 */
export function recordMood(score: number, tags: string[], note?: string): void {
  const clamped = Math.min(10, Math.max(1, Math.round(score)));
  const date = todayKey();
  const moods = listMoods();
  const existing = moods.find((m) => m.date === date);

  if (existing) {
    const samples = existing.samples + 1;
    existing.moodScore =
      Math.round(((existing.moodScore * existing.samples + clamped) / samples) * 10) / 10;
    existing.samples = samples;
    existing.emotionTags = [...new Set([...existing.emotionTags, ...tags])].slice(0, 6);
    if (note) existing.note = note;
  } else {
    moods.push({ date, moodScore: clamped, samples: 1, emotionTags: tags.slice(0, 6), note });
  }

  write(KEYS.moods, moods.slice(-730));
}

// ------------------------------------------------------------
// 长期记忆
// ------------------------------------------------------------

export function listMemories(): MemoryEntry[] {
  const list = read<MemoryEntry[]>(KEYS.memories, []);
  return list.sort((a, b) => {
    if (b.significance !== a.significance) return b.significance - a.significance;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export function addMemory(entry: Omit<MemoryEntry, 'id' | 'createdAt'>): void {
  if (!isBrowser() || !entry.summary?.trim()) return;
  const list = listMemories();
  // 摘要高度重复时不重复存
  if (list.some((m) => m.summary === entry.summary)) return;
  list.unshift({
    ...entry,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  });
  write(KEYS.memories, list.slice(0, MAX_MEMORIES));
}

// ------------------------------------------------------------
// 月度回顾（按月缓存）
// ------------------------------------------------------------

export function getMonthlyReview(month: string): MonthlyReview | null {
  const all = read<Record<string, MonthlyReview>>(KEYS.review, {});
  return all[month] ?? null;
}

export function setMonthlyReview(review: MonthlyReview): void {
  const all = read<Record<string, MonthlyReview>>(KEYS.review, {});
  all[review.month] = review;
  write(KEYS.review, all);
}

// ------------------------------------------------------------
// 全量清理
// ------------------------------------------------------------

export function clearAllData(): void {
  if (!isBrowser()) return;
  try {
    const keys: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith('zhixin_')) keys.push(key);
    }
    keys.forEach((k) => window.localStorage.removeItem(k));
  } catch {
    /* ignore */
  }
}

export const STORAGE_KEYS = KEYS;
export type { WisemanType };
