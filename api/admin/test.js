// POST /api/admin/test {channel:'email'|'whatsapp'|'all'} — vérifie les connexions
// sans créer de fausse demande commerciale. Auth Bearer ADMIN_TOKEN.
import { ok, bad, unauthorized, serverError, readBody, bearerToken, tokenEqual, clientIp, rateLimit } from '../_lib/http.js';
import { cfg, emailConfigured, whatsappConfigured } from '../_lib/config.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return bad(res, 'Méthode non autorisée');
  const ip = clientIp(req);
  if (!rateLimit(`admintest:${ip}`, 30, 10 * 60 * 1000)) return unauthorized(res, 'Trop de requêtes');
  if (!cfg.adminToken || !tokenEqual(bearerToken(req) || '', cfg.adminToken)) {
    if (!rateLimit(`admintestfail:${ip}`, 10, 10 * 60 * 1000)) return unauthorized(res, 'Trop de tentatives');
    return unauthorized(res);
  }

  try {
    const body = await readBody(req);
    const out = {};

    if (body.channel === 'email' || body.channel === 'all') {
      if (!emailConfigured()) out.email = { ok: false, detail: 'RESEND_API_KEY non configurée' };
      else {
        const r = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: { Authorization: `Bearer ${cfg.resendKey}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            from: cfg.emailFrom, to: [cfg.emailTo[0]],
            subject: '[Test] Connexion DoumaFlow ERP',
            html: '<p>Test de connexion e-mail depuis le back-office DoumaFlow. Si vous lisez ceci, Resend est opérationnel.</p>',
          }),
        });
        const j = await r.json().catch(() => ({}));
        out.email = { ok: r.ok, status: r.status, detail: j.id || j.message || '' };
      }
    }

    if (body.channel === 'whatsapp' || body.channel === 'all') {
      if (!whatsappConfigured()) out.whatsapp = { ok: false, detail: 'WHATSAPP_* non configurés ou désactivés' };
      else {
        const r = await fetch(`https://graph.facebook.com/v21.0/${cfg.whatsappPhoneId}/messages`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${cfg.whatsappToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messaging_product: 'whatsapp', to: cfg.whatsappTo.replace(/\D/g, ''), type: 'text',
            text: { body: 'Test de connexion WhatsApp DoumaFlow ERP — canal opérationnel.' },
          }),
        });
        const j = await r.json().catch(() => ({}));
        out.whatsapp = { ok: r.ok, status: r.status, detail: j.messages?.[0]?.id || j.error?.message || '' };
      }
    }

    return ok(res, out);
  } catch (e) { return serverError(res, e); }
}
