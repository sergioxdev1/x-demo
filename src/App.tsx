import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  CircleHelp,
  Copy,
  Download,
  FilePlus2,
  FolderOpen,
  Globe,
  ImagePlus,
  LayoutTemplate,
  Menu,
  MonitorPlay,
  MoreHorizontal,
  Plus,
  Presentation,
  Redo2,
  Search,
  Settings2,
  Shapes,
  Star,
  Trash2,
  Type,
  Undo2,
  Upload,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react'
import Canvas from './components/Canvas'
import Modal from './components/Modal'
import Presenter from './components/Presenter'
import Properties from './components/Properties'
import SlideView from './components/SlideView'
import { useLibrary } from './hooks/useLibrary'
import { usePWA } from './hooks/usePWA'
import {
  clamp,
  createDeck,
  createElement,
  createSlide,
  duplicateDeck,
  themes,
  uid,
  type Deck,
  type Element,
  type Layout,
  type Slide,
  type Theme,
} from './lib/model'
import {
  backupData,
  download,
  exportHTML,
  exportPPTX,
  filename,
  MAX_IMPORT_BYTES,
  parseBackup,
  readImage,
} from './lib/files'

type ModalType = 'new' | 'file' | 'help' | 'delete' | null
export default function App() {
  const library = useLibrary()
  const pwa = usePWA()
  const [activeId, setActiveId] = useState<string>()
  const [slideIndex, setSlideIndex] = useState(0)
  const [selected, select] = useState<string>()
  const [filter, setFilter] = useState<'all' | 'starred' | 'trash'>('all')
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState('Inicio')
  const [modal, setModal] = useState<ModalType>(null)
  const [sidebar, setSidebar] = useState(false)
  const [properties, setProperties] = useState(
    () => !window.matchMedia('(max-width: 1000px)').matches,
  )
  const [presenting, setPresenting] = useState(false)
  const [toast, setToast] = useState('')
  const [busy, setBusy] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newTheme, setNewTheme] = useState<Theme>('studio')
  const [layout, setLayout] = useState<Layout>('content')
  const [history, setHistory] = useState<{ past: Deck[]; future: Deck[] }>({ past: [], future: [] })
  const importRef = useRef<HTMLInputElement>(null)
  const imageRef = useRef<HTMLInputElement>(null)
  const visibleDecks = library.decks
    .filter(
      (d) =>
        (filter === 'trash'
          ? !!d.deletedAt
          : !d.deletedAt && (filter !== 'starred' || d.starred)) &&
        d.title.toLocaleLowerCase().includes(search.toLocaleLowerCase()),
    )
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const deck = library.decks.find((d) => d.id === activeId) ?? visibleDecks[0]
  const currentIndex = deck ? Math.min(slideIndex, deck.slides.length - 1) : 0
  const slide = deck?.slides[currentIndex]
  const element = slide?.elements.find((e) => e.id === selected)
  const disabled = !library.writable || !!deck?.deletedAt
  const notify = useCallback((message: string) => setToast(message), [])
  const closePresenter = useCallback(() => setPresenting(false), [])
  const openDeck = (id: string) => {
    setActiveId(id)
    setSlideIndex(0)
    select(undefined)
    setHistory({ past: [], future: [] })
    setSidebar(false)
  }
  const changeFilter = (next: typeof filter) => {
    setFilter(next)
    setActiveId(undefined)
    setSlideIndex(0)
    select(undefined)
    setHistory({ past: [], future: [] })
  }
  const replaceDeck = (next: Deck, remember = true) => {
    if (!deck || disabled) return
    setActiveId(next.id)
    if (remember) setHistory((h) => ({ past: [...h.past, deck].slice(-30), future: [] }))
    library.change((items) =>
      items.map((d) => (d.id === next.id ? { ...next, updatedAt: new Date().toISOString() } : d)),
    )
  }
  const patchSlide = (patch: Partial<Slide>) => {
    if (deck && slide)
      replaceDeck({
        ...deck,
        slides: deck.slides.map((s) => (s.id === slide.id ? { ...s, ...patch } : s)),
      })
  }
  const patchElement = (id: string, patch: Partial<Element>) => {
    if (slide)
      patchSlide({ elements: slide.elements.map((e) => (e.id === id ? { ...e, ...patch } : e)) })
  }
  const addElement = (type: Element['type'], patch: Partial<Element> = {}) => {
    if (!slide || disabled) return
    if (slide.elements.length >= 200)
      return notify('El límite es de 200 elementos por diapositiva.')
    const e = createElement(type, { color: deck ? themes[deck.theme].color : '#302035', ...patch })
    patchSlide({ elements: [...slide.elements, e] })
    select(e.id)
    setProperties(true)
  }
  const removeElement = () => {
    if (slide && element) {
      patchSlide({ elements: slide.elements.filter((e) => e.id !== element.id) })
      select(undefined)
    }
  }
  const duplicateElement = () => {
    if (element)
      addElement(element.type, {
        ...element,
        id: uid(),
        x: clamp(element.x + 24, 0, 1280 - element.w),
        y: clamp(element.y + 24, 0, 720 - element.h),
      })
  }
  const undo = () => {
    if (!deck || disabled || !history.past.length) return
    const previous = history.past[history.past.length - 1]
    replaceDeck(previous, false)
    setHistory((h) => ({ past: h.past.slice(0, -1), future: [deck, ...h.future] }))
    select(undefined)
  }
  const redo = () => {
    if (!deck || disabled || !history.future.length) return
    replaceDeck(history.future[0], false)
    setHistory((h) => ({ past: [...h.past, deck], future: h.future.slice(1) }))
    select(undefined)
  }
  const addSlide = () => {
    if (!deck || disabled) return
    if (deck.slides.length >= 200)
      return notify('El límite es de 200 diapositivas por presentación.')
    const next = [...deck.slides]
    next.splice(currentIndex + 1, 0, createSlide(deck.theme, layout))
    replaceDeck({ ...deck, slides: next })
    setSlideIndex(currentIndex + 1)
    select(undefined)
  }
  const duplicateSlide = () => {
    if (!deck || !slide || disabled) return
    if (deck.slides.length >= 200)
      return notify('El límite es de 200 diapositivas por presentación.')
    const copy = {
      ...structuredClone(slide),
      id: uid(),
      name: `${slide.name} (copia)`,
      elements: slide.elements.map((e) => ({ ...e, id: uid() })),
    }
    const next = [...deck.slides]
    next.splice(currentIndex + 1, 0, copy)
    replaceDeck({ ...deck, slides: next })
    setSlideIndex(currentIndex + 1)
    select(undefined)
  }
  const moveSlide = (delta: number) => {
    if (!deck || !slide || disabled) return
    const target = clamp(currentIndex + delta, 0, deck.slides.length - 1)
    if (target === currentIndex) return
    const next = [...deck.slides]
    next.splice(currentIndex, 1)
    next.splice(target, 0, slide)
    replaceDeck({ ...deck, slides: next })
    setSlideIndex(target)
  }
  const newPresentation = () => {
    if (!library.writable || library.decks.length >= 100)
      return notify('El límite es de 100 presentaciones. Exporta y elimina las que ya no uses.')
    const d = createDeck(newTitle.trim() || 'Presentación sin título', newTheme)
    library.change((items) => [...items, d])
    setSearch('')
    setFilter('all')
    openDeck(d.id)
    setModal(null)
    setNewTitle('')
  }
  const archive = () => {
    if (!deck) return
    library.change((items) =>
      items.map((d) => (d.id === deck.id ? { ...d, deletedAt: new Date().toISOString() } : d)),
    )
    setModal(null)
    setActiveId(undefined)
    select(undefined)
    setSlideIndex(0)
    setHistory({ past: [], future: [] })
  }
  const runExport = async (format: 'backup' | 'library' | 'html' | 'pptx') => {
    if (!deck && format !== 'library') return
    setBusy(true)
    try {
      if (format === 'html' && deck)
        download(exportHTML(deck), `${filename(deck.title)}.html`, 'text/html;charset=utf-8')
      else if (format === 'pptx' && deck) await exportPPTX(deck)
      else {
        const raw = backupData(format === 'library' ? library.decks : [deck!])
        if (new Blob([raw]).size > MAX_IMPORT_BYTES)
          throw new Error(
            'La copia supera 25 MB. Exporta las presentaciones por separado o reduce las imágenes.',
          )
        download(
          raw,
          `${format === 'library' ? 'X-Demo-biblioteca' : filename(deck!.title)}.xdemo`,
          'application/json',
        )
      }
      notify('Exportación preparada. Conserva tu archivo en un lugar seguro.')
    } catch (error) {
      notify(error instanceof Error ? error.message : 'No se pudo exportar.')
    } finally {
      setBusy(false)
    }
  }
  const importFile = async (file?: File) => {
    if (!file || !library.writable) return
    try {
      if (file.size > MAX_IMPORT_BYTES) throw new Error('El archivo supera 25 MB.')
      const imported = parseBackup(await file.text())
      if (library.decks.length + imported.length > 100)
        throw new Error('La biblioteca no puede superar 100 presentaciones.')
      library.change((items) => [...items, ...imported])
      setFilter('all')
      setSearch('')
      if (imported[0]) openDeck(imported[0].id)
      setModal(null)
      notify(`${imported.length} presentación(es) importada(s) sin sobrescribir las existentes.`)
    } catch (error) {
      notify(error instanceof Error ? error.message : 'No se pudo importar.')
    }
  }
  const insertImage = async (file?: File) => {
    if (!file || disabled) return
    setBusy(true)
    try {
      const image = await readImage(file)
      addElement('image', { ...image, x: 280, y: 180, alt: file.name.slice(0, 500) })
    } catch (error) {
      notify(error instanceof Error ? error.message : 'No se pudo abrir la imagen.')
    } finally {
      setBusy(false)
    }
  }
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(''), 6500)
    return () => clearTimeout(timer)
  }, [toast])
  useEffect(() => {
    const keyboard = (event: KeyboardEvent) => {
      if (presenting || modal) return
      const target = event.target as HTMLElement
      const typing =
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        void library.flush()
        return
      }
      if (event.key === 'F5') {
        event.preventDefault()
        if (deck) setPresenting(true)
        return
      }
      if (typing || disabled) return
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault()
        if (event.shiftKey) redo()
        else undo()
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') {
        event.preventDefault()
        redo()
      }
      if (element && ['Delete', 'Backspace'].includes(event.key)) {
        event.preventDefault()
        removeElement()
      }
      if (element && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
        event.preventDefault()
        const step = event.shiftKey ? 10 : 1
        patchElement(element.id, {
          x: clamp(
            element.x + (event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0),
            0,
            1280 - element.w,
          ),
          y: clamp(
            element.y + (event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0),
            0,
            720 - element.h,
          ),
        })
      }
    }
    window.addEventListener('keydown', keyboard)
    return () => window.removeEventListener('keydown', keyboard)
  })
  const applyTheme = (theme: Theme) => {
    if (!deck) return
    const previous = themes[deck.theme],
      next = themes[theme]
    replaceDeck({
      ...deck,
      theme,
      slides: deck.slides.map((s) => ({
        ...s,
        background: s.background === previous.background ? next.background : s.background,
        elements: s.elements.map((e) => ({
          ...e,
          color:
            e.color === previous.color
              ? next.color
              : e.color === previous.accent
                ? next.accent
                : e.color,
          fill: e.fill === previous.accent ? next.accent : e.fill,
        })),
      })),
    })
  }
  return (
    <div className="app">
      <input
        ref={importRef}
        type="file"
        accept=".xdemo,application/json"
        hidden
        aria-label="Importar copia X Demo"
        onChange={(event) => {
          void importFile(event.target.files?.[0])
          event.target.value = ''
        }}
      />
      <input
        ref={imageRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        hidden
        aria-label="Insertar imagen local"
        onChange={(event) => {
          void insertImage(event.target.files?.[0])
          event.target.value = ''
        }}
      />
      <header className="app-header">
        <button
          className="icon-button mobile-menu"
          aria-label="Abrir biblioteca"
          onClick={() => setSidebar(!sidebar)}
        >
          <Menu size={22} />
        </button>
        <div className="brand suite-brand">
          <img className="suite-brand__icon" src="./x-demo.svg" alt="" width="50" height="50" />
          <div className="suite-brand__copy">
            <b className="suite-brand__name">
              X Demo<span className="beta">BETA</span>
            </b>
            <small className="suite-brand__caption">PIXCOMP OPEN SUITE</small>
          </div>
        </div>
        <div className="header-document">
          <Presentation size={18} />
          <span>{deck?.title || 'Tu espacio para presentar'}</span>
          <span className="header-separator" />
          <span className={`save-state ${library.status}`} role="status">
            {library.status === 'saved' ? <Check size={14} /> : null}
            {library.status === 'saved'
              ? 'Guardado local'
              : library.status === 'pending'
                ? 'Guardando…'
                : 'Error al guardar'}
          </span>
        </div>
        <div className="header-actions">
          <button
            className="connection"
            onClick={() => setModal('help')}
            title={pwa.online ? 'Con conexión' : 'Sin conexión'}
          >
            {pwa.online ? <Wifi size={15} /> : <WifiOff size={15} />}
            <span>
              {pwa.offlineReady
                ? 'Disponible offline'
                : pwa.online
                  ? 'Con conexión'
                  : 'Sin conexión'}
            </span>
          </button>
          <button
            className="icon-button"
            aria-label="Ayuda e instalación"
            onClick={() => setModal('help')}
          >
            <CircleHelp size={19} />
          </button>
          <button
            className="primary present-button"
            disabled={!deck}
            onClick={() => setPresenting(true)}
          >
            <MonitorPlay size={18} />
            <span>Presentar</span>
          </button>
        </div>
      </header>
      {library.error ? (
        <div className="alert error" role="alert">
          {library.error}
          <button onClick={() => void library.flush()}>Reintentar guardado</button>
          <button onClick={() => void runExport('library')}>Descargar copia</button>
        </div>
      ) : null}
      {library.ready && !library.writable ? (
        <div className="alert" role="alert">
          Modo lectura: hay otra pestaña editando X Demo. Ciérrala y recarga esta pestaña para
          editar.
        </div>
      ) : null}
      {pwa.needRefresh ? (
        <div className="alert">
          Hay una nueva versión de X Demo.
          <button
            onClick={async () => {
              if (await library.flush()) await pwa.updateServiceWorker(true)
              else notify('Guarda o exporta tus cambios antes de actualizar.')
            }}
          >
            Guardar y actualizar
          </button>
        </div>
      ) : null}
      {pwa.registrationError ? (
        <div className="alert">
          No se pudo preparar la aplicación para uso offline. Reconecta y vuelve a cargar.
        </div>
      ) : null}
      <div className="app-body">
        {sidebar ? (
          <button
            className="sidebar-scrim"
            aria-label="Cerrar biblioteca"
            onClick={() => setSidebar(false)}
          />
        ) : null}
        <aside className={`library ${sidebar ? 'open' : ''}`}>
          <div className="library-heading">
            <span>ESPACIO DE TRABAJO</span>
            <button
              className="icon-button mobile-menu"
              aria-label="Cerrar biblioteca"
              onClick={() => setSidebar(false)}
            >
              <X size={18} />
            </button>
          </div>
          <button
            className="primary new-deck"
            disabled={!library.ready || !library.writable}
            onClick={() => setModal('new')}
          >
            <Plus size={18} />
            Nueva presentación
          </button>
          <nav className="library-nav">
            <button
              className={filter === 'all' ? 'active' : ''}
              onClick={() => changeFilter('all')}
            >
              <FolderOpen size={17} />
              Todas<span>{library.decks.filter((d) => !d.deletedAt).length}</span>
            </button>
            <button
              className={filter === 'starred' ? 'active' : ''}
              onClick={() => changeFilter('starred')}
            >
              <Star size={17} />
              Favoritas
            </button>
            <button
              className={filter === 'trash' ? 'active' : ''}
              onClick={() => changeFilter('trash')}
            >
              <Trash2 size={17} />
              Papelera
            </button>
          </nav>
          <div className="library-list-heading">
            {filter === 'trash' ? 'EN LA PAPELERA' : 'TUS PRESENTACIONES'}
            <button
              className="icon-button"
              disabled={!library.writable}
              onClick={() => importRef.current?.click()}
              aria-label="Importar presentación"
            >
              <Upload size={15} />
            </button>
          </div>
          <div className="search">
            <Search size={15} />
            <input
              aria-label="Buscar presentaciones"
              placeholder="Buscar presentación…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <div className="deck-list">
            {visibleDecks.map((d) => (
              <button
                className={`deck-item ${deck?.id === d.id ? 'active' : ''}`}
                key={d.id}
                onClick={() => openDeck(d.id)}
              >
                <span className="deck-icon">
                  <Presentation size={20} />
                </span>
                <span>
                  <b>{d.title || 'Sin título'}</b>
                  <small>
                    {d.slides.length} diapositiva{d.slides.length === 1 ? '' : 's'} ·{' '}
                    {new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short' }).format(
                      new Date(d.updatedAt),
                    )}
                  </small>
                </span>
                {d.starred ? <Star className="star-filled" size={12} /> : null}
              </button>
            ))}
            {!visibleDecks.length ? (
              <p className="empty-library">
                {search
                  ? 'Sin coincidencias.'
                  : filter === 'trash'
                    ? 'Tu papelera está vacía.'
                    : 'Aquí comienza tu próxima idea.'}
              </p>
            ) : null}
          </div>
          <div className="library-footer">
            <div className="local-badge">
              <span className="status-dot" />
              <span>Tu trabajo se queda contigo</span>
            </div>
            <p>
              Guardado en este navegador.
              <br />
              Exporta una copia para llevarlo contigo.
            </p>
            <button className="small-button" onClick={() => setModal('help')}>
              <Download size={15} />
              Instalar X Demo
            </button>
            <a
              href="https://github.com/sergioxdev1/x-demo"
              target="_blank"
              rel="noopener noreferrer"
            >
              Código abierto · v0.1.0 ↗
            </a>
            <footer className="pixcomp-credit suite-credit">
              <span>Powered by</span>
              <img src="./pixcomp.svg" alt="Pixcomp" width="80" height="19" />
            </footer>
          </div>
        </aside>
        <main className="workspace">
          {deck && slide ? (
            <>
              <div className="document-heading">
                <div>
                  <span className="eyebrow">TUS IDEAS, EN ESCENA</span>
                  <div className="document-title">
                    <input
                      aria-label="Nombre de presentación"
                      value={deck.title}
                      disabled={disabled}
                      maxLength={200}
                      onChange={(event) => replaceDeck({ ...deck, title: event.target.value })}
                    />
                    <button
                      className="icon-button"
                      disabled={disabled}
                      aria-label={deck.starred ? 'Quitar de favoritas' : 'Marcar como favorita'}
                      onClick={() => replaceDeck({ ...deck, starred: !deck.starred })}
                    >
                      <Star className={deck.starred ? 'star-filled' : ''} size={18} />
                    </button>
                  </div>
                </div>
                <div className="document-actions">
                  {deck.deletedAt ? (
                    <button
                      className="small-button"
                      disabled={!library.writable}
                      onClick={() => {
                        library.change((items) =>
                          items.map((d) =>
                            d.id === deck.id
                              ? { ...d, deletedAt: undefined, updatedAt: new Date().toISOString() }
                              : d,
                          ),
                        )
                        setFilter('all')
                      }}
                    >
                      Restaurar
                    </button>
                  ) : null}
                  <button
                    className="small-button"
                    aria-label="Exportar"
                    onClick={() => setModal('file')}
                  >
                    <Download size={16} />
                    <span>Exportar</span>
                    <ChevronDown size={13} />
                  </button>
                  <button
                    className="icon-button"
                    aria-label="Opciones de presentación"
                    onClick={() => setModal('file')}
                  >
                    <MoreHorizontal size={20} />
                  </button>
                </div>
              </div>
              <div className="ribbon-tabs">
                <button onClick={() => setModal('file')}>Archivo</button>
                {['Inicio', 'Insertar', 'Diseño', 'Vista'].map((name) => (
                  <button
                    className={tab === name ? 'active' : ''}
                    key={name}
                    onClick={() => setTab(name)}
                  >
                    {name}
                  </button>
                ))}
                <span className="ribbon-label">PRESENTACIÓN WEB · 16:9</span>
              </div>
              <div className="ribbon">
                {tab === 'Inicio' ? (
                  <>
                    <div className="ribbon-group">
                      <div className="tool-line">
                        <button className="tool large" disabled={disabled} onClick={addSlide}>
                          <FilePlus2 size={24} />
                          <span>Nueva diapositiva</span>
                        </button>
                        <div className="stacked-tools">
                          <label className="layout-select">
                            <LayoutTemplate size={15} />
                            <select
                              aria-label="Diseño de nueva diapositiva"
                              value={layout}
                              disabled={disabled}
                              onChange={(event) => setLayout(event.target.value as Layout)}
                            >
                              <option value="content">Título y contenido</option>
                              <option value="cover">Portada</option>
                              <option value="blank">En blanco</option>
                            </select>
                          </label>
                          <button
                            className="tool inline"
                            disabled={disabled}
                            onClick={duplicateSlide}
                          >
                            <Copy size={15} />
                            Duplicar
                          </button>
                        </div>
                      </div>
                      <small>Diapositivas</small>
                    </div>
                    <div className="ribbon-group">
                      <div className="tool-line">
                        <button
                          className="tool"
                          disabled={disabled}
                          onClick={() => addElement('text')}
                        >
                          <Type size={23} />
                          <span>Texto</span>
                        </button>
                        <button
                          className="tool"
                          disabled={disabled || busy}
                          onClick={() => imageRef.current?.click()}
                        >
                          <ImagePlus size={23} />
                          <span>Imagen</span>
                        </button>
                        <button
                          className="tool"
                          disabled={disabled}
                          onClick={() => addElement('rect')}
                        >
                          <Shapes size={23} />
                          <span>Forma</span>
                        </button>
                      </div>
                      <small>Insertar</small>
                    </div>
                    <div className="ribbon-group">
                      <div className="tool-line">
                        <button
                          className="tool"
                          aria-label="Deshacer"
                          disabled={disabled || !history.past.length}
                          onClick={undo}
                        >
                          <Undo2 size={22} />
                          <span>Deshacer</span>
                        </button>
                        <button
                          className="tool"
                          aria-label="Rehacer"
                          disabled={disabled || !history.future.length}
                          onClick={redo}
                        >
                          <Redo2 size={22} />
                          <span>Rehacer</span>
                        </button>
                      </div>
                      <small>Edición</small>
                    </div>
                  </>
                ) : tab === 'Insertar' ? (
                  <>
                    <div className="ribbon-group">
                      <div className="tool-line">
                        <button
                          className="tool"
                          disabled={disabled}
                          onClick={() => addElement('text')}
                        >
                          <Type size={25} />
                          <span>Cuadro de texto</span>
                        </button>
                        <button
                          className="tool"
                          disabled={disabled || busy}
                          onClick={() => imageRef.current?.click()}
                        >
                          <ImagePlus size={25} />
                          <span>Imagen local</span>
                        </button>
                        <button
                          className="tool"
                          disabled={disabled}
                          onClick={() => addElement('rect')}
                        >
                          <span className="shape-icon rect" />
                          <span>Rectángulo</span>
                        </button>
                        <button
                          className="tool"
                          disabled={disabled}
                          onClick={() => addElement('ellipse')}
                        >
                          <span className="shape-icon ellipse" />
                          <span>Elipse</span>
                        </button>
                      </div>
                      <small>Elementos de la diapositiva</small>
                    </div>
                    <p className="ribbon-tip">
                      Selecciona un elemento y añade un enlace web
                      <br />
                      desde el panel Formato.
                    </p>
                  </>
                ) : tab === 'Diseño' ? (
                  <>
                    <div className="ribbon-group">
                      <div className="theme-options">
                        {(Object.keys(themes) as Theme[]).map((key) => (
                          <button
                            className={`theme-choice ${deck.theme === key ? 'active' : ''}`}
                            disabled={disabled}
                            key={key}
                            onClick={() => applyTheme(key)}
                            style={{ background: themes[key].background, color: themes[key].color }}
                          >
                            <span style={{ color: themes[key].accent }}>Aa</span>
                            <small>{themes[key].name}</small>
                          </button>
                        ))}
                      </div>
                      <small>Tema de presentación</small>
                    </div>
                    <div className="ribbon-group">
                      <label className="color-tool">
                        Fondo de diapositiva
                        <input
                          type="color"
                          aria-label="Fondo de diapositiva"
                          value={slide.background}
                          disabled={disabled}
                          onChange={(event) => patchSlide({ background: event.target.value })}
                        />
                      </label>
                      <small>Personalizar</small>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="ribbon-group">
                      <div className="tool-line">
                        <button className="tool" onClick={() => setPresenting(true)}>
                          <MonitorPlay size={25} />
                          <span>Desde aquí</span>
                        </button>
                        <button
                          className="tool"
                          onClick={() => {
                            setSlideIndex(0)
                            setPresenting(true)
                          }}
                        >
                          <Presentation size={25} />
                          <span>Desde el inicio</span>
                        </button>
                        <button className="tool" onClick={() => window.print()}>
                          <Download size={25} />
                          <span>Imprimir / PDF</span>
                        </button>
                      </div>
                      <small>Presentación</small>
                    </div>
                    <p className="ribbon-tip">
                      F5 para presentar · Flechas para avanzar
                      <br />
                      Esc para volver a editar.
                    </p>
                  </>
                )}
                <div className="ribbon-end">
                  <button
                    className="icon-button"
                    aria-label="Mostrar panel de formato"
                    aria-pressed={properties}
                    onClick={() => setProperties(!properties)}
                  >
                    <Settings2 size={19} />
                  </button>
                </div>
              </div>
              {deck.deletedAt ? (
                <div className="alert">
                  Esta presentación está en la papelera. Restáurala para editarla.
                  <button onClick={() => setModal('delete')} disabled={!library.writable}>
                    Eliminar definitivamente
                  </button>
                </div>
              ) : null}
              <div className={`editor-layout ${properties ? '' : 'without-properties'}`}>
                <aside className="filmstrip">
                  <div className="filmstrip-title">
                    Diapositivas<span>{deck.slides.length}</span>
                  </div>
                  <div className="slide-list">
                    {deck.slides.map((s, i) => (
                      <button
                        key={s.id}
                        className={`slide-thumbnail ${s.id === slide.id ? 'active' : ''}`}
                        aria-label={`Diapositiva ${i + 1}: ${s.name}`}
                        aria-current={s.id === slide.id ? 'true' : undefined}
                        onClick={() => {
                          setSlideIndex(i)
                          select(undefined)
                        }}
                      >
                        <span className="slide-number">{String(i + 1).padStart(2, '0')}</span>
                        <div>
                          <SlideView slide={s} />
                          <span className="slide-name">{s.name}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                  <div className="slide-actions">
                    <button
                      className="icon-button"
                      aria-label="Subir diapositiva"
                      disabled={disabled || !currentIndex}
                      onClick={() => moveSlide(-1)}
                    >
                      <ArrowUp size={16} />
                    </button>
                    <button
                      className="icon-button"
                      aria-label="Bajar diapositiva"
                      disabled={disabled || currentIndex === deck.slides.length - 1}
                      onClick={() => moveSlide(1)}
                    >
                      <ArrowDown size={16} />
                    </button>
                    <button
                      className="icon-button"
                      aria-label="Eliminar diapositiva"
                      disabled={disabled || deck.slides.length === 1}
                      onClick={() => {
                        replaceDeck({
                          ...deck,
                          slides: deck.slides.filter((s) => s.id !== slide.id),
                        })
                        setSlideIndex(Math.max(0, currentIndex - 1))
                        select(undefined)
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                    <button
                      className="icon-button"
                      aria-label="Añadir diapositiva"
                      disabled={disabled}
                      onClick={addSlide}
                    >
                      <Plus size={17} />
                    </button>
                  </div>
                </aside>
                <section className="stage-area">
                  <div className="stage-toolbar">
                    <span>
                      {slide.name || 'Diapositiva'}
                      <small> / {String(currentIndex + 1).padStart(2, '0')}</small>
                    </span>
                    <span>1280 × 720</span>
                  </div>
                  <div className="canvas-surround">
                    <Canvas
                      key={slide.id}
                      slide={slide}
                      selected={selected}
                      select={select}
                      patch={patchElement}
                      disabled={disabled}
                    />
                  </div>
                  <div className="stage-hint">
                    <span>Arrastra para mover · Doble clic para escribir</span>
                    <button
                      onClick={() => {
                        select(undefined)
                        setProperties(true)
                      }}
                    >
                      Formato de diapositiva
                    </button>
                  </div>
                  <div className="notes">
                    <label htmlFor="speaker-notes">
                      NOTAS DEL PRESENTADOR<span>Solo para ti</span>
                    </label>
                    <textarea
                      id="speaker-notes"
                      value={slide.notes}
                      disabled={disabled}
                      maxLength={20000}
                      placeholder="Añade una pista, una historia o eso que no quieres olvidar…"
                      onChange={(event) => patchSlide({ notes: event.target.value })}
                    />
                  </div>
                </section>
                {properties ? (
                  <Properties
                    close={() => setProperties(false)}
                    element={element}
                    slide={slide}
                    disabled={disabled}
                    patch={(patch) => {
                      if (element) patchElement(element.id, patch)
                    }}
                    patchSlide={patchSlide}
                    duplicate={duplicateElement}
                    remove={removeElement}
                    reorder={(front) => {
                      if (element)
                        patchSlide({
                          elements: front
                            ? [...slide.elements.filter((e) => e.id !== element.id), element]
                            : [element, ...slide.elements.filter((e) => e.id !== element.id)],
                        })
                    }}
                  />
                ) : null}
              </div>
              <footer className="statusbar">
                <span>
                  Diapositiva {currentIndex + 1} de {deck.slides.length}
                </span>
                <span className="mobile-save" role="status">
                  {library.status === 'saved'
                    ? 'Guardado'
                    : library.status === 'pending'
                      ? 'Guardando…'
                      : 'Error al guardar'}
                </span>
                <span>
                  {element
                    ? `${element.type === 'text' ? 'Texto' : element.type === 'image' ? 'Imagen' : 'Forma'} seleccionado`
                    : 'Diseño panorámico · 16:9'}
                </span>
                <span>
                  <span className="status-dot" />
                  {pwa.online ? 'Online' : 'Offline'} · Almacenamiento local
                </span>
              </footer>
            </>
          ) : (
            <div className="empty-workspace">
              <img src="./x-demo.svg" alt="X Demo" />
              <span className="eyebrow">TUS IDEAS, EN ESCENA</span>
              <h1>
                {library.ready
                  ? 'Toda gran historia empieza con una idea.'
                  : 'Preparando tu espacio…'}
              </h1>
              <p>
                {filter === 'trash'
                  ? 'No hay presentaciones en la papelera.'
                  : 'Crea tu primera presentación y dale vida, incluso sin conexión.'}
              </p>
              <button
                className="primary"
                disabled={!library.ready || !library.writable}
                onClick={() => setModal('new')}
              >
                <Plus size={18} />
                Crear presentación
              </button>
            </div>
          )}
        </main>
      </div>
      {modal === 'new' ? (
        <Modal title="Una nueva historia" close={() => setModal(null)}>
          <p className="muted">Empieza con una idea. El escenario ya está listo.</p>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              newPresentation()
            }}
          >
            <label>
              Nombre de la presentación
              <input
                autoFocus
                placeholder="Mi próxima gran idea"
                value={newTitle}
                maxLength={200}
                onChange={(event) => setNewTitle(event.target.value)}
              />
            </label>
            <p className="field-caption">ELIGE TU PUNTO DE PARTIDA</p>
            <div className="new-themes">
              {(Object.keys(themes) as Theme[]).map((key) => (
                <button
                  type="button"
                  aria-pressed={newTheme === key}
                  key={key}
                  onClick={() => setNewTheme(key)}
                  style={{ background: themes[key].background, color: themes[key].color }}
                >
                  <span style={{ color: themes[key].accent }}>Aa</span>
                  <b>{themes[key].name}</b>
                  <small>Un espacio para tu historia</small>
                </button>
              ))}
            </div>
            <div className="modal-footer">
              <button type="button" className="small-button" onClick={() => setModal(null)}>
                Cancelar
              </button>
              <button className="primary" type="submit">
                Crear presentación
                <Plus size={17} />
              </button>
            </div>
          </form>
        </Modal>
      ) : null}
      {modal === 'file' ? (
        <Modal title="Tu presentación, donde quieras" close={() => setModal(null)}>
          <p className="muted">Exporta, comparte o guarda una copia de tu trabajo.</p>
          <div className="file-options">
            <button disabled={!deck || busy} onClick={() => void runExport('html')}>
              <Globe />
              <span>
                <b>Presentación web · HTML</b>
                <small>Un solo archivo. Visor con enlaces y navegación, incluso offline.</small>
              </span>
              <Download size={18} />
            </button>
            <button disabled={!deck || busy} onClick={() => void runExport('pptx')}>
              <Presentation />
              <span>
                <b>PowerPoint · PPTX</b>
                <small>Texto, formas, imágenes y notas. Revisa el resultado al abrirlo.</small>
              </span>
              <Download size={18} />
            </button>
            <button disabled={!deck || busy} onClick={() => void runExport('backup')}>
              <Download />
              <span>
                <b>Copia editable · .xdemo</b>
                <small>Continúa editando en X Demo, en este u otro dispositivo.</small>
              </span>
            </button>
            <button disabled={busy} onClick={() => void runExport('library')}>
              <FolderOpen />
              <span>
                <b>Respaldar biblioteca completa</b>
                <small>Incluye las presentaciones de la papelera.</small>
              </span>
            </button>
            <button disabled={!library.writable} onClick={() => importRef.current?.click()}>
              <Upload />
              <span>
                <b>Importar copia .xdemo</b>
                <small>Añade presentaciones sin sobrescribir las existentes. Hasta 25 MB.</small>
              </span>
            </button>
            <button
              disabled={!deck}
              onClick={() => {
                setModal(null)
                setTimeout(() => window.print(), 100)
              }}
            >
              <Download />
              <span>
                <b>Imprimir o guardar como PDF</b>
                <small>Desde el diálogo de impresión del navegador.</small>
              </span>
            </button>
            <button
              disabled={disabled}
              onClick={() => {
                if (!deck || library.decks.length >= 100)
                  return notify('No se puede duplicar: biblioteca llena.')
                const copy = duplicateDeck(deck)
                library.change((items) => [...items, copy])
                openDeck(copy.id)
                setModal(null)
              }}
            >
              <Copy />
              <span>
                <b>Duplicar presentación</b>
                <small>Crea una copia independiente.</small>
              </span>
            </button>
          </div>
          {deck && !deck.deletedAt ? (
            <button
              className="small-button danger"
              disabled={disabled}
              onClick={() => setModal('delete')}
            >
              <Trash2 size={16} />
              Mover a la papelera
            </button>
          ) : null}
        </Modal>
      ) : null}
      {modal === 'delete' ? (
        <Modal
          title={deck?.deletedAt ? 'Eliminar definitivamente' : 'Mover a la papelera'}
          close={() => setModal(null)}
        >
          <p>
            {deck?.deletedAt
              ? 'Esta acción elimina la presentación de este navegador. Guarda una copia antes de continuar.'
              : 'Podrás recuperar esta presentación desde la papelera.'}
          </p>
          <div className="modal-footer">
            <button className="small-button" onClick={() => setModal(null)}>
              Cancelar
            </button>
            <button
              className="primary"
              onClick={() => {
                if (deck?.deletedAt) {
                  library.change((items) => items.filter((d) => d.id !== deck.id))
                  setActiveId(undefined)
                  setModal(null)
                } else archive()
              }}
            >
              {deck?.deletedAt ? 'Eliminar definitivamente' : 'Mover a la papelera'}
            </button>
          </div>
        </Modal>
      ) : null}
      {modal === 'help' ? (
        <Modal title="Presenta desde cualquier lugar" close={() => setModal(null)}>
          <div className="help-brand">
            <img src="./x-demo.svg" alt="X Demo" />
            <div>
              <b>X Demo · v0.1.0</b>
              <p>Tus ideas en escena.</p>
            </div>
          </div>
          <h3>Instalar y trabajar offline</h3>
          <p>
            Abre la versión de producción con conexión y espera <b>“Disponible offline”</b>. Después
            podrás crear, editar, presentar y exportar sin internet.
          </p>
          <button
            className="primary"
            onClick={async () => {
              if (!(await pwa.install()))
                notify(
                  'En Chrome o Edge usa el menú del navegador → Instalar app. En Safari: Compartir → Añadir a pantalla de inicio o Añadir al Dock.',
                )
            }}
          >
            <Download size={17} />
            Instalar app
          </button>
          <p className="muted">
            Si no aparece la opción, usa el menú del navegador. En Safari: Compartir → Añadir a
            pantalla de inicio, o Añadir al Dock en Mac.
          </p>
          <h3>Tu trabajo se guarda en este navegador</h3>
          <p>
            El guardado es local, sin sincronización entre dispositivos. Borrar los datos del sitio
            puede eliminar las presentaciones. Descarga copias <b>.xdemo</b> con regularidad.
          </p>
          <button
            className="small-button"
            onClick={async () => {
              const granted = await navigator.storage?.persist?.()
              notify(
                granted
                  ? 'Almacenamiento persistente concedido.'
                  : 'El navegador no concedió almacenamiento persistente. Conserva tus copias de seguridad.',
              )
            }}
          >
            Solicitar almacenamiento persistente
          </button>
          <h3>Atajos</h3>
          <p>
            F5: presentar · Flechas: navegar o mover un elemento · Mayús + flechas: mover 10 px ·
            Supr: eliminar elemento · Ctrl/Cmd + Z: deshacer · Ctrl/Cmd + S: guardar.
          </p>
          <p className="muted">
            Primera versión independiente. Exportación PPTX básica; importación de PPT/PPTX,
            colaboración, audio y vídeo todavía no disponibles. Los enlaces externos requieren
            conexión. Código abierto bajo MPL-2.0.
          </p>
        </Modal>
      ) : null}
      {toast ? (
        <div className="toast" role="status">
          <span>{toast}</span>
          <button className="icon-button" aria-label="Cerrar aviso" onClick={() => setToast('')}>
            <X size={16} />
          </button>
        </div>
      ) : null}
      {busy ? (
        <div className="busy-indicator" role="status">
          Preparando archivo…
        </div>
      ) : null}
      {presenting && deck ? (
        <Presenter deck={deck} start={currentIndex} close={closePresenter} />
      ) : null}
      {deck ? (
        <div className="print-deck">
          {deck.slides.map((s) => (
            <div className="print-slide" key={s.id}>
              <SlideView slide={s} />
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}
