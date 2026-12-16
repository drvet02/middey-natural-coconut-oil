function sendJson(res, status, payload) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.status(status).json(payload);
}

function onlyMethod(req, res, method) {
  if (req.method === method) return true;
  res.setHeader('Allow', method);
  sendJson(res, 405, { error: 'Method not allowed.' });
  return false;
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function normalizeOrigin(value) {
  try { return new URL(value).origin; }
  catch { return null; }
}

function requestOrigin(req) {
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  if (!host) return normalizeOrigin(req.url);

  try {
    const requestUrl = new URL(req.url);
    return normalizeOrigin(`${requestUrl.protocol}//${host}`);
  } catch {
    return null;
  }
}

function isAllowedRequestOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;

  const configuredOrigin = normalizeOrigin(process.env.SITE_URL || '');
  if (origin === configuredOrigin) return true;

  // Local devices use their LAN address instead of the SITE_URL=localhost value.
  // Only allow that same-origin request in development; production stays strict.
  return process.env.NODE_ENV !== 'production' && origin === requestOrigin(req);
}

function siteUrlForRequest(req) {
  const origin = req.headers.origin;
  if (process.env.NODE_ENV !== 'production' && origin && origin === requestOrigin(req)) {
    return origin;
  }
  return normalizeOrigin(process.env.SITE_URL || '');
}

module.exports = { sendJson, onlyMethod, escapeHtml, isAllowedRequestOrigin, siteUrlForRequest };
