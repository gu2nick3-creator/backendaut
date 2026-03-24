import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { query } from '../config/db.js';
import { authRequired } from '../middleware/auth.js';
import { serializeCoupon } from '../services/serializers.js';
import { fail, ok } from '../utils/response.js';

const router = Router();

router.get('/', authRequired('admin'), async (req, res) => {
  const rows = await query('SELECT * FROM coupons ORDER BY created_at DESC');
  return ok(res, rows.map(serializeCoupon));
});

router.post('/', authRequired('admin'), async (req, res) => {
  const { code, type, value, minValue, maxUses, expiresAt, active } = req.body || {};
  if (!code || !type) return fail(res, 'Código e tipo do cupom são obrigatórios.', 400);
  const id = uuid();
  await query(
    `INSERT INTO coupons (id, code, type, value, min_value, max_uses, used_count, expires_at, active)
     VALUES (:id, :code, :type, :value, :minValue, :maxUses, 0, :expiresAt, :active)`,
    {
      id,
      code: String(code).toUpperCase(),
      type,
      value: Number(value || 0),
      minValue: Number(minValue || 0),
      maxUses: Number(maxUses || 0),
      expiresAt,
      active: active ? 1 : 0,
    },
  );
  return ok(res, { success: true }, 'Cupom criado com sucesso.', 201);
});

router.delete('/:id', authRequired('admin'), async (req, res) => {
  await query('DELETE FROM coupons WHERE id = :id', { id: req.params.id });
  return ok(res, { success: true }, 'Cupom removido com sucesso.');
});

router.get('/validate', async (req, res) => {
  const code = String(req.query.code || '').toUpperCase();
  const subtotal = Number(req.query.subtotal || 0);
  if (!code) return fail(res, 'Informe um cupom.', 400);

  const rows = await query('SELECT * FROM coupons WHERE code = :code LIMIT 1', { code });
  const coupon = rows[0];
  if (!coupon || !coupon.active) return fail(res, 'Cupom inválido.', 404);
  if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) return fail(res, 'Cupom expirado.', 400);
  if (coupon.max_uses > 0 && coupon.used_count >= coupon.max_uses) return fail(res, 'Cupom esgotado.', 400);
  if (subtotal < Number(coupon.min_value || 0)) return fail(res, 'Subtotal mínimo não atingido para este cupom.', 400);

  const discount = coupon.type === 'percentage'
    ? subtotal * (Number(coupon.value || 0) / 100)
    : Math.min(subtotal, Number(coupon.value || 0));

  return ok(res, { coupon: serializeCoupon(coupon), discount });
});

export default router;
