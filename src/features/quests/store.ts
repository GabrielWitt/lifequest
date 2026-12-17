import { useSession } from '../demo/session';
export function useJournal() {
  const useStore = useSession((s) => s.active.journal);
  return useStore();
}
