// Mini serveur mock PostgREST pour tester l'E2E en local (ne pas déployer).
import http from 'node:http';

const db = { leads: [], notification_attempts: [], comments: [] };
let seq = 1;

function parse(url) {
  const u = new URL(url, 'http://x');
  const table = u.pathname.replace('/rest/v1/', '');
  const params = {};
  u.searchParams.forEach((v, k) => { (params[k] = params[k] || []).push(v); });
  return { table, params };
}

const srv = http.createServer((req, res) => {
  const { table, params } = parse(req.url);
  const method = req.method;
  let body = '';
  req.on('data', c => body += c);
  req.on('end', () => {
    const rows = db[table];
    const send = (code, data) => {
      res.writeHead(code, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(data));
    };
    if (!rows) return send(404, { message: 'no table' });

    if (method === 'POST') {
      const objs = JSON.parse(body || '[]');
      const arr = Array.isArray(objs) ? objs : [objs];
      const inserted = arr.map(o => {
        const row = { id: table === 'leads' ? 'lead-' + (seq++) : seq++, created_at: new Date().toISOString(), ...o };
        if (table === 'leads') row.id = 'lead-' + seq++;
        rows.push(row);
        return row;
      });
      return send(201, inserted);
    }
    if (method === 'PATCH') {
      const patch = JSON.parse(body || '{}');
      const idEq = (params.id || [''])[0].replace('eq.', '');
      const matched = rows.filter(r => r.id === idEq);
      matched.forEach(r => Object.assign(r, patch));
      return send(200, matched);
    }
    if (method === 'GET' || method === 'HEAD') {
      let out = rows.slice();
      for (const [k, vals] of Object.entries(params)) {
        if (['select', 'order', 'limit', 'offset'].includes(k)) continue;
        for (const v of vals) {
          const m = v.match(/^(eq|gte|lte|lt|ilike)\.(.*)$/);
          if (!m) continue;
          const [, op, val] = m;
          out = out.filter(r => {
            if (k === 'or') return true; // recherche non filtrée dans le mock
            const rv = r[k];
            if (op === 'eq') return String(rv) === val;
            if (op === 'gte') return rv >= val;
            if (op === 'lte') return rv <= val;
            if (op === 'lt') return rv < val;
            if (op === 'ilike') return String(rv).toLowerCase().includes(val.replace(/\*/g, '').toLowerCase());
            return true;
          });
        }
      }
      const lim = parseInt((params.limit || [''])[0], 10);
      const off = parseInt((params.offset || [''])[0], 10) || 0;
      if (!isNaN(lim)) out = out.slice(off, off + lim); else out = out.slice(off);
      if (method === 'HEAD') {
        res.writeHead(200, { 'Content-Type': 'application/json', 'Content-Range': `0-0/${rows.length}` });
        return res.end();
      }
      return send(200, out);
    }
    send(405, { message: 'method' });
  });
});
srv.listen(4784, () => console.log('mock supabase on :4784'));
