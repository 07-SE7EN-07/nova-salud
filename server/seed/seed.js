const bcrypt = require('bcryptjs');
const { Pool } = require('pg');
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

async function seed() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    const password = 'admin123';
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(password, salt);

    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO UPDATE SET password_hash = $3
       RETURNING id, name, email, role`,
      ['Admin', 'admin@novasalud.com', hash, 'admin']
    );

    const user = result.rows[0];
    console.log(`Usuario admin creado/actualizado:`);
    console.log(`  Email: ${user.email}`);
    console.log(`  Password: ${password}`);
    console.log(`  Role: ${user.role}`);
    console.log(`  Hash: ${hash}`);
  } catch (err) {
    console.error('Error:', err);
  } finally {
    await pool.end();
  }
}

seed();
