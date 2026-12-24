// GET /api/plans — catalogue des forfaits DoumaFlow (miroir public de
// subscription_plans). Source unique : la base ERP. Le front (site.js)
// l'utilise pour rafraîchir prix et quotas ; le HTML statique reste le
// fallback si la base ou cette route est indisponible.
import { ok, bad, serverError } from './_lib/http.js';
import { cfg } from './_lib/config.js';

// Le site a sa propre base Supabase (leads) : le catalogue vit dans le projet
// ERP. On utilise donc des variables dédiées ; la clé anon est publique
// (subscription_plans est lisible anon, comme sur /tarifs de l'app).
const SB_URL = process.env.ERP_SUPABASE_URL || cfg.supabaseUrl;
const SB_KEY = process.env.ERP_SUPABASE_ANON_KEY || process.env.ERP_SUPABASE_SERVICE_ROLE_KEY || cfg.supabaseKey;
const dbOk = () => Boolean(SB_URL && SB_KEY);

export const config = { maxDuration: 10 };

const COLS = 'code,label,tagline,features,popular,rank,price_monthly_xof,limits,metered,offline_mode_enabled';
// Codes affichables sur la landing (ordre d'affichage = rank).
const VISIBLE = ['gratuit', 'solo', 'starter', 'standard', 'pro', 'business', 'ong', 'cabinet', 'cabinet_plus', 'enterprise', 'custom'];

let cache = { at: 0, body: null };
const TTL = 5 * 60 * 1000;

export default async function handler(req, res) {
  if (req.method !== 'GET') return bad(res, 'Méthode non autorisée');
  if (Date.now() - cache.at < TTL && cache.body) return ok(res, cache.body);
  if (!dbOk()) return bad(res, 'Service indisponible', { code: 'db_not_configured' });

  try {
    const r = await fetch(
      `${SB_URL}/rest/v1/subscription_plans?select=${COLS}&order=rank.asc`,
      { headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` } },
    );
    if (!r.ok) throw new Error(`subscription_plans → ${r.status}`);
    const rows = await r.json();
    const plans = (Array.isArray(rows) ? rows : [])
      .filter(p => VISIBLE.includes(p.code))
      .map(p => ({
        code: p.code,
        label: p.label,
        tagline: p.tagline || '',
        features: Array.isArray(p.features) ? p.features : [],
        popular: p.popular === true,
        price_monthly_xof: p.price_monthly_xof == null ? null : Number(p.price_monthly_xof),
        limits: p.limits && typeof p.limits === 'object' ? p.limits : {},
        metered: p.metered && typeof p.metered === 'object' ? p.metered : {},
        offline: p.offline_mode_enabled === true,
      }));
    const body = { ok: true, plans, generated_at: new Date().toISOString() };
    cache = { at: Date.now(), body };
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    return ok(res, body);
  } catch (e) {
    return serverError(res, e);
  }
}
