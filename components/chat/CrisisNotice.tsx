'use client';

import { Phone, ShieldAlert } from 'lucide-react';
import { CRISIS_RESOURCES } from '@/lib/crisis';

export function CrisisNotice() {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-[#e7c9c2] bg-[#fdf4f1] p-4 text-sm text-[#6b3b32]"
    >
      <div className="flex items-start gap-2">
        <ShieldAlert className="w-4 h-4 mt-0.5 flex-shrink-0" aria-hidden="true" />
        <div className="space-y-2">
          <p className="font-medium">如果你现在正处于危险中，请先联系下面的人</p>
          <ul className="space-y-1">
            {CRISIS_RESOURCES.map((item) => {
              const dialable = /^[\d-]+$/.test(item.phone);
              return (
                <li key={item.phone} className="flex items-center gap-2 flex-wrap">
                  <Phone className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
                  <span>{item.name}</span>
                  {dialable ? (
                    <a
                      href={`tel:${item.phone.replace(/-/g, '')}`}
                      className="font-semibold underline underline-offset-2"
                    >
                      {item.phone}
                    </a>
                  ) : (
                    <span className="font-semibold">{item.phone}</span>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="text-xs opacity-80">
            知心不能替代专业帮助；如果身边有人可以陪你，现在就告诉他们。
          </p>
        </div>
      </div>
    </div>
  );
}
