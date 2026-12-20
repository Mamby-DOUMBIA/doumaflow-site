/* ===== Configuration du site ===== */
// Langue déduite de <html lang="…"> — aucune donnée inline (CSP stricte).
const SITE_LANG = ({ 'zh-cn': 'zh', 'zh': 'zh', 'bm': 'bm', 'ar': 'ar', 'en': 'en' })[
  (document.documentElement.lang || 'fr').toLowerCase()
] || 'fr';
const SITE = {
  appUrl: 'https://doumaflow-app.vercel.app',
  signupUrl: 'https://doumaflow-app.vercel.app/?mode=signup',
  waNumber: '22383424547',   // +223 83 42 45 47 — WhatsApp flottant uniquement
  email: 'globaldouma@gmail.com',
  // Clé publique Cloudflare Turnstile (optionnel) : laisser vide pour désactiver.
  turnstileSiteKey: ''
};

/* Messages du formulaire par langue (window.SITE_LANG défini dans chaque page) */
const M = {
  fr: {
    waHi: 'Bonjour DoumaFlow ERP, je souhaite une démonstration.',
    invalid: 'Merci de renseigner votre nom, votre entreprise et un email valide.',
    sending: 'Envoi en cours…',
    sent: 'Demande envoyée ✓',
    sentRef: 'Demande envoyée ✓ Référence : ',
    error: 'L\u2019envoi a échoué. Vos informations sont conservées : réessayez ou contactez-nous par email.',
    formTitle: 'Demande de démonstration DoumaFlow ERP'
  },
  en: {
    waHi: 'Hello DoumaFlow ERP, I would like a demo.',
    invalid: 'Please fill in your name, company and a valid email.',
    sending: 'Sending…',
    sent: 'Request sent ✓',
    sentRef: 'Request sent ✓ Reference: ',
    error: 'Sending failed. Your details are kept: please try again or contact us by email.',
    formTitle: 'DoumaFlow ERP demo request'
  },
  bm: {
    waHi: 'DoumaFlow ERP sɔgɔma, n b\u0027a f\u00e8 ka demo ye.',
    invalid: 'I ni c\u0027a jate ye, ka i datug\u00f3 siwariy\u00e0 la email valid ye.',
    sending: 'B\u00e9ma t\u00f3 b\u00e9\u2026',
    sent: 'F\u00e8 min\u00f3 ny\u00f3g\u00f3 \u2713',
    sentRef: 'F\u00e8 min\u00f3 ny\u00f3g\u00f3 \u2713 N\u00f3g\u00f3ya: ',
    error: 'B\u00e9ma t\u00f3 b\u00e9. I b\u00e9 i b\u00e8 taa ra: k\u00f3 di baja kode, wa email ka t\u00f3.',
    formTitle: 'DoumaFlow ERP demo f\u00e8'
  },
  zh: {
    waHi: "您好 DoumaFlow ERP，我想预约产品演示。",
    invalid: "请填写您的姓名、公司名称和有效的电子邮箱。",
    sending: "正在发送…",
    sent: "请求已发送 ✓",
    sentRef: "请求已发送 ✓ 编号：",
    error: "发送失败。您的信息已保留：请重试或通过电子邮件联系我们。",
    formTitle: "DoumaFlow ERP 产品演示申请"
  },
  ar: {
    waHi: 'مرحباً DoumaFlow ERP، أود طلب عرض توضيحي.',
    invalid: 'يرجى إدخال الاسم والمؤسسة وبريد إلكتروني صالح.',
    sending: 'جارٍ الإرسال…',
    sent: 'تم إرسال الطلب ✓',
    sentRef: 'تم إرسال الطلب ✓ المرجع: ',
    error: 'فشل الإرسال. تم الاحتفاظ بمعلوماتك: أعد المحاولة أو راسلنا عبر البريد الإلكتروني.',
    formTitle: 'طلب عرض توضيحي DoumaFlow ERP'
  }
};
const T = M[SITE_LANG] || M.fr;

