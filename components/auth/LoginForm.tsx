'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';
import { setUser } from '@/lib/storage';

export function LoginForm() {
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const router = useRouter();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const name = username.trim();
    if (!name) {
      setError('请输入一个昵称');
      return;
    }
    if (name.length < 2) {
      setError('昵称至少 2 个字符');
      return;
    }
    if (name.length > 20) {
      setError('昵称最多 20 个字符');
      return;
    }
    setUser(name);
    router.push('/chat');
  };

  return (
    <Card className="w-full max-w-md mx-auto" padding="lg">
      <form onSubmit={handleLogin} className="flex flex-col gap-6">
        <div className="text-center">
          <h1 className="text-2xl font-semibold text-[var(--foreground)]">欢迎来到知心</h1>
          <p className="text-sm text-[var(--muted-foreground)] mt-2 leading-relaxed">
            输入一个昵称就能开始。
            <br />
            对话只保存在这个浏览器里。
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="bg-[#fdf4f1] text-[#6b3b32] text-sm p-3 rounded-xl border border-[#e7c9c2]"
          >
            {error}
          </div>
        )}

        <Input
          id="username"
          type="text"
          label="你的昵称"
          placeholder="比如：小明、Alice、清风…"
          value={username}
          onChange={(e) => {
            setUsername(e.target.value);
            setError('');
          }}
          autoFocus
          autoComplete="nickname"
          maxLength={20}
        />

        <Button type="submit" size="lg" className="w-full">
          开始使用
        </Button>

        <p className="text-center text-xs text-[var(--muted-foreground)] leading-relaxed">
          无需注册 · 记录保存在本机
          <br />
          生成回复时会发送给 AI 服务商 ·{' '}
          <Link href="/privacy" className="underline underline-offset-2 hover:text-[var(--foreground)]">
            了解详情
          </Link>
        </p>
      </form>
    </Card>
  );
}
