import { useState } from 'react';
import { useTheme } from '@/themes';
import { energies, type Energy } from '@/domain/planning';
import type { Journal } from '@/domain/quest';
import {
  budgetFor,
  getDailyContext,
  timeSummary,
} from '@/engines/planner/context';
import { needsCheck } from '@/engines/planner/service';
import { Dialog } from '../quests/dialog';
import { Button, Copy } from '../quests/controls';
import { useJournal } from '../quests/store';
import { Problem, useNow, Warning } from './common';

const icons = { low: '◔', normal: '◑', high: '◕' };
const hints = {
  low: 'lowHint',
  normal: 'normalHint',
  high: 'highHint',
} as const;

export function TodayEnergy({ day, book }: { day: string; book: Journal }) {
  const { label } = useTheme();
  const { run, busy } = useJournal();
  const [manual, open] = useState(false);
  const [offer, setOffer] = useState(false);
  const now = useNow();
  const state = book.planning;
  const automatic = needsCheck(state, day);
  const value = state.dailyEnergy[day] ?? 'normal';
  const limits = state.settings.limits;
  const ctx = getDailyContext(book, day, now, true);
  const summary = timeSummary(ctx, limits[value]);
  const title = (level: Energy) =>
    icons[level] + ' ' + label(level) + ' · ' + limits[level] + '%';
  async function save(level?: Energy) {
    if (await run({ kind: 'checkIn', day, level })) {
      open(false);
      setOffer(!!level && value !== level);
    }
  }
  return (
    <>
      <Button title={label('myEnergy')} onPress={() => open(true)} />
      <Copy>
        {title(value)} · {label(hints[value])}
      </Copy>
      {!state.dailyEnergy[day] && <Copy>{label('energyDefault')}</Copy>}
      {summary.over && <Warning name="overBudget" />}
      {offer && <Copy>{label('replanOffer')}</Copy>}
      {(manual || automatic) && (
        <Dialog
          closeTitle={automatic ? label('laterEnergy') : undefined}
          title={label('myEnergy')}
          close={() => (automatic ? void save() : open(false))}
        >
          <Copy>{label('energyHint')}</Copy>
          {ctx.hasHours ? (
            <Copy>
              {label('activeTotal')} · {ctx.progress.total} min{'\n'}
              {label('occupied')} · {summary.occupied} min{'\n'}
              {label('freeTime')} · {summary.free} min
            </Copy>
          ) : (
            <Copy>{label('needsHours')}</Copy>
          )}
          {energies.map((e) => (
            <EnergyOption
              key={e}
              title={title(e)}
              level={e}
              percent={limits[e]}
              free={ctx.hasHours ? summary.free : undefined}
              selected={state.dailyEnergy[day] === e}
              disabled={busy}
              choose={() => void save(e)}
            />
          ))}
          <Problem />
        </Dialog>
      )}
    </>
  );
}
function EnergyOption({
  title,
  level,
  percent,
  free,
  selected,
  disabled,
  choose,
}: {
  title: string;
  level: Energy;
  percent: number;
  free?: number;
  selected: boolean;
  disabled: boolean;
  choose: () => void;
}) {
  const { label } = useTheme();
  return (
    <>
      <Button
        title={title}
        selected={selected}
        disabled={disabled}
        onPress={choose}
      />
      <Copy>
        {label(hints[level])}{' '}
        {label(free === undefined ? 'exampleFree' : 'budget')} ·{' '}
        {budgetFor(free ?? 240, percent)} min
      </Copy>
    </>
  );
}
