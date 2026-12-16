import { messages, term, type Label } from './quests';
import { createInstance } from 'i18next';

const es = {
  today: 'Hoy',
  fantasyQuests: 'Misiones',
  modernQuests: 'Tareas',
  calendar: 'Calendario',
  companion: 'Asistente IA',
  profile: 'Perfil',
  settings: 'Ajustes',
  fantasyTitle: 'Tu aventura de hoy',
  modernTitle: 'Tu agenda de hoy',
  fantasyEmpty: 'Tu diario está en blanco',
  modernEmpty: 'No hay tareas para hoy',
  todayDetail: 'La planificación diaria aún no está implementada.',
  questsDetail:
    'La creación y edición de actividades aún no están implementadas.',
  calendarDetail:
    'La vista semanal y la sincronización aún no están implementadas.',
  companionDetail:
    'El chat y los cambios en tareas aún no están implementados.',
  profileDetail: 'El personaje y el progreso aún no están implementados.',
  pending: 'En desarrollo',
  local: 'Solo en este dispositivo',
  language: 'Idioma',
  universe: 'Universo',
  appearance: 'Apariencia',
  light: 'Claro',
  dark: 'Oscuro',
  error:
    'Almacenamiento local no disponible o datos inválidos. Los cambios podrían perderse.',
  rule: 'Regla local',
  urgent: 'Si una tarea es urgente, sugiero prioridad alta.',
  normal: 'Para las demás tareas sugiero prioridad normal.',
};
const en: Record<keyof typeof es, string> = {
  today: 'Today',
  fantasyQuests: 'Quests',
  modernQuests: 'Tasks',
  calendar: 'Calendar',
  companion: 'AI Companion',
  profile: 'Profile',
  settings: 'Settings',
  fantasyTitle: 'Today’s adventure',
  modernTitle: 'Today’s schedule',
  fantasyEmpty: 'Your journal is blank',
  modernEmpty: 'No tasks for today',
  todayDetail: 'Daily planning is not implemented yet.',
  questsDetail: 'Creating and editing activities is not implemented yet.',
  calendarDetail: 'Weekly view and sync are not implemented yet.',
  companionDetail: 'Chat and task changes are not implemented yet.',
  profileDetail: 'Character and progression are not implemented yet.',
  pending: 'In development',
  local: 'Only on this device',
  language: 'Language',
  universe: 'Universe',
  appearance: 'Appearance',
  light: 'Light',
  dark: 'Dark',
  error: 'Local storage unavailable or invalid data. Changes may be lost.',
  rule: 'Local rule',
  urgent: 'For urgent tasks I suggest high priority.',
  normal: 'For other tasks I suggest normal priority.',
};
const instance = createInstance();
void instance.init({
  resources: {
    es: { translation: es, quests: messages(0) },
    en: { translation: en, quests: messages(1) },
  },
  lng: 'es',
  fallbackLng: 'en',
  initAsync: false,
});
export function translator(language: 'es' | 'en') {
  return (key: keyof typeof es) => instance.t(key, { lng: language });
}

export function questTranslator(lng: 'es' | 'en', fantasy: boolean) {
  return (key: Label) => instance.t(term(key, fantasy), { lng, ns: 'quests' });
}
