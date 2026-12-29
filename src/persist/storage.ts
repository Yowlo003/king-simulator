type Entry = { data: string; at: number };
function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>) {
  return new Promise<T>((ok, fail) => {
    const open = indexedDB.open('king-simulator', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('saves');
    open.onerror = () => fail(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction('saves', mode), request = action(tx.objectStore('saves'));
      tx.oncomplete = () => { open.result.close(); ok(request.result); };
      tx.onerror = tx.onabort = () => { open.result.close(); fail(tx.error); };
    };
  });
}
export const writeSave = (slot: string, data: string) => run('readwrite', s => s.put({ data, at: Date.now() }, slot));
/** Reads one slot, or the newest save of any slot. */
export async function readSave(slot?: string) {
  if (slot) return (await run<Entry | undefined>('readonly', s => s.get(slot)))?.data;
  const all = await run<Entry[]>('readonly', s => s.getAll());
  return all.sort((a, b) => b.at - a.at)[0]?.data;
}
