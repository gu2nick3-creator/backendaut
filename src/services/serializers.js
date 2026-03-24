import { parseJson } from '../utils/json.js';

export function serializeProduct(row) {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    sku: row.sku,
    shortDescription: row.short_description,
    description: row.description,
    price: Number(row.price || 0),
    salePrice: row.sale_price == null ? undefined : Number(row.sale_price),
    bundlePrice: row.bundle_price == null ? undefined : Number(row.bundle_price),
    category: row.category,
    productType: row.product_type,
    sizes: parseJson(row.sizes_json, []),
    colors: parseJson(row.colors_json, []),
    images: parseJson(row.images_json, []),
    stock: Number(row.stock || 0),
    featured: Boolean(row.featured),
    isNew: Boolean(row.is_new),
    onSale: Boolean(row.on_sale),
    bestSeller: Boolean(row.best_seller),
    active: Boolean(row.active),
    rating: Number(row.rating || 5),
    reviewCount: Number(row.review_count || 0),
    createdAt: row.created_at,
  };
}

export function serializeAddress(row) {
  if (!row) return null;
  return {
    id: row.id,
    street: row.street,
    number: row.number,
    complement: row.complement || '',
    neighborhood: row.neighborhood,
    city: row.city,
    state: row.state,
    zipCode: row.zip_code,
    isDefault: Boolean(row.is_default),
  };
}

export function serializeCustomer(row, addresses = []) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    cpf: row.cpf || '',
    orders: [],
    totalSpent: Number(row.total_spent || 0),
    createdAt: row.created_at,
    addresses,
  };
}

export function serializeOrder(row) {
  return {
    id: row.id,
    items: parseJson(row.items_json, []),
    status: row.status,
    total: Number(row.total || 0),
    subtotal: Number(row.subtotal || 0),
    shipping: Number(row.shipping || 0),
    discount: Number(row.discount || 0),
    couponCode: row.coupon_code || undefined,
    customer: {
      id: row.customer_id,
      name: row.customer_name,
      email: row.customer_email,
      phone: row.customer_phone,
      cpf: row.customer_cpf || '',
      orders: [],
      totalSpent: Number(row.customer_total_spent || 0),
      createdAt: row.customer_created_at,
      addresses: [],
    },
    address: {
      street: row.address_street,
      number: row.address_number,
      complement: row.address_complement || '',
      neighborhood: row.address_neighborhood,
      city: row.address_city,
      state: row.address_state,
      zipCode: row.address_zip_code,
    },
    trackingCode: row.tracking_code || undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function serializeCoupon(row) {
  return {
    id: row.id,
    code: row.code,
    type: row.type,
    value: Number(row.value || 0),
    minValue: Number(row.min_value || 0),
    maxUses: Number(row.max_uses || 0),
    usedCount: Number(row.used_count || 0),
    expiresAt: row.expires_at,
    active: Boolean(row.active),
  };
}
