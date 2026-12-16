import type { PreferenceStorage } from './contracts';

function transact(mode: IDBTransactionMode, value?: string) {
  return new Promise<string | null>((resolve, reject) => {
    const request = indexedDB.open('lifequest', 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore('preferences');
    request.onerror = request.onblocked = () =>
      reject(new Error('IndexedDB unavailable'));
    request.onsuccess = () => {
      const database = request.result;
      try {
        const transaction = database.transaction('preferences', mode);
        const store = transaction.objectStore('preferences');
        const operation =
          value === undefined
            ? store.get('current')
            : store.put(value, 'current');
        transaction.oncomplete = () => resolve(operation.result ?? null);
        transaction.onabort = () => reject(transaction.error);
      } catch (error) {
        reject(error);
      } finally {
        database.close();
      }
    };
  });
}
export const local: PreferenceStorage = {
  read: () => transact('readonly'),
  async write(value) {
    await transact('readwrite', value);
  },
};
