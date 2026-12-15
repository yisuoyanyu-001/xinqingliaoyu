'use client';

// ============================================================
// 知心 (ZhiXin) — 成长轨迹数据
// 数据全部来自真实记录；通过 useSyncExternalStore 订阅 localStorage，
// 不在 effect 里 setState。
// ============================================================

import { useCallback, useMemo, useState } from 'react';
import { requestText } from '@/lib/ai/client';
import { MONTHLY_REVIEW_PROMPT } from '@/lib/ai/prompts';
import { currentStreak, deriveMilestones } from '@/lib/milestones';
import { setMonthlyReview, STORAGE_KEYS } from '@/lib/storage';
import { useHydrated, useStoredJSON } from '@/lib/use-stored';
import type {
  ConversationMeta,
  DailyMood,
  DashboardData,
  MemoryEntry,
  MonthlyReview,
} from '@/lib/types';

function monthKey(date = new Date()): string {
  return `${date.getFullYear()}-${`${date.getMonth() + 1}`.padStart(2, '0')}`;
}

/** 对最近 N 天做线性回归，判断趋势 */
function trendOf(moods: DailyMood[]): 'improving' | 'stable' | 'declining' {
  const recent = moods.slice(-14);
  if (recent.length < 3) return 'stable';

  const n = recent.length;
  const meanX = (n - 1) / 2;
  const meanY = recent.reduce((sum, m) => sum + m.moodScore, 0) / n;
  let num = 0;
  let den = 0;
  recent.forEach((m, i) => {
    num += (i - meanX) * (m.moodScore - meanY);
    den += (i - meanX) ** 2;
  });
  const slope = den === 0 ? 0 : num / den;
  if (slope > 0.12) return 'improving';
  if (slope < -0.12) return 'declining';
  return 'stable';
}

function buildDashboard(
  moods: DailyMood[],
  conversations: ConversationMeta[],
  memories: MemoryEntry[],
  reviews: Record<string, MonthlyReview>,
): DashboardData {
  const recentMoods = moods.slice(-30);
  const averageMood =
    recentMoods.length > 0
      ? Math.round(
          (recentMoods.reduce((sum, m) => sum + m.moodScore, 0) / recentMoods.length) * 10,
        ) / 10
      : 0;

  const counts = new Map<string, number>();
  recentMoods.forEach((m) =>
    m.emotionTags.forEach((tag) => counts.set(tag, (counts.get(tag) ?? 0) + 1)),
  );
  const emotionDistribution = [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const totalMessages = conversations.reduce((sum, c) => sum + c.messageCount, 0);

  return {
    moodData: moods,
    milestones: deriveMilestones(moods, conversations, memories),
    stats: {
      totalConversations: conversations.length,
      totalMessages,
      currentStreak: currentStreak(moods.map((m) => m.date)),
      trackedDays: moods.length,
      averageMood,
      topEmotion: emotionDistribution[0]?.tag ?? '—',
      moodTrend: trendOf(moods),
    },
    monthlyReview: reviews[monthKey()] ?? null,
    emotionDistribution,
  };
}

export function useDashboard() {
  const hydrated = useHydrated();
  const moods = useStoredJSON<DailyMood[]>(STORAGE_KEYS.moods, []);
  const conversations = useStoredJSON<ConversationMeta[]>(STORAGE_KEYS.conversations, []);
  const memories = useStoredJSON<MemoryEntry[]>(STORAGE_KEYS.memories, []);
  const reviews = useStoredJSON<Record<string, MonthlyReview>>(STORAGE_KEYS.review, {});

  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewError, setReviewError] = useState('');

  const data = useMemo(
    () => buildDashboard(moods, conversations, memories, reviews),
    [moods, conversations, memories, reviews],
  );

  const generateReview = useCallback(async () => {
    if (data.moodData.length < 3) {
      setReviewError('至少记录 3 天后，才能生成月度回顾。');
      return;
    }

    setReviewLoading(true);
    setReviewError('');

    const month = monthKey();
    const slice = data.moodData.filter((m) => m.date.startsWith(month));
    const target = slice.length >= 3 ? slice : data.moodData.slice(-14);

    const content = await requestText(
      MONTHLY_REVIEW_PROMPT,
      JSON.stringify({
        月份: month,
        记录天数: target.length,
        每日心情: target.map((m) => ({ 日期: m.date, 分数: m.moodScore, 情绪: m.emotionTags })),
        里程碑: data.milestones.map((m) => ({ 日期: m.date, 标题: m.title })),
      }),
    );

    setReviewLoading(false);

    if (!content) {
      setReviewError('生成失败，稍后再试一次。');
      return;
    }

    setMonthlyReview({ month, content, createdAt: new Date().toISOString() });
  }, [data]);

  return {
    data: hydrated ? data : null,
    loading: !hydrated,
    reviewLoading,
    reviewError,
    generateReview,
  };
}
