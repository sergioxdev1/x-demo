import { memo } from 'react'
import { safeUrl, type Element, type Slide } from '../lib/model'
import { elementStyle } from '../lib/styles'
export const ObjectContent = memo(function ObjectContent({ element: e }: { element: Element }) {
  return e.type === 'image' ? (
    <img src={e.src} alt={e.alt} draggable={false} />
  ) : e.type === 'text' ? (
    <>{e.text}</>
  ) : null
})
const SlideView = memo(function SlideView({
  slide,
  links = false,
}: {
  slide: Slide
  links?: boolean
}) {
  return (
    <div className="slide-view" style={{ background: slide.background }}>
      {slide.elements.map((e) => (
        <div className="slide-object" key={e.id} style={elementStyle(e)}>
          {links && safeUrl(e.href) ? (
            <a href={safeUrl(e.href)} target="_blank" rel="noopener noreferrer">
              <ObjectContent element={e} />
            </a>
          ) : (
            <ObjectContent element={e} />
          )}
        </div>
      ))}
    </div>
  )
})
export default SlideView
