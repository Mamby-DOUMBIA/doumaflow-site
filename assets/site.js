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

/* Analytics unifié : Plausible (si chargé) + Vercel Web Analytics.
   trackEvent est le point d'entrée unique pour les événements funnel. */
function trackEvent(name, props) {
  try { if (window.plausible) plausible(name, props ? { props } : undefined); } catch (e) {}
  try { if (window.va) va('event', { name }); } catch (e) {}
  try { if (window.umami) umami.track(name, props); } catch (e) {}
}

/* Thème clair/sombre : le choix explicite est conservé entre les visites. */
const THEME_KEY = 'doumaflow-theme';
const THEME_I18N = {
  fr: ['Activer le mode sombre', 'Activer le mode clair'],
  en: ['Switch to dark mode', 'Switch to light mode'],
  bm: ['Mode sombre la', 'Mode clair la'],
  zh: ['切换到深色模式', '切换到浅色模式'],
  ar: ['التبديل إلى الوضع الداكن', 'التبديل إلى الوضع الفاتح']
};
const themeToggle = document.getElementById('theme-toggle');
const themeRoot = document.documentElement;
const storedTheme = themeRoot.dataset.theme;
themeRoot.dataset.theme = storedTheme === 'dark' || storedTheme === 'light'
  ? storedTheme
  : (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

function updateThemeToggle() {
  const dark = themeRoot.dataset.theme === 'dark';
  const labels = THEME_I18N[SITE_LANG] || THEME_I18N.fr;
  themeToggle.setAttribute('aria-label', dark ? labels[1] : labels[0]);
  themeToggle.querySelector('.theme-icon-sun').hidden = dark;
  themeToggle.querySelector('.theme-icon-moon').hidden = !dark;
}

if (themeToggle) {
  updateThemeToggle();
  themeToggle.addEventListener('click', () => {
    themeRoot.dataset.theme = themeRoot.dataset.theme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem(THEME_KEY, themeRoot.dataset.theme);
    } catch (error) {
      console.warn('Impossible d’enregistrer la préférence de thème du navigateur.', error);
    }
    updateThemeToggle();
  });
}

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
}

/* Le CTA d'entreprise ouvre une modale avant le formulaire d'inscription. */
const createBusiness = document.querySelector('.create-business');
const signupDialog = document.getElementById('signup-dialog');
if (createBusiness && signupDialog instanceof HTMLDialogElement) {
  createBusiness.addEventListener('click', () => {
    nav?.classList.remove('on');
    mbtn?.setAttribute('aria-expanded', 'false');
    const go = signupDialog.querySelector('.signup-dialog-content > a.b');
    if (go) go.href = 'https://doumaflow-app.vercel.app/?mode=signup&wizard=workspace';
    signupDialog.showModal();
  });
  signupDialog.querySelector('.signup-dialog-close')?.addEventListener('click', () => signupDialog.close());
  signupDialog.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      e.preventDefault();
      signupDialog.close();
    }
  });
  signupDialog.addEventListener('click', e => {
    if (e.target === signupDialog) signupDialog.close();
  });
}

/* CTA d'un forfait payant : ouvre la modale « Créez votre espace » et
   propage le forfait choisi jusqu'au wizard de création (3 phases). */
document.querySelectorAll('a[data-plan-link]').forEach(a => {
  a.addEventListener('click', ev => {
    ev.preventDefault();
    if (!(signupDialog instanceof HTMLDialogElement)) return;
    const go = signupDialog.querySelector('.signup-dialog-content > a.b');
    if (go) go.href = 'https://doumaflow-app.vercel.app/?mode=signup&wizard=workspace&plan=' + encodeURIComponent(a.dataset.planLink || '');
    signupDialog.showModal();
    trackEvent('plan_dialog_' + (a.dataset.planLink || ''));
  });
});

