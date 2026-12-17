import { priorities, type QuestOccurrence } from '../../domain/quest';
import { open } from '../quests';
import { timeSlot } from '../recurrence/time';

type Compare = (a: QuestOccurrence, b: QuestOccurrence) => number;
function ascending(a?: string, b?: string) {
  if (a === b) return 0;
  if (a === undefined) return 1;
  if (b === undefined) return -1;
  return a < b ? -1 : 1;
}
const priority: Compare = (a, b) =>
  priorities.indexOf(b.snapshot.priority) -
  priorities.indexOf(a.snapshot.priority);
const deadline: Compare = (a, b) =>
  ascending(a.snapshot.deadline, b.snapshot.deadline);
const start: Compare = (a, b) => ascending(a.snapshot.start, b.snapshot.start);
const stable: Compare = (a, b) => ascending(a.id, b.id);

export function todaySections(rows: readonly QuestOccurrence[]) {
  const groups: Record<
    'urgentGroup' | 'byTime' | 'untimed' | 'history' | 'done',
    QuestOccurrence[]
  > = {
    urgentGroup: [],
    byTime: [],
    untimed: [],
    history: [],
    done: [],
  };
  for (const row of rows) {
    if (row.status === 'completed') groups.done.push(row);
    else if (!open(row)) groups.history.push(row);
    else if (row.snapshot.priority === 'urgent') groups.urgentGroup.push(row);
    else if (row.snapshot.start) groups.byTime.push(row);
    else groups.untimed.push(row);
  }
  groups.urgentGroup.sort(
    (a, b) => deadline(a, b) || start(a, b) || stable(a, b),
  );
  groups.byTime.sort((a, b) => start(a, b) || priority(a, b) || stable(a, b));
  groups.untimed.sort(
    (a, b) =>
      priority(a, b) ||
      deadline(a, b) ||
      ascending(a.snapshot.createdAt, b.snapshot.createdAt) ||
      stable(a, b),
  );
  return groups;
}

export function pastSchedule(
  row: QuestOccurrence,
  now: Date,
  slot = timeSlot(row),
) {
  if (!slot || row.status !== 'pending') return false;
  return Date.parse((slot.to ?? slot.from).instant) < now.getTime();
}
