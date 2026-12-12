import { Link, Route, Routes } from 'react-router-dom'
import './style.css'
import Categories from './pages/Categories'
import CategoryProducts from './pages/CategoryProducts'
import ProductDetail from './pages/ProductDetail'

function App() {
  return (
    <div className="app">
      <header className="topbar">
        <Link to="/" className="brand">
          TimberTales.com
        </Link>
      </header>

      <main className="content">
        <Routes>
          <Route path="/" element={<Categories />} />
          <Route path="/category/:category" element={<CategoryProducts />} />
          <Route path="/product/:id" element={<ProductDetail />} />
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
