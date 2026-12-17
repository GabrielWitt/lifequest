import { useState } from 'react';
import { Card } from '../../components/page';
import { localDay, shift } from '../../engines/recurrence/dates';
import { useTheme } from '../../themes';
import { Button, Copy } from '../quests/controls';
import { DateField } from '../quests/pickers';
import { useJournal } from '../quests/store';
import { alex, adventureDrafts, mondayOf, referenceWeek } from './adventure';
import { switchSession, useSession } from './session';

export function DemoPanel() {
  const {
    active: { adventure },
    switching,
    failed,
  } = useSession();
  const { busy, today } = useJournal();
  const { t, language } = useTheme();
  const [monday, setWeek] = useState(adventure?.monday ?? referenceWeek);
  const zone =
    adventure?.zone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const disabled = switching || busy || !today;
  return (
    <Card title={t('demoMode')}>
      <Copy>
        {alex.name} · {t('demoLevel')} {alex.level}
      </Copy>
      <Copy>{t('demoBio')}</Copy>
      <Copy>{t('demoInfo')}</Copy>
      <Copy>{t('demoPrivacy')}</Copy>
      <Copy>
        {monday} — {shift(monday, 6)} · {zone}
      </Copy>
      <Copy>
        {adventureDrafts(monday, language).length} {t('demoCount')}
      </Copy>
      {today && (
        <DateField
          name="date"
          optional={false}
          value={monday}
          set={(day) => {
            if (day) setWeek(mondayOf(day));
          }}
        />
      )}
      <Button
        title={t('currentWeek')}
        onPress={() => setWeek(mondayOf(localDay(zone)))}
      />
      {failed && <Copy>{t('error')}</Copy>}
      <Button
        selected={!adventure}
        title={t('startDemo')}
        disabled={disabled || !!adventure}
        onPress={() => void switchSession({ monday, zone, language })}
      />
      <Button
        title={t('resetDemo')}
        disabled={disabled || !adventure}
        onPress={() => void switchSession({ monday, zone, language })}
      />
      <Button
        title={t('exitDemo')}
        disabled={switching || busy || !adventure}
        onPress={() => void switchSession()}
      />
    </Card>
  );
}
