'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Sidebar } from '@/components/layout/Sidebar';
import { STORAGE_KEYS } from '@/lib/storage';
import type { StoredUser } from '@/lib/storage';
import { useHydrated, useStoredJSON } from '@/lib/use-stored';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const router = useRouter();
  const hydrated = useHydrated();
  const user = useStoredJSON<StoredUser | null>(STORAGE_KEYS.user, null);

  const closeSidebar = useCallback(() => setSidebarOpen(false), []);
  const toggleSidebar = useCallback(() => setSidebarOpen((v) => !v), []);

  useEffect(() => {
    if (hydrated && !user) router.replace('/login');
  }, [hydrated, user, router]);

  if (!hydrated || !user) {
    return (
      <div className="h-dvh grid place-items-center">
        <Loader2 className="w-6 h-6 text-[var(--warm-ink)] animate-spin" aria-label="加载中" />
      </div>
    );
  }

  return (
    <div className="flex h-dvh overflow-hidden">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:z-[60] focus:left-4 focus:top-3 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[var(--card)] focus:text-sm focus:shadow"
      >
        跳到主要内容
      </a>
      <Sidebar open={sidebarOpen} onClose={closeSidebar} />
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar onToggleSidebar={toggleSidebar} />
        <main id="main" className="flex-1 overflow-hidden">
          {children}
        </main>
      </div>
    </div>
  );
}
