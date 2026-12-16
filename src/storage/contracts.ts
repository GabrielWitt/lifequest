import type {
  Character,
  EpicQuest,
  ExperienceTransaction,
  MemoryPreference,
  Milestone,
  Quest,
  QuestOccurrence,
  UserPreferences,
} from '../domain/models';

export interface Repository<T> {
  find(id: string): Promise<T | null>;
  save(entity: T): Promise<void>;
}
export interface PreferenceStorage {
  read(): Promise<string | null>;
  write(value: string): Promise<void>;
}
export interface Repositories {
  preferences: {
    load(): Promise<UserPreferences>;
    save(value: UserPreferences): Promise<void>;
  };
  characters: Repository<Character>;
  quests: Repository<Quest>;
  occurrences: Repository<QuestOccurrence>;
  epics: Repository<EpicQuest>;
  milestones: Repository<Milestone>;
  experience: { appendOnce(entry: ExperienceTransaction): Promise<boolean> };
  memory: Repository<MemoryPreference>;
}

export interface JournalStorage {
  readJournal(): Promise<string | null>;
  compareAndSet(revision: number, value: string): Promise<boolean>;
}
