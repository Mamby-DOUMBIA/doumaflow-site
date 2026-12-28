// Envoi des notifications : e-mail (Resend) et WhatsApp (Meta Cloud API).
// Chaque tentative est journalisée dans notification_attempts.
import { cfg, emailConfigured, smtpConfigured, whatsappConfigured } from './config.js';
import { insertAttempt } from './db.js';
import nodemailer from 'nodemailer';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const FORM_LABELS = {
  demo_request: 'Demande de démonstration',
  contact: 'Demande de contact',
  quote: 'Demande de devis',
  newsletter: 'Inscription newsletter',
  support: 'Demande d\u2019assistance',
  partnership: 'Demande de partenariat',
  callback: 'Demande de rappel',
  application: 'Candidature',
};

function leadRows(lead) {
  const f = lead.fields || {};
  const rows = [
    ['Référence', lead.reference],
    ['Type de demande', FORM_LABELS[lead.form_type] || lead.form_type],
    ['Nom', lead.name],
    ['Entreprise', lead.company],
    ['Email', lead.email],
    ['Téléphone', lead.phone || '—'],
    ['Taille', f.size || '—'],
    ['Objet', f.subject || '—'],
    ['Page d\u2019origine', lead.page_url || '—'],
    ['Langue', lead.locale || '—'],
    ['Date de réception', new Date(lead.created_at || Date.now()).toLocaleString('fr-FR', { timeZone: 'Africa/Bamako' })],
  ];
  if (lead.need) rows.push(['Message', lead.need]);
  const extras = f.extra || {};
  for (const [k, v] of Object.entries(extras)) rows.push([k, v]);
  return rows;
}

function emailHtml(lead, title) {
  const rows = leadRows(lead).map(([k, v]) =>
    `<tr><td style="padding:8px 12px;border-bottom:1px solid #eee;font-weight:600;color:#333;white-space:nowrap">${esc(k)}</td>` +
    `<td style="padding:8px 12px;border-bottom:1px solid #eee;color:#222">${esc(v).replace(/\n/g, '<br>')}</td></tr>`).join('');
  return `<!doctype html><html><body style="margin:0;background:#f4f6f5;font-family:Arial,Helvetica,sans-serif">
  <div style="max-width:640px;margin:24px auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e2e8e4">
    <div style="background:#10322b;color:#fff;padding:20px 28px"><h1 style="margin:0;font-size:18px">${esc(title)}</h1></div>
    <div style="padding:8px 28px 20px"><table style="width:100%;border-collapse:collapse;font-size:14px">${rows}</table></div>
    <div style="padding:0 28px 24px;color:#888;font-size:12px">DoumaFlow ERP — notification automatique. Référence ${esc(lead.reference)}.</div>
  </div></body></html>`;
}

async function sendSmtp({ to, subject, html, replyTo }) {
  const transport = nodemailer.createTransport({
    host: cfg.smtpHost,
    port: cfg.smtpPort,
    secure: cfg.smtpSecure,
    auth: { user: cfg.smtpUser, pass: cfg.smtpPass },
  });
  const fromAddr = cfg.smtpFromName
    ? `${cfg.smtpFromName} <${cfg.smtpUser}>`
    : cfg.smtpUser;
  const info = await transport.sendMail({
    from: fromAddr,
    to: Array.isArray(to) ? to.join(', ') : to,
    subject,
    html,
    ...(replyTo ? { replyTo } : {}),
  });
  return { ok: true, status: 200, detail: info.messageId || 'smtp' };
}

async function sendResend({ to, subject, html, replyTo }) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${cfg.resendKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: cfg.emailFrom, to, subject, html,
      ...(replyTo ? { reply_to: replyTo } : {}),
    }),
  });
  const j = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, detail: j.id || j.message || JSON.stringify(j).slice(0, 200) };
}

// Point d'entrée unique : SMTP prioritaire, Resend en repli.
async function sendEmail(mail) {
  if (smtpConfigured()) return sendSmtp(mail);
  return sendResend(mail);
}

