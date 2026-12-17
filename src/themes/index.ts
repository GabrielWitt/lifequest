import { Platform } from 'react-native';
import { actions, palettes } from '@/design/tokens';
import { questTranslator, translator } from '@/locales';
import { useSession } from '@/features/demo/session';
export function usePreferences() {
  const useStore = useSession((s) => s.active.preferences);
  return useStore();
}
export function useTheme() {
  const { theme, mode, language } = usePreferences().current;
  const [background, surface, text, muted, primary, gold, border] =
    palettes[theme][mode];
  const fantasy = theme === 'fantasy';
  const t = translator(language);
  const fontFamily = fantasy
    ? Platform.select({
        ios: 'Georgia',
        web: 'Georgia, serif',
        default: 'serif',
      })
    : undefined;
  return {
    errorColor: actions.error[mode],
    label: questTranslator(language, fantasy),
    fantasy,
    background,
    surface,
    text,
    muted,
    primary,
    gold,
    border,
    t,
    language,
    fontFamily,
    radius: fantasy ? 12 : 20,
    quests: t(fantasy ? 'fantasyQuests' : 'modernQuests'),
    title: t(fantasy ? 'fantasyTitle' : 'modernTitle'),
    empty: t(fantasy ? 'fantasyEmpty' : 'modernEmpty'),
  };
}
