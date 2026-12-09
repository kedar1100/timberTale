import { Link } from 'react-router-dom'
import { formatPrice } from '../format'

function ProductCard({ product, image }) {
  return (
    <Link to={`/product/${product.id}`} className="card">
      <div className="card-media">
        {image ? (
          <img src={image} alt={product.name} />
        ) : (
          <span className="placeholder">{product.name.charAt(0)}</span>
        )}
      </div>
      <div className="card-body">
        <div className="card-header">
          <h2 className="card-title">{product.name}</h2>
          {product.customized && <span className="badge">Customized</span>}
        </div>
        <p className="price">{formatPrice(product.price)}</p>
        <p className="dims">
          {product.lengthMm} × {product.widthMm} × {product.heightMm} mm
        </p>
      </div>
    </Link>
  )
}

export default ProductCard
