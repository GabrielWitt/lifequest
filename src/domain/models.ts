import { z } from 'zod';

export const preferences = z.object({
  theme: z.enum(['fantasy', 'modern']),
  mode: z.enum(['light', 'dark']),
  language: z.enum(['es', 'en']),
});
export type UserPreferences = z.infer<typeof preferences>;
export interface Character {
  id: string;
  level: number;
  xp: number;
  hp: number;
  baseAttributes: Record<string, number>;
}
export interface Quest {
  id: string;
  title: string;
  epicId?: string;
  recurrenceId?: string;
  difficulty: 'easy' | 'medium' | 'hard';
}
export interface QuestOccurrence {
  id: string;
  questId: string;
  localDate: string;
  timeZone: string;
  status: 'pending' | 'completed' | 'missed' | 'skipped';
}
export interface EpicQuest {
  id: string;
  title: string;
  deadline?: string;
}
export interface Milestone {
  id: string;
  epicId: string;
  target: number;
  progress: number;
  unit: string;
}
export interface ExperienceTransaction {
  readonly id: string;
  readonly operationId: string;
  readonly sourceId: string;
  readonly xpDelta: number;
  readonly hpDelta: number;
  readonly occurredAt: string;
}
export interface MemoryPreference {
  id: string;
  scope: string;
  enabled: boolean;
}
