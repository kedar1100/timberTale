import express from 'express'
import { pool } from './db.js'

const app = express()
const PORT = Number(process.env.PORT) || 3001
const TEXTURES = ['oak', 'walnut', 'white', 'charcoal']

app.use(express.json())

// Health check does not need a device id, so register it before the middleware.
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1')
    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message })
  }
})

function requireDeviceId(req, res, next) {
  const deviceId = req.get('X-Device-Id')

  if (!deviceId || deviceId.length > 200) {
    return res.status(400).json({ error: 'Missing or invalid X-Device-Id header' })
  }

  req.deviceId = deviceId
  next()
}

app.use('/api', requireDeviceId)

// Effective values: the device's saved configuration, falling back to defaults.
const productSelect = `
  SELECT p.id,
         p.product_name,
         p.slug,
         p.category,
         p.price,
         p.length_mm AS default_length_mm,
         p.width_mm  AS default_width_mm,
         p.height_mm AS default_height_mm,
         COALESCE(c.length_mm, p.length_mm) AS length_mm,
         COALESCE(c.width_mm,  p.width_mm)  AS width_mm,
         COALESCE(c.height_mm, p.height_mm) AS height_mm,
         COALESCE(c.texture, 'oak')         AS texture,
         (c.device_id IS NOT NULL)          AS customized,
         c.updated_at
  FROM products p
  LEFT JOIN configurations c
    ON c.product_id = p.id AND c.device_id = $1
`

function toProduct(row) {
  return {
    id: row.id,
    name: row.product_name,
    slug: row.slug,
    category: row.category,
    price: Number(row.price),
    defaultLengthMm: row.default_length_mm,
    defaultWidthMm: row.default_width_mm,
    defaultHeightMm: row.default_height_mm,
    lengthMm: row.length_mm,
    widthMm: row.width_mm,
    heightMm: row.height_mm,
    texture: row.texture,
    customized: row.customized,
    updatedAt: row.updated_at,
  }
}

