import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import authRoutes from './routes/auth.js';
import customerRoutes from './routes/customers.js';
import productRoutes from './routes/products.js';
import couponRoutes from './routes/coupons.js';
import orderRoutes from './routes/orders.js';
import shippingRoutes from './routes/shipping.js';
import uploadRoutes from './routes/upload.js';
import { errorHandler } from './middleware/error-handler.js';
import { ok } from './utils/response.js';

export const app = express();

app.use(cors({ origin: [env.frontendUrl], credentials: true }));
app.use(express.json({ limit: '15mb' }));

app.get('/health', (req, res) => ok(res, { status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/products', productRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/shipping', shippingRoutes);
app.use('/api/upload', uploadRoutes);

app.use(errorHandler);
