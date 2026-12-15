'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Send, Square } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

const MOOD_HINTS = ['焦虑', '低落', '委屈', '迷茫', '疲惫', '平静', '开心'] as const;

interface MessageInputProps {
  onSend: (text: string, moodHint?: string) => void;
  onStop: () => void;
  isStreaming: boolean;
}

export function MessageInput({ onSend, onStop, isStreaming }: MessageInputProps) {
  const [input, setInput] = useState('');
  const [moodHint, setMoodHint] = useState<string | undefined>(undefined);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = () => {
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;
    onSend(trimmed, moodHint);
    setInput('');
    setMoodHint(undefined);
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleSubmit();
    }
  };

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [input]);

  return (
    <div className="border-t border-[var(--border)] bg-[var(--background)] px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div
        className="flex flex-wrap gap-1.5 mb-3"
        role="group"
        aria-label="此刻的心情"
      >
        {MOOD_HINTS.map((label) => {
          const active = moodHint === label;
          return (
            <button
              key={label}
              type="button"
              aria-pressed={active}
              onClick={() => setMoodHint(active ? undefined : label)}
              className={cn(
                'flex-shrink-0 inline-flex items-center px-3 min-h-9 rounded-full text-xs border transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--warm-ink)]',
                active
                  ? 'bg-[var(--primary)] border-[var(--primary)] text-white'
                  : 'bg-[var(--accent)] border-transparent text-[var(--accent-foreground)] hover:bg-[var(--border)]',
              )}
            >
              {label}
            </button>
          );
        })}
        {moodHint && (
          <span className="flex-shrink-0 self-center text-xs text-[var(--muted-foreground)] ml-1">
            会一起记下来
          </span>
        )}
      </div>

      <div className="flex items-end gap-2">
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={moodHint ? `此刻${moodHint}，想说什么？` : '说说你的感受…'}
          rows={1}
          aria-label="输入你想说的话"
          className={cn(
            'flex-1 resize-none min-h-11 rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-2.5 text-[15px] leading-relaxed',
            'placeholder:text-[var(--muted-foreground)]',
            'focus:outline-none focus:ring-2 focus:ring-[var(--warm-ink)] focus:border-transparent',
          )}
        />

        {isStreaming ? (
          <button
            type="button"
            onClick={onStop}
            aria-label="停止生成"
            className="flex-shrink-0 min-h-11 h-11 px-3 rounded-xl bg-[var(--accent)] text-[var(--foreground)] hover:bg-[var(--border)] inline-flex items-center gap-1.5 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--warm-ink)]"
          >
            <Square className="w-3.5 h-3.5" aria-hidden="true" />
            停止
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!input.trim()}
            aria-label="发送"
            className={cn(
              'flex-shrink-0 w-11 h-11 rounded-xl flex items-center justify-center transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--warm-ink)] focus-visible:ring-offset-2',
              input.trim()
                ? 'bg-[var(--primary)] text-white hover:opacity-90'
                : 'bg-[var(--accent)] text-[var(--muted-foreground)] cursor-not-allowed',
            )}
          >
            <Send className="w-4.5 h-4.5" aria-hidden="true" />
          </button>
        )}
      </div>

      <p className="text-xs text-[var(--muted-foreground)] mt-2 text-center leading-relaxed">
        知心不是心理医生，不提供诊断或治疗 ·{' '}
        <Link href="/privacy" className="underline underline-offset-2 hover:text-[var(--foreground)]">
          隐私与求助方式
        </Link>
      </p>
    </div>
  );
}
