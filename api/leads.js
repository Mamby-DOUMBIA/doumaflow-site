// POST /api/leads — point d'entrée unique de tous les formulaires.
// 1. Validation + anti-spam  2. Enregistrement persistant  3. Notifications async journalisées.
import { ok, bad, serverError, readBody, clientIp, rateLimit } from './_lib/http.js';
import { validateSubmission } from './_lib/validate.js';
import { insertLead, newReference, patchLead } from './_lib/db.js';
import { dispatchNotifications } from './_lib/notify.js';
import { dbConfigured } from './_lib/config.js';
import { createHash } from 'node:crypto';

export const config = { api: { bodyParser: false } };

export default async function handler(req, res) {
  if (req.method !== 'POST') return bad(res, 'Méthode non autorisée');
  if (!dbConfigured()) {
    console.error('[leads] base non configurée');
    return bad(res, 'Service temporairement indisponible', { code: 'db_not_configured' });
  }

  let body;
  try { body = await readBody(req); } catch { return bad(res, 'Requête invalide'); }

  const ip = clientIp(req);
  // Sel dédié IP_SALT ; à défaut on dérive un sel de la clé service (jamais
  // exposée) pour éviter un hash IPv4 non salé vulnérable au rainbow table.
  const salt = process.env.IP_SALT || (process.env.SUPABASE_SERVICE_ROLE_KEY || '').slice(0, 24) || 'doumaflow';
  const ipHash = createHash('sha256').update(ip + salt).digest('hex').slice(0, 16);

  const v = await validateSubmission(body, ip);
  if (v.silent) return ok(res, { ok: true }); // honeypot : fausse acceptation
  if (!v.ok) return bad(res, v.error, { code: v.code, fields: v.fields });

  if (!rateLimit(`lead:${ipHash}`, 5, 10 * 60 * 1000)) {
    return bad(res, 'Trop de soumissions, réessayez plus tard', { code: 'rate_limited' });
  }

  try {
    const lead = await insertLead({
      reference: newReference(),
      ...v.lead,
      ip_hash: ipHash,
      status: 'new',
    });
    if (!lead) return bad(res, 'Enregistrement impossible', { code: 'db_error' });

    // Notifications : on attend le résultat pour renvoyer les statuts,
    // mais l'enregistrement est déjà garanti — un échec d'envoi ne perd jamais la demande.
    const { statuses } = await dispatchNotifications(lead).catch(async e => {
      console.error('[leads] dispatch notifications', e);
      return { statuses: { email_status: 'failed', whatsapp_status: 'failed', ack_status: 'failed' } };
    });
    await patchLead(lead.id, statuses).catch(() => {});

    return ok(res, { ok: true, reference: lead.reference, email_status: statuses.email_status, whatsapp_status: statuses.whatsapp_status });
  } catch (e) {
    return serverError(res, e);
  }
}
