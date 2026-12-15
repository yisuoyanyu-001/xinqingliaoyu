'use client';

import { useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { LifeBuoy, WifiOff } from 'lucide-react';
import { useChatStore } from '@/store/chat';
import { MessageBubble } from '@/components/chat/MessageBubble';
import { MessageInput } from '@/components/chat/MessageInput';
import { WisemanSelector } from '@/components/chat/WisemanSelector';
import { TypingIndicator } from '@/components/chat/TypingIndicator';
import { CrisisNotice } from '@/components/chat/CrisisNotice';
import { useChat } from '@/hooks/useChat';
import { PERSONA_META } from '@/lib/ai/prompts';
import { PersonaIcon } from '@/components/chat/PersonaIcon';
import { isAIConfigured } from '@/lib/ai/client';
import type { Message, WisemanType } from '@/lib/types';

const SUGGESTIONS = [
  '今天心情有点糟',
  '我最近很焦虑',
  '想聊聊未来的方向',
  '就是想找人说说话',
];

interface Row {
  message: Message;
  showName: boolean;
  showTime: boolean;
}

/** 连续、间隔小于 5 分钟的同角色消息合并为视觉上的一组 */
function buildRows(messages: Message[]): Row[] {
  return messages.map((message, index) => {
    const prev = messages[index - 1];
    const next = messages[index + 1];
    const gapFromPrev = prev
      ? (new Date(message.createdAt).getTime() - new Date(prev.createdAt).getTime()) / 60000
      : Infinity;
    const gapToNext = next
      ? (new Date(next.createdAt).getTime() - new Date(message.createdAt).getTime()) / 60000
      : Infinity;
    const samePrev =
      !!prev && prev.role === message.role && !prev.failed && !message.failed && gapFromPrev < 5;
    const sameNext =
      !!next && next.role === message.role && !next.failed && !message.failed && gapToNext < 5;

    return {
      message,
      showName: !samePrev,
      showTime: !sameNext,
    };
  });
}

export function ChatInterface() {
  const messages = useChatStore((s) => s.messages);
  const wisemanType = useChatStore((s) => s.wisemanType);
  const isStreaming = useChatStore((s) => s.isStreaming);
  const streamBuffer = useChatStore((s) => s.streamBuffer);
  const crisis = useChatStore((s) => s.crisis);
  const conversationId = useChatStore((s) => s.conversationId);
  const setWisemanType = useChatStore((s) => s.setWisemanType);
  const restoreLastSession = useChatStore((s) => s.restoreLastSession);
  const loadConversation = useChatStore((s) => s.loadConversation);
  const hydrated = useChatStore((s) => s.hydrated);

  const { sendMessage, stop, retry, regenerate } = useChat();
  const endRef = useRef<HTMLDivElement>(null);
  const searchParams = useSearchParams();
  const urlId = searchParams.get('id');

  // 首次进入：恢复上次会话
  useEffect(() => {
    restoreLastSession();
  }, [restoreLastSession]);

  // 通过 ?id= 打开指定会话
  useEffect(() => {
    if (!hydrated || !urlId || urlId === conversationId) return;
    loadConversation(urlId);
  }, [hydrated, urlId, conversationId, loadConversation]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, streamBuffer]);

  const rows = useMemo(() => buildRows(messages), [messages]);
  const lastAssistant = useMemo(
    () => [...messages].reverse().find((m) => m.role === 'assistant' && !m.failed),
    [messages],
  );

  const persona = PERSONA_META[wisemanType];

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-[var(--border)] bg-[var(--card)]/60">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-3">
          <div className="flex items-center justify-between md:order-2 md:flex-none">
            <span className="text-xs text-[var(--muted-foreground)] md:hidden">选择人格</span>
            <Link
              href="/privacy#crisis"
              className="inline-flex items-center gap-1 min-h-9 text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] underline underline-offset-2"
            >
              <LifeBuoy className="w-3.5 h-3.5" aria-hidden="true" />
              需要帮助
            </Link>
          </div>
          <div className="md:flex-1 md:min-w-0 md:order-1">
            <WisemanSelector
              selected={wisemanType}
              onSelect={(type: WisemanType) => setWisemanType(type)}
              disabled={isStreaming}
            />
          </div>
        </div>
      </div>

      {!isAIConfigured() && (
        <div className="mx-4 mt-3 flex items-start gap-2 rounded-xl border border-[var(--border)] bg-[var(--accent)] px-3 py-2 text-xs text-[var(--accent-foreground)]">
          <WifiOff className="w-4 h-4 mt-0.5 flex-shrink-0" aria-hidden="true" />
          <span>
            演示环境尚未连接 AI 服务：构建时需要设置 <code>NEXT_PUBLIC_AI_PROXY_URL</code>。
            对话、情绪分析与成长轨迹的其余功能仍可正常使用。
          </span>
        </div>
      )}

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {isStreaming
          ? '知心正在回复'
          : lastAssistant
            ? '回复已完成'
            : ''}
      </div>

      <div
        className="flex-1 overflow-y-auto px-4 py-6"
        role="log"
        aria-live="off"
        aria-label="对话记录"
      >
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-4">
            <div className="w-14 h-14 rounded-2xl bg-[var(--accent)] text-[var(--primary)] flex items-center justify-center mb-4">
              <PersonaIcon type={wisemanType} className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-semibold text-[var(--foreground)] mb-2">{persona.name}</h2>
            <p className="text-sm text-[var(--muted-foreground)] max-w-sm mb-6 leading-relaxed">
              {persona.introMessage}
            </p>
            <div className="flex flex-wrap gap-2 justify-center">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => sendMessage(suggestion)}
                  disabled={isStreaming}
                  className="px-4 min-h-11 rounded-full border border-[var(--border)] text-sm text-[var(--muted-foreground)] hover:bg-[var(--accent)] hover:text-[var(--foreground)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--warm-ink)]"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto min-h-full flex flex-col justify-end gap-4">
            {rows.map(({ message, showName, showTime }) => (
              <MessageBubble
                key={message.id}
                message={message}
                wisemanType={wisemanType}
                onRetry={retry}
                onRegenerate={regenerate}
                canRegenerate={message.id === lastAssistant?.id}
                showName={showName}
                showTime={showTime}
              />
            ))}

            {isStreaming && <TypingIndicator wisemanType={wisemanType} text={streamBuffer} />}

            {crisis && <CrisisNotice />}

            <div ref={endRef} />
          </div>
        )}
      </div>

      <MessageInput
        onSend={(text, moodHint) => sendMessage(text, { moodHint })}
        onStop={stop}
        isStreaming={isStreaming}
      />
    </div>
  );
}
