import { useState } from 'react';
import { Page, Card } from '@/components/page';
import { useJournal } from '@/features/quests/store';
import { Copy } from '@/features/quests/controls';
import { Planner, PlanControls, type Mode } from '@/features/planner/planner';
import { Problem } from '@/features/planner/common';
import { useTheme } from '@/themes';
export default function Companion() {
  const { t, label } = useTheme();
  const { book, today } = useJournal();
  const [mode, launch] = useState<Mode>();
  if (book && mode)
    return (
      <Planner
        initialDay={today}
        book={book}
        mode={mode}
        close={() => launch(undefined)}
      />
    );
  return (
    <Page title={t('companion')}>
      <Card title={label('rulesMode')}>
        {book ? (
          <PlanControls book={book} day={today} launch={launch} />
        ) : (
          <Problem />
        )}
      </Card>
      <Copy>{label('chatLater')}</Copy>
    </Page>
  );
}
