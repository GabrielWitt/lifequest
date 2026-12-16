import { expect, jest, test } from "@jest/globals";
import { review } from '../src/ai/core';
import { DeterministicProvider } from '../src/ai/providers';
import { layoutFor, palettes } from '../src/design/tokens';
import { translator } from '../src/locales';
import {
  createPreferenceStore,
  preferenceRepository,
} from '../src/storage/preferences';

test('selects compact, tablet and desktop navigation', () => {
  expect([320, 390, 768, 1024, 1440].map(layoutFor)).toEqual([
    'bottom',
    'bottom',
    'rail',
    'sidebar',
    'sidebar',
  ]);
});
test('universes and languages have distinct presentation', () => {
  expect(palettes.modern.dark).not.toEqual(palettes.fantasy.dark);
  expect(translator('es')('today')).toBe('Hoy');
  expect(translator('en')('today')).toBe('Today');
});
test('rapid updates persist only preferences in order', async () => {
  let raw: string | null = null;
  const repository = preferenceRepository({
    read: async () => raw,
    write: async (value) => {
      raw = value;
    },
  });
  const state = createPreferenceStore(repository).getState();
  await state.hydrate();
  await Promise.all([
    state.update({ theme: 'modern' }),
    state.update({ language: 'en' }),
  ]);
  expect(await repository.load()).toEqual({
    language: 'en',
    mode: 'light',
    theme: 'modern',
  });
});
test('corrupt data and unavailable storage keep session usable', async () => {
  const store = createPreferenceStore(
    preferenceRepository({
      read: async () => '{',
      write: async () => {
        throw Error();
      },
    }),
  );
  await store.getState().hydrate();
  expect(store.getState()).toMatchObject({ ready: true, error: true });
  await store.getState().update({ mode: 'dark' });
  expect(store.getState()).toMatchObject({
    error: true,
    current: { mode: 'dark' },
  });
});
test('only approved proposals pass', async () => {
  const provider = new DeterministicProvider();
  expect(
    await review(provider, { urgent: false }, async () => false),
  ).toBeNull();
  expect(
    await review(provider, { urgent: true }, async (change) =>
      Object.isFrozen(change),
    ),
  ).toEqual({ action: 'suggestPriority', priority: 'high' });
});
test('invalid changes never reach approval', async () => {
  const approve = jest.fn(async () => true);
  await expect(
    review(
      {
        suggest: async () => ({
          action: 'suggestPriority',
          priority: 'high',
          delete: true,
        }),
      },
      { urgent: true },
      approve,
    ),
  ).rejects.toThrow();
  expect(approve).not.toHaveBeenCalled();
});
