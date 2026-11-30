import type { FormDef } from './types';

const DB_NAME = 'peyman-yar';
const STORE = 'forms';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const req = fn(tx.objectStore(STORE));
        tx.oncomplete = () => {
          db.close();
          resolve(req.result);
        };
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      })
  );
}

export const listForms = () => run<FormDef[]>('readonly', (s) => s.getAll() as IDBRequest<FormDef[]>);
export const saveForm = (f: FormDef) => run<IDBValidKey>('readwrite', (s) => s.put(f));
export const deleteForm = (id: string) => run<undefined>('readwrite', (s) => s.delete(id));
