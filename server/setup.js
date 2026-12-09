import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { pool } from './db.js'

const here = dirname(fileURLToPath(import.meta.url))

try {
  await pool.query(await readFile(join(here, 'schema.sql'), 'utf8'))
  await pool.query(await readFile(join(here, 'seed.sql'), 'utf8'))

  const { rows } = await pool.query('SELECT count(*)::int AS count FROM products')
  console.log(`Database ready. ${rows[0].count} products in the catalogue.`)
} catch (err) {
  console.error('Database setup failed:', err.message)
  process.exitCode = 1
} finally {
  await pool.end()
}
