'use client';

import { cn } from '@/lib/utils/cn';
import { PERSONA_META } from '@/lib/ai/prompts';
import type { WisemanType } from '@/lib/types';
import { PersonaIcon } from '@/components/chat/PersonaIcon';

const ORDER: WisemanType[] = ['default', 'sushi', 'wangyangming', 'socrates'];

export function WisemanSelector({
  selected,
  onSelect,
  disabled,
}: {
  selected: WisemanType;
  onSelect: (type: WisemanType) => void;
  disabled?: boolean;
}) {
  return (
    <div
      className="grid grid-cols-2 gap-2 sm:flex sm:gap-2"
      role="radiogroup"
      aria-label="选择对话人格"
    >
      {ORDER.map((type) => {
        const meta = PERSONA_META[type];
        const active = selected === type;
        return (
          <button
            key={type}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => onSelect(type)}
            title={meta.description}
            className={cn(
              'flex-shrink-0 inline-flex items-center justify-center gap-1.5 px-3.5 min-h-11 rounded-full border text-sm transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--warm-ink)] focus-visible:ring-offset-2',
              active
                ? 'bg-[var(--primary)] border-[var(--primary)] text-white'
                : 'bg-[var(--card)] border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--accent)]',
              disabled && 'opacity-60 cursor-not-allowed',
            )}
          >
            <PersonaIcon type={type} className="w-3.5 h-3.5" />
            {meta.shortName}
          </button>
        );
      })}
    </div>
  );
}
