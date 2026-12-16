import { Page, Pending } from '@/components/page';
import { useTheme } from '@/themes';
export default function Screen() {
  const theme = useTheme();
  const { t } = theme;
  return (
    <Page title={theme.title} hero>
      <Pending name="today" detail={t('todayDetail')} />
    </Page>
  );
}