async function sendWhatsApp(text, lead) {
  const to = cfg.whatsappTo.replace(/\D/g, '');
  // Si un modèle approuvé est configuré, on l'utilise (requis hors fenêtre 24 h).
  // Convention : le template doit avoir 7 variables de corps {{1}}…{{7}} :
  // référence, nom, entreprise, email, téléphone, résumé message, page.
  const payload = cfg.whatsappTemplate
    ? {
        messaging_product: 'whatsapp', to, type: 'template',
        template: {
          name: cfg.whatsappTemplate,
          language: { code: cfg.whatsappTemplateLang },
          components: [{
            type: 'body',
            parameters: [
              lead.reference, lead.name, lead.company || '-', lead.email,
              lead.phone || '-', String(lead.need || '-').slice(0, 300),
              lead.page_url || '-',
            ].map(t => ({ type: 'text', text: String(t).slice(0, 1024) })),
          }],
        },
      }
    : {
        messaging_product: 'whatsapp', to, type: 'text',
        text: { body: text, preview_url: false },
      };
  const r = await fetch(`https://graph.facebook.com/v21.0/${cfg.whatsappPhoneId}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${cfg.whatsappToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const j = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, detail: j.messages?.[0]?.id || j.error?.message || JSON.stringify(j).slice(0, 200) };
}

function whatsappText(lead) {
  const f = lead.fields || {};
  const label = FORM_LABELS[lead.form_type] || lead.form_type;
  const lines = [
    `🔔 ${label} — ${lead.reference}`,
    `Nom : ${lead.name}`,
    lead.company ? `Entreprise : ${lead.company}` : null,
    `Email : ${lead.email}`,
    lead.phone ? `Tél/WhatsApp : ${lead.phone}` : null,
    f.size ? `Taille : ${f.size}` : null,
    lead.need ? `Message : ${String(lead.need).slice(0, 400)}` : null,
    `Page : ${lead.page_url || '—'}`,
    `Date : ${new Date(lead.created_at || Date.now()).toISOString()}`,
  ].filter(Boolean);
  return lines.join('\n');
}

async function record(leadId, channel, result) {
  try {
    await insertAttempt({
      lead_id: leadId, channel, provider: channel.startsWith('email') ? 'resend' : 'meta_whatsapp',
      status: result.ok ? 'sent' : result.skipped ? 'skipped' : 'failed',
      detail: String(result.detail || '').slice(0, 500), http_status: result.status || null,
    });
  } catch (e) { console.error('[notify] journalisation tentative échouée', e); }
  return result;
}

// Résultat global : { email_admin, email_ack, whatsapp_admin } ∈ sent|failed|skipped
export async function dispatchNotifications(lead) {
  const out = {};
  const label = FORM_LABELS[lead.form_type] || 'Nouvelle demande';
  const recipients = cfg.emailToByForm[lead.form_type] || cfg.emailTo;

  // 1. E-mail admin
  if (!emailConfigured()) {
    out.email_admin = await record(lead.id, 'email_admin', { ok: false, skipped: true, detail: 'RESEND_API_KEY non configurée' });
  } else {
    const subject = `[${label}] ${lead.name} — ${lead.company} (${lead.reference})`;
    const res = await sendEmail({ to: recipients, subject, html: emailHtml(lead, `${label} — ${lead.reference}`) })
      .catch(e => ({ ok: false, status: 0, detail: String(e.message || e) }));
    out.email_admin = await record(lead.id, 'email_admin', res);
  }

  // 2. Accusé de réception au visiteur
  if (!cfg.ackEnabled || !emailConfigured() || !lead.email) {
    out.email_ack = await record(lead.id, 'email_ack', { ok: false, skipped: true, detail: 'accusé désactivé ou email visiteur absent' });
  } else {
    const res = await sendEmail({
      to: [lead.email],
      subject: `Nous avons bien reçu votre demande — ${lead.reference}`,
      html: emailHtml(lead, 'Votre demande a bien été reçue'),
      replyTo: cfg.emailFrom.replace(/^.*<|>.*$/g, '') || undefined,
    }).catch(e => ({ ok: false, status: 0, detail: String(e.message || e) }));
    out.email_ack = await record(lead.id, 'email_ack', res);
  }

  // 3. WhatsApp admin (API officielle — nécessite configuration Meta)
  if (!whatsappConfigured()) {
    out.whatsapp_admin = await record(lead.id, 'whatsapp_admin', { ok: false, skipped: true, detail: 'WhatsApp non configuré' });
  } else {
    const res = await sendWhatsApp(whatsappText(lead), lead)
      .catch(e => ({ ok: false, status: 0, detail: String(e.message || e) }));
    out.whatsapp_admin = await record(lead.id, 'whatsapp_admin', res);
  }

  // Statuts agrégés sur la demande
  const st = r => (r.ok ? 'sent' : r.skipped ? 'skipped' : 'failed');
  const emailParts = [st(out.email_admin), st(out.email_ack)];
  const emailAgg = emailParts.includes('failed') ? 'failed' : emailParts.includes('sent') ? 'sent' : 'skipped';
  return { results: out, statuses: {
    email_status: emailAgg,
    whatsapp_status: st(out.whatsapp_admin),
    ack_status: st(out.email_ack),
  } };
}

// Renvoi manuel / cron d'une notification précise.
export async function resendChannel(lead, channel) {
  const label = FORM_LABELS[lead.form_type] || 'Demande';
  const recipients = cfg.emailToByForm[lead.form_type] || cfg.emailTo;
  let res;
  try {
    if (channel === 'email_admin' && emailConfigured()) {
      res = await sendEmail({ to: recipients, subject: `[Relance] [${label}] ${lead.name} — ${lead.company} (${lead.reference})`, html: emailHtml(lead, `${label} — ${lead.reference}`) });
    } else if (channel === 'email_ack' && cfg.ackEnabled && emailConfigured() && lead.email) {
      res = await sendEmail({ to: [lead.email], subject: `Nous avons bien reçu votre demande — ${lead.reference}`, html: emailHtml(lead, 'Votre demande a bien été reçue') });
    } else if (channel === 'whatsapp_admin' && whatsappConfigured()) {
      res = await sendWhatsApp(whatsappText(lead), lead);
    } else {
      res = { ok: false, skipped: true, detail: 'Canal non configuré' };
    }
  } catch (e) {
    res = { ok: false, status: 0, detail: String(e?.message || e) };
  }
  return record(lead.id, channel, res);
}

/* Relance automatique au prospect : e-mail de suivi localisé, envoyé par le
   cron /api/cron/followup ~24 h après la demande. Journalisé sous le canal
   'followup_email' dans notification_attempts. */
const FOLLOWUP_COPY = {
  fr: {
    subject: 'Votre demande DoumaFlow est toujours d\u2019actualit\u00e9 ?',
    title: 'Un petit rappel de notre part',
    body: 'Bonjour {name},<br><br>Vous nous aviez contact\u00e9s au sujet de <b>DoumaFlow ERP</b> (r\u00e9f. {ref}). Pour ne rien rater, voici deux fa\u00e7ons de nous rejoindre :',
    ctaDemo: 'Voir une d\u00e9monstration',
    ctaWa: 'Discuter sur WhatsApp',
    ps: 'Cr\u00e9ez votre espace gratuit en 2 minutes, sans carte bancaire \u2014 ou r\u00e9pondez simplement \u00e0 cet e-mail.',
  },
  en: {
    subject: 'Is your DoumaFlow request still on your mind?',
    title: 'A quick follow-up',
    body: 'Hello {name},<br><br>You reached out about <b>DoumaFlow ERP</b> (ref. {ref}). Here are two ways to get started:',
    ctaDemo: 'See a demo',
    ctaWa: 'Chat on WhatsApp',
    ps: 'Create your free workspace in 2 minutes — no card required — or simply reply to this email.',
  },
  ar: {
    subject: 'هل ما زال طلبكم بشأن دومافلو قائماً؟',
    title: 'تذكير سريع',
    body: 'مرحباً {name}،<br><br>تواصلتم معنا بخصوص <b>دومافلو ERP</b> (مرجع {ref}). إليكم طريقتين للبدء:',
    ctaDemo: 'شاهد عرضاً توضيحياً',
    ctaWa: 'تحدث عبر واتساب',
    ps: 'أنشئ مساحة عملك المجانية في دقيقتين دون بطاقة بنكية — أو ردوا على هذا البريد مباشرة.',
  },
  zh: {
    subject: '您的 DoumaFlow 咨询仍在进行中',
    title: '温馨提醒',
    body: '您好 {name}，<br><br>您之前咨询了 <b>DoumaFlow ERP</b>（编号 {ref}）。以下两种方式助您快速开始：',
    ctaDemo: '观看演示',
    ctaWa: 'WhatsApp 咨询',
    ps: '2 分钟内创建免费工作区——无需银行卡——或直接回复此邮件。',
  },
};

export async function sendFollowupEmail(lead) {
  const copy = FOLLOWUP_COPY[lead.locale] || FOLLOWUP_COPY.fr;
  if (!emailConfigured() || !lead?.email) {
    return record(lead?.id || '', 'followup_email', { ok: false, skipped: true, detail: 'email non configuré ou absent' });
  }
  const name = esc(lead.name || '');
  const ref = esc(lead.reference || '');
  const waText = encodeURIComponent(`Bonjour, je relance ma demande ${lead.reference || ''} — ${lead.name || ''}`);
  const waUrl = `https://wa.me/22383424547?text=${waText}`;
  const signupUrl = 'https://doumaflow-app.vercel.app/?mode=signup';
  const siteUrl = 'https://doumaflow.vercel.app/';
  const fill = s => s.replace('{name}', name).replace('{ref}', ref);
  const html = `<!doctype html><html><body style="margin:0;background:#f4f6f5;font-family:Arial,Helvetica,sans-serif">
  <div style="max-width:600px;margin:24px auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e2e8e4">
    <div style="background:#10322b;color:#fff;padding:20px 28px"><h1 style="margin:0;font-size:18px">${esc(copy.title)}</h1></div>
    <div style="padding:24px 28px;font-size:14px;line-height:1.6;color:#222">${fill(copy.body)}</div>
    <div style="padding:0 28px 24px;display:flex;gap:12px;flex-wrap:wrap">
      <a href="${signupUrl}" style="background:#f2b134;color:#1d1600;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:700;font-size:14px">${esc(copy.ctaDemo)}</a>
      <a href="${waUrl}" style="background:#0b7659;color:#fff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:700;font-size:14px">${esc(copy.ctaWa)}</a>
    </div>
    <div style="padding:0 28px 24px;color:#888;font-size:12px">${esc(copy.ps)}<br><br>— L'équipe DoumaFlow · <a href="${siteUrl}" style="color:#0b7659">doumaflow.vercel.app</a> · ${ref}</div>
  </div></body></html>`;
  const res = await sendEmail({ to: [lead.email], subject: `${copy.subject} — ${lead.reference || ''}`, html })
    .catch(e => ({ ok: false, status: 0, detail: String(e?.message || e) }));
  return record(lead.id, 'followup_email', res);
}
