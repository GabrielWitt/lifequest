import type { Label } from '../../locales/quests';
import { changed } from '../../engines/quests/decisions';
import { create } from 'zustand';
import type { Journal } from '../../domain/quest';
import type {
  JournalCommand as Command,
  journalRepository,
} from '../../storage/journal';
function success(command: Command): Label {
  switch (command.kind) {
    case 'checkIn':
      return 'energySaved';
    case 'saveHours':
      return 'hoursSaved';
    case 'applyPlan':
      return 'planApplied';
    case 'rejectPlan':
      return 'planRejected';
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
  problem?: Label;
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
      set({ busy: true, error: false, problem: undefined });
      try {
        const result =
          command && book
            ? await repository.commit(book, command)
            : await repository.load();
        set({ ...result, busy: false });
        if (command && command.kind !== 'generatePlan')
          notify(success(command));
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : '';
        const problem =
          message === 'stale' || message === 'conflict'
            ? 'stale'
            : message === 'pauseOverlap' ||
                message === 'invalidZone' ||
                message === 'energyLimit' ||
                message === 'invalidSlot' ||
                message === 'planOverlap' ||
                message === 'needsHours' ||
                message === 'pastDay'
              ? message
              : undefined;
        set({ busy: false, error: true, problem });
        if (command) notify('errorToast');
        return false;
      }
    },
  }));
}
