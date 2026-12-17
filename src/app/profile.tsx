import { DemoPanel } from '@/features/demo/panel';
import { useSession } from '@/features/demo/session';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { Schedule } from '@/features/planner/schedule';
import { useJournal } from '@/features/quests/store';
import { ScheduleLink } from '@/features/planner/schedule-link';

import { Page, Pending } from '@/components/page';
import { useTheme } from '@/themes';
export default function Screen() {
  const demo = useSession((s) => s.active.adventure);
  const theme = useTheme();
  const { t } = theme;
  const { section } = useLocalSearchParams<{ section?: string }>();
  const book = useJournal().book;
  if (book && section === 'schedule')
    return (
      <Schedule
        initial={book.planning.settings}
        revision={book.revision}
        close={() =>
          router.canGoBack() ? router.back() : router.replace('/profile')
        }
      />
    );
  return (
    <Page title={t('profile')}>
      <ScheduleLink disabled={!book} />
      <DemoPanel />
      {!demo && <Pending name="profile" detail={t('profileDetail')} />}
      <Link
        href="/settings"
        style={{ color: theme.text, paddingVertical: 16, fontWeight: 'bold' }}
      >
        {t('settings')} →
      </Link>
    </Page>
  );
}
