import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { fail } from '../utils/response.js';

export function signToken(payload, expiresIn = '30d') {
  return jwt.sign(payload, env.jwtSecret, { expiresIn });
}

export function authRequired(type = 'either') {
  return (req, res, next) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    if (!token) return fail(res, 'Token não informado.', 401);
    try {
      const payload = jwt.verify(token, env.jwtSecret);
      req.auth = payload;
      if (type !== 'either' && payload.role !== type) {
        return fail(res, 'Sem permissão para esta operação.', 403);
      }
      next();
    } catch {
      return fail(res, 'Token inválido ou expirado.', 401);
    }
  };
}
