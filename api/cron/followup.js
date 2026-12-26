// GET|POST /api/cron/followup — relance automatique des prospects.
// Appelé par Vercel Cron (Bearer CRON_SECRET) chaque jour : envoie un e-mail
// de suivi aux demandes de contact/demo vieilles de 10 h à 10 jours, non
// encore traitées (new/unread) et jamais relancées (canal followup_email).
import { ok, unauthorized, serverError, bearerToken, tokenEqual, clientIp, rateLimit } from '../_lib/http.js';
import { cfg } from '../_lib/config.js';
import { followupCandidates } from '../_lib/db.js';
import { sendFollowupEmail } from '../_lib/notify.js';

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') return unauthorized(res);
  if (!cfg.cronSecret || !tokenEqual(bearerToken(req) || '', cfg.cronSecret)) {
    if (!rateLimit(`cronfail:${clientIp(req)}`, 10, 10 * 60 * 1000)) return unauthorized(res, 'Trop de tentatives');
    return unauthorized(res);
  }

  try {
    const candidates = await followupCandidates({ minAgeHours: 24, maxAgeDays: 10, limit: 100 });
    const results = [];
    for (const lead of candidates) {
      const r = await sendFollowupEmail(lead).catch(e => ({ ok: false, detail: String(e?.message || e) }));
      results.push({ lead: lead.reference, ok: r.ok, detail: r.detail || '' });
    }
    const sent = results.filter(r => r.ok).length;
    return ok(res, { candidates: candidates.length, sent, results });
  } catch (e) { return serverError(res, e); }
}
