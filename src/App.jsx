import { useEffect, useRef, useState } from 'react'
import { Link, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import './style.css'
import Categories from './pages/Categories'
import CategoryProducts from './pages/CategoryProducts'
import ProductDetail from './pages/ProductDetail'
import SearchResults from './pages/SearchResults'

function SearchBox({ initialQuery }) {
  const navigate = useNavigate()
  const [term, setTerm] = useState(initialQuery)
  const [open, setOpen] = useState(false)
  const inputRef = useRef(null)

  // Focus the field as soon as the bar opens.
  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  function handleSubmit(event) {
    event.preventDefault()
    const q = term.trim()
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/search')
    setOpen(false)
  }

  if (!open) {
    return (
      <button
        type="button"
        className="search-toggle"
        aria-label="Open search"
        aria-expanded="false"
        onClick={() => setOpen(true)}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
      </button>
    )
  }

  return (
    <form className="topbar-search" role="search" onSubmit={handleSubmit}>
      <input
        ref={inputRef}
        type="search"
        className="search-input"
        value={term}
        onChange={(event) => setTerm(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setOpen(false)
        }}
        placeholder="Search furniture…"
        aria-label="Search products"
        maxLength={80}
      />
      <button type="submit" className="search-btn">
        Search
      </button>
      <button
        type="button"
        className="search-close"
        aria-label="Close search"
        onClick={() => setOpen(false)}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <line x1="6" y1="6" x2="18" y2="18" />
          <line x1="18" y1="6" x2="6" y2="18" />
        </svg>
      </button>
    </form>
  )
}

function App() {
  const location = useLocation()
  const searchQuery =
    location.pathname === '/search' ? new URLSearchParams(location.search).get('q') ?? '' : ''

  return (
    <div className="app">
      <header className="topbar">
        <Link to="/" className="brand">
          TimberTales.com
        </Link>
        <SearchBox key={searchQuery} initialQuery={searchQuery} />
      </header>

      <main className="content">
        <Routes>
          <Route path="/" element={<Categories />} />
          <Route path="/category/:category" element={<CategoryProducts />} />
          <Route path="/product/:id" element={<ProductDetail />} />
          <Route path="/search" element={<SearchResults />} />
          <Route
            path="*"
            element={
              <p className="empty-panel">
                Page not found. <Link to="/">Go to categories</Link>
              </p>
            }
          />
        </Routes>
      </main>
    </div>
  )
}

export default App
