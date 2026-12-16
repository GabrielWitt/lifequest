import { openDatabaseAsync } from 'expo-sqlite';
import type { PreferenceStorage } from './contracts';

async function open() {
  const database = await openDatabaseAsync('lifequest.db');
  await database.execAsync(
    'CREATE TABLE IF NOT EXISTS preferences (id INTEGER PRIMARY KEY, value TEXT NOT NULL)',
  );
  return database;
}
let connection: ReturnType<typeof open> | undefined;
const database = () => (connection ??= open());

export const local: PreferenceStorage = {
  async read() {
    const row = await (
      await database()
    ).getFirstAsync<{ value: string }>(
      'SELECT value FROM preferences WHERE id = 1',
    );
    return row?.value ?? null;
  },
  async write(value) {
    await (
      await database()
    ).runAsync('INSERT OR REPLACE INTO preferences VALUES (1, ?)', value);
  },
};
