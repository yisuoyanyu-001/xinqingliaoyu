// ============================================================
// 知心 (ZhiXin) — 情绪分析（真实数据来源）
// 每次对话结束后调用一次，结果写入当天的心情记录。
// ============================================================

import { requestJSON } from '@/lib/ai/client';
import { EMOTION_ANALYSIS_PROMPT } from '@/lib/ai/prompts';
import { recordMood } from '@/lib/storage';
import type { EmotionAnalysis } from '@/lib/types';

function clampScore(value: unknown, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(10, Math.max(1, Math.round(n)));
}

function strings(value: unknown, max: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    .map((v) => v.trim().slice(0, 16))
    .slice(0, max);
}

export async function analyzeEmotion(
  content: string,
  declaredMood?: string,
): Promise<EmotionAnalysis | null> {
  const input = `用户自评心情：${declaredMood ?? '未提供'}\n\n用户说：${content.slice(0, 2000)}`;
  const raw = await requestJSON<Partial<EmotionAnalysis>>(EMOTION_ANALYSIS_PROMPT, input);
  if (!raw) return null;

  const primaryEmotion =
    typeof raw.primaryEmotion === 'string' && raw.primaryEmotion.trim()
      ? raw.primaryEmotion.trim().slice(0, 20)
      : '未识别';

  const analysis: EmotionAnalysis = {
    primaryEmotion,
    secondaryEmotions: strings(raw.secondaryEmotions, 3),
    intensity: clampScore(raw.intensity, 5),
    moodScore: clampScore(raw.moodScore, 5),
    keywords: strings(raw.keywords, 4),
    cognitivePattern:
      typeof raw.cognitivePattern === 'string' && raw.cognitivePattern.trim()
        ? raw.cognitivePattern.trim().slice(0, 24)
        : null,
    needSummary:
      typeof raw.needSummary === 'string' && raw.needSummary.trim()
        ? raw.needSummary.trim().slice(0, 60)
        : '',
  };

  recordMood(
    analysis.moodScore,
    [analysis.primaryEmotion, ...analysis.secondaryEmotions],
    analysis.needSummary || undefined,
  );

  return analysis;
}
