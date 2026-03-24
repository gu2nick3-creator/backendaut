import dotenv from 'dotenv';

dotenv.config();

function required(name, fallback = '') {
  const value = process.env[name] ?? fallback;
  return value;
}

export const env = {
  port: Number(process.env.PORT || 3001),
  appUrl: required('APP_URL', 'http://localhost:3001'),
  frontendUrl: required('FRONTEND_URL', 'http://localhost:5173'),
  jwtSecret: required('JWT_SECRET', 'change-me-now'),
  db: {
    host: required('DB_HOST', 'localhost'),
    port: Number(process.env.DB_PORT || 3306),
    name: required('DB_NAME', 'autentica_fashion'),
    user: required('DB_USER', 'root'),
    password: required('DB_PASSWORD', ''),
    connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 10),
  },
  adminSeedUsername: required('ADMIN_SEED_USERNAME', 'admin'),
  adminSeedPassword: required('ADMIN_SEED_PASSWORD', '123456'),
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
};