/* Les textes légaux ne sont révélés qu'à la demande depuis le pied de page. */
const legalSections = [...document.querySelectorAll('section[data-legal-content]')];
const legalLinks = [...document.querySelectorAll('[data-legal-link]')];
function syncLegalSection() {
  const selectedId = location.hash.slice(1);
  legalSections.forEach(section => { section.hidden = section.id !== selectedId; });
  legalLinks.forEach(link => link.setAttribute('aria-expanded', String(link.hash === location.hash)));
}
legalLinks.forEach(link => {
  link.addEventListener('click', () => {
    legalSections.forEach(section => { section.hidden = section.id !== link.getAttribute('aria-controls'); });
    legalLinks.forEach(item => item.setAttribute('aria-expanded', String(item === link)));
  });
});
window.addEventListener('hashchange', syncLegalSection);
syncLegalSection();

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
    trackEvent('demo_envoi', { ref: j.reference || '' });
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

/* Événements analytics (Plausible + Vercel, si présents) */
document.querySelectorAll('[data-ev]').forEach(a =>
  a.addEventListener('click', () => trackEvent(a.dataset.ev)));

/* Prix et quotas dynamiques : /api/plans reflète subscription_plans (source
   unique). Le HTML statique reste le fallback si l'API est indisponible.
   Seuls les montants et valeurs numériques sont injectés — les libellés et
   features restent traduits dans chaque page. */
const MODULES_I18N = {
  fr: 'Voir les modules', en: 'View modules', bm: 'Modules lajɛ',
  zh: '查看模块', ar: 'عرض الوحدات',
};
const OPT_IN_I18N = {
  fr: 'option', en: 'optional', bm: 'option',
  zh: '可选', ar: 'اختياري',
};
const NUMBER_LOCALE = { fr: 'fr-FR', en: 'en-GB', bm: 'fr-FR', zh: 'zh-CN', ar: 'ar' };
const STORAGE_UNITS = {
  fr: ['Go', 'Mo'],
  en: ['GB', 'MB'],
  bm: ['Go', 'Mo'],
  zh: ['GB', 'MB'],
  ar: ['GB', 'MB']
};
(function hydratePlans() {
  const cards = document.querySelectorAll('article.plan[data-plan]');
  if (!cards.length) return;
  const fmtNum = n => new Intl.NumberFormat(NUMBER_LOCALE[SITE_LANG] || 'fr-FR').format(n);
  const fmtMb = mb => {
    if (mb == null) return null;
    const n = Number(mb);
    if (!Number.isFinite(n) || n <= 0) return null;
    const units = STORAGE_UNITS[SITE_LANG] || STORAGE_UNITS.fr;
    return n >= 1024 ? Math.round(n / 1024) + ' ' + units[0] : n + ' ' + units[1];
  };
  const LIMIT_GET = {
    users: l => l.max_users,
    warehouses: l => (l.max_warehouses > 0 ? l.max_warehouses : null),
    products: l => l.max_products,
    docs: l => l.max_documents_month,
    storage: l => fmtMb(l.max_storage_mb),
    dossiers: (l, m) => (m && m.dossier && m.dossier.included) ?? l.max_dossiers,
  };
  const LIMIT_FMT = {
    users: v => fmtNum(v), products: v => fmtNum(v), docs: v => fmtNum(v),
    dossiers: v => fmtNum(v),
  };
  fetch('/api/plans?lang=' + encodeURIComponent(SITE_LANG), { headers: { Accept: 'application/json' } })
    .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
    .then(j => {
      const byCode = {};
      (j.plans || []).forEach(p => { byCode[p.code] = p; });
      cards.forEach(card => {
        const p = byCode[card.dataset.plan];
        if (!p) return;
        const priceEl = card.querySelector('.price');
        if (priceEl && p.price_monthly_xof != null) {
          const small = priceEl.querySelector('small');
          priceEl.textContent = fmtNum(p.price_monthly_xof) + ' F ';
          if (small) priceEl.appendChild(small);
        }
        card.querySelectorAll('dd[data-lim]').forEach(dd => {
          const key = dd.dataset.lim;
          const raw = LIMIT_GET[key] ? LIMIT_GET[key](p.limits || {}, p.metered || {}) : undefined;
          if (raw == null) { dd.textContent = '–'; return; }
          dd.textContent = LIMIT_FMT[key] ? LIMIT_FMT[key](raw) : String(raw);
        });
        // « Voir les modules » : bouton sous le CTA + panneau listant les
        // modules réels du forfait. L'ouverture est synchronisée par rangée
        // de cartes (comportement façon madata.africa).
        if (Array.isArray(p.modules) && p.modules.length && !card.querySelector('.plan-modules-toggle')) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'plan-modules-toggle';
          btn.setAttribute('aria-expanded', 'false');
          btn.innerHTML = '<span>' + (MODULES_I18N[SITE_LANG] || MODULES_I18N.fr) +
            ' (' + p.module_count + ')</span>' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
          const panel = document.createElement('div');
          panel.className = 'plan-modules-panel';
          const ul = document.createElement('ul');
          ul.className = 'pm-list';
          p.modules.forEach(mod => {
            // mod = { code, label (traduit), icon (svg inline) } ; title = nom
            // complet au survol quand le libellé est tronqué.
            const label = (mod && mod.label) || mod;
            const li = document.createElement('li');
            li.title = label;
            li.innerHTML = '<span class="pm-ico" aria-hidden="true">' +
              ((mod && mod.icon) || '') + '</span><span class="pm-name"></span>';
            const name = li.querySelector('.pm-name');
            name.textContent = label;
            name.title = label;
            // Module inclus mais désactivé par défaut (ex. ONG / approvals).
            if (mod && mod.opt_in) {
              const tag = document.createElement('span');
              tag.className = 'pm-opt';
              tag.textContent = OPT_IN_I18N[SITE_LANG] || OPT_IN_I18N.fr;
              li.appendChild(tag);
            }
            ul.appendChild(li);
          });
          panel.appendChild(ul);
          card.append(btn, panel);
        }
      });
    })
    .catch(error => {
      console.warn('Impossible de charger les tarifs dynamiques ; les valeurs statiques restent affichées.', error);
    });
})();

