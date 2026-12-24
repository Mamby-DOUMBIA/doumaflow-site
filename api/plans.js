// GET /api/plans — catalogue des forfaits DoumaFlow (miroir public de
// subscription_plans). Source unique : la base ERP. Le front (site.js)
// l'utilise pour rafraîchir prix, quotas et modules ; le HTML statique
// reste le fallback si la base ou cette route est indisponible.
// ?lang=fr|en|ar|bm|zh traduit les libellés des modules (icônes incluses).
import { ok, bad, serverError } from './_lib/http.js';
import { cfg } from './_lib/config.js';
import { moduleIconSvg, moduleLabel } from '../lib/module-meta.js';

// Le site a sa propre base Supabase (leads) : le catalogue vit dans le projet
// ERP. On utilise donc des variables dédiées ; la clé anon est publique
// (subscription_plans est lisible anon, comme sur /tarifs de l'app).
const SB_URL = process.env.ERP_SUPABASE_URL || cfg.supabaseUrl;
const SB_KEY = process.env.ERP_SUPABASE_ANON_KEY || process.env.ERP_SUPABASE_SERVICE_ROLE_KEY || cfg.supabaseKey;
const dbOk = () => Boolean(SB_URL && SB_KEY);

export const config = { maxDuration: 10 };

const COLS = 'code,label,tagline,features,popular,rank,price_monthly_xof,limits,included_modules,metered,offline_mode_enabled,default_disabled_modules';
// Codes affichables sur la landing (ordre d'affichage = rank).
const VISIBLE = ['gratuit', 'solo', 'starter', 'standard', 'pro', 'business', 'ong', 'cabinet', 'cabinet_plus', 'enterprise', 'custom'];
const LANGS = new Set(['fr', 'en', 'ar', 'bm', 'zh']);

// Cache des données brutes (catalogue + modules) — la localisation est
// appliquée par requête, elle ne coûte rien.
let cache = { at: 0, data: null };
const TTL = 5 * 60 * 1000;

async function loadCatalog() {
  const [pr, mr] = await Promise.all([
    fetch(`${SB_URL}/rest/v1/subscription_plans?select=${COLS}&order=rank.asc`,
      { headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` } }),
    fetch(`${SB_URL}/rest/v1/erp_modules?select=code,label&is_active=eq.true&order=sort_order.asc`,
      { headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` } }),
  ]);
  if (!pr.ok) throw new Error(`subscription_plans → ${pr.status}`);
  const rows = await pr.json();
  const moduleRows = mr.ok ? await mr.json() : [];
  const moduleFr = {};
  const moduleOrder = [];
  (Array.isArray(moduleRows) ? moduleRows : []).forEach(m => {
    moduleFr[m.code] = m.label;
    moduleOrder.push(m.code);
  });
  return { rows: Array.isArray(rows) ? rows : [], moduleFr, moduleOrder };
}

function buildBody(data, lang) {
  const { rows, moduleFr, moduleOrder } = data;
  const allModules = moduleOrder.map(code => ({
    code,
    label: moduleLabel(code, moduleFr[code], lang),
    icon: moduleIconSvg(code),
  }));
  const plans = rows
    .filter(p => VISIBLE.includes(p.code))
    .map(p => {
      // included_modules NULL = tous les modules ; tableau = sous-ensemble.
      const inc = Array.isArray(p.included_modules) ? p.included_modules : null;
      const codes = inc ?? moduleOrder;
      // default_disabled_modules : inclus mais désactivé par défaut
      // (ex. ONG / approvals — activable par l'organisation).
      const optIn = new Set(Array.isArray(p.default_disabled_modules) ? p.default_disabled_modules : []);
      const byCode = Object.fromEntries(allModules.map(m => [m.code, m]));
      return {
        code: p.code,
        label: p.label,
        tagline: p.tagline || '',
        features: Array.isArray(p.features) ? p.features : [],
        popular: p.popular === true,
        price_monthly_xof: p.price_monthly_xof == null ? null : Number(p.price_monthly_xof),
        limits: p.limits && typeof p.limits === 'object' ? p.limits : {},
        metered: p.metered && typeof p.metered === 'object' ? p.metered : {},
        offline: p.offline_mode_enabled === true,
        all_modules: inc === null,
        modules: codes.map(c => {
          const m = byCode[c];
          return m ? { ...m, opt_in: optIn.has(c) } : null;
        }).filter(Boolean),
        module_count: codes.length,
      };
    });
  return { ok: true, lang, plans, generated_at: new Date().toISOString() };
}

export default async function handler(req, res) {
  if (req.method !== 'GET') return bad(res, 'Méthode non autorisée');
  const lang = LANGS.has(req.query?.lang) ? req.query.lang : 'fr';
  if (Date.now() - cache.at >= TTL || !cache.data) {
    if (!dbOk()) return bad(res, 'Service indisponible', { code: 'db_not_configured' });
    try {
      cache = { at: Date.now(), data: await loadCatalog() };
    } catch (e) {
      return serverError(res, e);
    }
  }
  const body = buildBody(cache.data, lang);
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
  return ok(res, body);
}
