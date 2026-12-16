import { describe, expect, it } from 'vitest'
import { createDeck, createElement, safeUrl } from './model'
import { backupData, exportHTML, parseBackup } from './files'
describe('X Demo files', () => {
  it('round trips content, images and notes with fresh identifiers', () => {
    const d = createDeck('Mi historia', 'midnight', true)
    d.slides[0].notes = 'Una pausa aquí'
    d.slides[0].elements.push(
      createElement('image', { src: 'data:image/png;base64,YQ==', alt: 'Un ejemplo' }),
    )
    const copy = parseBackup(backupData([d]))[0]
    expect(copy.id).not.toBe(d.id)
    expect(copy.slides[0].id).not.toBe(d.slides[0].id)
    expect(copy.slides[0].notes).toBe('Una pausa aquí')
    expect(copy.slides[0].elements.at(-1)?.src).toBe('data:image/png;base64,YQ==')
    expect(copy.title).toBe('Mi historia')
    expect(copy.slides[1].elements[1].h).toBe(d.slides[1].elements[1].h)
  })
  it('rejects unsupported versions, malformed objects and remote images', () => {
    expect(() => parseBackup('{')).toThrow()
    expect(() => parseBackup('{"format":"x-demo","version":2,"decks":[]}')).toThrow()
    const d = createDeck()
    d.slides[0].elements.push(createElement('image', { src: 'https://tracker.example/image.png' }))
    expect(() => parseBackup(backupData([d]))).toThrow()
    d.slides = []
    expect(() => parseBackup(backupData([d]))).toThrow()
  })
  it('rejects non-finite geometry and prevents oversized imported models', () => {
    const d = createDeck()
    d.slides[0].elements[0].x = NaN
    expect(() => parseBackup(backupData([d]))).toThrow()
    d.slides = Array.from({ length: 201 }, () => createDeck().slides[0])
    expect(() => parseBackup(backupData([d]))).toThrow()
  })
  it('escapes user markup and strips script links in standalone HTML', () => {
    const d = createDeck('</title><script>alert(1)</script>')
    d.slides[0].elements.push(
      createElement('text', {
        text: '</script><img src=x onerror=alert(1)>',
        href: 'javascript:alert(1)',
      }),
    )
    const html = exportHTML(d)
    expect(html).not.toContain('<script>alert(1)</script>')
    expect(html).not.toContain('<img src=x')
    expect(html).not.toContain('javascript:')
    expect(html).toContain('&lt;/script&gt;')
    expect(safeUrl('data:text/html,hello')).toBe('')
    expect(safeUrl('https://example.com')).toBe('https://example.com/')
  })
})
