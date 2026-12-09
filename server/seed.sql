INSERT INTO products (product_name, slug, category, price, length_mm, width_mm, height_mm) VALUES
  ('Sofa',               'sofa',               'sofa',        24999, 1800,  800,  850),
  ('Fabric Sofa',        'fabric-sofa',        'sofa',        32499, 1900,  850,  800),
  ('Recliner Sofa',      'recliner-sofa',      'sofa',        48999, 2000,  950,  900),
  ('Wardrobe',           'wardrobe',           'wardrobe',    18999, 1200,  600, 2000),
  ('Sliding Wardrobe',   'sliding-wardrobe',   'wardrobe',    29999, 1500,  650, 2100),
  ('2-Door Wardrobe',    '2-door-wardrobe',    'wardrobe',    22499, 1000,  600, 1900),
  ('Study Table',        'study-table',        'study-table',  7999, 1200,  600,  750),
  ('L-Shaped Study Table','l-shaped-study-table','study-table',11499, 1400, 1200,  750),
  ('Kids Study Table',   'kids-study-table',   'study-table',  5499,  900,  500,  700),
  ('Bed',                'bed',                'bed',         21999, 2000, 1500,  500),
  ('Queen Bed',          'queen-bed',          'bed',         34999, 2100, 1600,  550),
  ('King Bed',           'king-bed',           'bed',         44999, 2200, 1900,  600)
ON CONFLICT (product_name) DO UPDATE SET
  slug      = EXCLUDED.slug,
  category  = EXCLUDED.category,
  price     = EXCLUDED.price,
  length_mm = EXCLUDED.length_mm,
  width_mm  = EXCLUDED.width_mm,
  height_mm = EXCLUDED.height_mm;
