'use client';

import { Suspense } from 'react';
import { Loader2 } from 'lucide-react';
import { ChatInterface } from '@/components/chat/ChatInterface';

export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center h-full">
          <Loader2 className="w-6 h-6 text-[var(--warm)] animate-spin" aria-label="加载中" />
        </div>
      }
    >
      <ChatInterface />
    </Suspense>
  );
}
