import type { Metadata } from 'next';
import Link from 'next/link';
import { Sun } from 'lucide-react';
import { LoginForm } from '@/components/auth/LoginForm';

export const metadata: Metadata = {
  title: '开始使用 — 知心',
  description: '输入一个昵称，开始你的情绪探索。',
};

export default function LoginPage() {
  return (
    <div className="min-h-dvh flex flex-col">
      <header className="p-5">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-base font-semibold text-[var(--foreground)]"
        >
          <Sun className="w-5 h-5 text-[var(--warm-ink)]" aria-hidden="true" />
          知心
        </Link>
      </header>

      <main className="flex-1 grid place-items-center px-4 py-10">
        <LoginForm />
      </main>

      <footer className="p-5 text-center text-xs text-[var(--muted-foreground)]">
        <Link href="/privacy" className="underline underline-offset-2 hover:text-[var(--foreground)]">
          隐私与求助
        </Link>
        <span className="mx-2">·</span>
        知心不是心理医生，不能替代专业帮助
      </footer>
    </div>
  );
}
