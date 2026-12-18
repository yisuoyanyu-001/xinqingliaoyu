'use client';

import { useRouter } from 'next/navigation';
import { ArrowRight, BookMarked, HeartHandshake, Landmark } from 'lucide-react';
import { Button } from '@/components/ui/Button';

const FEATURES = [
  {
    icon: HeartHandshake,
    title: '情绪分析',
    description: '不只看表面情绪，也试着理解背后的需要。',
  },
  {
    icon: BookMarked,
    title: '记得你说过的话',
    description: '重要的事会被留下，下次见面还能接上。',
  },
  {
    icon: Landmark,
    title: '八位智者',
    description: '孔子、老子、庄子、苏轼、王阳明、苏格拉底……八种看问题的角度。',
  },
];

export function HeroSection() {
  const router = useRouter();

  return (
    <section className="relative min-h-[88vh] flex items-center justify-center px-4 py-16 overflow-hidden">
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-[var(--warm)]/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[var(--calm)]/10 rounded-full blur-3xl" />
      </div>

      <div className="relative max-w-3xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[var(--accent)] text-[var(--accent-foreground)] text-sm mb-8">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--warm-ink)]" aria-hidden="true" />
          一个记得你、也不假装什么都懂的陪伴者
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold text-[var(--foreground)] leading-[1.15] tracking-tight">
          你的每一份情绪
          <br />
          <span className="text-[var(--warm-ink)]">都值得被认真对待</span>
        </h1>

        <p className="mt-6 text-base sm:text-lg text-[var(--muted-foreground)] max-w-xl mx-auto leading-relaxed">
          知心会按天记下你的心情，把你说过的重要的事留在记忆里；
          需要另一个视角时，还能请来孔子、老子、庄子、苏轼、王阳明、苏格拉底……
        </p>

        <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Button size="lg" onClick={() => router.push('/login')} className="min-w-40">
            开始探索
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Button>
          <Button
            size="lg"
            variant="outline"
            onClick={() => document.getElementById('how')?.scrollIntoView({ behavior: 'smooth' })}
          >
            它是怎么工作的
          </Button>
        </div>

        <div className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="flex items-start gap-3 p-4 rounded-2xl bg-[var(--card)] border border-[var(--border)]"
            >
              <div className="p-2 rounded-xl bg-[var(--accent)]">
                <Icon className="w-5 h-5 text-[var(--warm-ink)]" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-medium text-sm text-[var(--foreground)]">{title}</h2>
                <p className="text-xs text-[var(--muted-foreground)] mt-1 leading-relaxed">
                  {description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
