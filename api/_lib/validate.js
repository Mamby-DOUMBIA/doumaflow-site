// Validation côté serveur des soumissions de formulaires.
import { cfg } from './config.js';

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const FORM_TYPES = new Set(['demo_request', 'contact', 'quote', 'newsletter', 'support', 'partnership', 'callback', 'application']);
const MAX_LEN = { short: 200, long: 5000 };

function clean(v, max = MAX_LEN.short) {
  if (v === undefined || v === null) return '';
  // eslint-disable-next-line no-control-regex
  return String(v).replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, max);
}

async function verifyTurnstile(token, ip) {
  if (!cfg.turnstileSecret) return true; // non configuré → pas de vérification
  if (!token) return false;
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ secret: cfg.turnstileSecret, response: token, remoteip: ip }),
    });
    const j = await r.json();
    return Boolean(j.success);
  } catch { return false; }
}

// body attendu : { form_type, locale, fields:{...}, page_url, referrer, _ts, turnstile, honeypot }
export async function validateSubmission(body, ip) {
  if (body.honeypot) return { ok: false, silent: true }; // bot → on fait semblant d'accepter

  const formType = FORM_TYPES.has(body.form_type) ? body.form_type : 'demo_request';
  const f = body.fields && typeof body.fields === 'object' ? body.fields : {};

  // Délai minimal anti-robot (le frontend envoie _ts = Date.now() au chargement)
  const ts = Number(body._ts);
  if (ts && Date.now() - ts < 1500) return { ok: false, error: 'Soumission trop rapide', code: 'too_fast' };

  const name = clean(f.name, 120);
  const company = clean(f.company, 160);
  const email = clean(f.email, 160).toLowerCase();
  const phone = clean(f.phone, 40);
  const need = clean(f.need || f.message, MAX_LEN.long);

  const errors = {};
  if (!name) errors.name = 'required';
  if (!company) errors.company = 'required';
  if (!email || !EMAIL_RE.test(email)) errors.email = 'invalid';
  if (phone && !/^[+()\-.\s\d]{6,25}$/.test(phone)) errors.phone = 'invalid';
  if (Object.keys(errors).length) return { ok: false, error: 'Champs invalides', code: 'validation', fields: errors };

  const turnstileOk = await verifyTurnstile(clean(body.turnstile, 2048), ip);
  if (!turnstileOk) return { ok: false, error: 'Vérification anti-spam échouée', code: 'captcha' };

  const fields = {
    name, company, email, phone, need,
    size: clean(f.size, 120),
    subject: clean(f.subject, 200),
    extra: Object.fromEntries(
      Object.entries(f)
        .filter(([k]) => !['name', 'company', 'email', 'phone', 'need', 'message', 'size', 'subject'].includes(k))
        .map(([k, v]) => [clean(k, 60), clean(v, MAX_LEN.long)])
        .filter(([k, v]) => k && v)
    ),
  };

  return {
    ok: true,
    lead: {
      form_type: formType,
      locale: clean(body.locale, 8) || 'fr',
      name, company, email, phone, need,
      fields,
      page_url: clean(body.page_url, 500),
      referrer: clean(body.referrer, 500),
      user_agent: clean(body.user_agent, 300),
      ip_hash: null, // rempli par l'appelant (hash, jamais l'IP en clair)
    },
  };
}
