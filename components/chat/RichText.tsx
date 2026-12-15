'use client';

import type { ReactNode } from 'react';

/**
 * 极简 Markdown 渲染：**加粗**、*斜体*、`代码`、- 列表、> 引用、空行分段。
 * 不使用 dangerouslySetInnerHTML，所有内容都以文本节点渲染，天然免疫 XSS。
 */

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g).filter(Boolean);

  return tokens.map((token, index) => {
    const key = `${keyPrefix}-${index}`;
    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      return (
        <strong key={key} className="font-semibold">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
      return (
        <code key={key} className="px-1 py-0.5 rounded bg-[var(--accent)] text-[0.9em]">
          {token.slice(1, -1)}
        </code>
      );
    }
    if (token.startsWith('*') && token.endsWith('*') && token.length > 2) {
      return <em key={key}>{token.slice(1, -1)}</em>;
    }
    return <span key={key}>{token}</span>;
  });
}

export function RichText({ text }: { text: string }) {
  const lines = text.split('\n');
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  let listKey = 0;

  const flushList = () => {
    if (list.length === 0) return;
    blocks.push(
      <ul key={`list-${listKey++}`} className="list-disc pl-5 space-y-1 my-2">
        {list.map((item, i) => (
          <li key={i}>{renderInline(item, `li-${listKey}-${i}`)}</li>
        ))}
      </ul>,
    );
    list = [];
  };

  lines.forEach((line, index) => {
    const trimmed = line.trim();

    if (/^[-*]\s+/.test(trimmed)) {
      list.push(trimmed.replace(/^[-*]\s+/, ''));
      return;
    }
    flushList();

    if (trimmed === '') {
      blocks.push(<div key={`gap-${index}`} className="h-2" aria-hidden="true" />);
      return;
    }

    if (trimmed.startsWith('>')) {
      blocks.push(
        <blockquote
          key={`quote-${index}`}
          className="border-l-2 border-[var(--border)] pl-3 my-2 text-[var(--muted-foreground)]"
        >
          {renderInline(trimmed.replace(/^>\s?/, ''), `q-${index}`)}
        </blockquote>,
      );
      return;
    }

    blocks.push(
      <p key={`p-${index}`} className={index === 0 ? '' : 'mt-2'}>
        {renderInline(trimmed, `p-${index}`)}
      </p>,
    );
  });

  flushList();
  return <>{blocks}</>;
}
