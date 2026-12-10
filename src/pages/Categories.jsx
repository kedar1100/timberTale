import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getCategories } from '../api'
import { imagesForCategory } from '../images'
import { labelFromSlug } from '../format'

function Categories() {
  const [categories, setCategories] = useState([])
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    getCategories()
      .then((data) => {
        if (!active) return
        setCategories(data)
        setStatus('ready')
      })
      .catch((err) => {
        if (!active) return
        setError(err.message)
        setStatus('error')
      })

    return () => {
      active = false
    }
  }, [])

  return (
    <section>
      <h1 className="page-title">Shop by Categories</h1>
      <p className="page-subtitle">Choose a category to browse furniture.</p>

      {status === 'error' && <div className="banner error">{error}</div>}
      {status === 'loading' && <p className="empty-panel">Loading categories…</p>}

      {status === 'ready' && categories.length === 0 && (
        <div className="empty-panel state-box">
          <p>No categories yet — the product catalogue is empty.</p>
          <p className="hint">Run <code>npm run db:setup</code> to load the sample products.</p>
        </div>
      )}

      {categories.length > 0 && (
        <div className="category-grid">
          {categories.map((category) => {
            const label = labelFromSlug(category.category)
            const image = imagesForCategory(category.category)[0]

            return (
              <Link key={category.category} to={`/category/${category.category}`} className="category-tile">
                <div className="category-media">
                  {image ? (
                    <img src={image} alt={label} />
                  ) : (
                    <span className="placeholder">{label.charAt(0)}</span>
                  )}
                </div>
                <div className="category-body">
                  <h2>{label}</h2>
                  <span>
                    {category.count} {category.count === 1 ? 'product' : 'products'}
                  </span>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </section>
  )
}

export default Categories
