// GET|POST /api/cron/retry — reprise automatique des notifications en échec.
// Appelé par Vercel Cron (Bearer CRON_SECRET). Réessaie les échecs < 5 fois,
// espacés d'au moins 5 minutes — backoff simple piloté par la fréquence du cron.
import { ok, unauthorized, serverError, bearerToken, tokenEqual, clientIp, rateLimit } from '../_lib/http.js';
import { cfg } from '../_lib/config.js';
import { retryCandidates, getLead, patchLead } from '../_lib/db.js';
import { resendChannel } from '../_lib/notify.js';

const MAX_ATTEMPTS = 5;

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') return unauthorized(res);
  if (!cfg.cronSecret || !tokenEqual(bearerToken(req) || '', cfg.cronSecret)) {
    if (!rateLimit(`cronfail:${clientIp(req)}`, 10, 10 * 60 * 1000)) return unauthorized(res, 'Trop de tentatives');
    return unauthorized(res);
  }

  try {
    const candidates = await retryCandidates(MAX_ATTEMPTS, 5);
    const results = [];
    for (const c of candidates) {
      const lead = await getLead(c.lead_id);
      if (!lead) continue;
      const r = await resendChannel(lead, c.channel);
      const col = c.channel === 'email_admin' ? 'email_status' : c.channel === 'email_ack' ? 'ack_status' : 'whatsapp_status';
      await patchLead(lead.id, { [col]: r.ok ? 'sent' : r.skipped ? 'skipped' : 'failed' }).catch(() => {});
      results.push({ lead: lead.reference, channel: c.channel, ok: r.ok });
    }
    return ok(res, { retried: results.length, results });
  } catch (e) { return serverError(res, e); }
}
