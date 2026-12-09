import { useMemo, useState } from 'react'

const PLACEHOLDER_TINTS = ['#e9ded2', '#ded2c5', '#efe4d8']

function Slideshow({ images, name }) {
  const [index, setIndex] = useState(0)
  const slides = useMemo(() => images ?? [], [images])
  const hasImages = slides.length > 0
  const total = hasImages ? slides.length : 3

  const go = (delta) => setIndex((current) => (current + delta + total) % total)

  return (
    <div className="slideshow">
      <div
        className="slide-main"
        style={hasImages ? undefined : { background: PLACEHOLDER_TINTS[index % PLACEHOLDER_TINTS.length] }}
      >
        {hasImages ? (
          <img src={slides[index]} alt={`${name} view ${index + 1}`} />
        ) : (
          <div className="slide-placeholder">
            <span>{name}</span>
            <small>Photo {index + 1} of {total}</small>
          </div>
        )}

        {total > 1 && (
          <>
            <button type="button" className="slide-nav prev" onClick={() => go(-1)} aria-label="Previous image">
              ‹
            </button>
            <button type="button" className="slide-nav next" onClick={() => go(1)} aria-label="Next image">
              ›
            </button>
          </>
        )}
      </div>

      {total > 1 && (
        <div className="thumbs">
          {Array.from({ length: total }, (_, i) => (
            <button
              key={i}
              type="button"
              className={`thumb${i === index ? ' is-active' : ''}`}
              onClick={() => setIndex(i)}
              aria-label={`Show view ${i + 1}`}
              style={hasImages ? undefined : { background: PLACEHOLDER_TINTS[i % PLACEHOLDER_TINTS.length] }}
            >
              {hasImages ? <img src={slides[i]} alt="" /> : <span>{i + 1}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default Slideshow
