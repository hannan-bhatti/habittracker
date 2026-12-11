import { Moon, Dumbbell, Code, Heart, Brain, Target } from 'lucide-react';
import type { CategoryInfo } from '../types/habit';

const CHIP = 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700';

export const CATEGORIES: CategoryInfo[] = [
  { id: 'Prayer', label: 'Prayer', icon: Moon, badgeClass: CHIP, accent: '#2f8d80', dot: 'var(--color-cat-prayer)' },
  { id: 'Fitness', label: 'Fitness', icon: Dumbbell, badgeClass: CHIP, accent: '#c07a4a', dot: 'var(--color-cat-fitness)' },
  { id: 'Work & Study', label: 'Work & Study', icon: Code, badgeClass: CHIP, accent: '#5b7bb5', dot: 'var(--color-cat-work)' },
  { id: 'Health', label: 'Health', icon: Heart, badgeClass: CHIP, accent: '#b5606e', dot: 'var(--color-cat-health)' },
  { id: 'Mindfulness', label: 'Mindfulness', icon: Brain, badgeClass: CHIP, accent: '#8a74b0', dot: 'var(--color-cat-mind)' },
  { id: 'Personal', label: 'Personal', icon: Target, badgeClass: CHIP, accent: '#a39445', dot: 'var(--color-cat-personal)' }
];

export function categoryOf(id: string): CategoryInfo {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];
}
