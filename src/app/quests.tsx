import { Page, Pending } from '@/components/page';
import { useTheme } from '@/themes';
export default function Screen() {
  const theme = useTheme();
  const { t } = theme;
  return (
    <Page title={theme.quests}>
      <Pending name="quests" detail={t('questsDetail')} />
    </Page>
  );
}