/* « Voir les modules » : ouverture synchronisée pour toutes les cartes de
   la même rangée (cartes partageant le même offsetTop dans la grille). */
document.addEventListener('click', e => {
  const t = e.target.closest('.plan-modules-toggle');
  if (!t) return;
  const card = t.closest('.plan');
  if (!card) return;
  const top = card.offsetTop;
  const open = !card.classList.contains('modules-open');
  document.querySelectorAll('.plan').forEach(c => {
    if (Math.abs(c.offsetTop - top) > 8) return;
    c.classList.toggle('modules-open', open);
    const b = c.querySelector('.plan-modules-toggle');
    if (b) b.setAttribute('aria-expanded', String(open));
  });
});

/* Année dynamique */
const y = document.getElementById('y');
if (y) y.textContent = new Date().getFullYear();

/* Barre CTA sticky mobile : visible après ~600px de scroll,
   masquée quand le visiteur approche le formulaire de contact ou le bas de page. */
const stickyCta = document.getElementById('stickyCta');
if (stickyCta) {
  const contact = document.getElementById('contact');
  let ticking = false;
  const update = () => {
    ticking = false;
    const scrolled = window.scrollY > 600;
    let nearCta = false;
    if (contact) {
      const r = contact.getBoundingClientRect();
      nearCta = r.top < window.innerHeight * 0.9;
    }
    const show = scrolled && !nearCta;
    stickyCta.classList.toggle('show', show);
    stickyCta.setAttribute('aria-hidden', String(!show));
    document.body.style.paddingBottom = show ? '68px' : '';
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  window.addEventListener('resize', update);
  update();
}

/* Exit-intent (desktop) : propose la démo/inscription quand le curseur quitte
   la page par le haut. Une seule fois par session, après 5 s de visite. */
const exitDialog = document.getElementById('exit-dialog');
if (exitDialog && matchMedia('(pointer:fine)').matches) {
  let armed = false;
  setTimeout(() => { armed = true; }, 5000);
  document.addEventListener('mouseout', ev => {
    if (!armed || ev.relatedTarget || ev.clientY > 8) return;
    if (sessionStorage.getItem('df_exit')) return;
    if (document.querySelector('dialog[open]')) return;
    sessionStorage.setItem('df_exit', '1');
    armed = false;
    exitDialog.showModal();
    trackEvent('exit_intent');
  });
  exitDialog.querySelector('[data-exit-close]').addEventListener('click', () => exitDialog.close());
}
