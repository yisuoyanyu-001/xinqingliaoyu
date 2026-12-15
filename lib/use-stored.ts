'use client';

import { useSyncExternalStore } from 'react';
import { subscribeStorage } from '@/lib/storage-events';

/**
 * 读取 localStorage 中的 JSON，并在其它标签页或本页写入时自动更新。
 * 服务端渲染时返回 fallback，避免水合不一致。
 */

const cache = new Map<string, { raw: string | null; value: unknown }>();

function readCached<T>(key: string, fallback: T): T {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(key);
  } catch {
    raw = null;
  }

  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.value as T;

  let value: unknown = fallback;
  if (raw) {
    try {
      value = JSON.parse(raw);
    } catch {
      value = fallback;
    }
  }
  cache.set(key, { raw, value });
  return value as T;
}

export function useStoredJSON<T>(key: string, fallback: T): T {
  return useSyncExternalStore(
    subscribeStorage,
    () => readCached(key, fallback),
    () => fallback,
  );
}

/** 是否已经完成水合（用于避免服务端/客户端首屏差异） */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribeStorage,
    () => true,
    () => false,
  );
}
