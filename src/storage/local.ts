import { openDatabaseAsync } from 'expo-sqlite';
import type { JournalStorage, PreferenceStorage } from './contracts';

async function open() {
  const database = await openDatabaseAsync('lifequest.db');
  await database.execAsync(
    'CREATE TABLE IF NOT EXISTS preferences (id INTEGER PRIMARY KEY, value TEXT NOT NULL)',
  );
  const version = await database.getFirstAsync<{ user_version: number }>(
    'PRAGMA user_version',
  );
  if (version?.user_version === 0) {
    await database.withExclusiveTransactionAsync(async (tx) => {
      await tx.execAsync(
        'CREATE TABLE IF NOT EXISTS quest_journal(id INTEGER PRIMARY KEY, revision INTEGER NOT NULL, value TEXT NOT NULL); PRAGMA user_version=1',
      );
    });
  }
  return database;
}
let connection: ReturnType<typeof open> | undefined;
const database = () =>
  (connection ??= open().catch((error) => {
    connection = undefined;
    throw error;
  }));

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

function journalFor(key: 1 | 2): JournalStorage {
  return {
    async readJournal() {
      const db = await database();
      const row = await db.getFirstAsync<{ value: string }>(
        'SELECT value FROM quest_journal WHERE id=?',
        key,
      );
      return row?.value ?? null;
    },
    async compareAndSet(revision, value) {
      const db = await database();
      const result =
        revision === 0
          ? await db.runAsync(
              'INSERT OR IGNORE INTO quest_journal(id,revision,value) VALUES(?,1,?)',
              key,
              value,
            )
          : await db.runAsync(
              'UPDATE quest_journal SET revision=revision+1,value=? WHERE id=? AND revision=?',
              value,
              key,
              revision,
            );
      return result.changes === 1;
    },
  };
}
export const journalStorage = journalFor(1);
export const demoStorage = journalFor(2);
