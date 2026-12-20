/* ===== Configuration du site ===== */
// Langue déduite de <html lang="…"> — aucune donnée inline (CSP stricte).
const SITE_LANG = ({ 'zh-cn': 'zh', 'zh': 'zh', 'bm': 'bm', 'ar': 'ar', 'en': 'en' })[
  (document.documentElement.lang || 'fr').toLowerCase()
] || 'fr';
const SITE = {
  appUrl: 'https://doumaflow-app.vercel.app',
  signupUrl: 'https://doumaflow-app.vercel.app/?mode=signup',
  waNumber: '22383424547',   // +223 83 42 45 47 — WhatsApp flottant + liens contextuels
  whatsapp: {
    enabled: true,                 // false → aucun élément WhatsApp n'est affiché
    position: 'bottom-right'       // 'bottom-right' | 'bottom-left'
  },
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
/* ===== Intégration WhatsApp (liens officiels wa.me, aucun script tiers) ===== */
const WA_NUM = (SITE.waNumber || '').replace(/\D/g, '');
const WA_ON = !!WA_NUM && SITE.whatsapp.enabled !== false && /^[0-9]{8,15}$/.test(WA_NUM);

/* Textes du dispositif WhatsApp par langue */
const WA_I18N = {
  fr: {
    fab: 'Contactez-nous sur WhatsApp',
    panelTitle: 'DoumaFlow ERP',
    avail: 'Lun–Ven, 8h–18h (GMT)',
    greeting: 'Bonjour !',
    help: 'Comment pouvons-nous vous aider aujourd’hui ?',
    close: 'Fermer',
    note: 'Vous serez redirigé vers WhatsApp : vous pourrez relire et envoyer votre message vous-même.',
    pageLabel: 'Page',
    ctxFallback: 'votre solution',
    formCta: 'Continuer sur WhatsApp',
    fName: 'Nom', fCompany: 'Entreprise', fSize: 'Taille', fNeed: 'Besoin',
    formTpl: 'Bonjour, je souhaite une démonstration de DoumaFlow ERP.\n\n{fName} : {name}\n{fCompany} : {company}\n{fSize} : {size}\n{fNeed} : {need}\n\n{pageLabel} : {page}',
    labels: {
      general: 'Informations générales',
      product: 'Présentation du produit',
      pricing: 'Tarifs et abonnements',
      demo: 'Demander une démonstration',
      quote: 'Demander un devis',
      partnership: 'Partenariat',
      support: 'Assistance technique',
      other: 'Autre demande'
    },
    msgs: {
      general: 'Bonjour DoumaFlow ERP, je souhaite obtenir des informations sur vos services.',
      product: 'Bonjour DoumaFlow ERP, je souhaite en savoir plus sur {ctx}.',
      pricing: 'Bonjour DoumaFlow ERP, je souhaite connaître vos offres, forfaits et tarifs.',
      demo: 'Bonjour DoumaFlow ERP, je souhaite bénéficier d’une démonstration de votre solution.',
      quote: 'Bonjour DoumaFlow ERP, je souhaite obtenir un devis concernant vos services.',
      partnership: 'Bonjour DoumaFlow ERP, je souhaite discuter d’un partenariat avec vous.',
      support: 'Bonjour DoumaFlow ERP, j’ai besoin d’assistance concernant votre solution.',
      other: 'Bonjour DoumaFlow ERP, j’ai une demande à vous soumettre.'
    }
  },
  en: {
    fab: 'Chat with us on WhatsApp',
    panelTitle: 'DoumaFlow ERP',
    avail: 'Mon–Fri, 8am–6pm (GMT)',
    greeting: 'Hello!',
    help: 'How can we help you today?',
    close: 'Close',
    note: 'You will be redirected to WhatsApp: you can review and send the message yourself.',
    pageLabel: 'Page',
    ctxFallback: 'your solution',
    formCta: 'Continue on WhatsApp',
    fName: 'Name', fCompany: 'Company', fSize: 'Size', fNeed: 'Needs',
    formTpl: 'Hello, I would like a DoumaFlow ERP demo.\n\n{fName}: {name}\n{fCompany}: {company}\n{fSize}: {size}\n{fNeed}: {need}\n\n{pageLabel}: {page}',
    labels: {
      general: 'General information',
      product: 'Product overview',
      pricing: 'Pricing & subscriptions',
      demo: 'Request a demo',
      quote: 'Request a quote',
      partnership: 'Partnership',
      support: 'Technical support',
      other: 'Other request'
    },
    msgs: {
      general: 'Hello DoumaFlow ERP, I would like information about your services.',
      product: 'Hello DoumaFlow ERP, I would like to know more about {ctx}.',
      pricing: 'Hello DoumaFlow ERP, I would like to know your offers, plans and pricing.',
      demo: 'Hello DoumaFlow ERP, I would like a demo of your solution.',
      quote: 'Hello DoumaFlow ERP, I would like a quote for your services.',
      partnership: 'Hello DoumaFlow ERP, I would like to discuss a partnership with you.',
      support: 'Hello DoumaFlow ERP, I need assistance with your solution.',
      other: 'Hello DoumaFlow ERP, I have a request for you.'
    }
  },
  bm: {
    fab: 'I n à WhatsApp kè',
    panelTitle: 'DoumaFlow ERP',
    avail: 'Aray–Jem, 8h–18h (GMT)',
    greeting: 'I ni cname !',
    help: 'I be bɛn i ka fɛ?',
    close: 'Kàn',
    note: 'I bé ka na WhatsApp la: i béa ka i ka i fɔgó i ka i fɔ i ka i nyógó.',
    pageLabel: 'Page',
    ctxFallback: 'solution-w ye',
    formCta: 'WhatsApp la kɔ',
    fName: 'I turé', fCompany: 'Kènè', fSize: 'Size', fNeed: 'Besoins',
    formTpl: 'DoumaFlow ERP demo bɛɛ.\n\n{fName} : {name}\n{fCompany} : {company}\n{fSize} : {size}\n{fNeed} : {need}\n\n{pageLabel} : {page}',
    labels: {
      general: 'Informations generals',
      product: 'Produit kan mín be yen',
      pricing: 'Tarifs ani abonnements',
      demo: 'Demo ka bèginé',
      quote: 'Devis ka bèginé',
      partnership: 'Partenariat',
      support: 'Assistance technique',
      other: 'Bɛɛ min bɛ'
    },
    msgs: {
      general: 'DoumaFlow ERP nà, n bɛ informations bɛɛ services-w ye.',
      product: 'DoumaFlow ERP nà, n bɛ {ctx} la kɔfɛ.',
      pricing: 'DoumaFlow ERP nà, n bɛ offres, forfaits ani tarifs kɔfɛ.',
      demo: 'DoumaFlow ERP nà, n bɛ solution-w demo ka bèginé.',
      quote: 'DoumaFlow ERP nà, n bɛ devis bɛɛ services-w ye.',
      partnership: 'DoumaFlow ERP nà, n bɛ partenariat dɔw ka fɛ.',
      support: 'DoumaFlow ERP nà, n bɛ assistance bɛɛ solution-w ye.',
      other: 'DoumaFlow ERP nà, n bɛ fɛ min kɔ.'
    }
  },
  zh: {
    fab: '通过 WhatsApp 联系我们',
    panelTitle: 'DoumaFlow ERP',
    avail: '周一至周五，8:00–18:00（GMT）',
    greeting: '您好！',
    help: '今天我们能为您做什么？',
    close: '关闭',
    note: '您将跳转到 WhatsApp：可以在发送前检查并修改消息。',
    pageLabel: '页面',
    ctxFallback: '贵产品',
    formCta: '通过 WhatsApp 继续',
    fName: '姓名', fCompany: '公司', fSize: '规模', fNeed: '需求',
    formTpl: '您好，我想预约 DoumaFlow ERP 的演示。\n\n{fName}：{name}\n{fCompany}：{company}\n{fSize}：{size}\n{fNeed}：{need}\n\n{pageLabel}：{page}',
    labels: {
      general: '一般咨询',
      product: '产品介绍',
      pricing: '价格与订阅',
      demo: '预约演示',
      quote: '索取报价',
      partnership: '合作伙伴',
      support: '技术支持',
      other: '其他需求'
    },
    msgs: {
      general: '您好 DoumaFlow ERP，我想了解贵公司的服务。',
      product: '您好 DoumaFlow ERP，我想进一步了解{ctx}。',
      pricing: '您好 DoumaFlow ERP，我想了解贵公司的方案、套餐和价格。',
      demo: '您好 DoumaFlow ERP，我想预约贵产品的演示。',
      quote: '您好 DoumaFlow ERP，我想就贵公司的服务索取报价。',
      partnership: '您好 DoumaFlow ERP，我想探讨与贵公司的合作。',
      support: '您好 DoumaFlow ERP，我需要贵产品的技术支持。',
      other: '您好 DoumaFlow ERP，我有一个请求想提交。'
    }
  },
  ar: {
    fab: 'تواصلوا معنا عبر WhatsApp',
    panelTitle: 'DoumaFlow ERP',
    avail: 'الاثنين–الجمعة، 8:00–18:00 (GMT)',
    greeting: 'مرحباً!',
    help: 'كيف يمكننا مساعدتكم اليوم؟',
    close: 'إغلاق',
    note: 'سيتم توجيهكم إلى WhatsApp: يمكنكم مراجعة رسالتكم وإرسالها بأنفسكم.',
    pageLabel: 'الصفحة',
    ctxFallback: 'حلكم',
    formCta: 'المتابعة عبر WhatsApp',
    fName: 'الاسم', fCompany: 'المؤسسة', fSize: 'الحجم', fNeed: 'الاحتياجات',
    formTpl: 'مرحباً، أود طلب عرض توضيحي لـ DoumaFlow ERP.\n\n{fName}: {name}\n{fCompany}: {company}\n{fSize}: {size}\n{fNeed}: {need}\n\n{pageLabel}: {page}',
    labels: {
      general: 'معلومات عامة',
      product: 'عرض المنتج',
      pricing: 'الأسعار والاشتراكات',
      demo: 'طلب عرض توضيحي',
      quote: 'طلب عرض سعر',
      partnership: 'شراكة',
      support: 'دعم فني',
      other: 'طلب آخر'
    },
    msgs: {
      general: 'مرحباً DoumaFlow ERP، أود الحصول على معلومات حول خدماتكم.',
      product: 'مرحباً DoumaFlow ERP، أود معرفة المزيد عن {ctx}.',
      pricing: 'مرحباً DoumaFlow ERP، أود معرفة عروضكم وباقاتكم وأسعاركم.',
      demo: 'مرحباً DoumaFlow ERP، أود الاستفادة من عرض توضيحي لحلكم.',
      quote: 'مرحباً DoumaFlow ERP، أود الحصول على عرض سعر لخدماتكم.',
      partnership: 'مرحباً DoumaFlow ERP، أود مناقشة شراكة معكم.',
      support: 'مرحباً DoumaFlow ERP، أحتاج إلى مساعدة بخصوص حلكم.',
      other: 'مرحباً DoumaFlow ERP، لديّ طلب أود تقديمه.'
    }
  }
};
const W = WA_I18N[SITE_LANG] || WA_I18N.fr;

function waUrl(text) {
  return 'https://wa.me/' + WA_NUM + '?text=' + encodeURIComponent(text);
}

/* Construit le message prérempli : motif + contexte éventuel + page d'origine. */
function waMessage(motif, ctx) {
  const tpl = (W.msgs && W.msgs[motif]) || W.msgs.general;
  let msg = tpl;
  if (ctx) {
    msg = tpl.indexOf('{ctx}') > -1 ? tpl.replace('{ctx}', ctx) : tpl + '\n' + ctx;
  } else if (tpl.indexOf('{ctx}') > -1) {
    msg = tpl.replace('{ctx}', W.ctxFallback || W.labels.general);
  }
  return msg + '\n\n' + W.pageLabel + ' : ' + location.href;
}

const T = Object.assign({}, M[SITE_LANG] || M.fr, { wa: W });

/* WhatsApp : bouton flottant + panneau de contact + liens contextuels.
   Tous les liens sont des wa.me officiels : WhatsApp gère l'ouverture de
   l'app ou de WhatsApp Web, et l'utilisateur vérifie/envoye lui-même. */
if (WA_ON) {
  const tel = document.getElementById('c-tel');
  if (tel) tel.textContent = '+' + WA_NUM.replace(/(\d{3})(\d{2})(\d{2})(\d{2})(\d{2})/, '$1 $2 $3 $4 $5');

  /* Liens contextuels : <a data-wa="demo" data-wa-ctx="…"> */
  document.querySelectorAll('[data-wa]').forEach(a => {
    a.href = waUrl(waMessage(a.dataset.wa, a.dataset.waCtx || ''));
    a.target = '_blank';
    a.rel = 'noopener';
  });

  /* « Continuer sur WhatsApp » depuis le formulaire (champs non sensibles,
     limités ; le formulaire lui-même continue d'envoyer vers /api/leads). */
  const waf = document.getElementById('wa-form');
  const frm = document.getElementById('f');
  if (waf && frm) {
    const upd = () => {
      const g = n => { const el = frm.elements[n]; return el ? String(el.value || '').trim() : ''; };
      waf.href = waUrl(W.formTpl
        .replace('{fName}', W.fName).replace('{fCompany}', W.fCompany)
        .replace('{fSize}', W.fSize).replace('{fNeed}', W.fNeed)
        .replace('{name}', g('name')).replace('{company}', g('company'))
        .replace('{size}', g('size')).replace('{need}', g('need').slice(0, 300))
        .replace('{pageLabel}', W.pageLabel).replace('{page}', location.href));
    };
    frm.addEventListener('input', upd);
    upd();
    waf.textContent = W.formCta;
  }

  /* Bouton flottant + panneau de contact */
  const fab = document.getElementById('wa');
  if (fab) {
    fab.type = 'button';
    fab.hidden = false;
    fab.setAttribute('aria-label', W.fab);
    fab.dataset.tip = W.fab;
    if (SITE.whatsapp.position === 'bottom-left') fab.classList.add('left');

    const WA_DOT = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3C9.4 3 4 8.3 4 14.9c0 2.1.6 4.2 1.6 6L4 29l8.3-1.6c1.8.9 3.8 1.5 5.7 1.5 6.6 0 12-5.3 12-11.9S22.6 3 16 3zm0 21.8c-1.7 0-3.4-.5-4.9-1.3l-.4-.2-4.9 1 1-4.7-.3-.4c-1-1.6-1.4-3.4-1.4-5.3 0-5.3 4.4-9.7 9.9-9.7s9.9 4.4 9.9 9.7-4.3 9.7-9.9 9.7zm5.5-7c-.3-.1-1.7-.8-2-1-.3-.1-.5-.1-.7.1l-.9 1.1c-.2.2-.3.2-.6.1-1.6-.8-2.7-1.4-3.7-3.1-.3-.5.3-.4.8-1.5.1-.2 0-.3 0-.5l-.9-2.2c-.2-.5-.5-.4-.7-.4h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3.2 4.9 4.5.7.3 1.2.5 1.6.6.7.2 1.3.2 1.8.1.6-.1 1.7-.7 2-1.4.2-.7.2-1.2.2-1.4-.1-.2-.3-.2-.6-.3z"/></svg>';

    const panel = document.createElement('div');
    panel.className = 'wa-panel' + (SITE.whatsapp.position === 'bottom-left' ? ' left' : '');
    panel.id = 'waPanel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', W.panelTitle);
    panel.hidden = true;

    const head = document.createElement('div');
    head.className = 'wa-panel-head';
    head.innerHTML =
      '<span class="wa-avatar" aria-hidden="true">DF</span>' +
      '<span class="wa-id"><b></b><span class="wa-avail"><i aria-hidden="true"></i></span></span>' +
      '<button type="button" class="wa-x" aria-label="' + W.close + '">×</button>';
    head.querySelector('.wa-id b').textContent = W.panelTitle;
    head.querySelector('.wa-avail').appendChild(document.createTextNode(W.avail));
    const x = head.querySelector('.wa-x');

    const body = document.createElement('div');
    body.className = 'wa-panel-body';
    const hi = document.createElement('p');
    hi.className = 'wa-hi';
    hi.textContent = W.greeting;
    const sub = document.createElement('p');
    sub.className = 'wa-sub';
    sub.textContent = W.help;
    body.append(hi, sub);

    const list = document.createElement('div');
    list.className = 'wa-motifs';
    Object.keys(W.labels).forEach(k => {
      const a = document.createElement('a');
      a.className = 'wa-motif';
      a.href = waUrl(waMessage(k));
      a.target = '_blank';
      a.rel = 'noopener';
      a.innerHTML = WA_DOT;
      a.appendChild(document.createTextNode(' ' + W.labels[k]));
      a.addEventListener('click', () => setOpen(false));
      list.appendChild(a);
    });
    body.appendChild(list);

    const note = document.createElement('p');
    note.className = 'wa-note';
    note.textContent = W.note;

    panel.append(head, body, note);
    fab.insertAdjacentElement('beforebegin', panel);

    let open = false;
    function setOpen(v) {
      open = v;
      panel.hidden = !v;
      fab.setAttribute('aria-expanded', String(v));
      fab.classList.toggle('on', v);
      if (v) {
        const first = panel.querySelector('.wa-motif');
        if (first) first.focus({ preventScroll: true });
      } else {
        fab.focus({ preventScroll: true });
      }
    }
    fab.addEventListener('click', () => setOpen(!open));
    x.addEventListener('click', () => setOpen(false));
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && open) setOpen(false);
    });
    document.addEventListener('click', e => {
      if (open && !panel.contains(e.target) && e.target !== fab && !fab.contains(e.target)) setOpen(false);
    });
  }
} else {
  const fab = document.getElementById('wa');
  if (fab) fab.hidden = true;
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
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('on')) {
      nav.classList.remove('on');
      mbtn.setAttribute('aria-expanded', 'false');
      mbtn.focus();
    }
  });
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

