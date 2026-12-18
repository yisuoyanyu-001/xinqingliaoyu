import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '知心 — AI 情绪陪伴工具',
  description:
    '一个记得你说过的话、会陪着你看清情绪的 AI 陪伴工具。还能请来孔子、老子、庄子、苏轼、王阳明、苏格拉底等八位智者，换一个角度看眼前的事。',
  keywords: [
    '情绪陪伴',
    'AI 对话',
    '心理健康',
    '自我成长',
    '孔子',
    '老子',
    '庄子',
    '陶渊明',
    '苏轼',
    '王阳明',
    '苏格拉底',
  ],
  applicationName: '知心',
  openGraph: {
    title: '知心 — AI 情绪陪伴工具',
    description: '一个记得你说过的话、会陪着你慢慢看清情绪的 AI 陪伴工具',
    type: 'website',
    locale: 'zh_CN',
    siteName: '知心',
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: '#faf8f5',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" className="h-full">
      <body className="min-h-full bg-[var(--background)] text-[var(--foreground)]">
        {children}
      </body>
    </html>
  );
}
