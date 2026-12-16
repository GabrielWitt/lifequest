import { journalRepository } from '@/storage/journal';
import { journalStorage } from '@/storage/local';
import { useNotices } from '@/components/notices';
import { createJournalStore } from './journal-store';
export const useJournal = createJournalStore(
  journalRepository(journalStorage),
  useNotices.getState().show,
);
