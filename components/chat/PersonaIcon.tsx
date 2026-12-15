'use client';

import { Landmark, Leaf, Mountain, Sun } from 'lucide-react';
import { PERSONA_META } from '@/lib/ai/prompts';
import type { WisemanType } from '@/lib/types';

const ICONS = {
  sun: Sun,
  leaf: Leaf,
  mountain: Mountain,
  landmark: Landmark,
} as const;

export function PersonaIcon({
  type,
  className = 'w-4 h-4',
}: {
  type: WisemanType;
  className?: string;
}) {
  const Icon = ICONS[PERSONA_META[type].icon];
  return <Icon className={className} aria-hidden="true" />;
}
