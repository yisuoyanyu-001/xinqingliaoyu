'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CalendarDays,
  Flame,
  Heart,
  Loader2,
  MessageCircle,
  Smile,
  Sparkles,
  Star,
  TrendingDown,
  TrendingUp,
  Minus,
} from 'lucide-react';
import { useDashboard } from '@/hooks/useDashboard';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/utils/cn';

function formatDate(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return `${d.getMonth() + 1}月${d.getDate()}日`;
}

function shortDate(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00`);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

export default function DashboardPage() {
  const { data, loading, reviewLoading, reviewError, generateReview } = useDashboard();
  const [range, setRange] = useState<7 | 30>(30);

  const chartData = useMemo(() => {
    if (!data) return [];
    return data.moodData.slice(-range).map((m) => ({
      date: shortDate(m.date),
      score: m.moodScore,
      tags: m.emotionTags,
    }));
  }, [data, range]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <Loader2 className="w-8 h-8 text-[var(--warm-ink)] animate-spin mx-auto" aria-hidden="true" />
          <p className="text-sm text-[var(--muted-foreground)] mt-3">加载成长数据…</p>
        </div>
      </div>
    );
  }

  const stats = data?.stats;

  if (!data || !stats || stats.trackedDays === 0) {
    const hasConversations = (stats?.totalConversations ?? 0) > 0;
    return (
      <div className="flex items-center justify-center h-full px-4">
        <div className="text-center max-w-sm">
          <div className="w-14 h-14 rounded-2xl bg-[var(--accent)] text-[var(--primary)] flex items-center justify-center mx-auto mb-4">
            <Sparkles className="w-7 h-7" aria-hidden="true" />
          </div>
          <h2 className="text-xl font-semibold text-[var(--foreground)] mb-2">
            {hasConversations ? '心情记录还没开始' : '你的成长轨迹将从这里开始'}
          </h2>
          <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
            {hasConversations
              ? `你已经有 ${stats?.totalConversations} 段对话，但还没有生成心情记录。再聊一次，知心会在对话结束后按天记下你的心情。`
              : '完成第一次对话后，知心会按天记录你的心情、情绪分布和里程碑。'}
          </p>
          <Link
            href="/chat"
            className="inline-flex items-center justify-center mt-6 px-5 min-h-11 rounded-xl bg-[var(--primary)] text-white text-sm font-medium hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--warm-ink)] focus-visible:ring-offset-2"
          >
            {hasConversations ? '再聊一次' : '去聊一次'}
          </Link>
        </div>
      </div>
    );
  }

  const trendIcon =
    stats.moodTrend === 'improving' ? (
      <TrendingUp className="w-5 h-5" aria-hidden="true" />
    ) : stats.moodTrend === 'declining' ? (
      <TrendingDown className="w-5 h-5" aria-hidden="true" />
    ) : (
      <Minus className="w-5 h-5" aria-hidden="true" />
    );

  return (
    <div className="overflow-y-auto h-full px-4 sm:px-6 py-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-semibold text-[var(--foreground)]">成长轨迹</h1>
            <p className="text-sm text-[var(--muted-foreground)] mt-1">
              记录 {stats.trackedDays} 天 · {stats.totalMessages} 条消息
            </p>
          </div>
          <div
            className="inline-flex rounded-full border border-[var(--border)] p-0.5 text-xs"
            role="group"
            aria-label="时间范围"
          >
            {[7, 30].map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={range === value}
                onClick={() => setRange(value as 7 | 30)}
                className={cn(
                  'px-3 min-h-9 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--warm-ink)]',
                  range === value
                    ? 'bg-[var(--accent)] text-[var(--foreground)] font-medium'
                    : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]',
                )}
              >
                {value} 天
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <StatCard
            icon={<MessageCircle className="w-5 h-5" aria-hidden="true" />}
            label="总对话次数"
            value={String(stats.totalConversations)}
          />
          <StatCard
            icon={<Flame className="w-5 h-5" aria-hidden="true" />}
            label="连续记录"
            value={`${stats.currentStreak} 天`}
          />
          <StatCard
            icon={<Smile className="w-5 h-5" aria-hidden="true" />}
            label="近 30 天平均心情"
            value={`${stats.averageMood || '—'}/10`}
          />
          <StatCard
            icon={trendIcon}
            label="情绪趋势"
            value={
              stats.moodTrend === 'improving'
                ? '在变好'
                : stats.moodTrend === 'declining'
                  ? '需要留意'
                  : '比较平稳'
            }
          />
        </div>

        <Card padding="md">
          <div className="flex items-start justify-between gap-3 mb-4 flex-wrap">
            <div>
              <h2 className="text-sm font-medium text-[var(--foreground)] flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-[var(--warm-ink)]" aria-hidden="true" />
                心情走势
              </h2>
              <p className="text-xs text-[var(--muted-foreground)] mt-1">
                心情分（1–10）· 近 {range} 天有 {chartData.length} 条记录
              </p>
            </div>
            <span className="text-xs text-[var(--muted-foreground)]">
              最常出现的情绪：{stats.topEmotion}
            </span>
          </div>

          {chartData.length === 0 ? (
            <p className="text-sm text-[var(--muted-foreground)] py-8 text-center">
              还没有心情记录。
            </p>
          ) : (
            <div className="h-56 w-full" role="img" aria-label="每日心情分数折线图">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
                  <defs>
                    <linearGradient id="moodFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--warm)" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="var(--warm)" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                    tickLine={false}
                    axisLine={{ stroke: 'var(--border)' }}
                    interval={Math.max(0, Math.ceil(chartData.length / 6) - 1)}
                    minTickGap={8}
                  />
                  <YAxis
                    domain={[1, 10]}
                    ticks={[1, 4, 7, 10]}
                    tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background: 'var(--card)',
                      border: '1px solid var(--border)',
                      borderRadius: 12,
                      fontSize: 12,
                      color: 'var(--foreground)',
                    }}
                    labelStyle={{ color: 'var(--muted-foreground)' }}
                    formatter={(value, _name, item) => {
                      const tags =
                        (item as unknown as { payload?: { tags?: string[] } } | undefined)?.payload
                          ?.tags ?? [];
                      return [
                        `${String(value ?? '')}/10${tags.length ? ` · ${tags.join('、')}` : ''}`,
                        '心情',
                      ] as [string, string];
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="var(--warm-ink)"
                    strokeWidth={2}
                    fill="url(#moodFill)"
                    dot={{ r: 2.5, fill: 'var(--warm-ink)', strokeWidth: 0 }}
                    activeDot={{ r: 4 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card padding="md">
            <h2 className="text-sm font-medium text-[var(--foreground)] mb-4 flex items-center gap-2">
              <Heart className="w-4 h-4 text-[var(--warm-ink)]" aria-hidden="true" />
              最近 30 天的情绪分布
            </h2>
            {data.emotionDistribution.length === 0 ? (
              <p className="text-sm text-[var(--muted-foreground)]">还没有足够的数据。</p>
            ) : (
              <ul className="space-y-2.5">
                {data.emotionDistribution.map((item) => (
                  <li key={item.tag} className="flex items-center gap-3">
                    <span className="w-24 text-xs text-[var(--muted-foreground)] truncate">
                      {item.tag}
                    </span>
                    <div className="flex-1 h-2 rounded-full bg-[var(--accent)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--warm-ink)]"
                        style={{
                          width: `${(item.count / data.emotionDistribution[0].count) * 100}%`,
                        }}
                      />
                    </div>
                    <span className="text-xs text-[var(--muted-foreground)] w-6 text-right">
                      {item.count}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card padding="md">
            <h2 className="text-sm font-medium text-[var(--foreground)] mb-4 flex items-center gap-2">
              <Star className="w-4 h-4 text-[var(--warm-ink)]" aria-hidden="true" />
              成长里程碑
            </h2>
            {data.milestones.length === 0 ? (
              <p className="text-sm text-[var(--muted-foreground)]">继续记录，里程碑会自己长出来。</p>
            ) : (
              <ul className="space-y-3">
                {data.milestones.map((milestone) => (
                  <li key={milestone.id} className="flex gap-3">
                    <span
                      className="flex-shrink-0 w-2 h-2 rounded-full bg-[var(--warm-ink)] mt-1.5"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm font-medium text-[var(--foreground)]">{milestone.title}</p>
                      <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                        {milestone.description}
                      </p>
                      <p className="text-xs text-[var(--muted-foreground)] mt-1">
                        {formatDate(milestone.date)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <Card padding="md">
          <div className="flex items-start justify-between gap-4 flex-wrap mb-3">
            <h2 className="text-sm font-medium text-[var(--foreground)] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[var(--warm-ink)]" aria-hidden="true" />
              本月回顾
            </h2>
            <button
              type="button"
              onClick={generateReview}
              disabled={reviewLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--border)] text-xs text-[var(--muted-foreground)] hover:bg-[var(--accent)] hover:text-[var(--foreground)] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--warm-ink)]"
            >
              {reviewLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : null}
              {data.monthlyReview ? '重新生成' : '生成本月回顾'}
            </button>
          </div>

          {data.monthlyReview ? (
            <p className="text-sm text-[var(--foreground)] leading-relaxed whitespace-pre-line">
              {data.monthlyReview.content}
            </p>
          ) : (
            <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
              积累 3 天记录后，可以让知心给你写一封这个月的信——它只基于你真实写下的内容，不会编造。
            </p>
          )}

          {reviewError && <p className="text-xs text-[#a3492f] mt-3">{reviewError}</p>}
        </Card>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <Card padding="sm" className="text-center">
      <div className="text-[var(--warm-ink)] mb-2 flex justify-center">{icon}</div>
      <div className="text-lg sm:text-xl font-semibold text-[var(--foreground)]">{value}</div>
      <div className="text-[11px] sm:text-xs text-[var(--muted-foreground)] mt-1">{label}</div>
    </Card>
  );
}
