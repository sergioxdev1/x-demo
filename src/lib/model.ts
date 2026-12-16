export const WIDTH = 1280
export const HEIGHT = 720
export type Theme = 'studio' | 'midnight' | 'sunrise'
export type Layout = 'cover' | 'content' | 'blank'
export interface Element {
  id: string
  type: 'text' | 'rect' | 'ellipse' | 'image'
  x: number
  y: number
  w: number
  h: number
  text: string
  color: string
  fill: string
  fontSize: number
  bold: boolean
  italic: boolean
  align: 'left' | 'center' | 'right'
  src: string
  alt: string
  href: string
}
export interface Slide {
  id: string
  name: string
  background: string
  notes: string
  transition: 'none' | 'fade'
  elements: Element[]
}
export interface Deck {
  id: string
  title: string
  theme: Theme
  createdAt: string
  updatedAt: string
  starred: boolean
  deletedAt?: string
  slides: Slide[]
}
export const themes = {
  studio: { name: 'Estudio', background: '#fffafc', color: '#302035', accent: '#d60083' },
  midnight: { name: 'Medianoche', background: '#201629', color: '#ffffff', accent: '#ff9c3a' },
  sunrise: { name: 'Amanecer', background: '#fff3e6', color: '#492b29', accent: '#df5100' },
} as const
export const uid = () => crypto.randomUUID()
export const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value))
export function createElement(type: Element['type'], patch: Partial<Element> = {}): Element {
  return {
    id: uid(),
    type,
    x: 120,
    y: 180,
    w: type === 'text' ? 700 : 280,
    h: type === 'text' ? 140 : 220,
    text: 'Escribe tu idea',
    color: '#302035',
    fill: '#d60083',
    fontSize: 40,
    bold: false,
    italic: false,
    align: 'left',
    src: '',
    alt: '',
    href: '',
    ...patch,
  }
}
export function createSlide(theme: Theme = 'studio', layout: Layout = 'content'): Slide {
  const t = themes[theme]
  const elements: Element[] =
    layout === 'blank'
      ? []
      : layout === 'cover'
        ? [
            createElement('rect', { x: 0, y: 0, w: 20, h: HEIGHT, fill: t.accent }),
            createElement('text', {
              x: 100,
              y: 96,
              w: 940,
              h: 42,
              fontSize: 22,
              text: 'UNA IDEA PUEDE CAMBIARLO TODO',
              color: t.accent,
              bold: true,
            }),
            createElement('text', {
              x: 100,
              y: 210,
              w: 1030,
              h: 205,
              fontSize: 86,
              bold: true,
              text: 'Tus ideas merecen\nun gran escenario.',
              color: t.color,
            }),
            createElement('text', {
              x: 105,
              y: 495,
              w: 960,
              h: 100,
              fontSize: 29,
              text: 'Cuenta tu historia. Conecta con tu audiencia.\nPresenta desde cualquier lugar con X Demo.',
              color: t.color,
            }),
            createElement('ellipse', { x: 1110, y: 565, w: 95, h: 95, fill: '#ff8800' }),
          ]
        : [
            createElement('text', {
              x: 90,
              y: 72,
              w: 1100,
              h: 100,
              fontSize: 60,
              bold: true,
              text: 'Una nueva perspectiva',
              color: t.color,
            }),
            createElement('rect', { x: 90, y: 200, w: 100, h: 8, fill: t.accent }),
            createElement('text', {
              x: 90,
              y: 265,
              w: 1080,
              h: 320,
              fontSize: 35,
              text: '• Empieza con una idea clara\n\n• Dale espacio a lo importante\n\n• Haz que tu mensaje se recuerde',
              color: t.color,
            }),
          ]
  return {
    id: uid(),
    name: layout === 'cover' ? 'Portada' : 'Diapositiva',
    background: t.background,
    notes: '',
    transition: 'fade',
    elements,
  }
}
export function createDeck(
  title = 'Presentación sin título',
  theme: Theme = 'studio',
  demo = false,
): Deck {
  const now = new Date().toISOString()
  const slides = [createSlide(theme, 'cover')]
  if (demo) {
    const second = createSlide(theme)
    second.elements[0].text = 'De una idea a una gran historia'
    second.notes = 'Presenta las tres ideas principales. Haz una pausa entre cada una.'
    slides.push(second)
    const end = createSlide(theme, 'cover')
    end.elements[1].text = 'EL SIGUIENTE PASO EMPIEZA CONTIGO'
    end.elements[2].text = 'Hazlo simple.\nHazlo memorable.'
    end.elements[3].text = 'Gracias por ser parte de esta historia.'
    slides.push(end)
  }
  return { id: uid(), title, theme, createdAt: now, updatedAt: now, starred: false, slides }
}
export function duplicateDeck(deck: Deck): Deck {
  const copy = structuredClone(deck)
  const now = new Date().toISOString()
  return {
    ...copy,
    id: uid(),
    title: `${deck.title} (copia)`,
    createdAt: now,
    updatedAt: now,
    deletedAt: undefined,
    slides: copy.slides.map((s) => ({
      ...s,
      id: uid(),
      elements: s.elements.map((e) => ({ ...e, id: uid() })),
    })),
  }
}
export function safeUrl(value: string): string {
  try {
    const u = new URL(value)
    return ['http:', 'https:'].includes(u.protocol) ? u.href : ''
  } catch {
    return ''
  }
}
export function isColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[\da-f]{6}$/i.test(value)
}
