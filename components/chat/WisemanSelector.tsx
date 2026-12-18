'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import { PERSONA_META, PERSONA_ORDER } from '@/lib/ai/prompts';
import type { WisemanType } from '@/lib/types';
import { PersonaIcon } from '@/components/chat/PersonaIcon';

export function WisemanSelector({
  selected,
  onSelect,
  disabled,
}: {
  selected: WisemanType;
  onSelect: (type: WisemanType) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const meta = PERSONA_META[selected];
  const panelOpen = open && !disabled;

  // 打开后把焦点放到当前选中的那一项
  useEffect(() => {
    if (!panelOpen) return;
    const index = PERSONA_ORDER.indexOf(selected);
    const timer = window.setTimeout(() => {
      itemRefs.current[index >= 0 ? index : 0]?.focus();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [panelOpen, selected]);

  // 点击外部或按 Esc 关闭
  useEffect(() => {
    if (!panelOpen) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [panelOpen]);

  const handleSelect = (type: WisemanType) => {
    onSelect(type);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleListKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const current = itemRefs.current.findIndex((el) => el === document.activeElement);
    if (current < 0) return;

    const columns = window.matchMedia('(min-width: 640px)').matches ? 4 : 2;
    let next = current;
    if (event.key === 'ArrowRight') next = Math.min(PERSONA_ORDER.length - 1, current + 1);
    else if (event.key === 'ArrowLeft') next = Math.max(0, current - 1);
    else if (event.key === 'ArrowDown')
      next = Math.min(PERSONA_ORDER.length - 1, current + columns);
    else if (event.key === 'ArrowUp') next = Math.max(0, current - columns);
    else return;

    event.preventDefault();
    itemRefs.current[next]?.focus();
  };

  return (
    <div
      ref={rootRef}
      className="md:max-w-sm"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setOpen(false);
        }
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={panelOpen}
        aria-controls="persona-listbox"
        aria-label={`选择人格，当前是 ${meta.name}`}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          'inline-flex w-full items-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 min-h-11 text-left',
          'transition-colors hover:bg-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--warm-ink)] focus-visible:ring-offset-2',
          disabled && 'opacity-60 cursor-not-allowed',
        )}
      >
        <span
          className="w-7 h-7 rounded-full bg-[var(--accent)] text-[var(--primary)] flex items-center justify-center flex-shrink-0"
          aria-hidden="true"
        >
          <PersonaIcon type={selected} className="w-4 h-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium text-[var(--foreground)] truncate">
            {meta.shortName}
          </span>
          <span className="block text-[11px] text-[var(--muted-foreground)] truncate">
            {meta.subtitle}
          </span>
        </span>
        <ChevronDown
          className={cn(
            'w-4 h-4 flex-shrink-0 text-[var(--muted-foreground)] transition-transform',
            panelOpen && 'rotate-180',
          )}
          aria-hidden="true"
        />
      </button>

      {panelOpen && (
        <div className="absolute left-4 right-4 top-full z-40 mt-2 max-w-2xl rounded-2xl border border-[var(--border)] bg-[var(--card)] p-2 shadow-xl">
          <p className="px-2 pb-1.5 pt-1 text-[11px] text-[var(--muted-foreground)]">
            选择与谁聊 · {PERSONA_ORDER.length} 种视角
          </p>
          <div
            id="persona-listbox"
            role="listbox"
            aria-label="选择对话人格"
            onKeyDown={handleListKeyDown}
            className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 max-h-[60vh] overflow-y-auto pb-1"
          >
            {PERSONA_ORDER.map((type, index) => {
              const item = PERSONA_META[type];
              const active = selected === type;
              return (
                <button
                  key={type}
                  ref={(el) => {
                    itemRefs.current[index] = el;
                  }}
                  type="button"
                  role="option"
                  aria-selected={active}
                  tabIndex={-1}
                  onClick={() => handleSelect(type)}
                  title={item.description}
                  className={cn(
                    'flex items-center gap-2 rounded-xl border px-2.5 min-h-11 text-left transition-colors',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--warm-ink)]',
                    active
                      ? 'border-[var(--primary)] bg-[var(--accent)]'
                      : 'border-transparent hover:bg-[var(--accent)]',
                  )}
                >
                  <span
                    className={cn(
                      'w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0',
                      active
                        ? 'bg-[var(--primary)] text-white'
                        : 'bg-[var(--accent)] text-[var(--primary)]',
                    )}
                    aria-hidden="true"
                  >
                    <PersonaIcon type={type} className="w-4 h-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-[var(--foreground)] truncate">
                      {item.shortName}
                    </span>
                    <span className="block text-[11px] text-[var(--muted-foreground)] truncate">
                      {item.subtitle}
                    </span>
                  </span>
                  {active && (
                    <Check
                      className="w-4 h-4 flex-shrink-0 text-[var(--warm-ink)]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
