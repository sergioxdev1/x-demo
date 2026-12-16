import { useCallback, useEffect, useRef, useState } from 'react'
import type { Deck } from '../lib/model'
import { createDeck } from '../lib/model'
import { loadLibrary, saveLibrary } from '../lib/storage'

export function useLibrary() {
  const [decks, setDecks] = useState<Deck[]>([])
  const [ready, setReady] = useState(false)
  const [writable, setWritable] = useState(false)
  const [status, setStatus] = useState<'saved' | 'pending' | 'error'>('saved')
  const [error, setError] = useState('')
  const latest = useRef<Deck[]>([])
  const revision = useRef(0)
  const persisted = useRef(0)
  const queue = useRef<Promise<boolean>>(Promise.resolve(true))
  const allowed = useRef(false)
  const initialized = useRef(false)
  const flush = useCallback(() => {
    queue.current = queue.current.then(async () => {
      if (!allowed.current || !initialized.current) return false
      if (persisted.current === revision.current) return true
      const version = revision.current
      const snapshot = latest.current
      try {
        await saveLibrary(snapshot)
        persisted.current = version
        if (version === revision.current) {
          setStatus('saved')
          setError('')
        }
        return true
      } catch {
        setStatus('error')
        setError(
          'No se pudo guardar. Conserva esta pestaña abierta y descarga una copia de seguridad.',
        )
        return false
      }
    })
    return queue.current
  }, [])
  useEffect(() => {
    let active = true
    let release: (() => void) | undefined
    const initialize = async (canWrite: boolean) => {
      try {
        const stored = await loadLibrary()
        if (!active) return
        const initial = stored ?? [createDeck('Tu próxima gran idea', 'studio', true)]
        latest.current = initial
        allowed.current = canWrite
        initialized.current = true
        setDecks(initial)
        setWritable(canWrite)
        setReady(true)
        if (!stored && canWrite) {
          revision.current++
          setStatus('pending')
          void flush()
        }
      } catch {
        if (active) {
          setError(
            'No se pudo abrir el almacenamiento local. Revisa los permisos del navegador y vuelve a cargar.',
          )
          setStatus('error')
        }
      }
    }
    if (navigator.locks) {
      void navigator.locks
        .request('x-demo-library-editor', { ifAvailable: true }, async (lock) => {
          await initialize(!!lock)
          if (lock && active)
            await new Promise<void>((resolve) => {
              release = resolve
            })
        })
        .catch(() => {
          if (active) void initialize(false)
        })
    } else void initialize(true)
    return () => {
      active = false
      allowed.current = false
      release?.()
    }
  }, [flush])
  const change = useCallback((update: (decks: Deck[]) => Deck[]) => {
    if (!allowed.current || !initialized.current) return
    const next = update(latest.current)
    latest.current = next
    revision.current++
    setDecks(next)
    setStatus('pending')
  }, [])
  useEffect(() => {
    if (status !== 'pending') return
    const timer = setTimeout(() => void flush(), 350)
    return () => clearTimeout(timer)
  }, [decks, status, flush])
  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (revision.current !== persisted.current) {
        event.preventDefault()
        event.returnValue = ''
      }
    }
    const hidden = () => {
      if (document.visibilityState === 'hidden') void flush()
    }
    window.addEventListener('beforeunload', beforeUnload)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      window.removeEventListener('beforeunload', beforeUnload)
      document.removeEventListener('visibilitychange', hidden)
    }
  }, [flush])
  return { decks, change, ready, writable, status, error, flush }
}
