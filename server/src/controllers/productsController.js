const pool = require('../config/db');
exports.getProducts = async (req, res) => {
  const { search } = req.query;
  try {
    let query = 'SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id';
    const params = [];
    if (search) {
      query += ` WHERE p.name ILIKE $1 OR p.barcode ILIKE $1`;
      params.push(`%${search}%`);
    }
    query += ' ORDER BY p.created_at DESC';
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).send('Error al obtener productos');
  }
};
const sanitize = (val) => (val === '' || val === undefined || val === null ? null : val);
const sanitizeNum = (val) => {
  if (val === '' || val === undefined || val === null) return null;
  const n = Number(val);
  return isNaN(n) ? null : n;
};

exports.createProduct = async (req, res) => {
  const { barcode, name, description, category_id, price, cost, stock, min_stock, expiration_date } = req.body;
  try {
    if (!name || name.trim() === '') return res.status(400).json({ error: 'El nombre es obligatorio' });
    const result = await pool.query(
      `INSERT INTO products (barcode, name, description, category_id, price, cost, stock, min_stock, expiration_date)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [sanitize(barcode), name, sanitize(description), sanitizeNum(category_id), sanitizeNum(price) || 0, sanitizeNum(cost), sanitizeNum(stock) || 0, sanitizeNum(min_stock) || 5, sanitize(expiration_date)]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};
exports.updateProduct = async (req, res) => {
  const { id } = req.params;
  const { barcode, name, description, category_id, price, cost, stock, min_stock, expiration_date } = req.body;
  try {
    if (!name || name.trim() === '') return res.status(400).json({ error: 'El nombre es obligatorio' });
    const result = await pool.query(
      `UPDATE products SET barcode=$1, name=$2, description=$3, category_id=$4, price=$5, cost=$6, stock=$7, min_stock=$8, expiration_date=$9
       WHERE id=$10 RETURNING *`,
      [sanitize(barcode), name, sanitize(description), sanitizeNum(category_id), sanitizeNum(price) || 0, sanitizeNum(cost), sanitizeNum(stock) || 0, sanitizeNum(min_stock) || 5, sanitize(expiration_date), id]
    );
    if (result.rows.length === 0) return res.status(404).json({ msg: 'Producto no encontrado' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};
exports.deleteProduct = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query('DELETE FROM products WHERE id=$1 RETURNING id', [id]);
    if (result.rows.length === 0) return res.status(404).json({ msg: 'Producto no encontrado' });
    res.json({ msg: 'Producto eliminado' });
  } catch (err) {
    console.error(err);
    res.status(500).send('Error al eliminar producto');
  }
};
exports.updateStock = async (req, res) => {
  const { id } = req.params;
  const { quantity, type } = req.body;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const prodRes = await client.query('SELECT stock FROM products WHERE id = $1 FOR UPDATE', [id]);
    if (prodRes.rows.length === 0) throw new Error('Producto no encontrado');
    let newStock = prodRes.rows[0].stock;
    if (type === 'salida') {
      if (newStock < quantity) throw new Error('Stock insuficiente');
      newStock -= quantity;
    } else if (type === 'entrada') {
      newStock += quantity;
    }
    await client.query('UPDATE products SET stock = $1 WHERE id = $2', [newStock, id]);
    await client.query('INSERT INTO inventory_movements (product_id, type, quantity) VALUES ($1,$2,$3)', [id, type, quantity]);
    await client.query('COMMIT');
    res.json({ msg: 'Stock actualizado', newStock });
  } catch (error) {
    await client.query('ROLLBACK');
    res.status(400).json({ error: error.message });
  } finally {
    client.release();
  }
};
