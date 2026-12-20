// Helpers HTTP partagés pour les fonctions Vercel (Node >= 18, fetch natif).
import { timingSafeEqual } from 'node:crypto';

export function json(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

export function ok(res, body = {}) { json(res, 200, body); }
export function bad(res, message, extra = {}) { json(res, 400, { error: message, ...extra }); }
export function unauthorized(res, message = 'Non autorisé') { json(res, 401, { error: message }); }
export function notFound(res, message = 'Introuvable') { json(res, 404, { error: message }); }
export function serverError(res, err) {
  console.error('[api] erreur interne', err);
  json(res, 500, { error: 'Erreur interne du serveur' });
}

export function readBody(req) {
  return new Promise((resolve, reject) => {
    if (req.body && typeof req.body === 'object') return resolve(req.body);
    let raw = '';
    req.on('data', c => { raw += c; if (raw.length > 1e6) { reject(new Error('body too large')); req.destroy(); } });
    req.on('end', () => {
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); } catch { reject(new Error('JSON invalide')); }
    });
    req.on('error', reject);
  });
}

export function clientIp(req) {
  // Sur Vercel, x-vercel-forwarded-for est posé par la plateforme et non
  // falsifiable ; à défaut on prend la DERNIÈRE entrée de x-forwarded-for
  // (ajoutée par l'edge, la plus à gauche étant contrôlée par le client).
  const vf = req.headers['x-vercel-forwarded-for'];
  if (vf) return String(vf).split(',').pop().trim();
  const fwd = req.headers['x-forwarded-for'];
  if (fwd) return String(fwd).split(',').pop().trim();
  return req.headers['x-real-ip'] || req.socket?.remoteAddress || 'unknown';
}

// Comparaison en temps constant pour les jetons (anti timing-attack).
export function tokenEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !a || !b || a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

// Rate limiting en mémoire (par instance). Complété par le honeypot + délai minimal.
const hits = new Map();
export function rateLimit(ip, max = 5, windowMs = 10 * 60 * 1000) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter(t => now - t < windowMs);
  if (arr.length >= max) { hits.set(ip, arr); return false; }
  arr.push(now);
  hits.set(ip, arr);
  if (hits.size > 10000) hits.clear();
  return true;
}

export function bearerToken(req) {
  const h = req.headers.authorization || '';
  const m = h.match(/^Bearer\s+(.+)$/i);
  return m ? m[1].trim() : null;
}
