import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';
import { query, pool } from './config/db.js';
import { env } from './config/env.js';

async function run() {
  const existing = await query('SELECT id FROM admins WHERE username = :username LIMIT 1', { username: env.adminSeedUsername });
  const passwordHash = await bcrypt.hash(env.adminSeedPassword, 10);

  if (existing[0]) {
    await query('UPDATE admins SET password_hash = :passwordHash, updated_at = CURRENT_TIMESTAMP WHERE username = :username', {
      username: env.adminSeedUsername,
      passwordHash,
    });
    console.log('Admin atualizado com sucesso.');
  } else {
    await query('INSERT INTO admins (id, username, password_hash) VALUES (:id, :username, :passwordHash)', {
      id: uuid(),
      username: env.adminSeedUsername,
      passwordHash,
    });
    console.log('Admin criado com sucesso.');
  }
  await pool.end();
}

run().catch(async (error) => {
  console.error(error);
  await pool.end();
  process.exit(1);
});
