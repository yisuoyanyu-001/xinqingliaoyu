import { Brain, HeartHandshake, MessageCircle, Sprout } from 'lucide-react';

const STEPS = [
  {
    step: '1',
    title: '说出你的感受',
    description: '不需要华丽的措辞。一句“今天有点糟”，或者写很长，都可以。',
    icon: MessageCircle,
  },
  {
    step: '2',
    title: '被听清',
    description: '除了表面的焦虑或难过，它也会试着理解你真正需要的是什么。',
    icon: Brain,
  },
  {
    step: '3',
    title: '有温度的回应',
    description: '它会引用你之前说过的事，给出具体、做得到的小建议，而不是空泛的安慰。',
    icon: HeartHandshake,
  },
  {
    step: '4',
    title: '看见变化',
    description: '每一天的心情都被记下。回头再看，你能看见自己走了多远。',
    icon: Sprout,
  },
];

export function HowItWorks() {
  return (
    <section id="how" className="py-20 sm:py-24 px-4 scroll-mt-6">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-14">
          <h2 className="text-3xl font-semibold text-[var(--foreground)]">它是如何工作的</h2>
          <p className="mt-3 text-[var(--muted-foreground)]">一次对话，四个步骤</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {STEPS.map(({ step, title, description, icon: Icon }) => (
            <div key={step} className="text-center">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-[var(--accent)] flex items-center justify-center mb-4">
                <Icon className="w-7 h-7 text-[var(--warm-ink)]" strokeWidth={1.75} aria-hidden="true" />
              </div>
              <div className="inline-block px-3 py-1 rounded-full bg-[var(--accent)] text-[var(--warm-ink)] text-xs font-medium mb-2">
                第 {step} 步
              </div>
              <h3 className="font-medium text-[var(--foreground)] mt-2">{title}</h3>
              <p className="text-sm text-[var(--muted-foreground)] mt-2 leading-relaxed">
                {description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
