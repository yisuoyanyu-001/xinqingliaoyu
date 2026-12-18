// ============================================================
// 知心 (ZhiXin) — Shared types
// ============================================================

export type WisemanType =
  | 'default'
  | 'sushi'
  | 'wangyangming'
  | 'socrates'
  | 'kongzi'
  | 'laozi'
  | 'zhuangzi'
  | 'taoyuanming'
  | 'luxun';

export type MessageRole = 'user' | 'assistant' | 'system';

export interface Message {
  id: string;
  conversationId: string;
  role: MessageRole;
  content: string;
  createdAt: string;
  /** 情绪标签（中文），由分析服务写入 */
  emotionTags?: string[];
  /** 用户点选的“此刻心情”，作为分析提示 */
  moodHint?: string;
  /** 该条回复失败，可重试 */
  failed?: boolean;
}

export interface ConversationMeta {
  id: string;
  wisemanType: WisemanType;
  title: string;
  updatedAt: string;
  messageCount: number;
}

export interface DailyMood {
  /** YYYY-MM-DD */
  date: string;
  /** 1–10，按当日多次对话取平均并四舍五入到 0.1 */
  moodScore: number;
  /** 当日样本数 */
  samples: number;
  /** 当日出现过的情绪标签（去重） */
  emotionTags: string[];
  /** 最近一条深层需求摘要 */
  note?: string;
}

export interface MemoryEntry {
  id: string;
  summary: string;
  keywords: string[];
  emotion: string;
  /** 1–5 */
  significance: number;
  createdAt: string;
}

export type MilestoneType = 'first_chat' | 'streak' | 'growth' | 'insight' | 'volume';

export interface Milestone {
  id: string;
  title: string;
  description: string;
  date: string;
  type: MilestoneType;
}

export interface DashboardStats {
  totalConversations: number;
  totalMessages: number;
  currentStreak: number;
  trackedDays: number;
  averageMood: number;
  topEmotion: string;
  moodTrend: 'improving' | 'stable' | 'declining';
}

export interface MonthlyReview {
  /** YYYY-MM */
  month: string;
  content: string;
  createdAt: string;
}

export interface DashboardData {
  moodData: DailyMood[];
  milestones: Milestone[];
  stats: DashboardStats;
  monthlyReview: MonthlyReview | null;
  emotionDistribution: { tag: string; count: number }[];
}

export interface EmotionAnalysis {
  primaryEmotion: string;
  secondaryEmotions: string[];
  intensity: number;
  moodScore: number;
  keywords: string[];
  cognitivePattern: string | null;
  needSummary: string;
}

export interface MemoryExtraction {
  summary: string;
  keywords: string[];
  emotion: string;
  significance: number;
}
