-- Levenshtein matching for fuzzy product search.
CREATE EXTENSION IF NOT EXISTS fuzzystrmatch;

-- Default catalogue of furniture products.
CREATE TABLE IF NOT EXISTS products (
  id           SERIAL PRIMARY KEY,
  product_name TEXT NOT NULL UNIQUE,
  slug         TEXT NOT NULL UNIQUE,
  category     TEXT NOT NULL,
  price        NUMERIC(10,2) NOT NULL DEFAULT 0,
  length_mm    INTEGER NOT NULL CHECK (length_mm > 0),
  width_mm     INTEGER NOT NULL CHECK (width_mm > 0),
  height_mm    INTEGER NOT NULL CHECK (height_mm > 0)
);

-- One saved configuration per (device, product).
CREATE TABLE IF NOT EXISTS configurations (
  device_id  TEXT NOT NULL,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  length_mm  INTEGER NOT NULL CHECK (length_mm > 0),
  width_mm   INTEGER NOT NULL CHECK (width_mm > 0),
  height_mm  INTEGER NOT NULL CHECK (height_mm > 0),
  texture    TEXT NOT NULL DEFAULT 'oak',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (device_id, product_id)
);

-- Upgrade a database created before price/slug existed (idempotent).
ALTER TABLE products ADD COLUMN IF NOT EXISTS price NUMERIC(10,2) NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN IF NOT EXISTS slug TEXT;
UPDATE products SET slug = lower(replace(product_name, ' ', '-')) WHERE slug IS NULL;
ALTER TABLE products ALTER COLUMN slug SET NOT NULL;
