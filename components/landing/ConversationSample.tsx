import { Sun, User } from 'lucide-react';

const TURNS: {
  role: 'user' | 'assistant';
  text: string;
  tags?: string[];
}[] = [
  {
    role: 'user',
    text: '我叫小林，今天面试没过，有点难过。',
    tags: ['挫败感', '悲伤', '自我怀疑'],
  },
  {
    role: 'assistant',
    text: '小林，面试没过确实会不好受，你已经认真准备、走到面试这一步，本身就不容易。一次结果不一定代表你不行，面试里有很多偶然因素，比如岗位匹配、面试官偏好，甚至当天的状态。难过很正常，先不用急着否定自己。',
  },
  {
    role: 'user',
    text: '你还记得我叫什么吗？',
  },
  {
    role: 'assistant',
    text: '记得，你刚刚说你叫小林。这是你这次告诉我的，所以我记得。你想让我叫你小林，还是有别的称呼更舒服？',
  },
];

export function ConversationSample() {
  return (
    <section className="py-16 sm:py-20 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-semibold text-[var(--foreground)]">它真的会这样回你</h2>
          <p className="mt-3 text-[var(--muted-foreground)]">
            一段真实对话节选（测试账号，已脱敏）
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 sm:p-6 space-y-5 shadow-sm">
          {TURNS.map((turn, index) => {
            const isUser = turn.role === 'user';
            return (
              <div
                key={index}
                className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
              >
                <div
                  className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center mt-0.5 ${
                    isUser ? 'bg-[var(--primary)] text-white' : 'bg-[var(--accent)] text-[var(--primary)]'
                  }`}
                  aria-hidden="true"
                >
                  {isUser ? <User className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                </div>

                <div className={`max-w-[82%] ${isUser ? 'text-right' : 'text-left'}`}>
                  {!isUser && (
                    <div className="text-xs text-[var(--muted-foreground)] mb-1 px-1">知心</div>
                  )}
                  <div
                    className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed text-left ${
                      isUser
                        ? 'bg-[var(--primary)] text-white rounded-tr-md'
                        : 'bg-[var(--background)] border border-[var(--border)] rounded-tl-md'
                    }`}
                  >
                    {turn.text}
                  </div>
                  {turn.tags && (
                    <div className="flex flex-wrap gap-1 mt-1 justify-end">
                      {turn.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-full bg-[var(--accent)] text-[var(--accent-foreground)] text-xs"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <p className="text-xs text-center mt-4 text-[var(--muted-foreground)]">
          它会记住重要的事，也分得清“这次对话记得”和“真的长期记得”。
          需要别的视角时，还有孔子、老子、庄子、陶渊明、鲁迅等八位智者可选，语气和思路会完全不同。
        </p>
      </div>
    </section>
  );
}
