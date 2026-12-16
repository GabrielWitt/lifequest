import type { Label } from '../../locales/quests';
import { changed } from '../../engines/quests/decisions';
import { create } from 'zustand';
import type { Journal } from '../../domain/quest';
import type { Command } from '../../engines/quests';
import type { journalRepository } from '../../storage/journal';
function success(command: Command): Label {
  switch (command.kind) {
    case 'add':
      return 'createdToast';
    case 'archive':
      return 'archivedToast';
    case 'skip':
      return 'skippedToast';
    case 'postpone':
      return 'postponedToast';
    case 'complete':
      return 'completedToast';
    case 'cancelOccurrence':
      return 'cancelledToast';
    case 'single':
    case 'future':
      return changed(command.target, command.data)
        ? 'rescheduledToast'
        : 'updatedToast';
    default:
      return 'updatedToast';
  }
}

interface State {
  book?: Journal;
  today: string;
  busy: boolean;
  error: boolean;
  run(command?: Command): Promise<boolean>;
}
export function createJournalStore(
  repository: ReturnType<typeof journalRepository>,
  notify: (key: Label) => void,
) {
  return create<State>((set, get) => ({
    today: '',
    busy: false,
    error: false,
    async run(command) {
      const { book, busy } = get();
      if (busy || (!book && command)) return false;
      set({ busy: true, error: false });
      try {
        const result =
          command && book
            ? await repository.commit(book, command)
            : await repository.load();
        set({ ...result, busy: false });
        if (command) notify(success(command));
        return true;
      } catch {
        set({ busy: false, error: true });
        if (command) notify('errorToast');
        return false;
      }
    },
  }));
}
