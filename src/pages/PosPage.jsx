import { useState, useRef } from 'react'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'

export default function PosPage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [cart, setCart] = useState([])
  const [search, setSearch] = useState('')
  const [results, setResults] = useState([])
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const searchRef = useRef(null)

  const searchProducts = async (value) => {
    setSearch(value)
    if (value.length > 1) {
      try {
        const res = await api.get(`/products?search=${encodeURIComponent(value)}`)
        setResults(res.data)
      } catch {
        setResults([])
      }
    } else {
      setResults([])
    }
  }

  const addToCart = (product) => {
    const existing = cart.find(item => item.id === product.id)
    if (existing) {
      setCart(cart.map(item =>
        item.id === product.id ? { ...item, qty: item.qty + 1 } : item
      ))
    } else {
      setCart([...cart, { ...product, qty: 1 }])
    }
    setSearch('')
    setResults([])
    searchRef.current?.focus()
  }

  const removeFromCart = (productId) => {
    setCart(cart.filter(item => item.id !== productId))
  }

  const updateQty = (productId, qty) => {
    if (qty < 1) return
    setCart(cart.map(item =>
      item.id === productId ? { ...item, qty } : item
    ))
  }

  const finalizeSale = async () => {
    if (cart.length === 0) return
    setLoading(true)
    setMessage('')
    const items = cart.map(item => ({ product_id: item.id, quantity: item.qty }))
    try {
      const res = await api.post('/sales', { items })
      setMessage(`✅ Venta registrada. Total: S/ ${Number(res.data.total).toFixed(2)}`)
      setCart([])
    } catch (err) {
      setMessage('❌ Error: ' + (err.response?.data?.error || 'No se pudo completar la venta'))
    } finally {
      setLoading(false)
    }
  }

  const total = cart.reduce((sum, item) => sum + (Number(item.price) * item.qty), 0)

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-6xl mx-auto px-4 py-3 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-800">🧾 Punto de Venta</h1>
          <div className="flex items-center gap-4">
            <span className="text-gray-600">
              {user?.name} <span className="text-xs bg-gray-200 px-2 py-1 rounded">{user?.role}</span>
            </span>
            {user?.role === 'admin' && (
              <button onClick={() => navigate('/admin')} className="text-blue-600 hover:underline text-sm">
                Panel Admin
              </button>
            )}
            <button onClick={() => { logout(); navigate('/login') }}
              className="bg-red-500 text-white px-4 py-1.5 rounded-lg hover:bg-red-600 text-sm transition">
              Salir
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="relative mb-4">
            <input
              ref={searchRef}
              type="text"
              placeholder="Buscar producto por nombre o código..."
              value={search}
              onChange={(e) => searchProducts(e.target.value)}
              className="border border-gray-300 p-3 w-full rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
              autoFocus
            />
            {results.length > 0 && (
              <ul className="absolute z-10 bg-white border border-gray-200 w-full mt-1 rounded-xl shadow-lg max-h-60 overflow-auto">
                {results.map(p => (
                  <li
                    key={p.id}
                    onClick={() => addToCart(p)}
                    className="cursor-pointer px-4 py-3 hover:bg-blue-50 flex justify-between items-center border-b last:border-b-0"
                  >
                    <div>
                      <span className="font-medium text-gray-800">{p.name}</span>
                      <span className="text-gray-400 text-sm ml-2">Stock: {p.stock}</span>
                    </div>
                    <span className="text-blue-600 font-semibold">S/ {Number(p.price).toFixed(2)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="bg-white rounded-xl shadow-sm border">
            <div className="p-4 border-b bg-gray-50 rounded-t-xl">
              <h2 className="font-semibold text-gray-700">Carrito ({cart.length} items)</h2>
            </div>
            {cart.length === 0 ? (
              <div className="p-8 text-center text-gray-400">Carrito vacío. Busca productos para agregar.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 text-gray-600 text-sm">
                    <tr>
                      <th className="text-left p-3">Producto</th>
                      <th className="text-right p-3">Precio</th>
                      <th className="text-center p-3">Cant.</th>
                      <th className="text-right p-3">Subtotal</th>
                      <th className="p-3"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {cart.map((item) => (
                      <tr key={item.id} className="border-t hover:bg-gray-50">
                        <td className="p-3 font-medium">{item.name}</td>
                        <td className="p-3 text-right">S/ {Number(item.price).toFixed(2)}</td>
                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button onClick={() => updateQty(item.id, item.qty - 1)}
                              className="w-7 h-7 rounded-full bg-gray-200 hover:bg-gray-300 font-bold">-</button>
                            <span className="w-8 text-center">{item.qty}</span>
                            <button onClick={() => updateQty(item.id, item.qty + 1)}
                              className="w-7 h-7 rounded-full bg-gray-200 hover:bg-gray-300 font-bold">+</button>
                          </div>
                        </td>
                        <td className="p-3 text-right font-semibold">S/ {(Number(item.price) * item.qty).toFixed(2)}</td>
                        <td className="p-3 text-center">
                          <button onClick={() => removeFromCart(item.id)}
                            className="text-red-400 hover:text-red-600">✕</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl shadow-sm border p-6 sticky top-6">
            <h2 className="font-semibold text-gray-700 mb-4">Resumen</h2>
            <div className="text-3xl font-bold text-gray-800 mb-6">
              S/ {total.toFixed(2)}
            </div>
            <button
              onClick={finalizeSale}
              disabled={cart.length === 0 || loading}
              className="bg-green-600 text-white py-3 w-full rounded-xl hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition font-medium text-lg"
            >
              {loading ? 'Procesando...' : 'Finalizar Venta'}
            </button>
            {message && (
              <div className={`mt-4 p-3 rounded-lg text-sm text-center ${
                message.includes('✅') ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
              }`}>
                {message}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
