import { create } from 'zustand';
import { preferences, type UserPreferences } from '../domain/models';
import type { PreferenceStorage, Repositories } from './contracts';

const defaults: UserPreferences = {
  theme: 'fantasy',
  mode: 'light',
  language: 'es',
};
export function preferenceRepository(
  storage: PreferenceStorage,
): Repositories['preferences'] {
  return {
    async load() {
      const raw = await storage.read();
      return raw === null ? defaults : preferences.parse(JSON.parse(raw));
    },
    save: (value) => storage.write(JSON.stringify(preferences.parse(value))),
  };
}

interface State {
  current: UserPreferences;
  ready: boolean;
  error: boolean;
  hydrate(): Promise<void>;
  update(change: Partial<UserPreferences>): Promise<void>;
}
export function createPreferenceStore(repository: Repositories['preferences']) {
  let pending = Promise.resolve();
  let started = false;
  return create<State>((set, get) => ({
    current: defaults,
    ready: false,
    error: false,
    async hydrate() {
      if (started) return;
      started = true;
      try {
        set({ current: await repository.load(), ready: true });
      } catch {
        set({ ready: true, error: true });
      }
    },
    update(change) {
      if (!get().ready) return pending;
      const current = preferences.parse({ ...get().current, ...change });
      set({ current });
      pending = pending
        .then(() => repository.save(current))
        .then(
          () => set({ error: false }),
          () => set({ error: true }),
        );
      return pending;
    },
  }));
}
