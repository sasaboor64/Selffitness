import { createDexieStore } from './dexie-store';

export const progress = createDexieStore();

/** Asks the browser not to clear progress when the device runs low on space. */
export async function keepProgress(): Promise<void> {
  if (navigator.storage?.persist && !(await navigator.storage.persisted())) {
    await navigator.storage.persist();
  }
}
