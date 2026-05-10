const pool = require('../config/db');
exports.createSale = async (req, res) => {
  const { items } = req.body;
  const userId = req.user.id;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    let total = 0;
    const saleItems = [];
    for (const item of items) {
      const prod = await client.query('SELECT id, name, price, stock, min_stock FROM products WHERE id = $1 FOR UPDATE', [item.product_id]);
      if (prod.rows.length === 0) throw new Error(`Producto ${item.product_id} no encontrado`);
      const product = prod.rows[0];
      if (product.stock < item.quantity) throw new Error(`Stock insuficiente para ${product.name}`);
      await client.query('UPDATE products SET stock = stock - $1 WHERE id = $2', [item.quantity, item.product_id]);
      await client.query('INSERT INTO inventory_movements (product_id, type, quantity) VALUES ($1, $2, $3)', [item.product_id, 'salida', item.quantity]);
      const unitPrice = product.price;
      const subtotal = unitPrice * item.quantity;
      total += subtotal;
      saleItems.push({ product_id: item.product_id, quantity: item.quantity, unit_price: unitPrice, subtotal });
    }
    const saleRes = await client.query('INSERT INTO sales (user_id, total) VALUES ($1, $2) RETURNING id', [userId, total]);
    const saleId = saleRes.rows[0].id;
    for (const si of saleItems) {
      await client.query('INSERT INTO sale_items (sale_id, product_id, quantity, unit_price, subtotal) VALUES ($1,$2,$3,$4,$5)',
        [saleId, si.product_id, si.quantity, si.unit_price, si.subtotal]);
    }
    await client.query('COMMIT');
    res.status(201).json({ saleId, total, items: saleItems });
  } catch (error) {
    await client.query('ROLLBACK');
    res.status(400).json({ error: error.message });
  } finally {
    client.release();
  }
};
exports.getSales = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT s.*, u.name as user_name
       FROM sales s JOIN users u ON s.user_id = u.id
       ORDER BY s.sale_date DESC LIMIT 50`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).send('Error al obtener ventas');
  }
};
