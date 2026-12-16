import { openDB } from 'idb'
import type { Deck } from './model'

const db = () =>
  openDB('x-demo', 1, {
    upgrade(db) {
      db.createObjectStore('library')
    },
  })
export async function loadLibrary(): Promise<Deck[] | undefined> {
  const database = await db()
  try {
    return await database.get('library', 'decks')
  } finally {
    database.close()
  }
}
export async function saveLibrary(decks: Deck[]): Promise<void> {
  const database = await db()
  try {
    const transaction = database.transaction('library', 'readwrite')
    await transaction.store.put(decks, 'decks')
    await transaction.done
  } finally {
    database.close()
  }
}
