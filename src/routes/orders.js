import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { query } from '../config/db.js';
import { authRequired } from '../middleware/auth.js';
import { serializeOrder } from '../services/serializers.js';
import { fail, ok } from '../utils/response.js';

const router = Router();

async function ensureCustomer({ customer, auth }) {
  if (auth?.role === 'customer') {
    const rows = await query('SELECT * FROM customers WHERE id = :id LIMIT 1', { id: auth.sub });
    return rows[0] || null;
  }

  if (!customer?.email || !customer?.name || !customer?.phone) return null;
  const email = String(customer.email).toLowerCase();
  const existing = await query('SELECT * FROM customers WHERE email = :email LIMIT 1', { email });
  if (existing[0]) return existing[0];

  const id = uuid();
  await query(
    `INSERT INTO customers (id, name, email, phone, cpf, password_hash, total_spent)
     VALUES (:id, :name, :email, :phone, :cpf, '', 0)`,
    { id, name: customer.name, email, phone: customer.phone, cpf: customer.cpf || '' },
  );
  const created = await query('SELECT * FROM customers WHERE id = :id LIMIT 1', { id });
  return created[0];
}

async function saveAddressIfNeeded(customerId, address) {
  const rows = await query(
    `SELECT id FROM customer_addresses
     WHERE customer_id = :customerId AND street = :street AND number = :number AND zip_code = :zipCode
     LIMIT 1`,
    { customerId, street: address.street, number: address.number, zipCode: address.zipCode },
  );

  if (!rows[0]) {
    await query(
      `INSERT INTO customer_addresses (id, customer_id, street, number, complement, neighborhood, city, state, zip_code, is_default)
       VALUES (:id, :customerId, :street, :number, :complement, :neighborhood, :city, :state, :zipCode, 0)`,
      {
        id: uuid(), customerId, street: address.street, number: address.number, complement: address.complement || '',
        neighborhood: address.neighborhood, city: address.city, state: address.state, zipCode: address.zipCode,
      },
    );
  }
}

router.get('/', authRequired('either'), async (req, res) => {
  const where = req.auth.role === 'admin' ? '' : 'WHERE o.customer_id = :customerId';
  const params = req.auth.role === 'admin' ? {} : { customerId: req.auth.sub };
  const rows = await query(
    `SELECT o.*, c.name AS customer_name, c.email AS customer_email, c.phone AS customer_phone, c.cpf AS customer_cpf,
            c.total_spent AS customer_total_spent, c.created_at AS customer_created_at
     FROM orders o
     JOIN customers c ON c.id = o.customer_id
     ${where}
     ORDER BY o.created_at DESC`,
    params,
  );
  return ok(res, rows.map(serializeOrder));
});

router.post('/', authRequired('either'), async (req, res) => {
  const { customer, address, items, subtotal, shipping, total, discount, couponCode, status, paymentMethod, paymentTag } = req.body || {};
  if (!address || !Array.isArray(items) || items.length === 0) return fail(res, 'Pedido inválido.', 400);

  const customerRow = await ensureCustomer({ customer, auth: req.auth });
  if (!customerRow) return fail(res, 'Cliente não encontrado para o pedido.', 400);

  await saveAddressIfNeeded(customerRow.id, address);

  const id = uuid();
  await query(
    `INSERT INTO orders (
      id, customer_id, items_json, status, total, subtotal, shipping, discount, coupon_code,
      address_street, address_number, address_complement, address_neighborhood, address_city, address_state, address_zip_code,
      payment_method, payment_tag
    ) VALUES (
      :id, :customerId, :itemsJson, :status, :total, :subtotal, :shipping, :discount, :couponCode,
      :street, :number, :complement, :neighborhood, :city, :state, :zipCode,
      :paymentMethod, :paymentTag
    )`,
    {
      id,
      customerId: customerRow.id,
      itemsJson: JSON.stringify(items),
      status: status || 'pending',
      total: Number(total || 0),
      subtotal: Number(subtotal || 0),
      shipping: Number(shipping || 0),
      discount: Number(discount || 0),
      couponCode: couponCode || null,
      street: address.street,
      number: address.number,
      complement: address.complement || '',
      neighborhood: address.neighborhood,
      city: address.city,
      state: address.state,
      zipCode: address.zipCode,
      paymentMethod: paymentMethod || 'infinitepay',
      paymentTag: paymentTag || '$autentica_fashion',
    },
  );

  await query('UPDATE customers SET total_spent = total_spent + :total, updated_at = CURRENT_TIMESTAMP WHERE id = :id', { total: Number(total || 0), id: customerRow.id });
  if (couponCode) {
    await query('UPDATE coupons SET used_count = used_count + 1, updated_at = CURRENT_TIMESTAMP WHERE code = :code', { code: String(couponCode).toUpperCase() });
  }

  return ok(res, { id }, 'Pedido criado com sucesso.', 201);
});

router.patch('/:id/status', authRequired('admin'), async (req, res) => {
  const { status } = req.body || {};
  if (!status) return fail(res, 'Informe um status.', 400);
  await query('UPDATE orders SET status = :status, updated_at = CURRENT_TIMESTAMP WHERE id = :id', { id: req.params.id, status });
  return ok(res, { success: true }, 'Status atualizado com sucesso.');
});

router.patch('/:id/tracking', authRequired('admin'), async (req, res) => {
  const { trackingCode } = req.body || {};
  await query('UPDATE orders SET tracking_code = :trackingCode, updated_at = CURRENT_TIMESTAMP WHERE id = :id', { id: req.params.id, trackingCode: trackingCode || '' });
  return ok(res, { success: true }, 'Código de rastreio atualizado com sucesso.');
});

export default router;
