'use client';

import { useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { BarChart3, MessageCircle, PlusCircle, Sun, Trash2, X } from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import { useChatStore } from '@/store/chat';
import { clearAllData, STORAGE_KEYS } from '@/lib/storage';
import { useStoredJSON } from '@/lib/use-stored';
import { useMediaQuery } from '@/lib/use-media-query';
import type { ConversationMeta } from '@/lib/types';

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const asideRef = useRef<HTMLElement>(null);

  const currentConvId = useChatStore((s) => s.conversationId);
  const loadConversation = useChatStore((s) => s.loadConversation);
  const deleteConversation = useChatStore((s) => s.deleteConversation);
  const resetChat = useChatStore((s) => s.resetChat);

  const stored = useStoredJSON<ConversationMeta[]>(STORAGE_KEYS.conversations, []);
  const convs = useMemo(
    () =>
      [...stored].sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      ),
    [stored],
  );

  // 移动端抽屉：焦点陷阱 + Esc 关闭
  useEffect(() => {
    if (!open || isDesktop) return;
    const aside = asideRef.current;
    if (!aside) return;

    const focusable = () =>
      Array.from(
        aside.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'),
      ).filter((el) => el.offsetParent !== null);

    focusable()[0]?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = focusable();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, isDesktop, onClose]);

  const hidden = !isDesktop && !open;

  const handleNewChat = () => {
    resetChat();
    router.push('/chat');
    onClose();
  };

  const handleSelect = (conv: ConversationMeta) => {
    loadConversation(conv.id);
    router.push(`/chat?id=${conv.id}`);
    onClose();
  };

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!window.confirm('删除这段对话？删除后无法恢复。')) return;
    deleteConversation(id);
  };

  const handleClearAll = () => {
    if (!window.confirm('这会删除全部对话、情绪记录和记忆，且无法恢复。确定吗？')) return;
    clearAllData();
    resetChat();
    onClose();
    router.push('/login');
  };

  const navItem = (href: string, label: string, Icon: typeof MessageCircle) => {
    const active = pathname.startsWith(href);
    return (
      <Link
        href={href}
        onClick={onClose}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'flex items-center gap-3 w-full px-4 min-h-11 rounded-xl text-sm transition-colors',
          active
            ? 'bg-[var(--accent)] font-medium text-[var(--foreground)]'
            : 'text-[var(--muted-foreground)] hover:bg-[var(--accent)]',
        )}
      >
        <Icon className="w-4 h-4" aria-hidden="true" />
        {label}
      </Link>
    );
  };

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 bg-black/20 z-40 md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside
        ref={asideRef}
        className={cn(
          'fixed md:sticky top-0 left-0 z-50 h-full w-64 bg-[var(--card)] border-r border-[var(--border)]',
          'transform transition-transform duration-200 md:translate-x-0 flex flex-col',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
        aria-label="侧边栏"
        aria-hidden={hidden ? true : undefined}
        inert={hidden}
      >
        <div className="flex items-center justify-between p-4 border-b border-[var(--border)]">
          <Link
            href="/chat"
            className="flex items-center gap-2 text-lg font-semibold text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--warm-ink)] rounded-lg"
          >
            <Sun className="w-5 h-5 text-[var(--warm-ink)]" aria-hidden="true" />
            知心
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭侧边栏"
            className="md:hidden p-2 rounded-lg hover:bg-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--warm-ink)]"
          >
            <X className="w-4 h-4 text-[var(--muted-foreground)]" aria-hidden="true" />
          </button>
        </div>

        <div className="p-3">
          <button
            type="button"
            onClick={handleNewChat}
            className="flex items-center justify-center gap-2 w-full px-4 min-h-11 rounded-xl bg-[var(--accent)] hover:bg-[var(--border)] text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--warm-ink)]"
          >
            <PlusCircle className="w-4 h-4" aria-hidden="true" />
            新对话
          </button>
        </div>

        <nav className="px-3 pb-2 space-y-1" aria-label="主导航">
          {navItem('/chat', '对话', MessageCircle)}
          {navItem('/dashboard', '成长轨迹', BarChart3)}
        </nav>

        <div className="flex-1 overflow-y-auto px-3">
          <p className="px-4 py-2 text-xs font-medium text-[var(--muted-foreground)] uppercase tracking-wider">
            最近对话
          </p>
          {convs.length === 0 ? (
            <p className="px-4 py-3 text-xs text-[var(--muted-foreground)]">还没有对话记录</p>
          ) : (
            <ul className="space-y-1">
              {convs.map((conv) => (
                <li key={conv.id}>
                  <div
                    className={cn(
                      'group flex items-center gap-1 rounded-xl px-2 text-sm transition-colors',
                      currentConvId === conv.id
                        ? 'bg-[var(--accent)] text-[var(--foreground)] font-medium'
                        : 'text-[var(--muted-foreground)] hover:bg-[var(--accent)]',
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelect(conv)}
                      className="flex-1 min-w-0 text-left truncate px-2 min-h-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--warm-ink)] rounded"
                      title={conv.title}
                    >
                      {conv.title}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleDelete(e, conv.id)}
                      aria-label={`删除对话：${conv.title}`}
                      className="p-2 rounded-lg hover:bg-[var(--border)] flex-shrink-0 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--warm-ink)] opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="p-3 border-t border-[var(--border)]">
          <button
            type="button"
            onClick={handleClearAll}
            className="flex items-center justify-center gap-2 w-full px-3 min-h-10 rounded-xl text-xs text-[var(--muted-foreground)] border border-[var(--border)] hover:text-[var(--foreground)] hover:bg-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--warm-ink)]"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            清空我的全部数据
          </button>
        </div>
      </aside>
    </>
  );
}
