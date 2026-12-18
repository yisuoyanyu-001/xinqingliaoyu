import { PERSONA_META } from '@/lib/ai/prompts';
import { PersonaIcon } from '@/components/chat/PersonaIcon';
import type { WisemanType } from '@/lib/types';

const CARDS: {
  type: WisemanType;
  quote: string;
  suitable: string;
  quoteSource: string;
}[] = [
  {
    type: 'sushi',
    quote: '人生如逆旅，我亦是行人。',
    quoteSource: '苏轼《临江仙》',
    suitable: '适合：遭遇挫折、觉得委屈、需要一双更大的眼睛看世界时。',
  },
  {
    type: 'wangyangming',
    quote: '知而不行，只是未知。',
    quoteSource: '王阳明《传习录》',
    suitable: '适合：知道该怎么做却做不到、在多个选择里迟迟下不了决心时。',
  },
  {
    type: 'socrates',
    quote: '我唯一知道的，就是我一无所知。',
    quoteSource: '柏拉图《申辩篇》',
    suitable: '适合：想不通一个道理、对某个信念产生怀疑、需要一个清楚的追问时。',
  },
];

export function WisemanShowcase() {
  return (
    <section className="py-20 sm:py-24 px-4 bg-[var(--muted)]">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-semibold text-[var(--foreground)]">当你需要另一种声音</h2>
          <p className="mt-3 text-[var(--muted-foreground)]">
            切换一位智者，不是换一套皮肤，而是换一种看问题的方式
          </p>
        </div>

        <div className="-mx-4 px-4 flex gap-4 overflow-x-auto pb-3 snap-x snap-mandatory md:mx-0 md:px-0 md:pb-0 md:grid md:grid-cols-3 md:overflow-visible">
          {CARDS.map(({ type, quote, quoteSource, suitable }) => {
            const meta = PERSONA_META[type];
            return (
              <article
                key={type}
                className="snap-start flex-shrink-0 w-[80vw] max-w-xs md:w-auto md:max-w-none rounded-2xl bg-[var(--card)] border border-[var(--border)] p-6 flex flex-col"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-[var(--accent)] flex items-center justify-center text-[var(--warm-ink)]">
                    <PersonaIcon type={type} className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-[var(--foreground)]">{meta.name}</h3>
                    <p className="text-xs text-[var(--muted-foreground)]">{meta.subtitle}</p>
                  </div>
                </div>

                <blockquote className="text-sm text-[var(--foreground)] leading-relaxed border-l-2 border-[var(--border)] pl-3">
                  「{quote}」
                  <footer className="text-xs text-[var(--muted-foreground)] mt-1 not-italic">
                    —— {quoteSource}
                  </footer>
                </blockquote>

                <p className="text-sm text-[var(--muted-foreground)] mt-4 leading-relaxed flex-1">
                  {meta.description}
                </p>

                <p className="text-xs text-[var(--warm-ink)] mt-4 leading-relaxed">{suitable}</p>
              </article>
            );
          })}
        </div>

        <p className="mt-6 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-[var(--muted-foreground)]">
          <span>还有：</span>
          {(
            ['kongzi', 'laozi', 'zhuangzi', 'taoyuanming', 'luxun'] as WisemanType[]
          ).map((type) => (
            <span key={type} className="inline-flex items-center gap-1">
              <PersonaIcon type={type} className="w-3.5 h-3.5 text-[var(--warm-ink)]" />
              {PERSONA_META[type].shortName}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}
