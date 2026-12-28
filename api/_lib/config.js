// Configuration lue depuis les variables d'environnement Vercel.
// AUCUN secret ne doit figurer dans le code ou le frontend.

export const cfg = {
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  resendKey: process.env.RESEND_API_KEY || '',
  emailFrom: process.env.EMAIL_FROM || 'DoumaFlow <contact@doumaflow.com>',
  // SMTP générique (ex. Gmail avec mot de passe d'application) : prioritaire
  // sur Resend quand SMTP_HOST/SMTP_USER/SMTP_PASS sont renseignés.
  smtpHost: process.env.SMTP_HOST || '',
  smtpPort: Number(process.env.SMTP_PORT || '587'),
  smtpSecure: (process.env.SMTP_SECURE || 'false') === 'true',
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  smtpFromName: process.env.SMTP_FROM_NAME || '',
  emailTo: (process.env.EMAIL_TO || 'globaldouma@gmail.com').split(',').map(s => s.trim()).filter(Boolean),
  // Destinataires par type de formulaire : EMAIL_TO_BY_FORM='{"demo_request":["a@b.c"]}'
  emailToByForm: safeJson(process.env.EMAIL_TO_BY_FORM, {}),
  ackEnabled: (process.env.ACK_EMAIL_ENABLED || 'true') !== 'false',
  whatsappEnabled: (process.env.WHATSAPP_ENABLED || 'false') === 'true',
  whatsappToken: process.env.WHATSAPP_TOKEN || '',
  whatsappPhoneId: process.env.WHATSAPP_PHONE_ID || '',
  whatsappTo: process.env.WHATSAPP_TO || '',
  whatsappTemplate: process.env.WHATSAPP_TEMPLATE || '',
  whatsappTemplateLang: process.env.WHATSAPP_TEMPLATE_LANG || 'fr',
  adminToken: process.env.ADMIN_TOKEN || '',
  // Comptes back-office (email + mot de passe). Utilisés uniquement pour
  // créer le PREMIER administrateur si la table admin_users est vide.
  adminEmail: (process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD || '',
  cronSecret: process.env.CRON_SECRET || '',
  turnstileSecret: process.env.TURNSTILE_SECRET || '',
};

function safeJson(s, fallback) {
  try { return s ? JSON.parse(s) : fallback; } catch { return fallback; }
}

export function dbConfigured() { return Boolean(cfg.supabaseUrl && cfg.supabaseKey); }
export function smtpConfigured() {
  return Boolean(cfg.smtpHost && cfg.smtpUser && cfg.smtpPass);
}
export function emailConfigured() { return smtpConfigured() || Boolean(cfg.resendKey); }
export function whatsappConfigured() {
  return cfg.whatsappEnabled && Boolean(cfg.whatsappToken && cfg.whatsappPhoneId && cfg.whatsappTo);
}
