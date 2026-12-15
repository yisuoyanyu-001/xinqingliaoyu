'use client';

// ============================================================
// 知心 (ZhiXin) — localStorage 变更订阅
// 让组件用 useSyncExternalStore 订阅数据，而不是在 effect 里 setState。
// ============================================================

type Listener = () => void;

const listeners = new Set<Listener>();

export function subscribeStorage(listener: Listener): () => void {
  listeners.add(listener);
  if (typeof window === 'undefined') return () => listeners.delete(listener);

  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key.startsWith('zhixin_')) listener();
  };
  window.addEventListener('storage', onStorage);

  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

export function notifyStorage(): void {
  listeners.forEach((listener) => listener());
}
