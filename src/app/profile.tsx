import { Link } from 'expo-router';
import { Page, Pending } from '@/components/page';
import { useTheme } from '@/themes';
export default function Screen() {
  const theme = useTheme();
  const { t } = theme;
  return (
    <Page title={t('profile')}>
      <Pending name="profile" detail={t('profileDetail')} />
      <Link
        href="/settings"
        style={{ color: theme.text, paddingVertical: 16, fontWeight: 'bold' }}
      >
        {t('settings')} →
      </Link>
    </Page>
  );
}
