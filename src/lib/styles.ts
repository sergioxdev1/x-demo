import type { CSSProperties } from 'react'
import type { Element } from './model'
export const elementStyle = (e: Element): CSSProperties => ({
  left: `${e.x / 12.8}%`,
  top: `${e.y / 7.2}%`,
  width: `${e.w / 12.8}%`,
  height: `${e.h / 7.2}%`,
  color: e.color,
  fontSize: `${e.fontSize / 12.8}cqw`,
  fontWeight: e.bold ? 700 : 400,
  fontStyle: e.italic ? 'italic' : 'normal',
  textAlign: e.align,
  background: e.type === 'rect' || e.type === 'ellipse' ? e.fill : undefined,
  borderRadius: e.type === 'ellipse' ? '50%' : undefined,
})
