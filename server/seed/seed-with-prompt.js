const bcrypt = require('bcryptjs');
const { Pool } = require('pg');
const readline = require('readline');
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

async function seed() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });

  rl.question('Email del admin (default: admin@novasalud.com): ', async (email) => {
    rl.question('Nombre del admin (default: Admin): ', async (name) => {
      rl.question('Contraseña (default: admin123): ', async (password) => {
        try {
          const finalEmail = email.trim() || 'admin@novasalud.com';
          const finalName = name.trim() || 'Admin';
          const finalPassword = password.trim() || 'admin123';

          const salt = await bcrypt.genSalt(10);
          const hash = await bcrypt.hash(finalPassword, salt);

          const result = await pool.query(
            `INSERT INTO users (name, email, password_hash, role)
             VALUES ($1, $2, $3, $4)
             ON CONFLICT (email) DO UPDATE SET password_hash = $3
             RETURNING id, name, email, role`,
            [finalName, finalEmail, hash, 'admin']
          );

          const user = result.rows[0];
          console.log(`\n✅ Usuario admin creado/actualizado:`);
          console.log(`   Email: ${user.email}`);
          console.log(`   Password: ${finalPassword}`);
          console.log(`   Role: ${user.role}`);
        } catch (err) {
          console.error('Error:', err);
        } finally {
          await pool.end();
          rl.close();
        }
      });
    });
  });
}

seed();
