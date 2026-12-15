import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ShieldAlert, ShieldCheck, Trash2, ServerOff } from 'lucide-react';
import { CRISIS_RESOURCES } from '@/lib/crisis';

export const metadata: Metadata = {
  title: '隐私与求助 — 知心',
  description: '知心如何保存你的对话、数据会发送到哪里，以及紧急情况下的求助方式。',
};

export default function PrivacyPage() {
  return (
    <main className="min-h-dvh bg-[var(--background)] text-[var(--foreground)]">
      <div className="max-w-2xl mx-auto px-5 sm:px-6 py-12">
        <Link
          href="/"
          className="inline-flex items-center gap-2 min-h-11 px-4 rounded-xl border border-[var(--border)] text-sm text-[var(--foreground)] hover:bg-[var(--accent)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--warm-ink)]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          返回知心
        </Link>

        <h1 className="text-3xl font-semibold mt-6">隐私与求助</h1>
        <p className="text-sm text-[var(--muted-foreground)] mt-2">
          这一页写清楚：你的数据存在哪、什么时候会离开你的浏览器，以及遇到危险时该找谁。
        </p>
        <p className="text-xs text-[var(--muted-foreground)] mt-3">最后更新：2026 年 12 月</p>

        <section className="mt-10 space-y-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[var(--warm-ink)]" aria-hidden="true" />
            数据存在哪里
          </h2>
          <ul className="space-y-2 text-sm leading-relaxed text-[var(--foreground)] list-disc pl-5">
            <li>对话、心情记录、里程碑和记忆片段，都保存在你当前浏览器的 localStorage 里，不上传服务器。</li>
            <li>没有账号系统，昵称只是本机的一个标记；换一台设备或清除浏览器数据，记录就会消失。</li>
            <li>点侧边栏的「清空我的全部数据」，会立刻删除本机上的全部知心数据。</li>
          </ul>
        </section>

        <section className="mt-8 space-y-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <ServerOff className="w-5 h-5 text-[var(--warm-ink)]" aria-hidden="true" />
            什么时候会发送给第三方
          </h2>
          <p className="text-sm leading-relaxed">
            当你发送一条消息时，为了让模型生成回复，这段话会经过本站自己的代理服务，转发给模型服务商 DeepSeek 处理；
            同时会附带最近若干轮对话和少量记忆摘要，以及一份人格设定。我们不会把数据卖给任何人。
          </p>
          <p className="text-sm leading-relaxed">
            代理服务只做转发和限流，不落库保存对话内容；模型服务商会按其自身条款处理请求。
            请不要在对话里输入身份证号、银行卡号、住址等身份信息。
          </p>
        </section>

        <section className="mt-8 space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-[var(--warm-ink)]" aria-hidden="true" />
            它不是心理医生
          </h2>
          <p className="text-sm leading-relaxed">
            知心提供的是日常陪伴与倾听，不做诊断、不提供治疗或用药建议，也不能替代专业心理咨询与精神科诊疗。
            如果你持续感到痛苦，或情绪已经影响到吃饭、睡觉和工作，请尽快联系专业人士。
          </p>
        </section>

        <section id="crisis" className="mt-8 scroll-mt-8 rounded-2xl border border-[#e7c9c2] bg-[#fdf4f1] p-5">
          <h2 className="text-lg font-semibold text-[#6b3b32]">如果你现在处于危险中</h2>
          <p className="text-sm text-[#6b3b32] mt-2">
            请先联系下面任意一条热线，或立刻告诉身边能马上到你身边的人。
          </p>
          <ul className="mt-4 space-y-2 text-sm text-[#6b3b32]">
            {CRISIS_RESOURCES.map((item) => (
              <li key={item.phone} className="flex justify-between gap-4 border-b border-[#e7c9c2] pb-2 last:border-0">
                <span>{item.name}</span>
                {/^[\d-]+$/.test(item.phone) ? (
                  <a
                    href={`tel:${item.phone.replace(/-/g, '')}`}
                    className="font-semibold underline underline-offset-2 whitespace-nowrap"
                  >
                    {item.phone}
                  </a>
                ) : (
                  <span className="font-semibold whitespace-nowrap">{item.phone}</span>
                )}
              </li>
            ))}
          </ul>
          <p className="text-xs text-[#6b3b32]/80 mt-4">
            如果你担心自己会伤害自己，请把身边的药物、利器交给可信任的人保管，并请人陪着你。
          </p>
        </section>

        <section className="mt-8 space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Trash2 className="w-5 h-5 text-[var(--warm-ink)]" aria-hidden="true" />
            你的权利
          </h2>
          <p className="text-sm leading-relaxed">
            你随时可以删除单段对话，或在侧边栏清空全部数据；也可以直接清除浏览器站点数据。
            本项目是个人作品，不面向未成年人提供服务；如果使用者未满 18 岁，请在监护人知情的情况下使用。
          </p>
        </section>

        <p className="text-xs text-[var(--muted-foreground)] mt-10">
          如果你发现任何隐私问题，欢迎通过 GitHub issue 反馈。
        </p>
      </div>
    </main>
  );
}
