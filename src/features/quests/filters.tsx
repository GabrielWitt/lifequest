import { useState } from 'react';
import {
  categories,
  statuses,
  priorities,
  type QuestOccurrence,
} from '@/domain/quest';
import { useTheme } from '@/themes';
import { Options, Button, Field } from './controls';
export function useFilters() {
  const { label } = useTheme();
  const [visible, toggle] = useState(false);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'all' | (typeof statuses)[number]>(
    'all',
  );
  const [category, setCategory] = useState<'all' | (typeof categories)[number]>(
    'all',
  );
  const [priority, setPriority] = useState<'all' | (typeof priorities)[number]>(
    'all',
  );
  function matches(o: QuestOccurrence) {
    const q = o.snapshot;
    return (
      (status === 'all' || o.status === status) &&
      (category === 'all' || q.category === category) &&
      (priority === 'all' || q.priority === priority) &&
      [q.title, q.description]
        .join(' ')
        .toLowerCase()
        .includes(search.trim().toLowerCase())
    );
  }
  return {
    matches,
    controls: (
      <>
        <Field name="search" value={search} set={setSearch} />
        <Button
          title={label('filters')}
          selected={
            visible || [status, category, priority].some((k) => k !== 'all')
          }
          onPress={() => toggle(!visible)}
        />
        {visible && (
          <>
            <Options
              name="state"
              items={['all', ...statuses]}
              value={status}
              set={setStatus}
            />
            <Options
              name="category"
              items={['all', ...categories]}
              value={category}
              set={setCategory}
            />
            <Options
              name="priority"
              items={['all', ...priorities]}
              value={priority}
              set={setPriority}
            />
          </>
        )}
      </>
    ),
  };
}
