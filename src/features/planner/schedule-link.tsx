import { router } from 'expo-router';
import { useTheme } from '@/themes';
import { Button } from '../quests/controls';

export function ScheduleLink({ disabled = false }: { disabled?: boolean }) {
  const { label } = useTheme();
  return (
    <Button
      title={label('hoursSettings')}
      disabled={disabled}
      onPress={() => router.push('/profile?section=schedule')}
    />
  );
}
