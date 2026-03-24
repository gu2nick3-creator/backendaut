export function ok(res, data, message = 'OK', status = 200) {
  return res.status(status).json({ ok: true, message, data });
}

export function fail(res, message = 'Erro interno.', status = 500, details) {
  return res.status(status).json({ ok: false, message, details });
}
