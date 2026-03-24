import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { query } from '../config/db.js';
import { signToken } from '../middleware/auth.js';
import { ok, fail } from '../utils/response.js';

const router = Router();

router.post('/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return fail(res, 'Usuário e senha são obrigatórios.', 400);

  const rows = await query('SELECT id, username, password_hash FROM admins WHERE username = :username LIMIT 1', { username });
  const admin = rows[0];
  if (!admin) return fail(res, 'Credenciais inválidas.', 401);

  const valid = await bcrypt.compare(password, admin.password_hash);
  if (!valid) return fail(res, 'Credenciais inválidas.', 401);

  const token = signToken({ role: 'admin', sub: admin.id, username: admin.username });
  return ok(res, { token, user: { username: admin.username } }, 'Login realizado com sucesso.');
});

export default router;
