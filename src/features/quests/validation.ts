import {
  draft,
  type Draft,
  type Journal,
  type QuestOccurrence,
} from '../../domain/quest';
import { conflicts } from '../../engines/quests/decisions';
import type { Errors } from './field-group';
import type { Label } from '../../locales/quests';
export type Editor =
  | { kind: 'add'; date?: string }
  | {
      kind: 'single' | 'future';
      target: QuestOccurrence;
      timingOnly?: boolean;
    };
const messages: Partial<Record<keyof Draft, Label>> = {
  title: 'invalidTitle',
  description: 'invalidDescription',
  duration: 'invalidDuration',
  every: 'invalidEvery',
  weekdays: 'chooseDays',
  until: 'invalidUntil',
  date: 'invalidDate',
  end: 'invalidRange',
};
export function validateForm(
  data: Draft,
  editor: Editor,
  today: string,
  book?: Journal,
) {
  const normalized = {
    ...data,
    start: data.timing === 'flexible' ? undefined : data.start,
    end: data.timing === 'range' ? data.end : undefined,
    until:
      data.repeat === 'once' ||
      (editor.kind === 'single' && editor.target.snapshot.repeat !== 'once')
        ? undefined
        : data.until,
    every: data.repeat === 'interval' ? data.every : 2,
  };
  const result = draft.safeParse(normalized);
  const errors: Errors = {};
  if (!result.success)
    for (const issue of result.error.issues) {
      const key = issue.path[0] as keyof Draft & Label;
      errors[key] = messages[key] ?? 'fieldRequired';
    }
  if (data.timing !== 'flexible' && !data.start) errors.start = 'fieldRequired';
  if (data.timing === 'range' && !data.end) errors.end = 'fieldRequired';
  if (data.repeat !== 'once' && !data.date) errors.date = 'fieldRequired';
  if (
    editor.kind === 'future' &&
    (!data.date || data.date < (editor.target.localDate ?? today))
  )
    errors.date = 'invalidDate';
  if (editor.kind === 'single' && data.date && data.repeat !== 'once') {
    if (data.date < today) errors.date = 'invalidDate';
    else if (
      book &&
      editor.target.snapshot.repeat !== 'once' &&
      editor.target.localDate !== data.date &&
      conflicts(book, editor.target, data.date)
    )
      errors.date = 'collision';
  }
  return { errors, parsed: result.success ? result.data : undefined };
}
