// Images are picked up from disk at build/dev time, so adding files needs no code change.
//   src/assets/products/<slug>/1.webp   → photos for one product
//   src/assets/<category>/1.webp        → photos shared by a whole category
const productModules = import.meta.glob('./assets/products/*/*.{webp,png,jpg,jpeg}', {
  eager: true,
  import: 'default',
})

const categoryModules = import.meta.glob('./assets/*/*.{webp,png,jpg,jpeg}', {
  eager: true,
  import: 'default',
})

function group(modules, pattern) {
  const groups = {}

  for (const [path, src] of Object.entries(modules)) {
    const match = path.match(pattern)
    if (!match) continue
    const key = match[1]
    if (!groups[key]) groups[key] = []
    groups[key].push({ path, src })
  }

  for (const key of Object.keys(groups)) {
    groups[key].sort((a, b) => a.path.localeCompare(b.path, undefined, { numeric: true }))
  }

  return groups
}

const byProduct = group(productModules, /\/assets\/products\/([^/]+)\//)
const byCategory = group(categoryModules, /\/assets\/([^/]+)\//)

const sources = (list) => (list ?? []).map((item) => item.src)

export function imagesForProduct(slug, category) {
  if (byProduct[slug]?.length) return sources(byProduct[slug])
  if (byCategory[category]?.length) return sources(byCategory[category])
  return []
}

export function imagesForCategory(category) {
  return sources(byCategory[category])
}