/* ===== UI : thème, modale « créer mon entreprise », pages légales ===== */
const UI_I18N = {
  fr: {
    toDark: 'Passer en mode sombre', toLight: 'Passer en mode clair',
    smTitle: 'Créez votre espace DoumaFlow ERP',
    smText: 'Gratuit pour démarrer, sans carte bancaire. Configurez votre entreprise et commencez à gérer en quelques minutes.',
    smCta: 'Commencer gratuitement', smLogin: 'Vous avez déjà un compte ?', login: 'Se connecter', close: 'Fermer'
  },
  en: {
    toDark: 'Switch to dark mode', toLight: 'Switch to light mode',
    smTitle: 'Create your DoumaFlow ERP workspace',
    smText: 'Free to start, no credit card required. Set up your business and start managing in minutes.',
    smCta: 'Start for free', smLogin: 'Already have an account?', login: 'Sign in', close: 'Close'
  },
  bm: {
    toDark: 'Mode sombre la', toLight: 'Mode clair la',
    smTitle: 'DoumaFlow ERP espace-w da',
    smText: 'Baara kelen na baara kelen, carte bancaire té. Kènè-w da ani bàara ka dón ka dòn.',
    smCta: 'Ka bàara fó baara kelen na', smLogin: 'Konti béɛ bɛ?', login: 'Ka mar', close: 'Kàn'
  },
  zh: {
    toDark: '切换到深色模式', toLight: '切换到浅色模式',
    smTitle: '创建您的 DoumaFlow ERP 工作区',
    smText: '免费开始，无需信用卡。配置您的企业，几分钟内即可开始管理。',
    smCta: '免费开始', smLogin: '已有账户？', login: '登录', close: '关闭'
  },
  ar: {
    toDark: 'التبديل إلى الوضع الداكن', toLight: 'التبديل إلى الوضع الفاتح',
    smTitle: 'أنشئ مساحة DoumaFlow ERP الخاصة بك',
    smText: 'ابدأ مجاناً دون بطاقة بنكية. هيئ مؤسستك وابدأ الإدارة في دقائق.',
    smCta: 'ابدأ مجاناً', smLogin: 'لديك حساب بالفعل؟', login: 'تسجيل الدخول', close: 'إغلاق'
  }
};
const U = UI_I18N[SITE_LANG] || UI_I18N.fr;

