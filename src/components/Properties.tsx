import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Italic,
  Trash2,
  Copy,
  ArrowUpToLine,
  ArrowDownToLine,
  X,
} from 'lucide-react'
import { clamp, safeUrl, type Element, type Slide } from '../lib/model'

interface Props {
  element?: Element
  slide: Slide
  patch: (value: Partial<Element>) => void
  patchSlide: (value: Partial<Slide>) => void
  duplicate: () => void
  remove: () => void
  reorder: (front: boolean) => void
  disabled: boolean
  close: () => void
}
export default function Properties({
  element: e,
  slide,
  patch,
  patchSlide,
  duplicate,
  remove,
  reorder,
  disabled,
  close,
}: Props) {
  return (
    <aside className="properties">
      <div className="panel-title">
        <span>Formato</span>
        <span className="tag">
          {e
            ? e.type === 'text'
              ? 'Texto'
              : e.type === 'image'
                ? 'Imagen'
                : 'Forma'
            : 'Diapositiva'}
        </span>
        <button
          className="icon-button close-properties"
          aria-label="Cerrar panel de formato"
          onClick={close}
        >
          <X size={16} />
        </button>
      </div>
      <fieldset disabled={disabled}>
        {e ? (
          <>
            {e.type === 'text' ? (
              <>
                <label>
                  Contenido
                  <textarea
                    aria-label="Contenido del texto"
                    value={e.text}
                    maxLength={20000}
                    onChange={(event) => patch({ text: event.target.value })}
                    rows={5}
                  />
                </label>
                <div className="property-row">
                  <label>
                    Tamaño
                    <input
                      aria-label="Tamaño de fuente"
                      type="number"
                      min={10}
                      max={160}
                      value={e.fontSize}
                      onChange={(event) => {
                        if (event.target.value)
                          patch({ fontSize: clamp(Number(event.target.value), 10, 160) })
                      }}
                    />
                  </label>
                  <label>
                    Color
                    <input
                      aria-label="Color de texto"
                      type="color"
                      value={e.color}
                      onChange={(event) => patch({ color: event.target.value })}
                    />
                  </label>
                </div>
                <div className="format-buttons">
                  <button
                    className="icon-button"
                    aria-label="Negrita"
                    aria-pressed={e.bold}
                    onClick={() => patch({ bold: !e.bold })}
                  >
                    <Bold size={18} />
                  </button>
                  <button
                    className="icon-button"
                    aria-label="Cursiva"
                    aria-pressed={e.italic}
                    onClick={() => patch({ italic: !e.italic })}
                  >
                    <Italic size={18} />
                  </button>
                  <span className="control-divider" />
                  {(['left', 'center', 'right'] as const).map((align, i) => {
                    const Icon = [AlignLeft, AlignCenter, AlignRight][i]
                    return (
                      <button
                        className="icon-button"
                        key={align}
                        aria-label={
                          ['Alinear a la izquierda', 'Centrar texto', 'Alinear a la derecha'][i]
                        }
                        aria-pressed={e.align === align}
                        onClick={() => patch({ align })}
                      >
                        <Icon size={18} />
                      </button>
                    )
                  })}
                </div>
              </>
            ) : e.type === 'image' ? (
              <label>
                Descripción de imagen
                <input
                  aria-label="Descripción de imagen"
                  value={e.alt}
                  maxLength={500}
                  onChange={(event) => patch({ alt: event.target.value })}
                />
              </label>
            ) : (
              <label>
                Color de relleno
                <input
                  aria-label="Color de relleno"
                  type="color"
                  value={e.fill}
                  onChange={(event) => patch({ fill: event.target.value })}
                />
              </label>
            )}
            <div className="property-section">
              <h3>Posición y tamaño</h3>
              <div className="property-grid">
                {(['x', 'y', 'w', 'h'] as const).map((key, i) => (
                  <label key={key}>
                    {['X', 'Y', 'Ancho', 'Alto'][i]}
                    <input
                      aria-label={
                        ['Posición X', 'Posición Y', 'Ancho del elemento', 'Alto del elemento'][i]
                      }
                      type="number"
                      min={i < 2 ? 0 : 20}
                      max={key === 'x' || key === 'w' ? 1280 : 720}
                      value={e[key]}
                      onChange={(event) => {
                        if (!event.target.value) return
                        const value = Number(event.target.value)
                        if (!Number.isFinite(value)) return
                        if (key === 'x') patch({ x: clamp(value, 0, 1280 - e.w) })
                        if (key === 'y') patch({ y: clamp(value, 0, 720 - e.h) })
                        if (key === 'w') patch({ w: clamp(value, 20, 1280 - e.x) })
                        if (key === 'h') patch({ h: clamp(value, 20, 720 - e.y) })
                      }}
                    />
                  </label>
                ))}
              </div>
              <div className="property-row">
                <button
                  className="small-button"
                  onClick={() => patch({ x: Math.round((1280 - e.w) / 2) })}
                >
                  Centrar H
                </button>
                <button
                  className="small-button"
                  onClick={() => patch({ y: Math.round((720 - e.h) / 2) })}
                >
                  Centrar V
                </button>
              </div>
            </div>
            <div className="property-section">
              <h3>Enlace web</h3>
              <label>
                URL (https://…)
                <input
                  aria-label="Enlace web"
                  value={e.href}
                  type="url"
                  maxLength={2000}
                  placeholder="https://tu-sitio.com"
                  onChange={(event) => patch({ href: event.target.value })}
                />
              </label>
              {e.href && !safeUrl(e.href) ? (
                <small className="error-text">Introduce un enlace HTTP o HTTPS válido.</small>
              ) : (
                <small>Se abre al presentar y en el HTML exportado. Requiere conexión.</small>
              )}
            </div>
            <div className="property-section">
              <h3>Organizar</h3>
              <div className="property-row">
                <button className="small-button" onClick={() => reorder(true)}>
                  <ArrowUpToLine size={15} />
                  Al frente
                </button>
                <button className="small-button" onClick={() => reorder(false)}>
                  <ArrowDownToLine size={15} />
                  Al fondo
                </button>
              </div>
              <div className="property-row">
                <button className="small-button" onClick={duplicate}>
                  <Copy size={15} />
                  Duplicar
                </button>
                <button className="small-button danger" onClick={remove}>
                  <Trash2 size={15} />
                  Eliminar
                </button>
              </div>
            </div>
          </>
        ) : (
          <>
            <p className="muted">
              Selecciona un elemento para editar su contenido, estilo y posición.
            </p>
            <label>
              Nombre de diapositiva
              <input
                aria-label="Nombre de diapositiva"
                value={slide.name}
                maxLength={200}
                onChange={(event) => patchSlide({ name: event.target.value })}
              />
            </label>
            <label>
              Color de fondo
              <input
                aria-label="Color de fondo"
                type="color"
                value={slide.background}
                onChange={(event) => patchSlide({ background: event.target.value })}
              />
            </label>
            <label>
              Transición
              <select
                aria-label="Transición"
                value={slide.transition}
                onChange={(event) =>
                  patchSlide({ transition: event.target.value as Slide['transition'] })
                }
              >
                <option value="fade">Desvanecer</option>
                <option value="none">Ninguna</option>
              </select>
            </label>
            <div className="tip">
              <span>✦</span>
              <p>
                <b>Una idea por diapositiva.</b>
                <br />
                Menos texto, más espacio para tu historia.
              </p>
            </div>
          </>
        )}
      </fieldset>
    </aside>
  )
}
