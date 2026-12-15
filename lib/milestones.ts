// ============================================================
// 知心 (ZhiXin) — 里程碑
// 全部由真实数据推导，不再存储“假里程碑”。
// ============================================================

import type { ConversationMeta, DailyMood, MemoryEntry, Milestone } from '@/lib/types';

function dayKey(date: Date): string {
  const m = `${date.getMonth() + 1}`.padStart(2, '0');
  const d = `${date.getDate()}`.padStart(2, '0');
  return `${date.getFullYear()}-${m}-${d}`;
}

function consecutiveRuns(dates: string[]): { length: number; end: string }[] {
  const sorted = [...new Set(dates)].sort();
  const runs: { length: number; end: string }[] = [];
  let length = 0;
  let prev: Date | null = null;

  for (const date of sorted) {
    const current = new Date(`${date}T00:00:00`);
    if (prev && Math.round((current.getTime() - prev.getTime()) / 86400000) === 1) {
      length += 1;
    } else {
      length = 1;
    }
    runs.push({ length, end: date });
    prev = current;
  }
  return runs;
}

export function deriveMilestones(
  moods: DailyMood[],
  conversations: ConversationMeta[],
  memories: MemoryEntry[],
): Milestone[] {
  const result: Milestone[] = [];
  const dates = moods.map((m) => m.date);

  if (conversations.length > 0) {
    const first = [...conversations].sort(
      (a, b) => new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime(),
    )[0];
    result.push({
      id: 'first_chat',
      title: '第一次对话',
      description: '你迈出了自我探索的第一步。',
      date: first.updatedAt.slice(0, 10),
      type: 'first_chat',
    });
  }

  const runs = consecutiveRuns(dates);
  const bestRun = runs.reduce((max, r) => (r.length > max.length ? r : max), { length: 0, end: '' });
  for (const threshold of [30, 7, 3]) {
    if (bestRun.length >= threshold) {
      result.push({
        id: `streak_${threshold}`,
        title: `连续记录 ${threshold} 天`,
        description:
          threshold >= 30
            ? '一个月，你把自己当成了一件值得认真对待的事。'
            : threshold >= 7
              ? '一周没有断过。习惯正在长出来。'
              : '连续三天回来看看自己，这不容易。',
        date: bestRun.end,
        type: 'streak',
      });
      break;
    }
  }

  if (moods.length >= 6) {
    const half = Math.floor(moods.length / 2);
    const avg = (list: DailyMood[]) =>
      list.reduce((sum, m) => sum + m.moodScore, 0) / Math.max(1, list.length);
    const early = avg(moods.slice(0, half));
    const recent = avg(moods.slice(half));
    if (recent - early >= 1.5) {
      result.push({
        id: 'growth',
        title: '心情明显回升',
        description: `后半段的平均心情比前半段高了 ${(recent - early).toFixed(1)} 分。`,
        date: moods[moods.length - 1].date,
        type: 'growth',
      });
    }
  }

  if (conversations.length >= 10) {
    result.push({
      id: 'volume_10',
      title: '十次对话',
      description: '你已经把这里当成一个可以回来的地方。',
      date: conversations[0].updatedAt.slice(0, 10),
      type: 'volume',
    });
  }

  if (memories.filter((m) => m.significance >= 4).length >= 3) {
    result.push({
      id: 'insight_3',
      title: '开始看见自己',
      description: '你留下的几段话，已经能拼出一个更清楚的自己。',
      date: memories[0].createdAt.slice(0, 10),
      type: 'insight',
    });
  }

  return result.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
}

export function currentStreak(dates: string[]): number {
  const unique = [...new Set(dates)].sort().reverse();
  if (unique.length === 0) return 0;

  const today = dayKey(new Date());
  const yesterday = dayKey(new Date(Date.now() - 86400000));
  if (unique[0] !== today && unique[0] !== yesterday) return 0;

  let streak = 1;
  for (let i = 1; i < unique.length; i++) {
    const prev = new Date(`${unique[i - 1]}T00:00:00`).getTime();
    const curr = new Date(`${unique[i]}T00:00:00`).getTime();
    if (Math.round((prev - curr) / 86400000) === 1) streak += 1;
    else break;
  }
  return streak;
}