/* Bascule clair/sombre : data-theme (posé par theme-init.js) + persistance. */
const themeBtn = document.getElementById('theme');
function applyTheme(t) {
  document.documentElement.setAttribute('data-theme', t);
  try { localStorage.setItem('df-theme', t); } catch (e) {}
  if (themeBtn) themeBtn.setAttribute('aria-label', t === 'dark' ? U.toLight : U.toDark);
  const mc = document.querySelector('meta[name="theme-color"]');
  if (mc) mc.setAttribute('content', t === 'dark' ? '#0c1715' : '#10322b');
}
if (themeBtn) {
  applyTheme(document.documentElement.getAttribute('data-theme') || 'light');
  themeBtn.addEventListener('click', () =>
    applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'));
}

/* Modale « Créer mon entreprise » (CTA header → espace de travail). */
const ctaSignup = document.getElementById('cta-signup');
if (ctaSignup) {
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.id = 'signupModal';
  modal.hidden = true;
  modal.innerHTML =
    '<div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="sm-title">' +
    '<button type="button" class="modal-x" aria-label="' + U.close + '">×</button>' +
    '<h3 id="sm-title"></h3><p></p>' +
    '<a class="b" href="' + SITE.signupUrl + '"></a>' +
    '<p class="sm-login"></p></div>';
  modal.querySelector('#sm-title').textContent = U.smTitle;
  modal.querySelector('.modal-card > p').textContent = U.smText;
  const ctaA = modal.querySelector('.modal-card > .b');
  ctaA.textContent = U.smCta;
  const lp = modal.querySelector('.sm-login');
  lp.appendChild(document.createTextNode(U.smLogin + ' '));
  const la = document.createElement('a');
  la.href = SITE.appUrl;
  la.textContent = U.login;
  lp.appendChild(la);
  document.body.appendChild(modal);

  const openModal = () => {
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    modal.querySelector('.modal-x').focus();
  };
  const closeModal = () => {
    modal.hidden = true;
    document.body.style.overflow = '';
    ctaSignup.focus();
  };
  ctaSignup.addEventListener('click', openModal);
  modal.querySelector('.modal-x').addEventListener('click', closeModal);
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
  ctaA.addEventListener('click', () => window.plausible && plausible('signup_modal'));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !modal.hidden) closeModal();
  });
}

