/* Génère les pages HTML légales (legal/*.html) depuis legal/src/*.md.
 * Usage : node scripts/gen-legal.mjs
 * Le PDF est produit ensuite par scripts/legal-pdf.mjs (Playwright print). */
import { marked } from 'marked';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = join(root, 'legal', 'src');
const outDir = join(root, 'legal');

const pages = [
  { src: 'mentions-legales.md',            out: 'index.html',              title: 'Documents juridiques',        pdf: 'Mentions_Legales_DoumaFlow.pdf' },
  { src: 'conditions-generales-utilisation.md', out: 'cgu.html',           title: 'Conditions Générales d\u2019Utilisation', pdf: 'CGU_DoumaFlow.pdf' },
  { src: 'conditions-generales-vente.md',       out: 'cgv.html',           title: 'Conditions Générales de Vente', pdf: 'CGV_DoumaFlow.pdf' },
  { src: 'politique-confidentialite.md',        out: 'confidentialite.html', title: 'Politique de Confidentialité', pdf: 'Politique_Confidentialite_DoumaFlow.pdf' },
  { src: 'politique-cookies.md',                out: 'cookies.html',         title: 'Politique des Cookies',        pdf: 'Politique_Cookies_DoumaFlow.pdf' },
  { src: 'accord-traitement-donnees.md',        out: 'dpa.html',             title: 'Contrat de Sous-Traitance (DPA)', pdf: 'DPA_DoumaFlow.pdf' },
  { src: 'droits-donnees.md',                   out: 'droits.html',          title: 'Vos droits sur vos données',   pdf: 'Droits_Donnees_DoumaFlow.pdf' },
];

marked.setOptions({ gfm: true, breaks: false });

function esc(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Liens internes du markdown vers les pages générées
function linkify(html) {
  const map = {
    './politique-cookies.md': 'cookies',
    'politique-cookies.md': 'cookies',
  };
  for (const [from, to] of Object.entries(map)) {
    html = html.split(`href="${from}"`).join(`href="${to}"`);
  }
  // Ancres internes vers d'autres documents → pages dédiées
  const anchors = {
    'confidentialite': 'confidentialite', 'privacy': 'confidentialite',
    'cgu': 'cgu', 'terms': 'cgu',
    'cookies': 'cookies', 'dpa': 'dpa', 'droits': 'droits',
    'cgv': 'cgv',
  };
  html = html.replace(/href="#([a-z-]+)"/g, (m, id) => (anchors[id] ? `href="/legal/${anchors[id]}"` : m));
  // Tout lien relatif → URL absolue /legal/… (les pages sont servies en cleanUrls)
  html = html.replace(/href="(?!https?:|mailto:|#|\/|\.\.\/)([^"]+)"/g, 'href="/legal/$1"');
  return html;
}

const nav = `<nav class="legal-nav" aria-label="Navigation juridique">
  <a class="brand" href="/">← DoumaFlow ERP</a>
  <span class="legal-nav-links">
    <a href="/legal/">Mentions légales</a>
    <a href="/legal/cgu">CGU</a>
    <a href="/legal/cgv">CGV</a>
    <a href="/legal/confidentialite">Confidentialité</a>
    <a href="/legal/cookies">Cookies</a>
    <a href="/legal/dpa">DPA</a>
    <a href="/legal/droits">Vos droits</a>
  </span>
</nav>`;

for (const p of pages) {
  const md = readFileSync(join(srcDir, p.src), 'utf8');
  let body = linkify(marked.parse(md));
  // Retire le premier titre H1 du markdown (le template fournit le titre)
  body = body.replace(/^<h1>.*?<\/h1>\s*/s, '');
  // Ignore la ligne « Source : … » éventuelle en tête
  body = body.replace(/^<p>Source\s*:.*?<\/p>\s*/s, '');

  const pdfBtn = p.pdf
    ? `<p class="pdf-btn"><a class="b" href="/legal/${p.pdf}" download>Télécharger le PDF</a></p>`
    : '';

  const html = `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.title)} — DoumaFlow ERP</title>
<meta name="robots" content="noindex">
<link rel="stylesheet" href="/legal/legal.css">
</head>
<body>
<header class="site-head">${nav}</header>
<main class="legal-doc">
  <h1>${esc(p.title)}</h1>
  ${pdfBtn}
  <article>
${body}
  </article>
</main>
<footer class="legal-foot">
  <p>© 2026 DOUMA GLOBAL — Bamako, Mali · <a href="mailto:globaldouma@gmail.com">globaldouma@gmail.com</a> · +223 83 42 45 47</p>
</footer>
</body>
</html>
`;
  writeFileSync(join(outDir, p.out), html);
  console.log('OK', p.out);
}
