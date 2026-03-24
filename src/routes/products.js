import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { query } from '../config/db.js';
import { authRequired } from '../middleware/auth.js';
import { serializeProduct } from '../services/serializers.js';
import { makeSlug } from '../utils/slug.js';
import { fail, ok } from '../utils/response.js';

const router = Router();

function mapProductPayload(body = {}) {
  return {
    name: body.name,
    slug: body.slug?.trim() || makeSlug(body.name || ''),
    sku: body.sku || '',
    shortDescription: body.shortDescription || '',
    description: body.description || '',
    price: Number(body.price || 0),
    salePrice: body.salePrice === '' || body.salePrice == null ? null : Number(body.salePrice),
    bundlePrice: body.bundlePrice === '' || body.bundlePrice == null ? null : Number(body.bundlePrice),
    category: body.category || '',
    productType: body.productType || 'sapato',
    sizes: JSON.stringify(Array.isArray(body.sizes) ? body.sizes.filter(Boolean) : []),
    colors: JSON.stringify(Array.isArray(body.colors) ? body.colors.filter((c) => c?.name && c?.hex) : []),
    images: JSON.stringify(Array.isArray(body.images) ? body.images.filter(Boolean) : []),
    stock: Number(body.stock || 0),
    featured: body.featured ? 1 : 0,
    isNew: body.isNew ? 1 : 0,
    onSale: body.onSale ? 1 : 0,
    bestSeller: body.bestSeller ? 1 : 0,
    active: body.active === false ? 0 : 1,
    rating: Number(body.rating || 5),
    reviewCount: Number(body.reviewCount || 0),
  };
}

router.get('/', async (req, res) => {
  const showInactive = req.query.includeInactive === 'true' && req.auth?.role === 'admin';
  const rows = await query(`SELECT * FROM products ${showInactive ? '' : 'WHERE active = 1'} ORDER BY created_at DESC`);
  return ok(res, rows.map(serializeProduct));
});

router.post('/', authRequired('admin'), async (req, res) => {
  const data = mapProductPayload(req.body);
  if (!data.name || !data.category) return fail(res, 'Nome e categoria são obrigatórios.', 400);

  const id = uuid();
  await query(
    `INSERT INTO products (
      id, name, slug, sku, short_description, description, price, sale_price, bundle_price, category, product_type,
      sizes_json, colors_json, images_json, stock, featured, is_new, on_sale, best_seller, active, rating, review_count
    ) VALUES (
      :id, :name, :slug, :sku, :shortDescription, :description, :price, :salePrice, :bundlePrice, :category, :productType,
      :sizes, :colors, :images, :stock, :featured, :isNew, :onSale, :bestSeller, :active, :rating, :reviewCount
    )`,
    { id, ...data },
  );
  const rows = await query('SELECT * FROM products WHERE id = :id LIMIT 1', { id });
  return ok(res, serializeProduct(rows[0]), 'Produto criado com sucesso.', 201);
});

router.put('/:id', authRequired('admin'), async (req, res) => {
  const data = mapProductPayload(req.body);
  await query(
    `UPDATE products SET
      name = :name, slug = :slug, sku = :sku, short_description = :shortDescription, description = :description,
      price = :price, sale_price = :salePrice, bundle_price = :bundlePrice, category = :category, product_type = :productType,
      sizes_json = :sizes, colors_json = :colors, images_json = :images, stock = :stock,
      featured = :featured, is_new = :isNew, on_sale = :onSale, best_seller = :bestSeller, active = :active,
      rating = :rating, review_count = :reviewCount, updated_at = CURRENT_TIMESTAMP
     WHERE id = :id`,
    { id: req.params.id, ...data },
  );
  const rows = await query('SELECT * FROM products WHERE id = :id LIMIT 1', { id: req.params.id });
  if (!rows[0]) return fail(res, 'Produto não encontrado.', 404);
  return ok(res, serializeProduct(rows[0]), 'Produto atualizado com sucesso.');
});

router.delete('/:id', authRequired('admin'), async (req, res) => {
  await query('DELETE FROM products WHERE id = :id', { id: req.params.id });
  return ok(res, { success: true }, 'Produto removido com sucesso.');
});

export default router;
