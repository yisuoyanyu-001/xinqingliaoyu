import Link from 'next/link';

export function Footer() {
  return (
    <footer className="border-t border-[var(--border)] px-4 py-10">
      <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--muted-foreground)]">
        <p>知心 · 一个慢一点的 AI 情绪陪伴工具</p>
        <nav className="flex items-center gap-4" aria-label="页脚">
          <Link href="/login" className="underline underline-offset-2 hover:text-[var(--foreground)]">
            开始使用
          </Link>
          <Link href="/privacy" className="underline underline-offset-2 hover:text-[var(--foreground)]">
            隐私与求助
          </Link>
          <Link href="/privacy#crisis" className="underline underline-offset-2 hover:text-[var(--foreground)]">
            心理援助热线
          </Link>
          <a
            href="https://github.com/yisuoyanyu-001/xinqingliaoyu"
            className="underline underline-offset-2 hover:text-[var(--foreground)]"
            rel="noreferrer noopener"
            target="_blank"
          >
            GitHub
          </a>
        </nav>
      </div>
      <p className="max-w-4xl mx-auto mt-4 text-center sm:text-left text-xs text-[var(--muted-foreground)] leading-relaxed">
        知心不是心理医生，不提供诊断或治疗，也不能替代专业帮助。如遇紧急情况，请拨打 12356 或 110 / 120。
      </p>
    </footer>
  );
}
