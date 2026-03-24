import { app } from './app.js';
import { env } from './config/env.js';
import { pool } from './config/db.js';

async function start() {
  try {
    const conn = await pool.getConnection();
    await conn.ping();
    conn.release();

    app.listen(env.port, () => {
      console.log(`API rodando em ${env.appUrl}`);
    });
  } catch (error) {
    console.error('Falha ao iniciar a API:', error);
    process.exit(1);
  }
}

start();
