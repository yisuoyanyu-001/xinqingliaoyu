import Link from 'next/link';
import { Sun } from 'lucide-react';

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--background)]/85 backdrop-blur-md">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link
          href="/"
          className="flex items-center gap-2 text-base font-semibold text-[var(--foreground)] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--warm-ink)]"
        >
          <Sun className="w-5 h-5 text-[var(--warm-ink)]" aria-hidden="true" />
          知心
        </Link>
        <Link
          href="/login"
          className="inline-flex items-center justify-center min-h-11 px-4 rounded-xl bg-[var(--primary)] text-white text-sm font-medium hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--warm-ink)] focus-visible:ring-offset-2"
        >
          开始使用
        </Link>
      </div>
    </header>
  );
}