/* WhatsApp flottant */
if (SITE.waNumber) {
  const wa = document.getElementById('wa');
  wa.href = 'https://wa.me/' + SITE.waNumber + '?text=' + encodeURIComponent(T.waHi);
  wa.hidden = false;
  const tel = document.getElementById('c-tel');
  if (tel) tel.textContent = '+223 83 42 45 47';
}
const cm = document.getElementById('c-mail');
if (cm) cm.textContent = SITE.email;

/* Menu mobile */
const mbtn = document.getElementById('m'), nav = document.getElementById('nav');
if (mbtn && nav) {
  mbtn.addEventListener('click', () => {
    const open = nav.classList.toggle('on');
    mbtn.setAttribute('aria-expanded', open);
  });
  nav.addEventListener('click', e => { if (e.target.tagName === 'A') { nav.classList.remove('on'); mbtn.setAttribute('aria-expanded','false'); } });
}

/* Anti-spam optionnel : Cloudflare Turnstile (injecté uniquement si configuré) */
if (SITE.turnstileSiteKey) {
  const s = document.createElement('script');
  s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
  s.async = true; s.defer = true;
  document.head.appendChild(s);
}

/* Formulaire → POST /api/leads (enregistrement serveur + notifications réelles) */
const f = document.getElementById('f'), s = document.getElementById('s'), fbtn = document.getElementById('fbtn');
const FORM_TS = Date.now(); // heure de chargement de la page (anti-robot côté serveur)
if (f) f.addEventListener('submit', async ev => {
  ev.preventDefault();
  if (f.site.value) return; // honeypot
  const data = new FormData(f);
  const fields = {};
  for (const [k, v] of data.entries()) {
    if (!['site', '_lang', '_ts', 'cf-turnstile-response'].includes(k)) fields[k] = v;
  }
  if (!fields.name || !fields.company || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(fields.email || '')) {
    s.textContent = T.invalid;
    s.style.color = '#b0563f';
    return;
  }
  // Anti double-clic : bouton désactivé pendant l'envoi
  const label = fbtn.textContent;
  fbtn.disabled = true;
  fbtn.textContent = T.sending;
  s.textContent = ''; s.style.color = 'var(--ok)';
  try {
    const r = await fetch('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        form_type: 'demo_request',
        locale: SITE_LANG,
        fields,
        page_url: location.href,
        referrer: document.referrer || '',
        _ts: FORM_TS,
        honeypot: f.site.value || '',
        turnstile: document.querySelector('[name="cf-turnstile-response"]')?.value || '',
        user_agent: navigator.userAgent
      })
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.ok === false) throw new Error(j.error || 'HTTP ' + r.status);
    if (window.plausible) plausible('demo_envoi');
    s.textContent = j.reference ? T.sentRef + j.reference : T.sent;
    s.style.color = 'var(--ok)';
    fbtn.textContent = T.sent;
    f.reset();
    // Le bouton reste désactivé : la demande est déjà enregistrée.
  } catch (e) {
    s.textContent = T.error;
    s.style.color = '#b0563f';
    fbtn.disabled = false;
    fbtn.textContent = label;
  }
});

/* Widget Turnstile : inséré avant le bouton si une clé publique est configurée */
if (SITE.turnstileSiteKey && fbtn) {
  const holder = document.createElement('div');
  holder.className = 'cf-turnstile';
  holder.setAttribute('data-sitekey', SITE.turnstileSiteKey);
  fbtn.before(holder);
  // Le script api.js transforme automatiquement les divs .cf-turnstile au chargement.
}

/* Événements analytics (Plausible, si présent) */
document.querySelectorAll('[data-ev]').forEach(a =>
  a.addEventListener('click', () => window.plausible && plausible(a.dataset.ev)));

/* Année dynamique */
const y = document.getElementById('y');
if (y) y.textContent = new Date().getFullYear();
