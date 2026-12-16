import { migrate, type Journal } from '../domain/quest';
import { apply, emptyJournal, type Command } from '../engines/quests';
import { localDay, shift } from '../engines/recurrence/dates';
import type { JournalStorage } from './contracts';

export function journalRepository(storage: JournalStorage) {
  async function commit(
    book: Journal,
    command?: Command,
    now = new Date(),
    upgrade = false,
  ) {
    const today = localDay(book.zone, now);
    if (!upgrade && !command && book.closedThrough === shift(today, -1))
      return { book, today };
    const next = apply(book, command, today, now.toISOString());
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
      return commit(
        book,
        undefined,
        new Date(),
        !!saved &&
          typeof saved === 'object' &&
          'version' in saved &&
          saved.version === 1,
      );
    },
  };
}
