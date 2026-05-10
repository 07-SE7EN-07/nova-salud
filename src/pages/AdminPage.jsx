import { useState, useEffect } from 'react'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'

export default function AdminPage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({
    barcode: '', name: '', description: '', category_id: '',
    price: '', cost: '', stock: '', min_stock: '5', expiration_date: ''
  })

  const loadProducts = async () => {
    try {
      setLoading(true)
      const res = await api.get('/products')
      setProducts(res.data)
    } catch (err) {
      setError('Error al cargar productos')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadProducts() }, [])

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const openCreate = () => {
    setEditing(null)
    setForm({ barcode: '', name: '', description: '', category_id: '', price: '', cost: '', stock: '0', min_stock: '5', expiration_date: '' })
    setShowForm(true)
  }

  const openEdit = (product) => {
    setEditing(product.id)
    setForm({
      barcode: product.barcode || '',
      name: product.name,
      description: product.description || '',
      category_id: product.category_id || '',
      price: product.price,
      cost: product.cost || '',
      stock: product.stock,
      min_stock: product.min_stock,
      expiration_date: product.expiration_date ? product.expiration_date.split('T')[0] : ''
    })
    setShowForm(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editing) {
        await api.put(`/products/${editing}`, form)
      } else {
        await api.post('/products', form)
      }
      setShowForm(false)
      setEditing(null)
      loadProducts()
    } catch (err) {
      setError(err.response?.data?.msg || 'Error al guardar producto')
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('¿Eliminar este producto?')) return
    try {
      await api.delete(`/products/${id}`)
      loadProducts()
    } catch (err) {
      setError('Error al eliminar producto')
    }
  }

  if (loading) return <div className="flex items-center justify-center min-h-screen text-lg">Cargando...</div>

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-6xl mx-auto px-4 py-3 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-800">Panel de Administración</h1>
          <div className="flex items-center gap-4">
            <span className="text-gray-600">{user?.name} <span className="text-xs bg-gray-200 px-2 py-1 rounded">Admin</span></span>
            <button onClick={() => navigate('/pos')} className="text-blue-600 hover:underline text-sm">Ir a POS</button>
            <button onClick={() => { logout(); navigate('/login') }}
              className="bg-red-500 text-white px-4 py-1.5 rounded-lg hover:bg-red-600 text-sm transition">Salir</button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        {error && <div className="bg-red-50 text-red-700 p-3 rounded-lg mb-4">{error}</div>}

        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold text-gray-700">Inventario</h2>
          <button onClick={openCreate}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition">+ Nuevo Producto</button>
        </div>

        {showForm && (
          <div className="bg-white rounded-xl shadow-sm border p-6 mb-6">
            <h3 className="font-semibold text-lg mb-4">{editing ? 'Editar Producto' : 'Nuevo Producto'}</h3>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nombre *</label>
                <input name="name" value={form.name} onChange={handleChange} className="border border-gray-300 p-2 w-full rounded" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Código de barras</label>
                <input name="barcode" value={form.barcode} onChange={handleChange} className="border border-gray-300 p-2 w-full rounded" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">ID Categoría</label>
                <input name="category_id" type="number" value={form.category_id} onChange={handleChange} className="border border-gray-300 p-2 w-full rounded" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Precio * (S/)</label>
                <input name="price" type="number" step="0.01" value={form.price} onChange={handleChange} className="border border-gray-300 p-2 w-full rounded" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Costo (S/)</label>
                <input name="cost" type="number" step="0.01" value={form.cost} onChange={handleChange} className="border border-gray-300 p-2 w-full rounded" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Stock</label>
                <input name="stock" type="number" value={form.stock} onChange={handleChange} className="border border-gray-300 p-2 w-full rounded" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Stock mínimo</label>
                <input name="min_stock" type="number" value={form.min_stock} onChange={handleChange} className="border border-gray-300 p-2 w-full rounded" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Fecha de vencimiento</label>
                <input name="expiration_date" type="date" value={form.expiration_date} onChange={handleChange} className="border border-gray-300 p-2 w-full rounded" />
              </div>
              <div className="md:col-span-3">
                <label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
                <input name="description" value={form.description} onChange={handleChange} className="border border-gray-300 p-2 w-full rounded" />
              </div>
              <div className="md:col-span-3 flex gap-2">
                <button type="submit" className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 transition">
                  {editing ? 'Actualizar' : 'Crear'}
                </button>
                <button type="button" onClick={() => setShowForm(false)}
                  className="bg-gray-300 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-400 transition">Cancelar</button>
              </div>
            </form>
          </div>
        )}

        <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 text-gray-600 text-sm">
              <tr>
                <th className="text-left p-3">ID</th>
                <th className="text-left p-3">Nombre</th>
                <th className="text-right p-3">Precio</th>
                <th className="text-right p-3">Stock</th>
                <th className="text-center p-3">Stock mín.</th>
                <th className="text-center p-3">Estado</th>
                <th className="text-center p-3">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {products.map(p => (
                <tr key={p.id} className={`border-t hover:bg-gray-50 ${p.stock <= p.min_stock ? 'bg-red-50' : ''}`}>
                  <td className="p-3 text-gray-500">{p.id}</td>
                  <td className="p-3 font-medium">{p.name}</td>
                  <td className="p-3 text-right">S/ {Number(p.price).toFixed(2)}</td>
                  <td className="p-3 text-right">{p.stock}</td>
                  <td className="p-3 text-center">{p.min_stock}</td>
                  <td className="p-3 text-center">
                    {p.stock <= p.min_stock
                      ? <span className="bg-red-100 text-red-700 px-2 py-1 rounded-full text-xs font-medium">Stock Bajo</span>
                      : <span className="bg-green-100 text-green-700 px-2 py-1 rounded-full text-xs font-medium">OK</span>
                    }
                  </td>
                  <td className="p-3 text-center">
                    <div className="flex justify-center gap-2">
                      <button onClick={() => openEdit(p)}
                        className="text-blue-600 hover:text-blue-800 text-sm font-medium">Editar</button>
                      <button onClick={() => handleDelete(p.id)}
                        className="text-red-500 hover:text-red-700 text-sm font-medium">Eliminar</button>
                    </div>
                  </td>
                </tr>
              ))}
              {products.length === 0 && (
                <tr><td colSpan="7" className="p-8 text-center text-gray-400">No hay productos registrados</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  )
}
