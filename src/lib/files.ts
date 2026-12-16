import {
  clamp,
  duplicateDeck,
  isColor,
  safeUrl,
  themes,
  type Deck,
  type Element,
  type Slide,
  type Theme,
} from './model'

export const MAX_IMPORT_BYTES = 25 * 1024 * 1024
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const fail = (): never => {
  throw new Error('El archivo no es una copia X Demo válida o excede sus límites.')
}
const record = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : fail()
const text = (v: unknown, max = 20000): string =>
  typeof v === 'string' && v.length <= max ? v : fail()
const num = (v: unknown, min: number, max: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? clamp(v, min, max) : fail()
const color = (v: unknown): string => (isColor(v) ? v : fail())
function readElement(value: unknown): Element {
  const e = record(value)
  if (!['text', 'rect', 'ellipse', 'image'].includes(String(e.type))) fail()
  const src = text(e.src, 8 * 1024 * 1024)
  if (e.type === 'image' && !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(src))
    fail()
  const x = num(e.x, 0, 1279)
  const y = num(e.y, 0, 719)
  return {
    id: text(e.id, 200),
    type: e.type as Element['type'],
    x,
    y,
    w: num(e.w, 1, 1280 - x),
    h: num(e.h, 1, 720 - y),
    text: text(e.text),
    color: color(e.color),
    fill: color(e.fill),
    fontSize: num(e.fontSize, 10, 160),
    bold: e.bold === true,
    italic: e.italic === true,
    align: e.align === 'center' || e.align === 'right' ? e.align : 'left',
    src: e.type === 'image' ? src : '',
    alt: text(e.alt, 500),
    href: safeUrl(text(e.href, 2000)),
  }
}
function readSlide(value: unknown): Slide {
  const s = record(value)
  if (!Array.isArray(s.elements) || s.elements.length > 200) fail()
  return {
    id: text(s.id, 200),
    name: text(s.name, 200),
    background: color(s.background),
    notes: text(s.notes),
    transition: s.transition === 'fade' ? 'fade' : 'none',
    elements: (s.elements as unknown[]).map(readElement),
  }
}
export function parseBackup(raw: string): Deck[] {
  if (new TextEncoder().encode(raw).length > MAX_IMPORT_BYTES)
    throw new Error('El archivo supera 25 MB.')
  let value: Record<string, unknown>
  try {
    value = record(JSON.parse(raw))
  } catch {
    return fail()
  }
  if (
    value.format !== 'x-demo' ||
    value.version !== 1 ||
    !Array.isArray(value.decks) ||
    value.decks.length > 100
  )
    fail()
  return (value.decks as unknown[]).map((v: unknown) => {
    const d = record(v)
    if (!Array.isArray(d.slides) || d.slides.length < 1 || d.slides.length > 200) fail()
    const theme: Theme = Object.hasOwn(themes, String(d.theme)) ? (d.theme as Theme) : 'studio'
    const deck: Deck = {
      id: text(d.id, 200),
      title: text(d.title, 200),
      theme,
      createdAt: '',
      updatedAt: '',
      starred: d.starred === true,
      slides: (d.slides as unknown[]).map(readSlide),
    }
    const copy = duplicateDeck(deck)
    copy.title = deck.title
    return copy
  })
}
export const backupData = (decks: Deck[]) => JSON.stringify({ format: 'x-demo', version: 1, decks })
export const filename = (title: string) =>
  Array.from(title, (c) => (c.charCodeAt(0) < 32 || '<>:"/\\|?*'.includes(c) ? '-' : c))
    .join('')
    .trim()
    .slice(0, 100) || 'presentacion'
export function download(content: BlobPart, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
export const escapeHTML = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  )
export function elementHTML(e: Element): string {
  const style = `left:${e.x / 12.8}%;top:${e.y / 7.2}%;width:${e.w / 12.8}%;height:${e.h / 7.2}%;color:${e.color};font-size:${e.fontSize / 12.8}cqw;font-weight:${e.bold ? 700 : 400};font-style:${e.italic ? 'italic' : 'normal'};text-align:${e.align};${e.type === 'rect' || e.type === 'ellipse' ? `background:${e.fill};border-radius:${e.type === 'ellipse' ? '50%' : '0'};` : ''}`
  const content =
    e.type === 'image'
      ? `<img src="${escapeHTML(e.src)}" alt="${escapeHTML(e.alt)}">`
      : e.type === 'text'
        ? escapeHTML(e.text)
        : ''
  const link = safeUrl(e.href)
  return `<div class="object" style="${style}">${link ? `<a href="${escapeHTML(link)}" target="_blank" rel="noopener noreferrer">${content}</a>` : content}</div>`
}
export function exportHTML(deck: Deck): string {
  const slides = deck.slides
    .map(
      (s, i) =>
        `<section class="slide ${s.transition}" aria-label="Diapositiva ${i + 1}" ${i ? 'hidden' : ''} style="background:${s.background}">${s.elements.map(elementHTML).join('')}</section>`,
    )
    .join('')
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHTML(deck.title)} · X Demo</title><style>
*{box-sizing:border-box}body{margin:0;background:#17121c;color:#fff;font-family:'Segoe UI',Arial,sans-serif;display:grid;place-items:center;min-height:100dvh}.screen{width:min(100vw,177.77dvh);container-type:inline-size}.slide{position:relative;width:100%;aspect-ratio:16/9;overflow:hidden}.slide[hidden]{display:none}.object{position:absolute;white-space:pre-wrap;line-height:1.2;overflow:hidden;overflow-wrap:anywhere}.object img{width:100%;height:100%;object-fit:contain}.object a{display:block;width:100%;height:100%;color:inherit;text-decoration:underline}.controls{position:fixed;bottom:12px;left:50%;transform:translateX(-50%);display:flex;gap:12px;align-items:center;background:#211827e8;border:1px solid #ffffff30;border-radius:14px;padding:8px 14px;font-size:14px}.controls button{background:#443049;color:white;border:0;border-radius:7px;padding:8px 12px;cursor:pointer}.controls button:disabled{opacity:.4}.fade{animation:appear .25s}@keyframes appear{from{opacity:0}to{opacity:1}}@media(prefers-reduced-motion:reduce){.fade{animation:none}}@media print{body{display:block;background:white}.screen{width:100%}.slide[hidden]{display:block}.slide{break-after:page;page-break-after:always}.controls{display:none}@page{size:1280px 720px;margin:0}}
</style></head><body><main class="screen" aria-label="${escapeHTML(deck.title)}">${slides}</main><nav class="controls" aria-label="Presentación"><button id="prev" aria-label="Anterior">←</button><span id="counter" aria-live="polite"></span><button id="next" aria-label="Siguiente">→</button><button id="full">Pantalla completa</button></nav><script>
const slides=[...document.querySelectorAll('.slide')];let index=0;const prev=document.getElementById('prev'),next=document.getElementById('next');function show(n){index=Math.max(0,Math.min(slides.length-1,n));slides.forEach((s,i)=>s.hidden=i!==index);document.getElementById('counter').textContent=(index+1)+' / '+slides.length;prev.disabled=index===0;next.disabled=index===slides.length-1;history.replaceState(null,'','#'+(index+1))}prev.onclick=()=>show(index-1);next.onclick=()=>show(index+1);document.getElementById('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{})};document.addEventListener('keydown',e=>{if(['ArrowRight','PageDown',' '].includes(e.key)){e.preventDefault();show(index+1)}if(['ArrowLeft','PageUp'].includes(e.key)){e.preventDefault();show(index-1)}if(e.key==='Home')show(0);if(e.key==='End')show(slides.length-1)});show((parseInt(location.hash.slice(1),10)||1)-1);
</script></body></html>`
}
export async function exportPPTX(deck: Deck) {
  const { default: PptxGenJS } = await import('pptxgenjs')
  const pptx = new PptxGenJS()
  pptx.layout = 'LAYOUT_WIDE'
  pptx.author = 'X Demo'
  pptx.subject = 'Presentación creada con X Demo'
  pptx.title = deck.title
  for (const s of deck.slides) {
    const slide = pptx.addSlide()
    slide.background = { color: s.background.slice(1) }
    slide.addNotes(s.notes)
    for (const e of s.elements) {
      const geometry = { x: e.x / 96, y: e.y / 96, w: e.w / 96, h: e.h / 96 }
      const hyperlink = safeUrl(e.href) ? { url: safeUrl(e.href) } : undefined
      if (e.type === 'text')
        slide.addText(e.text, {
          ...geometry,
          color: e.color.slice(1),
          fontFace: 'Arial',
          fontSize: e.fontSize * 0.75,
          bold: e.bold,
          italic: e.italic,
          align: e.align,
          valign: 'top',
          margin: 0,
          breakLine: false,
          hyperlink,
        })
      else if (e.type === 'image')
        slide.addImage({
          ...geometry,
          sizing: { type: 'contain', w: geometry.w, h: geometry.h },
          data: e.src,
          altText: e.alt,
          hyperlink,
        })
      else
        slide.addShape(e.type === 'ellipse' ? pptx.ShapeType.ellipse : pptx.ShapeType.rect, {
          ...geometry,
          fill: { color: e.fill.slice(1) },
          line: { color: e.fill.slice(1), transparency: 100 },
          hyperlink,
        })
    }
  }
  await pptx.writeFile({ fileName: `${filename(deck.title)}.pptx` })
}
export async function readImage(file: File): Promise<{ src: string; w: number; h: number }> {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > MAX_IMAGE_BYTES)
    throw new Error('Usa una imagen PNG, JPG o WebP de hasta 5 MB.')
  const src = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'))
    reader.readAsDataURL(file)
  })
  const img = new Image()
  img.src = src
  await img.decode().catch(() => {
    throw new Error('La imagen no se pudo abrir.')
  })
  const scale = Math.min(1, 1600 / Math.max(img.width, img.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(img.width * scale))
  canvas.height = Math.max(1, Math.round(img.height * scale))
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('No se pudo procesar la imagen.')
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  const fit = Math.min(700 / canvas.width, 440 / canvas.height)
  return {
    src: canvas.toDataURL('image/png'),
    w: Math.round(canvas.width * fit),
    h: Math.round(canvas.height * fit),
  }
}
