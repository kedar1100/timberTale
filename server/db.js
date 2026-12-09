import { Pool } from 'pg'

// .env values are written as 'quoted strings'; strip the quotes before use.
const clean = (value) => value?.replace(/^['"]|['"]$/g, '')

export const pool = new Pool({
  host: clean(process.env.PGHOST),
  port: Number(process.env.PGPORT) || 5432,
  database: clean(process.env.PGDATABASE),
  user: clean(process.env.PGUSER),
  password: clean(process.env.PGPASSWORD),
  ssl: { rejectUnauthorized: false },
})
