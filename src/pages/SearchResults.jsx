import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getProducts } from '../api'
import { imagesForProduct } from '../images'
import ProductCard from '../components/ProductCard'

function SearchResults() {
  const [searchParams] = useSearchParams()
  const query = (searchParams.get('q') ?? '').trim()

  const [result, setResult] = useState({ query: '', status: 'idle', products: [], error: '' })

  useEffect(() => {
    if (!query) return undefined

    let active = true

    getProducts({ q: query })
      .then((data) => {
        if (!active) return
        setResult({ query, status: 'ready', products: data, error: '' })
      })
      .catch((err) => {
        if (!active) return
        setResult({ query, status: 'error', products: [], error: err.message })
      })

    return () => {
      active = false
    }
  }, [query])

  // While a new query is in flight, keep showing loading instead of stale rows.
  const isCurrent = result.query === query
  const status = !query ? 'idle' : isCurrent ? result.status : 'loading'
  const products = isCurrent ? result.products : []
  const error = isCurrent ? result.error : ''

  return (
    <section>
      <nav className="breadcrumb">
        <Link to="/">Categories</Link> <span>/</span> Search
      </nav>

      <h1 className="page-title">Search</h1>
      <p className="page-subtitle">
        {query
          ? `Matches for “${query}”.`
          : 'Type a product name in the search box above.'}
      </p>

      {status === 'error' && <div className="banner error">{error}</div>}
      {status === 'loading' && <p className="empty-panel">Searching…</p>}

      {status === 'idle' && (
        <div className="empty-panel state-box">
          <p>Looking for something specific?</p>
          <Link to="/">Browse all categories</Link>
        </div>
      )}

      {status === 'ready' && products.length === 0 && (
        <div className="empty-panel state-box">
          <p>Nothing matched “{query}”.</p>
          <Link to="/">Browse all categories</Link>
        </div>
      )}

      {status === 'ready' && products.length > 0 && (
        <>
          <p className="page-subtitle">
            {products.length} {products.length === 1 ? 'result' : 'results'} for “{query}”
          </p>
          <div className="grid">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                image={imagesForProduct(product.slug, product.category)[0]}
              />
            ))}
          </div>
        </>
      )}
    </section>
  )
}

export default SearchResults
