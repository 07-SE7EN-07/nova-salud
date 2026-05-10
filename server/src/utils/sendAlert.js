module.exports = async (product) => {
  console.log(`[ALERTA SIMULADA] Stock bajo: ${product.name} - ${product.stock} unidades (mín: ${product.min_stock})`);
};
