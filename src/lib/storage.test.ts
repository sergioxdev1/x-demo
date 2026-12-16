import 'fake-indexeddb/auto'
import { expect, it } from 'vitest'
import { createDeck } from './model'
import { loadLibrary, saveLibrary } from './storage'
it('commits the complete library and preserves an explicitly empty library', async () => {
  const decks = [createDeck('Persistencia real', 'sunrise', true)]
  await saveLibrary(decks)
  expect(await loadLibrary()).toEqual(decks)
  await saveLibrary([])
  expect(await loadLibrary()).toEqual([])
})
