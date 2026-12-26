// Accès à Supabase via l'API REST (PostgREST) — aucune dépendance npm.
import { cfg, dbConfigured } from './config.js';

const H = () => ({
  apikey: cfg.supabaseKey,
  Authorization: `Bearer ${cfg.supabaseKey}`,
  'Content-Type': 'application/json',
  Prefer: 'return=representation',
});

async function req(method, path, body) {
  if (!dbConfigured()) throw new Error('SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY non configurés');
  const r = await fetch(`${cfg.supabaseUrl}/rest/v1/${path}`, {
    method,
    headers: H(),
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`Supabase ${method} ${path} → ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const text = await r.text();
  return text ? JSON.parse(text) : null;
}

export function newReference() {
  const t = Date.now().toString(36).toUpperCase();
  const r = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `DF-${t}-${r}`;
}

export async function insertLead(lead) {
  const rows = await req('POST', 'leads', lead);
  return rows?.[0] || null;
}

export async function insertAttempt(a) {
  await req('POST', 'notification_attempts', a);
}

export async function insertComment(leadId, author, body) {
  await req('POST', 'comments', { lead_id: leadId, author, body });
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FORM_TYPES = ['demo_request', 'contact', 'quote', 'newsletter', 'support', 'partnership', 'callback', 'application'];
const idOk = id => typeof id === 'string' && UUID_RE.test(id);
const int = (v, dflt, min, max) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : dflt;
};

export async function listLeads({ status, formType, q, from, to, limit = 100, offset = 0 } = {}) {
  const p = new URLSearchParams();
  p.set('select', '*');
  p.set('order', 'created_at.desc');
  p.set('limit', String(int(limit, 100, 1, 500)));
  p.set('offset', String(int(offset, 0, 0, 100000)));
  if (status) p.append('status', `eq.${String(status).replace(/[^a-z_]/g, '')}`);
  if (formType) p.append('form_type', `eq.${String(formType).replace(/[^a-z_]/g, '')}`);
  if (from) p.append('created_at', `gte.${String(from).slice(0, 40)}`);
  if (to) p.append('created_at', `lte.${String(to).slice(0, 40)}`);
  if (q) {
    // Recherche sur plusieurs colonnes textuelles (PostgREST or=)
    const like = `*${q.replace(/[(),.*]/g, '')}*`;
    p.append('or', `(name.ilike.${like},company.ilike.${like},email.ilike.${like},phone.ilike.${like},reference.ilike.${like})`);
  }
  return req('GET', `leads?${p}`) || [];
}

export async function getLead(id) {
  if (!idOk(id)) return null;
  const rows = await req('GET', `leads?id=eq.${id}&select=*`);
  return rows?.[0] || null;
}

export async function patchLead(id, patch) {
  if (!idOk(id)) return null;
  const rows = await req('PATCH', `leads?id=eq.${id}`, { ...patch, updated_at: new Date().toISOString() });
  return rows?.[0] || null;
}

export async function listAttempts(leadId) {
  if (!idOk(leadId)) return [];
  const p = new URLSearchParams({ select: '*', order: 'created_at.desc', lead_id: `eq.${leadId}` });
  return req('GET', `notification_attempts?${p}`) || [];
}

export async function listComments(leadId) {
  if (!idOk(leadId)) return [];
  const p = new URLSearchParams({ select: '*', order: 'created_at.asc', lead_id: `eq.${leadId}` });
  return req('GET', `comments?${p}`) || [];
}

export async function statsLeads() {
  // Comptages par statut via les en-têtes Content-Range (HEAD + count=exact)
  // — les 8 requêtes partent en parallèle (avant : séquentiel, ~8 allers-retours).
  const STATUSES = ['new', 'unread', 'in_progress', 'waiting', 'done', 'converted', 'rejected', 'archived'];
  const counts = await Promise.all(STATUSES.map(async s => {
    const r = await fetch(`${cfg.supabaseUrl}/rest/v1/leads?select=id&status=eq.${s}`, {
      method: 'HEAD', headers: { ...H(), Prefer: 'count=exact' },
    });
    const range = r.headers.get('content-range') || '';
    return [s, parseInt(range.split('/')[1] || '0', 10) || 0];
  }));
  const out = Object.fromEntries(counts);
  const total = Object.values(out).reduce((a, b) => a + b, 0);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const week = new Date(Date.now() - 7 * 864e5);
  const [rd, rw, byFormCounts] = await Promise.all([
    req('GET', `leads?${new URLSearchParams({ select: 'id', created_at: `gte.${today.toISOString()}` })}`),
    req('GET', `leads?${new URLSearchParams({ select: 'id', created_at: `gte.${week.toISOString()}` })}`),
    Promise.all(FORM_TYPES.map(async t => {
      const r = await fetch(`${cfg.supabaseUrl}/rest/v1/leads?select=id&form_type=eq.${t}`, {
        method: 'HEAD', headers: { ...H(), Prefer: 'count=exact' },
      });
      const range = r.headers.get('content-range') || '';
      return [t, parseInt(range.split('/')[1] || '0', 10) || 0];
    })),
  ]);
  return { byStatus: out, byForm: Object.fromEntries(byFormCounts), total, today: rd?.length || 0, week: rw?.length || 0 };
}

/* ---------- Comptes administrateurs & sessions ---------- */

export async function countAdmins() {
  const r = await fetch(`${cfg.supabaseUrl}/rest/v1/admin_users?select=id`, {
    method: 'HEAD', headers: { ...H(), Prefer: 'count=exact' },
  });
  const range = r.headers.get('content-range') || '';
  return parseInt(range.split('/')[1] || '0', 10) || 0;
}

export async function findAdminByEmail(email) {
  const p = new URLSearchParams({ select: '*', email: `eq.${String(email).toLowerCase()}`, limit: '1' });
  const rows = await req('GET', `admin_users?${p}`);
  return rows?.[0] || null;
}

export async function insertAdmin({ email, name, password_hash }) {
  const rows = await req('POST', 'admin_users', { email: String(email).toLowerCase(), name, password_hash });
  return rows?.[0] || null;
}

export async function updateAdminPassword(id, password_hash) {
  const rows = await req('PATCH', `admin_users?id=eq.${id}`, { password_hash, updated_at: new Date().toISOString() });
  return rows?.[0] || null;
}

export async function touchAdminLogin(id) {
  await req('PATCH', `admin_users?id=eq.${id}`, { last_login_at: new Date().toISOString() }).catch(() => {});
}

// Session : le jeton brut n'est JAMAIS stocké — seul son SHA-256.
export async function insertSession({ user_id, token_hash, expires_at }) {
  await req('POST', 'admin_sessions', { user_id, token_hash, expires_at });
}

export async function findSession(tokenHash) {
  const p = new URLSearchParams({
    select: '*,admin_users(email,name)',
    token_hash: `eq.${tokenHash}`,
    expires_at: `gt.${new Date().toISOString()}`,
    limit: '1',
  });
  const rows = await req('GET', `admin_sessions?${p}`);
  return rows?.[0] || null;
}

export async function deleteSession(tokenHash) {
  await req('DELETE', `admin_sessions?token_hash=eq.${tokenHash}`);
}

// Révoque toutes les sessions d'un utilisateur sauf celle fournie.
export async function revokeOtherSessions(userId, keepTokenHash) {
  await req('DELETE', `admin_sessions?user_id=eq.${userId}&token_hash=neq.${keepTokenHash}`);
}

/* ---------- Suppression / anonymisation des demandes ---------- */

// Purge définitive : CASCADE supprime aussi notification_attempts et comments.
export async function deleteLead(id) {
  if (!idOk(id)) return false;
  await req('DELETE', `leads?id=eq.${id}`);
  return true;
}

// Anonymisation : conserve la ligne (statistiques) mais efface toute donnée
// personnelle identifiable. email NOT NULL → placeholder local invalide.
export async function anonymizeLead(id) {
  if (!idOk(id)) return null;
  const rows = await req('PATCH', `leads?id=eq.${id}`, {
    name: '[anonymisé]',
    company: null,
    email: `supprime-${id}@anonymized.invalid`,
    phone: null,
    need: null,
    fields: {},
    page_url: null,
    referrer: null,
    user_agent: null,
    ip_hash: null,
    internal_notes: null,
    assignee: null,
    updated_at: new Date().toISOString(),
  });
  return rows?.[0] || null;
}

// Demandes dont une notification a échoué et mérite une nouvelle tentative.
export async function retryCandidates(maxAttempts = 5, olderThanMin = 5) {
  // Une seule requête : tous les échecs assez anciens, comptés en mémoire
  // (avant : 1 requête + 1 comptage par candidat — N+1 jusqu'à 51 requêtes).
  const since = new Date(Date.now() - olderThanMin * 60000).toISOString();
  const p = new URLSearchParams({
    select: 'lead_id,channel', status: 'eq.failed',
    created_at: `lt.${since}`, order: 'created_at.asc', limit: '5000',
  });
  const failed = await req('GET', `notification_attempts?${p}`) || [];
  const counts = new Map();
  const out = [];
  for (const row of failed) {
    const key = `${row.lead_id}|${row.channel}`;
    const n = (counts.get(key) || 0) + 1;
    counts.set(key, n);
    if (n <= maxAttempts && !out.some(x => x.lead_id === row.lead_id && x.channel === row.channel)) {
      out.push({ lead_id: row.lead_id, channel: row.channel });
    }
  }
  return out.slice(0, 50);
}

// Candidats à la relance automatique : demandes récentes non traitées
// (new/unread), hors newsletter, sans e-mail de relance déjà envoyé.
export async function followupCandidates({ minAgeHours = 24, maxAgeDays = 10, limit = 100 } = {}) {
  const now = Date.now();
  const window_ = `and=(created_at.gte.${new Date(now - maxAgeDays * 864e5).toISOString()},created_at.lte.${new Date(now - minAgeHours * 36e5).toISOString()})`;
  const p = new URLSearchParams({
    select: '*', order: 'created_at.asc', limit: String(int(limit, 100, 1, 500)),
    status: 'in.(new,unread)', form_type: 'neq.newsletter', and: window_.slice(4),
  });
  const leads = (await req('GET', `leads?${p}`)) || [];
  if (!leads.length) return [];
  const ids = leads.map(l => l.id).join(',');
  const done = (await req('GET',
    `notification_attempts?select=lead_id&channel=eq.followup_email&status=eq.sent&lead_id=in.(${ids})&limit=1000`)) || [];
  const sent = new Set(done.map(a => a.lead_id));
  return leads.filter(l => !sent.has(l.id));
}
