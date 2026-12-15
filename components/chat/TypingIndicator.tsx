'use client';

import { PERSONA_META } from '@/lib/ai/prompts';
import type { WisemanType } from '@/lib/types';
import { PersonaIcon } from '@/components/chat/PersonaIcon';
import { RichText } from '@/components/chat/RichText';

export function TypingIndicator({
  wisemanType,
  text,
}: {
  wisemanType: WisemanType;
  text: string;
}) {
  const persona = PERSONA_META[wisemanType];

  return (
    <div className="flex gap-3" aria-hidden="true">
      <div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center mt-0.5 bg-[var(--accent)] text-[var(--primary)]">
        <PersonaIcon type={wisemanType} className="w-4 h-4" />
      </div>

      <div className="max-w-[80%]">
        <div className="text-xs text-[var(--muted-foreground)] mb-1 px-1">{persona.name}</div>
        <div className="rounded-2xl rounded-tl-md border border-[var(--border)] bg-[var(--card)] px-4 py-2.5 text-[15px] leading-[1.75] shadow-sm">
          {text ? (
            <div>
              <RichText text={text} />
              <span className="inline-block w-[2px] h-4 align-middle bg-[var(--primary)] animate-pulse ml-0.5" />
            </div>
          ) : (
            <div className="flex items-center gap-1 py-1">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="typing-dot w-1.5 h-1.5 rounded-full bg-[var(--muted-foreground)]"
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
