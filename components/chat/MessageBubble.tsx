'use client';

import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Check, Copy, RotateCcw, User } from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import { PERSONA_META } from '@/lib/ai/prompts';
import type { Message, WisemanType } from '@/lib/types';
import { PersonaIcon } from '@/components/chat/PersonaIcon';
import { RichText } from '@/components/chat/RichText';
import { isAIConfigured } from '@/lib/ai/client';

function formatTime(dateStr: string): string {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* 退回到下面的方案 */
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function MessageBubble({
  message,
  wisemanType,
  onRetry,
  onRegenerate,
  canRegenerate,
  showName = true,
  showTime = true,
}: {
  message: Message;
  wisemanType: WisemanType;
  onRetry: () => void;
  onRegenerate?: () => void;
  canRegenerate?: boolean;
  showName?: boolean;
  showTime?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);
  const isUser = message.role === 'user';
  const persona = PERSONA_META[wisemanType];

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  const handleCopy = async () => {
    if (!message.content) return;
    const ok = await copyText(message.content);
    if (!ok) return;
    setCopied(true);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1600);
  };

  if (message.failed) {
    return (
      <div className="flex gap-3">
        <div className="w-8 h-8 rounded-full flex items-center justify-center bg-[#fdf4f1] text-[#a3492f] flex-shrink-0">
          <AlertTriangle className="w-4 h-4" aria-hidden="true" />
        </div>
        <div className="max-w-[80%] rounded-2xl rounded-tl-md border border-[#e7c9c2] bg-[#fdf4f1] px-4 py-3 text-sm text-[#6b3b32]">
          <p className="font-medium">这次没接上。</p>
          <p className="mt-1 opacity-90">
            {isAIConfigured()
              ? '网络或服务出了点问题，可以再试一次。'
              : 'AI 服务还没有连接：需要在构建时配置 NEXT_PUBLIC_AI_PROXY_URL（见 DEPLOY.md）。'}
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-current px-3 min-h-9 text-xs font-medium hover:bg-white/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--warm-ink)]"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            重试
          </button>
        </div>
      </div>
    );
  }

  return (
    <article
      aria-label={isUser ? '我说的话' : `${persona.name}的回复`}
      className={cn(
        'group flex gap-3 animate-fade-in-up',
        isUser ? 'flex-row-reverse' : 'flex-row',
      )}
    >
      <div
        className={cn(
          'flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center mt-0.5',
          isUser ? 'bg-[var(--primary)] text-white' : 'bg-[var(--accent)] text-[var(--primary)]',
        )}
        aria-hidden="true"
      >
        {isUser ? <User className="w-4 h-4" /> : <PersonaIcon type={wisemanType} className="w-4 h-4" />}
      </div>

      <div className={cn('max-w-[80%] min-w-0', isUser ? 'items-end' : 'items-start')}>
        {showName && (
          <div
            className={cn(
              'text-xs text-[var(--muted-foreground)] mb-1 px-1',
              isUser && 'text-right',
            )}
          >
            {isUser ? '你' : persona.name}
          </div>
        )}

        <div
          className={cn(
            'rounded-2xl px-4 py-2.5 text-[15px] leading-[1.75] break-words',
            isUser
              ? 'bg-[var(--primary)] text-[var(--primary-foreground)] rounded-tr-md'
              : 'bg-[var(--card)] border border-[var(--border)] text-[var(--foreground)] rounded-tl-md shadow-sm',
          )}
        >
          <RichText text={message.content} />
        </div>

        {isUser && message.emotionTags && message.emotionTags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1 justify-end">
            {message.emotionTags.map((tag) => (
              <span
                key={tag}
                className="px-2 py-0.5 rounded-full bg-[var(--accent)] text-[var(--accent-foreground)] text-xs"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        <div
          className={cn(
            'mt-1 flex items-center gap-1 px-1',
            isUser ? 'justify-end' : 'justify-start',
          )}
        >
          {showTime && (
            <span className="text-xs text-[var(--muted-foreground)]">
              {formatTime(message.createdAt)}
            </span>
          )}

          {message.content && (
            <button
              type="button"
              onClick={handleCopy}
              aria-label={copied ? '已复制' : '复制这段话'}
              title="复制"
              className="inline-flex items-center gap-1 rounded-lg px-2 min-h-9 text-xs text-[var(--muted-foreground)] hover:bg-[var(--accent)] hover:text-[var(--foreground)] transition-opacity focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              {copied && <span>已复制</span>}
            </button>
          )}

          {canRegenerate && onRegenerate && (
            <button
              type="button"
              onClick={onRegenerate}
              aria-label="重新生成这条回复"
              title="重新生成"
              className="inline-flex items-center gap-1 rounded-lg px-2 min-h-9 text-xs text-[var(--muted-foreground)] hover:bg-[var(--accent)] hover:text-[var(--foreground)] transition-opacity focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>重新生成</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
