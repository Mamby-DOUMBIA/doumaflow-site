// API back-office : GET liste/détail/CSV, PATCH statut/champs, POST commentaire,
// suppression/anonymisation. Auth : session email+mdp ou Bearer ADMIN_TOKEN.
import { ok, bad, unauthorized, serverError, readBody, clientIp, rateLimit } from '../_lib/http.js';
import { requireAdmin } from '../_lib/adminAuth.js';
import { listLeads, getLead, patchLead, listAttempts, listComments, insertComment, statsLeads, deleteLead, anonymizeLead } from '../_lib/db.js';
import { resendChannel } from '../_lib/notify.js';

const VALID_STATUS = new Set(['new', 'unread', 'in_progress', 'waiting', 'done', 'converted', 'rejected', 'archived']);
const STATUSES_FR = { new: 'Nouvelle', unread: 'Non lue', in_progress: 'En cours', waiting: 'En attente', done: 'Traitée', converted: 'Convertie', rejected: 'Rejetée', archived: 'Archivée' };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const idSafe = id => typeof id === 'string' && UUID_RE.test(id);

async function auth(req, res) {
  const ip = clientIp(req);
  // Anti force-brute : plafond de requêtes (limiteur par instance serverless).
  if (!rateLimit(`adminreq:${ip}`, 120, 10 * 60 * 1000)) {
    unauthorized(res, 'Trop de requêtes, réessayez plus tard'); return null;
  }
  return requireAdmin(req, res);
}

// Échappe les guillemets ET neutralise l'injection de formules tableur
// (=, +, -, @, tab, CR en tête de cellule → préfixe ').
const csv = v => {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

export default async function handler(req, res) {
  if (!(await auth(req, res))) return;
  try {
    const u = new URL(req.url, 'http://x');

    // GET /api/admin/leads?stats=1
    if (req.method === 'GET' && u.searchParams.get('stats')) {
      return ok(res, await statsLeads());
    }

    // GET /api/admin/leads?id=<uuid> → détail + tentatives + commentaires
    const id = u.searchParams.get('id');
    if (req.method === 'GET' && id) {
      if (!idSafe(id)) return bad(res, 'Identifiant invalide');
      const lead = await getLead(id);
      if (!lead) return bad(res, 'Demande introuvable');
      const [attempts, comments] = await Promise.all([listAttempts(id), listComments(id)]);
      return ok(res, { lead, attempts, comments, statuses: STATUSES_FR });
    }

    // GET /api/admin/leads?format=csv → export
    if (req.method === 'GET' && u.searchParams.get('format') === 'csv') {
      const rows = await listLeads({
        status: u.searchParams.get('status') || undefined,
        formType: u.searchParams.get('form_type') || undefined,
        q: u.searchParams.get('q') || undefined,
        from: u.searchParams.get('from') || undefined,
        to: u.searchParams.get('to') || undefined,
        limit: 5000,
      });
      const head = ['reference', 'created_at', 'form_type', 'locale', 'name', 'company', 'email', 'phone', 'size', 'subject', 'need', 'page_url', 'status', 'email_status', 'whatsapp_status', 'ack_status'];
      const lines = [head.join(',')];
      for (const l of rows) {
        const f = l.fields || {};
        lines.push([l.reference, l.created_at, l.form_type, l.locale, l.name, l.company, l.email, l.phone, f.size, f.subject, l.need, l.page_url, l.status, l.email_status, l.whatsapp_status, l.ack_status].map(csv).join(','));
      }
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="leads-${Date.now()}.csv"`);
      return res.end('﻿' + lines.join('\n'));
    }

    // GET /api/admin/leads → liste filtrée
    if (req.method === 'GET') {
      const leads = await listLeads({
        status: u.searchParams.get('status') || undefined,
        formType: u.searchParams.get('form_type') || undefined,
        q: u.searchParams.get('q') || undefined,
        from: u.searchParams.get('from') || undefined,
        to: u.searchParams.get('to') || undefined,
        limit: Number(u.searchParams.get('limit') || 100),
        offset: Number(u.searchParams.get('offset') || 0),
      });
      return ok(res, { leads, statuses: STATUSES_FR });
    }

    const body = await readBody(req);

    // POST /api/admin/leads {action:'comment', id, body, author}
    if (req.method === 'POST' && body.action === 'comment') {
      if (!idSafe(body.id)) return bad(res, 'id requis');
      await insertComment(body.id, String(body.author || 'admin').slice(0, 80), String(body.body || '').slice(0, 4000));
      return ok(res, { ok: true });
    }

    // POST /api/admin/leads {action:'resend', id, channel}
    if (req.method === 'POST' && body.action === 'resend') {
      if (!idSafe(body.id)) return bad(res, 'id requis');
      const lead = await getLead(body.id);
      if (!lead) return bad(res, 'Demande introuvable');
      const channel = ['email_admin', 'email_ack', 'whatsapp_admin'].includes(body.channel) ? body.channel : 'email_admin';
      const result = await resendChannel(lead, channel);
      const patch = channel === 'email_admin' ? { email_status: result.ok ? 'sent' : result.skipped ? 'skipped' : 'failed' }
        : channel === 'email_ack' ? { ack_status: result.ok ? 'sent' : result.skipped ? 'skipped' : 'failed' }
        : { whatsapp_status: result.ok ? 'sent' : result.skipped ? 'skipped' : 'failed' };
      await patchLead(lead.id, patch).catch(() => {});
      return ok(res, { ok: true, result });
    }

    // POST /api/admin/leads {action:'delete', id, mode:'anonymize'|'purge'}
    // anonymize : efface les données personnelles, conserve la ligne (stats).
    // purge     : suppression définitive (cascade sur tentatives + commentaires).
    if (req.method === 'POST' && body.action === 'delete') {
      if (!idSafe(body.id)) return bad(res, 'id requis');
      const mode = body.mode === 'purge' ? 'purge' : 'anonymize';
      if (mode === 'purge') {
        await deleteLead(body.id);
        return ok(res, { ok: true, mode, detail: 'Demande supprimée définitivement' });
      }
      const lead = await anonymizeLead(body.id);
      if (!lead) return bad(res, 'Demande introuvable');
      return ok(res, { ok: true, mode, lead, detail: 'Données personnelles anonymisées' });
    }

    // PATCH /api/admin/leads?id= → {status?, assignee?, internal_notes?}
    if (req.method === 'PATCH' && id) {
      if (!idSafe(id)) return bad(res, 'Identifiant invalide');
      const patch = {};
      if (body.status !== undefined) {
        if (!VALID_STATUS.has(body.status)) return bad(res, 'Statut invalide');
        patch.status = body.status;
      }
      if (body.assignee !== undefined) patch.assignee = String(body.assignee || '').slice(0, 120);
      if (body.internal_notes !== undefined) patch.internal_notes = String(body.internal_notes || '').slice(0, 10000);
      if (!Object.keys(patch).length) return bad(res, 'Rien à modifier');
      const lead = await patchLead(id, patch);
      if (!lead) return bad(res, 'Demande introuvable');
      return ok(res, { lead });
    }

    return bad(res, 'Route non trouvée');
  } catch (e) {
    return serverError(res, e);
  }
}
