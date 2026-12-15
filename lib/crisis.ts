// ============================================================
// 知心 (ZhiXin) — 危机信号识别与求助资源
// 注意：这是保守的关键词兜底，不替代专业评估。
// ============================================================

export const CRISIS_RESOURCES = [
  { name: '全国心理援助热线', phone: '12356' },
  { name: '北京心理危机研究与干预中心', phone: '010-82951332' },
  { name: '有立即危险时', phone: '110 / 120' },
] as const;

export const CRISIS_PATTERNS: RegExp[] = [
  /自杀/,
  /自尽/,
  /轻生/,
  /不想活/,
  /活不下去/,
  /活着没(有)?意思/,
  /结束(自己的|我的)?生命/,
  /(想|要)去死/,
  /想死/,
  /自杀(计划|方法|方式)/,
  /自残/,
  /自伤/,
  /割腕/,
  /跳楼/,
  /安眠药.{0,6}(吞|吃|攒)/,
  /烧炭/,
  /(想|要)伤害自己/,
  /不如死/,
  /死了算了/,
];

const NEGATIONS = [/不想自杀/, /没有(想过)?自杀/, /不(会)?自残/];

export function detectCrisis(text: string): boolean {
  if (!text) return false;
  if (NEGATIONS.some((re) => re.test(text))) return false;
  return CRISIS_PATTERNS.some((re) => re.test(text));
}
