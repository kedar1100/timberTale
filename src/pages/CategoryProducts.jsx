import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getProducts } from '../api'
import { imagesForProduct } from '../images'
import { labelFromSlug } from '../format'
import ProductCard from '../components/ProductCard'

function CategoryProductsView({ category }) {
  const [products, setProducts] = useState([])
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    getProducts({ category })
      .then((data) => {
        if (!active) return
        setProducts(data)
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
  }, [category])

  const label = labelFromSlug(category)

  return (
    <section>
      <nav className="breadcrumb">
        <Link to="/">Categories</Link> <span>/</span> {label}
      </nav>

      <h1 className="page-title">{label}</h1>
      <p className="page-subtitle">
        {status === 'ready' && products.length > 0
          ? `${products.length} ${products.length === 1 ? 'product' : 'products'}`
          : ' '}
      </p>

      {status === 'error' && <div className="banner error">{error}</div>}
      {status === 'loading' && <p className="empty-panel">Loading products…</p>}

      {status === 'ready' && products.length === 0 && (
        <div className="empty-panel state-box">
          <p>No furniture found in “{label}”.</p>
          <Link to="/">Browse all categories</Link>
        </div>
      )}

      {products.length > 0 && (
        <div className="grid">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              image={imagesForProduct(product.slug, product.category)[0]}
            />
          ))}
        </div>
      )}
    </section>
  )
}

function CategoryProducts() {
  const { category } = useParams()
  return <CategoryProductsView key={category} category={category} />
}

export default CategoryProducts
