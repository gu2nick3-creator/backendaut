import { Router } from 'express';
import { ok } from '../utils/response.js';

const router = Router();

function estimate(state, subtotal) {
  const normalizedState = String(state || '').trim().toUpperCase();
  if (subtotal >= 399) return 0;
  if (['SP', 'RJ', 'MG', 'ES'].includes(normalizedState)) return 19.9;
  if (['BA', 'PE', 'CE', 'PB', 'RN', 'AL', 'SE'].includes(normalizedState)) return 24.9;
  return 29.9;
}

router.get('/estimate', async (req, res) => {
  const state = String(req.query.state || '');
  const city = String(req.query.city || '');
  const subtotal = Number(req.query.subtotal || 0);
  const shipping = estimate(state, subtotal);
  return ok(res, { shipping, state, city });
});

export default router;
