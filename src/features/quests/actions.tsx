import { useState } from 'react';
import type { QuestOccurrence } from '@/domain/quest';
import { open, canComplete } from '@/engines/quests';
import { useTheme } from '@/themes';
import { Button, Copy, Row } from './controls';
import { Dialog } from './dialog';
import { DecisionDialog } from './decision-dialog';
import type { Editor } from './validation';
import { useJournal } from './store';

export function QuestActions({
  row,
  edit,
}: {
  row: QuestOccurrence;
  edit: (editor: Editor) => void;
}) {
  const { label } = useTheme();
  const { today, busy, run } = useJournal();
  const [expanded, toggle] = useState(false);
  const [dialog, show] = useState<'skip' | 'archive' | 'cancelOccurrence'>();
  const close = () => show(undefined);
  const habit = row.snapshot.repeat !== 'once';
  function reschedule() {
    close();
    edit({ kind: 'single', target: row, timingOnly: true });
  }
  return (
    <>
      {open(row) && (
        <>
          {habit && !canComplete(row, today) && <Copy>{label('locked')}</Copy>}
          <Row>
            {row.status === 'pending' && canComplete(row, today) && (
              <Button
                disabled={busy}
                title={label('begin')}
                onPress={() => void run({ kind: 'begin', target: row })}
              />
            )}
            <Button title={label('skip')} onPress={() => show('skip')} />
            <Button
              title={label('editQuest') + (expanded ? ' ▴' : ' ▾')}
              accessibilityLabel={label('editQuest')}
              expanded={expanded}
              tone="edit"
              onPress={() => toggle(!expanded)}
            />
          </Row>
          {expanded && (
            <Row>
              <Button
                title={label(habit ? 'single' : 'edit')}
                tone="edit"
                onPress={() => edit({ kind: 'single', target: row })}
              />
              {habit ? (
                <Button
                  title={label('future')}
                  tone="edit"
                  onPress={() => edit({ kind: 'future', target: row })}
                />
              ) : (
                <Button
                  title={label('reschedule')}
                  tone="edit"
                  onPress={reschedule}
                />
              )}
              {habit && (
                <Button
                  title={label('cancelOccurrence')}
                  tone="danger"
                  onPress={() => show('cancelOccurrence')}
                />
              )}
            </Row>
          )}
        </>
      )}
      {(expanded || !open(row)) && (
        <Button
          title={label('archive')}
          tone="danger"
          onPress={() => show('archive')}
        />
      )}
      {dialog === 'skip' ? (
        <DecisionDialog row={row} close={close} reschedule={reschedule} />
      ) : (
        dialog && (
          <Dialog title={label(dialog)} close={close}>
            <Copy>
              {label(dialog === 'archive' ? 'archivePrompt' : 'cancelPrompt')}
            </Copy>
            <Button
              title={label('accept')}
              disabled={busy}
              tone="danger"
              onPress={async () => {
                if (await run({ kind: dialog, target: row })) close();
              }}
            />
          </Dialog>
        )
      )}
    </>
  );
}