app.get('/api/categories', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT category, count(*)::int AS count
       FROM products
       GROUP BY category
       ORDER BY min(id)`,
    )
    res.json(rows)
  } catch (err) {
    next(err)
  }
})

// Word-level Levenshtein match. Every word of the query must be within an
// edit distance of some word in the product's name/slug/category. A substring
// hit counts as an exact match so prefixes like "ward" still find "Wardrobe".
function fuzzyMatch(queryParam) {
  return `
  CROSS JOIN LATERAL (
    SELECT bool_and(t.best <= t.allowed) AS matches,
           COALESCE(sum(t.best), 0)::int   AS score,
           COALESCE(max(t.best), 0)::int   AS worst
    FROM (
      SELECT min(
               CASE WHEN w.word LIKE '%' || qt.token || '%' THEN 0
                    ELSE levenshtein(qt.token, w.word)
               END
             ) AS best,
             GREATEST(1, LEAST(2, ceil(length(qt.token) / 3.0)::int)) AS allowed
      FROM unnest(string_to_array(regexp_replace(lower(${queryParam}), '[^a-z0-9]+', ' ', 'g'), ' ')) AS qt(token)
      CROSS JOIN LATERAL unnest(
        string_to_array(
          regexp_replace(lower(p.product_name || ' ' || p.slug || ' ' || p.category), '[^a-z0-9]+', ' ', 'g'),
          ' '
        )
      ) AS w(word)
      WHERE qt.token <> '' AND w.word <> ''
      GROUP BY qt.token
    ) t
  ) m`
}

app.get('/api/products', async (req, res, next) => {
  try {
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : ''
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : ''

    if (q.length > 100) {
      return res.status(400).json({ error: 'Search query is too long' })
    }

    // Nothing searchable (e.g. only punctuation) means no matches.
    if (q && !/[a-z0-9]/i.test(q)) {
      return res.json([])
    }

    const params = [req.deviceId]
    const where = []
    let sql = productSelect

    if (q) {
      params.push(q)
      sql += fuzzyMatch(`$${params.length}`)
      where.push('m.matches')
    }

    if (category) {
      params.push(category)
      where.push(`p.category = $${params.length}`)
    }

    if (where.length) {
      sql += ` WHERE ${where.join(' AND ')}`
    }

    sql += q ? ' ORDER BY m.score, m.worst, p.id' : ' ORDER BY p.id'

    const { rows } = await pool.query(sql, params)
    res.json(rows.map(toProduct))
  } catch (err) {
    next(err)
  }
})

app.get('/api/products/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id)

    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: 'Product id must be an integer' })
    }

    const { rows } = await pool.query(`${productSelect} WHERE p.id = $2`, [req.deviceId, id])

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Product not found' })
    }

    res.json(toProduct(rows[0]))
  } catch (err) {
    next(err)
  }
})

const isPositiveInt = (value) => Number.isInteger(value) && value > 0 && value <= 100000

app.post('/api/configurations', async (req, res, next) => {
  try {
    const { productId, lengthMm, widthMm, heightMm, texture } = req.body ?? {}

    if (!Number.isInteger(productId)) {
      return res.status(400).json({ error: 'productId must be an integer' })
    }

    if (![lengthMm, widthMm, heightMm].every(isPositiveInt)) {
      return res.status(400).json({ error: 'lengthMm, widthMm and heightMm must be positive integers' })
    }

    if (!TEXTURES.includes(texture)) {
      return res.status(400).json({ error: `texture must be one of: ${TEXTURES.join(', ')}` })
    }

    const product = await pool.query('SELECT 1 FROM products WHERE id = $1', [productId])

    if (product.rowCount === 0) {
      return res.status(404).json({ error: 'Product not found' })
    }

    const { rows } = await pool.query(
      `INSERT INTO configurations (device_id, product_id, length_mm, width_mm, height_mm, texture)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (device_id, product_id)
       DO UPDATE SET length_mm  = EXCLUDED.length_mm,
                     width_mm   = EXCLUDED.width_mm,
                     height_mm  = EXCLUDED.height_mm,
                     texture    = EXCLUDED.texture,
                     updated_at = now()
       RETURNING product_id, length_mm, width_mm, height_mm, texture, updated_at`,
      [req.deviceId, productId, lengthMm, widthMm, heightMm, texture],
    )

    const saved = rows[0]
    res.status(201).json({
      productId: saved.product_id,
      lengthMm: saved.length_mm,
      widthMm: saved.width_mm,
      heightMm: saved.height_mm,
      texture: saved.texture,
      updatedAt: saved.updated_at,
    })
  } catch (err) {
    next(err)
  }
})

app.delete('/api/configurations/:productId', async (req, res, next) => {
  try {
    const productId = Number(req.params.productId)

    if (!Number.isInteger(productId)) {
      return res.status(400).json({ error: 'Product id must be an integer' })
    }

    await pool.query('DELETE FROM configurations WHERE device_id = $1 AND product_id = $2', [req.deviceId, productId])

    res.status(204).end()
  }catch(err){
    next(err)
  }
})
app.get('/api/configurations/:productId', async (req, res, next) => {
  try {
    const productId = Number(req.params.productId)

    if (!Number.isInteger(productId)) {
      return res.status(400).json({ error: 'Product id must be an integer' })
    }

    const { rows } = await pool.query(
      `SELECT product_id, length_mm, width_mm, height_mm, texture, updated_at
       FROM configurations
       WHERE device_id = $1 AND product_id = $2`,
      [req.deviceId, productId],
    )

    if (rows.length === 0) {
      return res.status(404).json({ error: 'No saved configuration for this product' })
    }

    const saved = rows[0]
    res.json({
      productId: saved.product_id,
      lengthMm: saved.length_mm,
      widthMm: saved.width_mm,
      heightMm: saved.height_mm,
      texture: saved.texture,
      updatedAt: saved.updated_at,
    })
  } catch (err) {
    next(err)
  }
})

app.use('/api', (req, res) => {
  res.status(404).json({ error: `Unknown endpoint: ${req.method} ${req.originalUrl}` })
})

app.use((err, req, res, _next) => {
  console.error(err)
  res.status(500).json({ error: 'Internal server error' })
})

// Locally this starts a normal server. On Vercel the app is imported by
// api/index.js and runs as a serverless function, so it must not bind a port.
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`API running at http://localhost:${PORT}`)
  })
}

export default app
