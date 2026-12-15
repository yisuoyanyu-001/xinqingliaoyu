'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LogOut, Menu, Sun } from 'lucide-react';
import { clearUser, STORAGE_KEYS } from '@/lib/storage';
import type { StoredUser } from '@/lib/storage';
import { useStoredJSON } from '@/lib/use-stored';

export function Navbar({ onToggleSidebar }: { onToggleSidebar: () => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const user = useStoredJSON<StoredUser | null>(STORAGE_KEYS.user, null);

  const title = pathname.startsWith('/dashboard') ? null : '对话';

  const handleLogout = () => {
    clearUser();
    router.push('/');
  };

  return (
    <header className="sticky top-0 z-40 bg-[var(--background)]/85 backdrop-blur-md border-b border-[var(--border)]">
      <div className="flex items-center justify-between px-4 h-14">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label="打开侧边栏"
            className="md:hidden p-2 -ml-2 rounded-xl hover:bg-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--warm-ink)]"
          >
            <Menu className="w-5 h-5 text-[var(--muted-foreground)]" aria-hidden="true" />
          </button>
          {title && (
            <span className="text-base font-semibold text-[var(--foreground)] flex items-center gap-2">
              <Sun className="w-4.5 h-4.5 text-[var(--warm-ink)]" aria-hidden="true" />
              {title}
            </span>
          )}
          {!title && <span className="sr-only">成长轨迹</span>}
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/privacy"
            className="text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] underline underline-offset-2"
          >
            隐私与求助
          </Link>
          <span className="text-xs text-[var(--muted-foreground)] hidden sm:inline max-w-32 truncate">
            {user?.username ?? ''}
          </span>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] px-2 py-1 rounded-lg hover:bg-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--warm-ink)]"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">退出</span>
          </button>
        </div>
      </div>
    </header>
  );
}
