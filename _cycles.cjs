const fs = require('fs');

const CYCLES = {
  'index.html': {
    proc: { label: 'Cycle d’approvisionnement', steps: [
      ['RFQ', 'Appel d’offres fournisseurs'], ['DA', 'Demande d’achat'], ['BC', 'Bon de commande fournisseur'],
      ['BR', 'Bon de réception'], ['Facture f.', 'Facture fournisseur'], ['Avoir', 'Avoir fournisseur'],
      ['Règlement', 'Règlement fournisseur'], ['GL AP', 'Grand livre fournisseurs'], ['Stock', 'Entrée en stock'],
    ]},
    sales: { label: 'Cycle commercial', steps: [
      ['Devis', 'Devis'], ['Commande', 'Commande client'], ['Préparation', 'Préparation & déstockage'],
      ['BL', 'Bon de livraison'], ['Facture', 'Facture'], ['Paiement', 'Encaissement'],
      ['GL', 'Grand livre (comptabilité)'], ['Stock', 'Sortie de stock'],
    ]},
  },
  'en/index.html': {
    proc: { label: 'Procurement cycle', steps: [
      ['RFQ', 'Request for quotation'], ['PR', 'Purchase request'], ['PO', 'Purchase order'],
      ['GR', 'Goods receipt'], ['Supplier invoice', 'Supplier invoice'], ['Credit note', 'Supplier credit note'],
      ['Payment', 'Supplier payment'], ['AP GL', 'Accounts payable ledger'], ['Stock', 'Stock in'],
    ]},
    sales: { label: 'Sales cycle', steps: [
      ['Quote', 'Quote'], ['Order', 'Sales order'], ['Picking', 'Picking & stock issue'],
      ['Delivery note', 'Delivery note'], ['Invoice', 'Invoice'], ['Payment', 'Receipt'],
      ['GL', 'General ledger'], ['Stock', 'Stock out'],
    ]},
  },
  'ar/index.html': {
    proc: { label: 'دورة المشتريات', steps: [
      ['طلب عروض', 'طلب عروض الأسعار'], ['طلب شراء', 'طلب شراء'], ['أمر شراء', 'أمر شراء مورد'],
      ['إشعار استلام', 'إشعار استلام'], ['فاتورة مورد', 'فاتورة مورد'], ['إشعار دائن', 'إشعار دائن مورد'],
      ['دفعة', 'دفعة للمورد'], ['ذمم دائنة', 'دفتر ذمم دائنة'], ['مخزون', 'إدخال مخزون'],
    ]},
    sales: { label: 'الدورة التجارية', steps: [
      ['عرض سعر', 'عرض سعر'], ['طلب بيع', 'طلب بيع'], ['تجهيز', 'تجهيز وصرف مخزون'],
      ['إشعار تسليم', 'إشعار تسليم'], ['فاتورة', 'فاتورة'], ['تحصيل', 'تحصيل'],
      ['دفتر أستاذ', 'دفتر أستاذ (محاسبة)'], ['مخزون', 'صرف مخزون'],
    ]},
  },
  'bm/index.html': {
    proc: { label: 'Cycle d’approvisionnement', steps: [
      ['RFQ', 'Appel d’offres fournisseurs'], ['DA', 'Demande d’achat'], ['BC', 'Bon de commande fournisseur'],
      ['BR', 'Bon de réception'], ['Facture f.', 'Facture fournisseur'], ['Avoir', 'Avoir fournisseur'],
      ['Règlement', 'Règlement fournisseur'], ['GL AP', 'Grand livre fournisseurs'], ['Stock', 'Entrée en stock'],
    ]},
    sales: { label: 'Cycle commercial', steps: [
      ['Devis', 'Devis'], ['Commande', 'Commande client'], ['Préparation', 'Préparation & déstockage'],
      ['BL', 'Bon de livraison'], ['Facture', 'Facture'], ['Paiement', 'Encaissement'],
      ['GL', 'Grand livre (comptabilité)'], ['Stock', 'Sortie de stock'],
    ]},
  },
  'zh/index.html': {
    proc: { label: '采购周期', steps: [
      ['询价', '供应商询价（RFQ）'], ['采购申请', '采购申请'], ['采购订单', '供应商采购订单'],
      ['收货单', '收货单'], ['供应商发票', '供应商发票'], ['贷记单', '供应商贷记单'],
      ['付款', '供应商付款'], ['应付账款', '应付账款总账'], ['库存', '入库'],
    ]},
    sales: { label: '销售周期', steps: [
      ['报价单', '报价单'], ['订单', '销售订单'], ['拣货', '拣货与出库'],
      ['送货单', '送货单'], ['发票', '发票'], ['收款', '收款'],
      ['总账', '总账（会计）'], ['库存', '出库'],
    ]},
  },
};

const chain = (c) =>
  `      <div class="flowchain">\n` +
  `        <span class="fc-label">${c.label}</span>\n` +
  `        <div class="fc-steps">` +
  c.steps.map(([label, title], i) =>
    `<span class="fc-step" title="${title}">${label}</span>` +
    (i < c.steps.length - 1 ? '<span class="fc-arrow" aria-hidden="true">→</span>' : '')).join('') +
  `</div>\n` +
  `      </div>\n`;

const re = /      <div class="flowchain">[\s\S]*?<\/div>\s*<\/div>\n/;

for (const [file, t] of Object.entries(CYCLES)) {
  let s = fs.readFileSync(file, 'utf8');
  const block = chain(t.proc) + chain(t.sales);
  if (!re.test(s)) { console.log('ANCRE ABSENTE', file); continue; }
  s = s.replace(re, block);
  fs.writeFileSync(file, s);
  console.log('OK', file);
}
