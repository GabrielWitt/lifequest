import { blank, dateSchema, migrate, type Draft } from '../../domain/quest';
import { apply, emptyJournal } from '../../engines/quests';
import { localDay, shift, weekday } from '../../engines/recurrence/dates';
import type { JournalStorage } from '../../storage/contracts';

export const referenceWeek = '2026-12-14';
export const alex = { name: 'Alex', level: 1 } as const;
export const mondayOf = (day: string) => shift(day, -((weekday(day) + 6) % 7));
type Language = 'es' | 'en';
export function adventureDrafts(monday: string, language: Language) {
  const end = shift(monday, 6);
  const tasks: Draft[] = [];
  function task(
    offset: number,
    es: string,
    en: string,
    category: Draft['category'],
    options: Partial<Draft> = {},
  ) {
    tasks.push({
      ...blank(shift(monday, offset)),
      title: language === 'es' ? es : en,
      category,
      ...options,
    });
  }
  const daily = { repeat: 'daily', until: end } as const;
  task(0, 'Oración y reflexión', 'Prayer and reflection', 'spiritual', {
    ...daily,
    timing: 'exact',
    start: '07:30',
    duration: 15,
    difficulty: 'trivial',
  });
  task(0, 'Pasear con las mascotas', 'Walk the pets', 'vitality', {
    ...daily,
    timing: 'range',
    start: '17:00',
    end: '19:00',
    difficulty: 'easy',
  });
  task(0, 'Escribir en el diario', 'Write a journal entry', 'wisdom', {
    ...daily,
    duration: 10,
    required: false,
  });
  task(
    0,
    'Buscar vacantes de software',
    'Find software openings',
    'resources',
    { repeat: 'workdays', until: end, priority: 'high', duration: 45 },
  );
  task(
    0,
    'Programar el proyecto personal',
    'Code a personal project',
    'mastery',
    {
      repeat: 'interval',
      every: 2,
      until: end,
      difficulty: 'hard',
      duration: 90,
    },
  );
  task(0, 'Actualizar el portafolio', 'Update portfolio', 'mastery', {
    priority: 'urgent',
  });
  task(1, 'Estudiar redes neuronales', 'Study neural networks', 'wisdom', {
    duration: 60,
    context: 'study',
  });
  task(2, 'Grabar un video', 'Record a video', 'mastery', {
    timing: 'exact',
    start: '15:00',
    duration: 60,
  });
  task(3, 'Enviar candidatura', 'Submit job application', 'resources', {
    priority: 'urgent',
    deadline: shift(monday, 3),
  });
  task(4, 'Editar el video', 'Edit the video', 'mastery', { duration: 75 });
  task(5, 'Cita con mi pareja', 'Date with my partner', 'fellowship', {
    timing: 'exact',
    start: '19:00',
    duration: 90,
  });
  task(6, 'Preparar comidas', 'Prepare meals', 'survival', {
    required: false,
    duration: 60,
  });
  return tasks;
}
export interface Adventure {
  monday: string;
  zone: string;
  language: Language;
}
export function seedAdventure(
  { monday, zone, language }: Adventure,
  now: Date,
) {
  if (weekday(dateSchema.parse(monday)) !== 1) throw Error('week');
  const today = localDay(zone, now);
  const book = emptyJournal(zone);
  const days = [0, 1, 2, 3, 4, 5, 6];
  book.planning.settings.rules = [
    { days, kind: 'activeTime', purpose: 'personal', from: 420, to: 1320 },
    { days, kind: 'availableTime', purpose: 'personal', from: 420, to: 1320 },
    { days, kind: 'breakTime', purpose: 'meal', from: 720, to: 780 },
    { days: [2, 4], kind: 'study', purpose: 'study', from: 540, to: 660 },
    {
      days: [],
      date: shift(monday, 6),
      kind: 'restDay',
      purpose: 'personal',
      from: 0,
      to: 1440,
    },
  ];
  book.planning.dailyEnergy = {
    [monday]: 'high',
    [shift(monday, 2)]: 'low',
    [shift(monday, 3)]: 'normal',
  };
  return adventureDrafts(monday, language).reduce(
    (journal, data) =>
      apply(journal, { kind: 'add', data }, today, now.toISOString()),
    book,
  );
}
export async function replaceAdventure(
  storage: JournalStorage,
  options: Adventure,
  now: Date,
) {
  const raw = await storage.readJournal();
  const revision = raw === null ? 0 : migrate(JSON.parse(raw)).revision;
  const book = seedAdventure(options, now);
  book.revision = revision + 1;
  if (!(await storage.compareAndSet(revision, JSON.stringify(book))))
    throw Error('conflict');
}
