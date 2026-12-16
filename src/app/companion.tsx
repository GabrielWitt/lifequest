import { Page, Pending } from '@/components/page';
import { useTheme } from '@/themes';
export default function Screen() {
  const theme = useTheme();
  const { t } = theme;
  return (
    <Page title={t('companion')}>
      <Pending name="companion" detail={t('companionDetail')} />
    </Page>
  );
}
