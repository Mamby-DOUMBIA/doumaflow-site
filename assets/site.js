/* ===== Configuration du site ===== */
const SITE = {
  appUrl: 'https://pme-financial-mgr.vercel.app',
  signupUrl: 'https://pme-financial-mgr.vercel.app/?mode=signup',
  waNumber: '22383424547',   // +223 83 42 45 47 — active WhatsApp et l'envoi du formulaire
  email: 'globaldouma@gmail.com'
};

/* Messages du formulaire par langue (window.SITE_LANG défini dans chaque page) */
const M = {
  fr: {
    waHi: 'Bonjour DoumaFlow ERP, je souhaite une démonstration.',
    invalid: 'Merci de renseigner votre nom, votre entreprise et un email valide.',
    waSent: 'Votre message est prêt : confirmez l’envoi dans WhatsApp.',
    mailSent: 'Votre messagerie s’ouvre avec la demande pré-remplie.',
    sent: 'Demande envoyée ✓',
    formTitle: 'Demande de démonstration DoumaFlow ERP',
    mailSubject: 'Demande de démo DoumaFlow ERP — '
  },
  en: {
    waHi: 'Hello DoumaFlow ERP, I would like a demo.',
    invalid: 'Please fill in your name, company and a valid email.',
    waSent: 'Your message is ready: confirm sending in WhatsApp.',
    mailSent: 'Your email app opens with the pre-filled request.',
    sent: 'Request sent ✓',
    formTitle: 'DoumaFlow ERP demo request',
    mailSubject: 'DoumaFlow ERP demo request — '
  },
  bm: {
    waHi: 'DoumaFlow ERP sɔgɔma, n b\u0027a f\u00e8 ka demo ye.',
    invalid: 'I ni c\u0027a jate ye, ka i datug\u00f3 siwariy\u00e0 la email valid ye.',
    waSent: 'I ny\u00f3g\u00f3 maji b\u00e9 \u00e9: WhatsApp kan na confirm k\u00e9.',
    mailSent: 'I email so y\u00f3ra ka i c\u00e0far\u00f3 \u00e9ma min be dyama.',
    sent: 'F\u00e8 min\u00f3 ny\u00f3g\u00f3 \u2713',
    formTitle: 'DoumaFlow ERP demo f\u00e8',
    mailSubject: 'DoumaFlow ERP demo f\u00e8 — '
  },
  zh: {
    waHi: "您好 DoumaFlow ERP，我想预约产品演示。",
    invalid: "请填写您的姓名、公司名称和有效的电子邮箱。",
    waSent: "您的留言已准备好：请在 WhatsApp 中确认发送。",
    mailSent: "您的邮件客户端将打开并预填好请求内容。",
    sent: "请求已发送 ✓",
    formTitle: "DoumaFlow ERP 产品演示申请",
    mailSubject: "DoumaFlow ERP 演示申请 — "
  },
  ar: {
    waHi: 'مرحباً DoumaFlow ERP، أود طلب عرض توضيحي.',
    invalid: 'يرجى إدخال الاسم والمؤسسة وبريد إلكتروني صالح.',
    waSent: 'رسالتكم جاهزة: أكّدوا الإرسال في WhatsApp.',
    mailSent: 'يفتح تطبيق البريد مع الطلب معبأً مسبقاً.',
    sent: 'تم إرسال الطلب ✓',
    formTitle: 'طلب عرض توضيحي DoumaFlow ERP',
    mailSubject: 'طلب عرض توضيحي DoumaFlow ERP — '
  }
};
const T = M[window.SITE_LANG] || M.fr;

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

/* Formulaire de démo */
const f = document.getElementById('f'), s = document.getElementById('s'), fbtn = document.getElementById('fbtn');
if (f) f.addEventListener('submit', ev => {
  ev.preventDefault();
  if (f.site.value) return; // honeypot
  const data = new FormData(f);
  if (!data.get('name') || !data.get('company') || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.get('email') || '')) {
    s.textContent = T.invalid;
    s.style.color = '#b0563f';
    return;
  }
  const body = T.formTitle + '\n\n'
    + [...data.entries()].filter(([k]) => k !== 'site' && k !== '_lang').map(([k, v]) => k + ' : ' + v).join('\n');
  const track = () => { if (window.plausible) plausible('demo_envoi'); };
  if (SITE.waNumber) {
    track();
    window.open('https://wa.me/' + SITE.waNumber + '?text=' + encodeURIComponent(body), '_blank');
    s.textContent = T.waSent;
  } else {
    track();
    window.location.href = 'mailto:' + SITE.email
      + '?subject=' + encodeURIComponent(T.mailSubject + data.get('company'))
      + '&body=' + encodeURIComponent(body);
    s.textContent = T.mailSent;
  }
  s.style.color = 'var(--ok)';
  fbtn.textContent = T.sent;
});

/* Événements analytics (Plausible, si présent) */
document.querySelectorAll('[data-ev]').forEach(a =>
  a.addEventListener('click', () => window.plausible && plausible(a.dataset.ev)));

/* Année dynamique */
const y = document.getElementById('y');
if (y) y.textContent = new Date().getFullYear();
