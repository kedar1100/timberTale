import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getProduct, saveConfig , resetConfig} from '../api'
import { imagesForProduct } from '../images'
import { formatPrice, labelFromSlug } from '../format'
import Slideshow from '../components/Slideshow'


const TEXTURES = ['oak', 'walnut', 'white', 'charcoal']
const title = (value) => value.charAt(0).toUpperCase() + value.slice(1)

function ProductDetailView({ id }) {
  const [product, setProduct] = useState(null)
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')
  const [form, setForm] = useState(null)
  const [saving, setSaving] = useState(false)
  const [resetting,setResetting] = useState(false)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true

    getProduct(id)
      .then((data) => {
        if (!active) return
        setProduct(data)
        setForm({
          lengthMm: data.lengthMm,
          widthMm: data.widthMm,
          heightMm: data.heightMm,
          texture: data.texture,
        })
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
  }, [id])

  const images = useMemo(
    () => (product ? imagesForProduct(product.slug, product.category) : []),
    [product],
  )

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!product || !form) return

    setSaving(true)
    setNotice('')
    setError('')

    try {
      const saved = await saveConfig({
        productId: product.id,
        lengthMm: Number(form.lengthMm),
        widthMm: Number(form.widthMm),
        heightMm: Number(form.heightMm),
        texture: form.texture,
      })

      setProduct((current) => ({
        ...current,
        lengthMm: saved.lengthMm,
        widthMm: saved.widthMm,
        heightMm: saved.heightMm,
        texture: saved.texture,
        customized: true,
      }))
      setNotice('Configuration saved')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleReset() {
    if(!product) return

    setResetting(true)
    setNotice('')
    setError('')

    try {
      await resetConfig(product.id)

      const fresh = await getProduct(product.id)
      setProduct(fresh)
      setForm({
        lengthMm: fresh.lengthMm,
        widthMm: fresh.widthMm,
        heightMm: fresh.heightMm,
        texture: fresh.texture,
      })
      setNotice('Reset to default configuration.')
    } catch(err){
        setError(err.message)
      }finally{
        setResetting(false)
      }
  }

  if (status === 'loading') {
    return <p className="empty-panel">Loading product…</p>
  }

  if (status === 'error') {
    return (
      <>
        <div className="banner error">{error}</div>
        <p className="empty-panel">
          <Link to="/">Back to categories</Link>
        </p>
      </>
    )
  }

  if (!product || !form) return null

  return (
    <section>
      <nav className="breadcrumb">
        <Link to="/">Categories</Link> <span>/</span>{' '}
        <Link to={`/category/${product.category}`}>{labelFromSlug(product.category)}</Link>{' '}
        <span>/</span> {product.name}
      </nav>

      <div className="product-layout">
        <Slideshow images={images} name={product.name} />

        <div className="product-info">
          <span className="eyebrow">{labelFromSlug(product.category)}</span>
          <h1>{product.name}</h1>
          <p className="product-price">{formatPrice(product.price)}</p>
          <p className="product-note">
            {product.customized ? (
              <span className="badge">Customized</span>
            ) : (
              <span className="badge muted">Using default size</span>
            )}
            <span className="default-size">
              Default: {product.defaultLengthMm} × {product.defaultWidthMm} × {product.defaultHeightMm} mm
            </span>
          </p>

          <form className="config-form" onSubmit={handleSubmit}>
            <div className="field-row">
              <div className="field">
                <label htmlFor="length">Length (mm)</label>
                <input
                  id="length"
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={form.lengthMm}
                  onChange={(event) => updateField('lengthMm', event.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="width">Width (mm)</label>
                <input
                  id="width"
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={form.widthMm}
                  onChange={(event) => updateField('widthMm', event.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="height">Height (mm)</label>
                <input
                  id="height"
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={form.heightMm}
                  onChange={(event) => updateField('heightMm', event.target.value)}
                />
              </div>
            </div>

            <div className="field">
              <span className="field-label">Texture / skin</span>
              <div className="swatches">
                {TEXTURES.map((texture) => (
                  <button
                    key={texture}
                    type="button"
                    className={`swatch${form.texture === texture ? ' is-active' : ''}`}
                    onClick={() => updateField('texture', texture)}
                    aria-pressed={form.texture === texture}
                  >
                    <span className={`swatch-dot ${texture}`} />
                    {title(texture)}
                  </button>
                ))}
              </div>
            </div>
            <div className='form-actions'>

            <button className="save-btn" type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Save configuration'}
            </button>

            <button className="reset-btn" type="button" onClick={handleReset} disabled={saving || resetting || !product.customized}>
              {resetting ? 'Please Wait...' : 'Reset'}
            </button>
            </div>

            {notice && <p className="notice ok">{notice}</p>}
            {error && <p className="notice err">{error}</p>}
          </form>
        </div>
      </div>
    </section>
  )
}

export default ProductDetail

function ProductDetail() {
  const { id } = useParams()
  return <ProductDetailView key={id} id={id} />
}
