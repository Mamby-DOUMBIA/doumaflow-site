// Authentification back-office : sessions en base (SHA-256 du jeton) ou
// jeton maître ADMIN_TOKEN (scripts / dépannage). Mots de passe en scrypt.
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { cfg, dbConfigured } from './config.js';
import { bearerToken, tokenEqual, unauthorized } from './http.js';
import * as db from './db.js';

const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 };
export const SESSION_TTL_MS = 24 * 3600 * 1000; // 24 h

const sha256 = s => createHash('sha256').update(String(s)).digest('hex');
export const hashToken = sha256;

export function hashPassword(pw, salt = randomBytes(16).toString('hex')) {
  const h = scryptSync(String(pw), salt, SCRYPT.keylen, SCRYPT).toString('hex');
  return `scrypt$${salt}$${h}`;
}

export function verifyPassword(pw, stored) {
  try {
    const [algo, salt, h] = String(stored || '').split('$');
    if (algo !== 'scrypt' || !salt || !h) return false;
    const calc = scryptSync(String(pw), salt, SCRYPT.keylen, SCRYPT);
    const ref = Buffer.from(h, 'hex');
    return calc.length === ref.length && timingSafeEqual(calc, ref);
  } catch { return false; }
}

// Haché factice pour égaliser le temps de réponse quand l'email est inconnu.
const DUMMY_HASH = hashPassword('dummy-password-for-timing');
export function verifyAny(pw, stored) {
  return verifyPassword(pw, stored || DUMMY_HASH);
}

export function newSessionToken() {
  return randomBytes(32).toString('base64url');
}

export async function createSession(userId) {
  const token = newSessionToken();
  await db.insertSession({
    user_id: userId,
    token_hash: sha256(token),
    expires_at: new Date(Date.now() + SESSION_TTL_MS).toISOString(),
  });
  return token;
}

/**
 * Vérifie l'appelant. Retourne null après avoir répondu 401, sinon :
 *   { via: 'token' }              → jeton maître ADMIN_TOKEN (pas de compte)
 *   { via: 'session', user:{id,email,name} }
 */
export async function requireAdmin(req, res) {
  const token = bearerToken(req);
  if (!token) { unauthorized(res); return null; }
  if (cfg.adminToken && tokenEqual(token, cfg.adminToken)) return { via: 'token' };
  if (!dbConfigured()) { unauthorized(res, 'Service indisponible'); return null; }
  try {
    const s = await db.findSession(sha256(token));
    if (!s || !s.admin_users) { unauthorized(res, 'Session invalide ou expirée'); return null; }
    return { via: 'session', user: { id: s.user_id, email: s.admin_users.email, name: s.admin_users.name } };
  } catch {
    unauthorized(res, 'Service indisponible');
    return null;
  }
}

// Crée le premier compte administrateur depuis ADMIN_EMAIL/ADMIN_PASSWORD
// si et seulement si la table est vide (bootstrap unique, ensuite ignoré).
export async function ensureBootstrapAdmin() {
  if (!cfg.adminEmail || !cfg.adminPassword || cfg.adminPassword.length < 10) return;
  try {
    if ((await db.countAdmins()) === 0) {
      await db.insertAdmin({
        email: cfg.adminEmail,
        name: 'Administrateur',
        password_hash: hashPassword(cfg.adminPassword),
      });
      console.log('[admin] compte initial créé pour', cfg.adminEmail);
    }
  } catch (e) {
    console.error('[admin] bootstrap impossible', e.message);
  }
}
