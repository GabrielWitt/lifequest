import type { PreferenceStorage, JournalStorage } from './contracts';

function transact<T>(
  name: 'preferences' | 'journal',
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore, done: (result: T) => void) => void,
) {
  return new Promise<T>((resolve, reject) => {
    const request = indexedDB.open('lifequest', 2);
    let blocked = false;
    request.onupgradeneeded = () => {
      for (const key of ['preferences', 'journal'])
        if (!request.result.objectStoreNames.contains(key))
          request.result.createObjectStore(key);
    };
    request.onerror = request.onblocked = () => {
      blocked = true;
      reject(Error('IndexedDB unavailable'));
    };
    request.onsuccess = () => {
      const db = request.result;
      try {
        if (blocked) return;
        const tx = db.transaction(name, mode);
        let result: T;
        tx.oncomplete = () => resolve(result);
        tx.onabort = () => reject(tx.error);
        run(tx.objectStore(name), (value) => {
          result = value;
        });
      } catch (error) {
        reject(error);
      } finally {
        db.close();
      }
    };
  });
}
function read(name: 'preferences' | 'journal', key = 'current') {
  return transact<string | null>(name, 'readonly', (store, done) => {
    const get = store.get(key);
    get.onsuccess = () =>
      done(
        name === 'journal' ? (get.result?.value ?? null) : (get.result ?? null),
      );
  });
}
export const local: PreferenceStorage = {
  read: () => read('preferences'),
  write: (value) =>
    transact<void>('preferences', 'readwrite', (store, done) => {
      store.put(value, 'current');
      done();
    }),
};
function journalFor(key: 'current' | 'demo'): JournalStorage {
  return {
    readJournal: () => read('journal', key),
    compareAndSet: (revision, value) =>
      transact<boolean>('journal', 'readwrite', (store, done) => {
        const get = store.get(key);
        get.onsuccess = () => {
          if ((get.result?.revision ?? 0) !== revision) return done(false);
          store.put({ revision: revision + 1, value }, key);
          done(true);
        };
      }),
  };
}
export const journalStorage = journalFor('current');
export const demoStorage = journalFor('demo');