/* Pages légales : contenu masqué par défaut, affiché au clic sur les liens
   du pied de page (Mentions légales / Confidentialité / CGU). */
const legalSecs = [...document.querySelectorAll('section.legal')];
if (legalSecs.length) {
  legalSecs.forEach(sec => {
    sec.hidden = true;
    const x = document.createElement('button');
    x.type = 'button';
    x.className = 'legal-x';
    x.setAttribute('aria-label', U.close);
    x.textContent = '×';
    x.addEventListener('click', () => {
      legalSecs.forEach(s => { s.hidden = true; });
      const cols = document.querySelector('footer .cols');
      if (cols) cols.scrollIntoView();
    });
    const w = sec.querySelector('.w');
    if (w) w.appendChild(x);
  });
  const showLegal = id => {
    const sec = legalSecs.find(s => s.id === id);
    if (!sec) return;
    legalSecs.forEach(s => { s.hidden = (s !== sec); });
    sec.scrollIntoView();
    try { history.replaceState(null, '', '#' + id); } catch (e) {}
  };
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    const id = (a.getAttribute('href') || '').slice(1);
    if (legalSecs.some(s => s.id === id)) {
      a.addEventListener('click', e => { e.preventDefault(); showLegal(id); });
    }
  });
  const h = location.hash.slice(1);
  if (legalSecs.some(s => s.id === h)) showLegal(h);
}

/* Année dynamique */
const y = document.getElementById('y');
if (y) y.textContent = new Date().getFullYear();
