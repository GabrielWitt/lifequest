import { contexts } from '@/domain/planning';
import { useState, useRef } from 'react';
import { Text, type View, type ScrollView, Keyboard } from 'react-native';
import { Page, Card } from '@/components/page';
import { useTheme } from '@/themes';
import {
  blank,
  categories,
  levels,
  patterns,
  timings,
  priorities,
  rewards,
  requiredField,
  type Draft,
} from '@/domain/quest';
import type { Label } from '@/locales/quests';
import { Button, Copy, Field, Options, Row } from './controls';
import { useJournal } from './store';

import { DateField, TimeField } from './pickers';
import { FieldGroup, FieldRules } from './field-group';
import { validateForm, type Editor } from './validation';
export type { Editor } from './validation';
function initial(editor: Editor) {
  if (editor.kind === 'add') return blank(editor.date);
  return { ...editor.target.snapshot, date: editor.target.localDate };
}
export function Form({ editor, close }: { editor: Editor; close: () => void }) {
  const { label, fantasy, language, errorColor } = useTheme();
  const { run, busy, error, today, book } = useJournal();
  const [data, setData] = useState<Draft>(() => initial(editor));
  const [submitted, submit] = useState(false);
  const { errors, parsed } = validateForm(data, editor, today, book);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const nodes = useRef(new Map<Label, React.ComponentRef<typeof View>>());
  const patch = (change: Partial<Draft>) =>
    setData((current) => ({ ...current, ...change }));
  const locked =
    editor.kind === 'single' && editor.target.snapshot.repeat !== 'once';
  const timingOnly = editor.kind === 'single' && editor.timingOnly;
  const title = timingOnly
    ? label('reschedule')
    : editor.kind === 'add'
      ? label(fantasy ? 'add' : 'addTask')
      : label('edit');
  async function save() {
    submit(true);
    if (!parsed || Object.keys(errors).length) {
      Keyboard.dismiss();
      requestAnimationFrame(() => {
        const first = [...nodes.current.keys()].find((key) => errors[key]);
        if (!first) return;
        const node = nodes.current.get(first);
        const inner = scroll.current?.getInnerViewRef?.();
        if (inner)
          node?.measureLayout(inner, (_, y) =>
            scroll.current?.scrollTo({
              y: Math.max(0, y - 12),
              animated: false,
            }),
          );
      });
      return;
    }
    if (await run({ ...editor, data: parsed })) close();
  }
  return (
    <FieldRules.Provider
      value={{
        errors: submitted ? errors : {},
        required: (key) =>
          key === 'importance' ||
          ((key in data || ['start', 'end', 'date'].includes(key)) &&
            requiredField(key as keyof Draft, data)),
        register: (key, node) => {
          if (node) nodes.current.set(key, node);
          else nodes.current.delete(key);
        },
      }}
    >
      <Page scrollRef={scroll} title={title}>
        <Row>
          <Button title={label('cancel')} onPress={close} />
        </Row>
        {!timingOnly && (
          <Card title={label('details')}>
            <Field
              name="title"
              value={data.title}
              set={(title) => patch({ title })}
            />
            <Field
              name="description"
              multiline
              value={data.description}
              set={(description) => patch({ description })}
            />
            <Options
              name="questContext"
              items={contexts}
              value={data.context}
              set={(context) => patch({ context })}
            />
            <Options
              name="category"
              items={categories}
              value={data.category}
              set={(category) => patch({ category })}
            />
            <Options
              name="difficulty"
              items={levels}
              value={data.difficulty}
              set={(difficulty) => patch({ difficulty })}
            />
            <Copy>
              {label('potential')} · {rewards[data.difficulty]}
            </Copy>
            <Options
              name="priority"
              items={priorities}
              value={data.priority}
              set={(priority) => patch({ priority })}
            />
            <Field
              name="duration"
              numeric
              value={String(data.duration || '')}
              set={(v) => patch({ duration: Number(v), estimated: false })}
            />
            {data.estimated && <Copy>{label('estimated')}</Copy>}
            <FieldGroup name="importance">
              <Row>
                {(['required', 'optional'] as const).map((key) => (
                  <Button
                    key={key}
                    title={label(key)}
                    selected={data.required === (key === 'required')}
                    onPress={() => patch({ required: key === 'required' })}
                  />
                ))}
              </Row>
            </FieldGroup>
          </Card>
        )}
        <Card title={label('timing')}>
          {!timingOnly && (
            <DateField
              name="deadline"
              optional
              value={data.deadline}
              set={(deadline) => patch({ deadline })}
            />
          )}
          {editor.kind === 'future' && <Copy>{label('seriesHint')}</Copy>}
          <DateField
            name="date"
            optional={data.repeat === 'once' && editor.kind !== 'future'}
            value={data.date}
            set={(date) => patch({ date })}
          />
          <Options
            name="timing"
            items={timings}
            value={data.timing}
            set={(timing) => patch({ timing, window: undefined })}
          />
          {data.timing !== 'flexible' && (
            <TimeField
              name="start"
              value={data.start}
              set={(start) => patch({ start, window: undefined })}
            />
          )}
          {data.timing === 'range' && (
            <TimeField
              name="end"
              value={data.end}
              set={(end) => patch({ end })}
            />
          )}
          {!locked && !timingOnly && (
            <>
              <Options
                name="repeat"
                items={
                  editor.kind === 'future'
                    ? patterns.filter((value) => value !== 'once')
                    : patterns
                }
                value={data.repeat}
                set={(repeat) => patch({ repeat })}
              />
              {data.repeat === 'interval' && (
                <Field
                  name="every"
                  numeric
                  value={String(data.every || '')}
                  set={(v) => patch({ every: Number(v) })}
                />
              )}
              {data.repeat === 'selected' && (
                <FieldGroup name="weekdays">
                  <Row>
                    {[1, 2, 3, 4, 5, 6, 0].map((n) => {
                      const checked = data.weekdays.includes(n);
                      return (
                        <Button
                          key={n}
                          title={new Date(2024, 0, 7 + n).toLocaleDateString(
                            language,
                            { weekday: 'short' },
                          )}
                          selected={checked}
                          onPress={() =>
                            patch({
                              weekdays: checked
                                ? data.weekdays.filter((d) => d !== n)
                                : [...data.weekdays, n],
                            })
                          }
                        />
                      );
                    })}
                  </Row>
                </FieldGroup>
              )}
              {data.repeat !== 'once' && (
                <DateField
                  optional
                  name="until"
                  value={data.until}
                  set={(until) => patch({ until })}
                />
              )}
            </>
          )}
        </Card>
        {submitted && Object.keys(errors).length > 0 && (
          <Text accessibilityRole="alert" style={{ color: errorColor }}>
            {label('invalid')}
          </Text>
        )}
        {error && (
          <>
            <Copy>{label('error')}</Copy>
            <Button
              title={label('retry')}
              disabled={busy}
              onPress={() => void run()}
            />
          </>
        )}
        <Row>
          <Button
            title={label(editor.kind === 'add' ? 'save' : 'confirm')}
            tone="success"
            disabled={busy}
            onPress={save}
          />
          <Button title={label('cancel')} onPress={close} />
        </Row>
      </Page>
    </FieldRules.Provider>
  );
}
