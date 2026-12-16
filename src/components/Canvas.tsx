import { useRef, useState, type PointerEvent } from 'react'
import { clamp, type Element, type Slide } from '../lib/model'
import { ObjectContent } from './SlideView'
import { elementStyle } from '../lib/styles'

interface Props {
  slide: Slide
  selected?: string
  select: (id?: string) => void
  patch: (id: string, value: Partial<Element>) => void
  disabled: boolean
}
export default function Canvas({ slide, selected, select, patch, disabled }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const gesture = useRef<{
    id: string
    x: number
    y: number
    start: Element
    resize: boolean
  } | null>(null)
  const [preview, setPreview] = useState<Element | null>(null)
  const [editing, setEditing] = useState<string>()
  const begin = (event: PointerEvent, element: Element, resize = false) => {
    event.stopPropagation()
    select(element.id)
    if (disabled || editing === element.id || event.button !== 0) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    gesture.current = { id: element.id, x: event.clientX, y: event.clientY, start: element, resize }
  }
  const move = (event: PointerEvent) => {
    const g = gesture.current
    if (!g || !ref.current) return
    const rect = ref.current.getBoundingClientRect()
    const dx = ((event.clientX - g.x) / rect.width) * 1280
    const dy = ((event.clientY - g.y) / rect.height) * 720
    if (Math.abs(dx) + Math.abs(dy) < 3) return
    setPreview(
      g.resize
        ? {
            ...g.start,
            w: Math.round(clamp(g.start.w + dx, 20, 1280 - g.start.x)),
            h: Math.round(clamp(g.start.h + dy, 20, 720 - g.start.y)),
          }
        : {
            ...g.start,
            x: Math.round(clamp(g.start.x + dx, 0, Math.max(0, 1280 - g.start.w))),
            y: Math.round(clamp(g.start.y + dy, 0, Math.max(0, 720 - g.start.h))),
          },
    )
  }
  const end = () => {
    if (preview && gesture.current)
      patch(preview.id, { x: preview.x, y: preview.y, w: preview.w, h: preview.h })
    gesture.current = null
    setPreview(null)
  }
  return (
    <div
      className="canvas"
      ref={ref}
      data-testid="canvas"
      style={{ background: slide.background }}
      onPointerDown={() => {
        select(undefined)
        setEditing(undefined)
      }}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={() => {
        gesture.current = null
        setPreview(null)
      }}
    >
      {slide.elements.map((original) => {
        const e = preview?.id === original.id ? preview : original
        return (
          <div
            key={e.id}
            className={`slide-object editable-object ${selected === e.id ? 'selected' : ''}`}
            style={elementStyle(e)}
            role="button"
            tabIndex={0}
            aria-label={
              e.type === 'text'
                ? e.text.slice(0, 80)
                : e.type === 'image'
                  ? `Imagen: ${e.alt}`
                  : e.type === 'ellipse'
                    ? 'Elipse'
                    : 'Rectángulo'
            }
            onFocus={() => select(e.id)}
            onPointerDown={(event) => begin(event, e)}
            onDoubleClick={() => {
              if (!disabled && e.type === 'text') setEditing(e.id)
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && e.type === 'text' && !disabled) {
                event.stopPropagation()
                setEditing(e.id)
              }
            }}
          >
            {editing === e.id && !disabled ? (
              <textarea
                aria-label="Editar texto en diapositiva"
                autoFocus
                value={e.text}
                onPointerDown={(event) => event.stopPropagation()}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') {
                    setEditing(undefined)
                    event.stopPropagation()
                  }
                }}
                onChange={(event) => patch(e.id, { text: event.target.value.slice(0, 20000) })}
                onBlur={() => setEditing(undefined)}
              />
            ) : (
              <ObjectContent element={e} />
            )}
            {selected === e.id && !disabled && editing !== e.id ? (
              <span
                className="resize-handle"
                aria-hidden="true"
                onPointerDown={(event) => begin(event, e, true)}
              />
            ) : null}
          </div>
        )
      })}
      {!slide.elements.length ? (
        <div className="empty-canvas">
          Un lienzo para tu próxima idea.
          <br />
          <span>Inserta texto, formas o una imagen para comenzar.</span>
        </div>
      ) : null}
    </div>
  )
}
