import { recoverPaused } from '../engines/planner/pauses';
import { migrate, type Journal } from '../domain/quest';
import { planning } from '../domain/planning';
import {
  handlePlanning,
  type PlanningCommand,
} from '../engines/planner/service';
import { apply, emptyJournal, type Command } from '../engines/quests';
import { localDay, shift } from '../engines/recurrence/dates';
import type { JournalStorage } from './contracts';

export type JournalCommand = Command | PlanningCommand;
function planningCommand(c: JournalCommand): c is PlanningCommand {
  return [
    'checkIn',
    'saveHours',
    'generatePlan',
    'applyPlan',
    'rejectPlan',
  ].includes(c.kind);
}
export function journalRepository(storage: JournalStorage) {
  async function commit(
    book: Journal,
    command?: JournalCommand,
    now = new Date(),
    upgrade = false,
  ) {
    const today = localDay(book.zone, now);
    if (!upgrade && !command && book.closedThrough === shift(today, -1))
      return { book, today };
    const isPlan = command && planningCommand(command);
    let next = apply(
      book,
      isPlan ? undefined : command,
      today,
      now.toISOString(),
    );
    if (isPlan) {
      if (command.kind === 'applyPlan' || command.kind === 'rejectPlan') {
        const raw = await storage.readJournal();
        if (!raw) throw Error('stale');
        const persisted = migrate(JSON.parse(raw));
        if (
          persisted.revision !== book.revision ||
          persisted.closedThrough !== next.closedThrough
        )
          throw Error('stale');
        next = persisted;
      }
      next = handlePlanning(next, command, now);
      next.planning = planning.parse(next.planning);
    } else if (next.planning.latest?.status === 'proposed') {
      const plan = next.planning.latest;
      next.planning = {
        ...next.planning,
        latest: { ...plan, status: 'stale' },
        feedback: [
          ...next.planning.feedback,
          { at: now.toISOString(), kind: 'stale', planId: plan.id },
        ],
      };
    }
    next.revision++;
    if (!(await storage.compareAndSet(book.revision, JSON.stringify(next))))
      throw Error('conflict');
    return { book: next, today };
  }
  return {
    commit,
    async load() {
      const raw = await storage.readJournal();
      const saved: unknown = raw === null ? null : JSON.parse(raw);
      const book =
        raw === null
          ? emptyJournal(Intl.DateTimeFormat().resolvedOptions().timeZone)
          : migrate(saved);
      const now = new Date();
      const restored = recoverPaused(book, localDay(book.zone, now));
      const upgrade =
        !!saved &&
        typeof saved === 'object' &&
        'version' in saved &&
        (saved.version === 1 ||
          !('planning' in saved) ||
          (!!saved.planning &&
            typeof saved.planning === 'object' &&
            'version' in saved.planning &&
            (saved.planning.version === 1 ||
              !('restVersion' in saved.planning))));
      return commit(restored, undefined, now, upgrade || book !== restored);
    },
  };
}
