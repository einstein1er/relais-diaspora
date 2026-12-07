import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister'
import { openDB } from 'idb'
import { USE_MOCKS } from '@/api'

/**
 * Persistance IndexedDB du cache TanStack Query : les missions déjà
 * consultées restent lisibles hors connexion. Les données sensibles
 * (paiements, messages) ne sont JAMAIS incluses — on les exclut
 * explicitement du cache persisté.
 */
// Clés jamais persistées : données sensibles (paiements, messages, jetons)
// ET la session elle-même — un « me » périmé créerait une session zombie
// (UI connectée + toutes les requêtes en 401).
const SENSITIVE_KEYS = [/payments?/, /messages/, /call-token/, /notifications/, /\["me"\]/]

// Mini keyval au-dessus d'idb (openDB) — base dédiée au cache hors ligne.
const dbPromise = openDB('relais-offline', 1, {
  upgrade(db) {
    if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv')
  },
})

const idbStorage = {
  getItem: async (key: string) => {
    const v = await (await dbPromise).get('kv', key)
    return (v as string | undefined) ?? null
  },
  setItem: async (key: string, value: string) => {
    await (await dbPromise).put('kv', value, key)
  },
  removeItem: async (key: string) => {
    await (await dbPromise).delete('kv', key)
  },
}

export const idbPersister = createAsyncStoragePersister({ storage: idbStorage })

export const shouldPersistQuery = (query: { queryKey: readonly unknown[] }): boolean =>
  !SENSITIVE_KEYS.some((re) => re.test(JSON.stringify(query.queryKey)))

export { USE_MOCKS }
