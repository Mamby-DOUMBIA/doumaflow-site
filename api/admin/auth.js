// POST /api/admin/auth — authentification back-office par email + mot de passe.
// Actions : login | logout | me | change_password
// Le jeton maître ADMIN_TOKEN ne permet PAS de changer de mot de passe :
// il faut une session utilisateur (compte avec mot de passe).
import { ok, bad, unauthorized, serverError, readBody, bearerToken, clientIp, rateLimit } from '../_lib/http.js';
import { cfg, dbConfigured } from '../_lib/config.js';
import * as db from '../_lib/db.js';
import {
  hashPassword, verifyAny, verifyPassword, createSession,
  requireAdmin, ensureBootstrapAdmin, hashToken,
} from '../_lib/adminAuth.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default async function handler(req, res) {
  if (req.method !== 'POST') return bad(res, 'Méthode non autorisée');
  const ip = clientIp(req);
  if (!rateLimit(`authreq:${ip}`, 60, 10 * 60 * 1000)) return unauthorized(res, 'Trop de requêtes');

  try {
    const body = await readBody(req);
    const action = String(body.action || 'login');

    /* ---------- login ---------- */
    if (action === 'login') {
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      if (!EMAIL_RE.test(email) || !password) return bad(res, 'Email et mot de passe requis');
      // Anti force-brute : 8 échecs / 10 min par IP, 5 par couple IP+email.
      if (!rateLimit(`authfail:${ip}`, 8, 10 * 60 * 1000) ||
          !rateLimit(`authfail:${ip}:${email}`, 5, 10 * 60 * 1000)) {
        return unauthorized(res, 'Trop de tentatives, réessayez plus tard');
      }
      if (!dbConfigured()) return bad(res, 'Base de données non configurée');
      await ensureBootstrapAdmin();
      const user = await db.findAdminByEmail(email);
      if (!verifyAny(password, user?.password_hash)) return unauthorized(res, 'Email ou mot de passe incorrect');
      const token = await createSession(user.id);
      db.touchAdminLogin(user.id);
      return ok(res, { token, user: { email: user.email, name: user.name } });
    }

    /* ---------- actions authentifiées ---------- */
    const auth = await requireAdmin(req, res);
    if (!auth) return;
    const tokenHash = hashToken(bearerToken(req) || '');

    if (action === 'logout') {
      if (auth.via === 'session') await db.deleteSession(tokenHash).catch(() => {});
      return ok(res, { ok: true });
    }

    if (action === 'me') {
      return ok(res, { user: auth.via === 'session' ? auth.user : { email: '(jeton maître)', name: 'Administrateur' }, via: auth.via });
    }

    if (action === 'change_password') {
      if (auth.via !== 'session' || !auth.user?.id) {
        return bad(res, 'Connectez-vous avec votre email et mot de passe pour changer le mot de passe');
      }
      const current = String(body.current_password || '');
      const next = String(body.new_password || '');
      if (next.length < 10) return bad(res, 'Le nouveau mot de passe doit contenir au moins 10 caractères');
      if (next === current) return bad(res, 'Le nouveau mot de passe doit être différent');
      const user = await db.findAdminByEmail(auth.user.email);
      if (!user || !verifyPassword(current, user.password_hash)) return unauthorized(res, 'Mot de passe actuel incorrect');
      await db.updateAdminPassword(user.id, hashPassword(next));
      // Révoque les AUTRES sessions (appareils) — la session courante reste active.
      await db.revokeOtherSessions(user.id, tokenHash).catch(() => {});
      return ok(res, { ok: true });
    }

    return bad(res, 'Action inconnue');
  } catch (e) {
    return serverError(res, e);
  }
}
