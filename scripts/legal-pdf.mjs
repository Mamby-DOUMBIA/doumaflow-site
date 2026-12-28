/* Génère les PDF légaux (legal/*.pdf) en imprimant les pages HTML via Playwright.
 * Usage : node scripts/legal-pdf.mjs */
import { chromium } from 'playwright';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const legalDir = join(root, 'legal');

const docs = [
  ['index.html', 'Mentions_Legales_DoumaFlow.pdf'],
  ['cgu.html', 'CGU_DoumaFlow.pdf'],
  ['cgv.html', 'CGV_DoumaFlow.pdf'],
  ['confidentialite.html', 'Politique_Confidentialite_DoumaFlow.pdf'],
  ['cookies.html', 'Politique_Cookies_DoumaFlow.pdf'],
  ['dpa.html', 'DPA_DoumaFlow.pdf'],
  ['droits.html', 'Droits_Donnees_DoumaFlow.pdf'],
];

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [html, pdf] of docs) {
  await page.goto(pathToFileURL(join(legalDir, html)).href, { waitUntil: 'networkidle' });
  await page.pdf({
    path: join(legalDir, pdf),
    format: 'A4',
    printBackground: true,
    margin: { top: '18mm', bottom: '18mm', left: '16mm', right: '16mm' },
    displayHeaderFooter: true,
    headerTemplate: '<div></div>',
    footerTemplate: `<div style="font-size:8px;color:#586b63;width:100%;text-align:center;font-family:sans-serif">DOUMA GLOBAL — DoumaFlow ERP · ${pdf.replace('.pdf','')}</div>`,
  });
  console.log('PDF OK', pdf);
}
await browser.close();
