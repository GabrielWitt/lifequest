import { create } from 'zustand';
import { createNotices } from '../../components/notices';
import { journalRepository } from '../../storage/journal';
import { journalStorage, local, demoStorage } from '../../storage/local';
import {
  createPreferenceStore,
  preferenceRepository,
} from '../../storage/preferences';
import { createJournalStore } from '../quests/journal-store';
import { replaceAdventure, type Adventure } from './adventure';

function session(
  adventure?: Adventure,
  initial?: import('../../domain/models').UserPreferences,
) {
  const notices = createNotices();
  const journal = createJournalStore(
    journalRepository(adventure ? demoStorage : journalStorage),
    notices.getState().show,
  );
  const preferences = createPreferenceStore(
    initial
      ? {
          load: async () => ({ ...initial }),
          save: async () => {},
        }
      : preferenceRepository(local),
  );
  return { journal, preferences, notices, adventure };
}
const personal = session();
interface SessionState {
  active: ReturnType<typeof session>;
  switching: boolean;
  failed: boolean;
  generation: number;
}
export const useSession = create<SessionState>(() => ({
  active: personal,
  switching: false,
  failed: false,
  generation: 0,
}));
export async function switchSession(options?: Adventure) {
  const { switching, generation, active } = useSession.getState();
  if (switching || active.journal.getState().busy) return;
  useSession.setState({ switching: true, failed: false });
  try {
    if (options) await replaceAdventure(demoStorage, options, new Date());
    const next = options
      ? session(options, active.preferences.getState().current)
      : personal;
    active.notices.getState().dismiss();
    useSession.setState({ active: next, generation: generation + 1 });
  } catch {
    useSession.setState({ failed: true });
  } finally {
    useSession.setState({ switching: false });
  }
}
