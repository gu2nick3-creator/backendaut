import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';
import { query } from '../config/db.js';
import { authRequired, signToken } from '../middleware/auth.js';
import { serializeAddress, serializeCustomer, serializeOrder } from '../services/serializers.js';
import { fail, ok } from '../utils/response.js';

const router = Router();

async function getCustomerAddresses(customerId) {
  const rows = await query('SELECT * FROM customer_addresses WHERE customer_id = :customerId ORDER BY is_default DESC, created_at DESC', { customerId });
  return rows.map(serializeAddress);
}

async function getCustomerById(customerId) {
  const rows = await query('SELECT * FROM customers WHERE id = :customerId LIMIT 1', { customerId });
  const customer = rows[0];
  if (!customer) return null;
  const addresses = await getCustomerAddresses(customerId);
  return serializeCustomer(customer, addresses);
}

router.post('/register', async (req, res) => {
  const { name, email, phone, cpf, password } = req.body || {};
  if (!name || !email || !phone || !password) return fail(res, 'Nome, e-mail, telefone e senha são obrigatórios.', 400);

  const exists = await query('SELECT id FROM customers WHERE email = :email LIMIT 1', { email });
  if (exists[0]) return fail(res, 'Já existe uma conta com este e-mail.', 409);

  const id = uuid();
  const passwordHash = await bcrypt.hash(password, 10);
  await query(
    `INSERT INTO customers (id, name, email, phone, cpf, password_hash, total_spent)
     VALUES (:id, :name, :email, :phone, :cpf, :passwordHash, 0)`,
    { id, name, email: String(email).toLowerCase(), phone, cpf: cpf || '', passwordHash },
  );

  const customer = await getCustomerById(id);
  const token = signToken({ role: 'customer', sub: id, email: String(email).toLowerCase() });
  return ok(res, { token, user: customer }, 'Conta criada com sucesso.', 201);
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return fail(res, 'E-mail e senha são obrigatórios.', 400);

  const rows = await query('SELECT * FROM customers WHERE email = :email LIMIT 1', { email: String(email).toLowerCase() });
  const customer = rows[0];
  if (!customer) return fail(res, 'E-mail ou senha inválidos.', 401);

  const valid = await bcrypt.compare(password, customer.password_hash);
  if (!valid) return fail(res, 'E-mail ou senha inválidos.', 401);

  const addresses = await getCustomerAddresses(customer.id);
  const token = signToken({ role: 'customer', sub: customer.id, email: customer.email });
  return ok(res, { token, user: serializeCustomer(customer, addresses) }, 'Login realizado com sucesso.');
});

router.get('/me', authRequired('customer'), async (req, res) => {
  const customer = await getCustomerById(req.auth.sub);
  if (!customer) return fail(res, 'Cliente não encontrado.', 404);
  return ok(res, customer);
});

router.get('/', authRequired('admin'), async (req, res) => {
  const rows = await query('SELECT * FROM customers ORDER BY created_at DESC');
  const data = [];
  for (const row of rows) {
    const addresses = await getCustomerAddresses(row.id);
    data.push(serializeCustomer(row, addresses));
  }
  return ok(res, data);
});

router.get('/orders', authRequired('customer'), async (req, res) => {
  const rows = await query(
    `SELECT o.*, c.name AS customer_name, c.email AS customer_email, c.phone AS customer_phone, c.cpf AS customer_cpf,
            c.total_spent AS customer_total_spent, c.created_at AS customer_created_at
     FROM orders o
     JOIN customers c ON c.id = o.customer_id
     WHERE o.customer_id = :customerId
     ORDER BY o.created_at DESC`,
    { customerId: req.auth.sub },
  );
  return ok(res, rows.map(serializeOrder));
});

router.post('/addresses', authRequired('customer'), async (req, res) => {
  const { street, number, complement, neighborhood, city, state, zipCode, isDefault } = req.body || {};
  if (!street || !number || !neighborhood || !city || !state || !zipCode) {
    return fail(res, 'Preencha rua, número, bairro, cidade, estado e CEP.', 400);
  }

  if (isDefault) {
    await query('UPDATE customer_addresses SET is_default = 0 WHERE customer_id = :customerId', { customerId: req.auth.sub });
  }

  const id = uuid();
  await query(
    `INSERT INTO customer_addresses (id, customer_id, street, number, complement, neighborhood, city, state, zip_code, is_default)
     VALUES (:id, :customerId, :street, :number, :complement, :neighborhood, :city, :state, :zipCode, :isDefault)`,
    {
      id,
      customerId: req.auth.sub,
      street,
      number,
      complement: complement || '',
      neighborhood,
      city,
      state,
      zipCode,
      isDefault: isDefault ? 1 : 0,
    },
  );

  const addressRows = await query('SELECT * FROM customer_addresses WHERE id = :id LIMIT 1', { id });
  return ok(res, serializeAddress(addressRows[0]), 'Endereço adicionado com sucesso.', 201);
});

export default router;
