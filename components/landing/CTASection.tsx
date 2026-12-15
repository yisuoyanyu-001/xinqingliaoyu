'use client';

import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export function CTASection() {
  const router = useRouter();

  return (
    <section className="py-20 sm:py-24 px-4">
      <div className="max-w-2xl mx-auto text-center">
        <h2 className="text-3xl font-semibold text-[var(--foreground)]">准备好开始了吗？</h2>
        <p className="mt-4 text-base sm:text-lg text-[var(--muted-foreground)] leading-relaxed">
          不需要完美的心情，也不需要华丽的言语。
          <br />
          你只需要带着自己来。
        </p>
        <div className="mt-8">
          <Button size="lg" onClick={() => router.push('/login')} className="min-w-44">
            免费开始
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Button>
        </div>
        <p className="mt-4 text-xs text-[var(--muted-foreground)]">
          无需下载，浏览器中即可使用 · 不收集手机号
        </p>
      </div>
    </section>
  );
}
