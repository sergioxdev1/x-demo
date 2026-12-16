import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Expand, MessageSquare, X } from 'lucide-react'
import type { Deck } from '../lib/model'
import SlideView from './SlideView'
export default function Presenter({
  deck,
  start,
  close,
}: {
  deck: Deck
  start: number
  close: () => void
}) {
  const [index, setIndex] = useState(start)
  const [notes, setNotes] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const ref = useRef<HTMLDivElement>(null)
  const current = deck.slides[index]
  const next = () => setIndex((i) => Math.min(deck.slides.length - 1, i + 1))
  const prev = () => setIndex((i) => Math.max(0, i - 1))
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    ref.current?.focus()
    const startTime = Date.now()
    const timer = setInterval(() => setElapsed(Math.floor((Date.now() - startTime) / 1000)), 1000)
    return () => {
      clearInterval(timer)
      previous?.focus()
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
    }
  }, [])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (['ArrowRight', 'PageDown', ' '].includes(e.key)) {
        e.preventDefault()
        setIndex((i) => Math.min(deck.slides.length - 1, i + 1))
      }
      if (['ArrowLeft', 'PageUp'].includes(e.key)) {
        e.preventDefault()
        setIndex((i) => Math.max(0, i - 1))
      }
      if (e.key === 'Home') setIndex(0)
      if (e.key === 'End') setIndex(deck.slides.length - 1)
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [deck.slides.length, close])
  return (
    <div
      className="presenter"
      ref={ref}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="Modo presentación"
      onKeyDown={(e) => {
        if (e.key !== 'Tab') return
        const controls = ref.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')
        if (!controls?.length) return
        const first = controls[0],
          last = controls[controls.length - 1]
        if (
          e.shiftKey &&
          (document.activeElement === first || document.activeElement === ref.current)
        ) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }}
    >
      <header>
        <span>{deck.title}</span>
        <span className="presenter-time">
          {Math.floor(elapsed / 60)
            .toString()
            .padStart(2, '0')}
          :{(elapsed % 60).toString().padStart(2, '0')}
        </span>
        <button className="icon-button" aria-label="Salir de presentación" onClick={close}>
          <X size={22} />
        </button>
      </header>
      <div className={`presentation-layout ${notes ? 'with-notes' : ''}`}>
        <div className={`presentation-slide ${current.transition}`} key={current.id}>
          <SlideView slide={current} links />
        </div>
        {notes ? (
          <aside className="speaker-panel">
            <p className="eyebrow">VISTA DEL PRESENTADOR</p>
            <h3>Notas de esta diapositiva</h3>
            <p className="speaker-notes">
              {current.notes || 'Sin notas. Respira, mira a tu audiencia y cuenta tu historia.'}
            </p>
            {deck.slides[index + 1] ? (
              <>
                <h4>A continuación</h4>
                <SlideView slide={deck.slides[index + 1]} />
              </>
            ) : (
              <p>Última diapositiva</p>
            )}
          </aside>
        ) : null}
      </div>
      <nav className="presenter-controls">
        <button
          className="icon-button"
          aria-label="Diapositiva anterior"
          disabled={!index}
          onClick={prev}
        >
          <ChevronLeft />
        </button>
        <span aria-live="polite">
          {index + 1} / {deck.slides.length}
        </span>
        <button
          className="icon-button"
          aria-label="Diapositiva siguiente"
          disabled={index === deck.slides.length - 1}
          onClick={next}
        >
          <ChevronRight />
        </button>
        <span className="control-divider" />
        <button
          className="icon-button"
          aria-label="Mostrar notas del presentador"
          aria-pressed={notes}
          onClick={() => setNotes(!notes)}
        >
          <MessageSquare size={20} />
        </button>
        <button
          className="icon-button"
          aria-label="Pantalla completa"
          onClick={() => {
            if (document.fullscreenElement) void document.exitFullscreen()
            else void ref.current?.requestFullscreen?.().catch(() => {})
          }}
        >
          <Expand size={20} />
        </button>
      </nav>
      <div
        className="presentation-progress"
        style={{ width: `${((index + 1) / deck.slides.length) * 100}%` }}
      />
    </div>
  )
}
