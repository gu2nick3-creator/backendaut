import { Router } from 'express';
import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';
import { authRequired } from '../middleware/auth.js';
import { fail, ok } from '../utils/response.js';

const router = Router();

const cloudinaryEnabled = Boolean(env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret);
if (cloudinaryEnabled) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
  });
}

router.post('/image', authRequired('admin'), async (req, res) => {
  const { file, filename } = req.body || {};
  if (!file) return fail(res, 'Arquivo não enviado.', 400);

  if (!cloudinaryEnabled) {
    return ok(res, { url: file, secure_url: file, filename }, 'Cloudinary não configurado; retornando a imagem recebida.');
  }

  const uploaded = await cloudinary.uploader.upload(file, {
    folder: 'autentica-fashion',
    public_id: filename?.replace(/\.[^.]+$/, '') || undefined,
  });
  return ok(res, { url: uploaded.url, secure_url: uploaded.secure_url, public_id: uploaded.public_id }, 'Imagem enviada com sucesso.');
});

export default router;
