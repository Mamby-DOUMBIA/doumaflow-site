/* Centre de contacts DoumaFlow — front back-office (vanilla JS, CSP-safe). */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

let TOKEN = sessionStorage.getItem('df_admin_token') || '';
let USER = JSON.parse(sessionStorage.getItem('df_admin_user') || 'null');
let STATUS_FR = {};
let FORM_FR = {};
let OFFSET = 0;
const PAGE = 25;
let CURRENT = null; // lead ouvert dans le drawer

/* ---------- utilitaires ---------- */
function toast(m, isErr){ const t=$('#toast'); t.textContent=m; t.className='toast'+(isErr?' err':''); t.style.display='block'; clearTimeout(t._h); t._h=setTimeout(()=>t.style.display='none',3200); }
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmtD = d => d ? new Date(d).toLocaleString('fr-FR',{timeZone:'Africa/Bamako',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}) : '—';
const rel = d => { if(!d) return '—'; const s=(Date.now()-new Date(d))/1000; if(s<60)return"à l'instant"; if(s<3600)return`il y a ${Math.floor(s/60)} min`; if(s<86400)return`il y a ${Math.floor(s/3600)} h`; return`il y a ${Math.floor(s/86400)} j`; };
const badge = (v, pre='st') => `<span class="badge ${pre}-${esc(v)}">${esc(STATUS_FR[v] || FORM_FR[v] || v || '—')}</span>`;
const chan = s => `<span class="badge ch-${esc(s||'pending')}">${esc(s||'—')}</span>`;
const initials = n => String(n||'?').trim().split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase();

async function api(path, opts={}){
  const r = await fetch('/api/admin/leads'+path, {...opts, headers:{'Authorization':'Bearer '+TOKEN,'Content-Type':'application/json',...(opts.headers||{})}});
  if(r.status===401){ logout(); throw new Error('Session expirée'); }
  if(!r.ok){ const j = await r.json().catch(()=>({})); throw new Error(j.error || ('HTTP '+r.status)); }
  return r.json();
}
async function apiAuth(body){
  const r = await fetch('/api/admin/auth',{method:'POST',headers:{'Authorization':'Bearer '+TOKEN,'Content-Type':'application/json'},body:JSON.stringify(body)});
  const j = await r.json().catch(()=>({}));
  if(!r.ok) throw new Error(j.error || ('HTTP '+r.status));
  return j;
}
function logout(){
  if(TOKEN) apiAuth({action:'logout'}).catch(()=>{});
  sessionStorage.removeItem('df_admin_token'); sessionStorage.removeItem('df_admin_user');
  TOKEN=''; USER=null; location.reload();
}

/* ---------- navigation ---------- */
function showView(name){
  $$('#app aside nav button').forEach(b=>b.classList.toggle('on', b.dataset.view===name));
  $('#view-dashboard').style.display = name==='dashboard' ? '' : 'none';
  $('#view-leads').style.display = name==='leads' ? '' : 'none';
  $('#view-compte').style.display = name==='compte' ? '' : 'none';
  if(name==='dashboard') loadDashboard();
  else if(name==='leads') loadList(true);
  else if(name==='compte') loadCompte();
}

/* ---------- dashboard ---------- */
async function loadDashboard(){
  const [s, recent] = await Promise.all([
    api('?stats=1'),
    api('?limit=6'),
  ]);
  STATUS_FR = {...STATUS_FR, ...(recent.statuses||{})};
  FORM_FR = {...FORM_FR, demo_request:'Démo', contact:'Contact', quote:'Devis', newsletter:'Newsletter', support:'Assistance', partnership:'Partenariat', callback:'Rappel', application:'Candidature'};
  const bs = s.byStatus||{};
  const unread = (bs.new||0)+(bs.unread||0);
  const failed = (recent.leads||[]).filter(l=>l.email_status==='failed'||l.whatsapp_status==='failed').length;
  $('#cards').innerHTML = [
    ['Total demandes', s.total, ''],
    ['Aujourd’hui', s.today, ''],
    ['7 derniers jours', s.week, ''],
    ['À traiter', unread, unread?'warn':''],
    ['En cours', bs.in_progress||0, ''],
    ['Échecs notifs. (récentes)', failed, failed?'err':''],
  ].map(([k,v,c])=>`<div class="card"><div class="k">${k}</div><div class="v ${c==='err'?'dot-fail':''}">${v}</div></div>`).join('');

  const maxS = Math.max(1, ...Object.values(bs));
  $('#status-bars').innerHTML = Object.entries(bs).filter(([,n])=>n>0).map(([k,n])=>
    `<div class="bar-row"><span>${STATUS_FR[k]||k}</span><div class="track"><div class="fill" style="width:${Math.round(n/maxS*100)}%"></div></div><span class="n">${n}</span></div>`).join('') || '<p style="color:var(--mut);font-size:13px">Aucune demande.</p>';

  const bf = s.byForm||{}; const maxF = Math.max(1, ...Object.values(bf));
  $('#form-bars').innerHTML = Object.entries(bf).filter(([,n])=>n>0).map(([k,n])=>
    `<div class="bar-row"><span>${FORM_FR[k]||k}</span><div class="track"><div class="fill" style="width:${Math.round(n/maxF*100)}%"></div></div><span class="n">${n}</span></div>`).join('') || '<p style="color:var(--mut);font-size:13px">Aucune donnée.</p>';

  $('#recent').innerHTML = (recent.leads||[]).map(l=>`
    <div class="filters" style="padding:12px 20px;border-bottom:1px solid var(--line);cursor:pointer" onclick="openDetail('${l.id}')">
      <div style="width:34px;height:34px;border-radius:50%;background:var(--brand2);color:#fff;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700">${esc(initials(l.name))}</div>
      <div style="flex:1;min-width:0"><b>${esc(l.name)}</b> <span class="lead-sub">· ${esc(l.company||'')}</span><br><span class="lead-sub">${esc(l.reference)} — ${rel(l.created_at)}</span></div>
      ${badge(l.status)} ${chan(l.email_status)}
    </div>`).join('') || '<div class="empty"><div class="big">📭</div>Aucune demande pour le moment.</div>';
}

/* ---------- liste ---------- */
function filters(){
  const p = new URLSearchParams({limit:PAGE, offset:OFFSET});
  const q=$('#q').value.trim(), st=$('#f-status').value, ty=$('#f-type').value, fr=$('#f-from').value, to=$('#f-to').value;
  if(q)p.set('q',q); if(st)p.set('status',st); if(ty)p.set('form_type',ty);
  if(fr)p.set('from',fr+'T00:00:00Z'); if(to)p.set('to',to+'T23:59:59Z');
  return p;
}
async function loadList(reset){
  if(reset){ OFFSET=0; $('#rows').innerHTML=''; }
  const {leads,statuses}=await api('?'+filters());
  STATUS_FR=statuses||STATUS_FR;
  FORM_FR={demo_request:'Démo',contact:'Contact',quote:'Devis',newsletter:'Newsletter',support:'Assistance',partnership:'Partenariat',callback:'Rappel',application:'Candidature',...FORM_FR};
  const selS=$('#f-status'), selT=$('#f-type');
  if(selS.options.length<=1)Object.entries(STATUS_FR).forEach(([k,v])=>selS.insertAdjacentHTML('beforeend',`<option value="${k}">${v}</option>`));
  if(selT.options.length<=1)Object.entries(FORM_FR).forEach(([k,v])=>selT.insertAdjacentHTML('beforeend',`<option value="${k}">${v}</option>`));
  const html=(leads||[]).map(l=>`<tr data-id="${l.id}">
    <td><span class="lead-sub" style="font-family:ui-monospace,monospace">${esc(l.reference)}</span><br><span class="lead-sub">${rel(l.created_at)}</span></td>
    <td><span class="lead-name">${esc(l.name)}</span><br><span class="lead-sub">${esc(l.company||'—')}</span></td>
    <td class="lead-sub">${esc(l.email)}<br>${esc(l.phone||'')}</td>
    <td><span class="badge" style="background:#eef3f1;color:#33413c">${esc(FORM_FR[l.form_type]||l.form_type)}</span></td>
    <td>${badge(l.status)}</td>
    <td>${chan(l.email_status)} ${chan(l.whatsapp_status)}${(l.email_status==='failed'||l.whatsapp_status==='failed')?' <span class="dot-fail" title="Notification en échec">⚠</span>':''}</td></tr>`).join('');
  $('#rows').insertAdjacentHTML('beforeend',html);
  $$('#rows tr[data-id]').forEach(tr=>tr.onclick=()=>openDetail(tr.dataset.id));
  OFFSET += (leads||[]).length;
  $('#more-wrap').style.display = (leads||[]).length===PAGE ? '' : 'none';
  $('#empty').style.display = OFFSET===0 ? '' : 'none';
}

/* ---------- détail ---------- */
window.openDetail = async function(id){
  const {lead,attempts,comments,statuses}=await api('?id='+encodeURIComponent(id));
  CURRENT=lead; STATUS_FR=statuses||STATUS_FR;
  const f=lead.fields||{};
  $('#d-name').textContent = `${lead.name} — ${lead.company||''}`;
  $('#d-ref').textContent = `${lead.reference} · ${fmtD(lead.created_at)} · ${FORM_FR[lead.form_type]||lead.form_type} · ${lead.locale||'fr'}`;
  const kv=[['Email',`<a href="mailto:${esc(lead.email)}">${esc(lead.email)}</a>`],['Téléphone',lead.phone?`<a href="tel:${esc(lead.phone.replace(/[^+\d]/g,''))}">${esc(lead.phone)}</a>`:'—'],['Taille',f.size||'—'],['Objet',f.subject||'—'],['Page d’origine',lead.page_url?`<a href="${esc(lead.page_url)}" target="_blank" rel="noopener">${esc(lead.page_url)}</a>`:'—'],['Référent',lead.referrer?esc(lead.referrer):'—'],['Assigné à',lead.assignee||'—'],['Reçue le',fmtD(lead.created_at)]];
  const extras=Object.entries(f.extra||{});
  $('#d-body').innerHTML=`
    <div class="sec"><h4>Coordonnées</h4><div class="kv">${kv.map(([k,v])=>`<b>${k}</b><span>${v}</span>`).join('')}</div></div>
    ${lead.need?`<div class="sec"><h4>Message</h4><div class="msgbox">${esc(lead.need)}</div></div>`:''}
    ${extras.length?`<div class="sec"><h4>Champs complémentaires</h4><div class="kv">${extras.map(([k,v])=>`<b>${esc(k)}</b><span>${esc(v)}</span>`).join('')}</div></div>`:''}
    <div class="sec"><h4>Traitement</h4>
      <div class="toolbar" style="margin-bottom:10px">
        <select id="d-status">${Object.entries(STATUS_FR).map(([k,v])=>`<option value="${k}" ${k===lead.status?'selected':''}>${v}</option>`).join('')}</select>
        <input id="d-assignee" placeholder="Assigné à" value="${esc(lead.assignee||'')}" size="16">
        <button id="d-save" class="primary sm">Enregistrer</button>
      </div>
      <textarea id="d-notes" placeholder="Notes internes (visibles uniquement par l'équipe)…" style="width:100%;min-height:80px">${esc(lead.internal_notes||'')}</textarea>
    </div>
    <div class="sec"><h4>Notifications</h4>
      <div class="chan-row" style="margin-bottom:10px">
        <span><span class="lbl">E-mail admin</span> ${chan(lead.email_status)}</span>
        <span><span class="lbl">Accusé visiteur</span> ${chan(lead.ack_status)}</span>
        <span><span class="lbl">WhatsApp</span> ${chan(lead.whatsapp_status)}</span>
      </div>
      <div class="toolbar">
        <button class="sm" data-chan="email_admin">↻ E-mail admin</button>
        <button class="sm" data-chan="email_ack">↻ Accusé</button>
        <button class="sm" data-chan="whatsapp_admin">↻ WhatsApp</button>
      </div>
      <h4 style="margin-top:14px">Historique des envois</h4>
      ${attempts.map(a=>`<div class="att ${a.status}"><b style="min-width:120px">${esc(a.channel)}</b><span>${esc(a.status)}</span><span style="flex:1">${a.detail?esc(String(a.detail).slice(0,140)):''}</span><span>${fmtD(a.created_at)}</span></div>`).join('')||'<p style="color:var(--mut);font-size:12.5px">Aucune tentative enregistrée.</p>'}
    </div>
    <div class="sec"><h4>Commentaires internes</h4>
      <div id="d-comments">${comments.map(c=>`<div class="cmt"><b>${esc(c.author)}</b><span class="t">${fmtD(c.created_at)}</span><p>${esc(c.body)}</p></div>`).join('')||'<p style="color:var(--mut);font-size:12.5px">Aucun commentaire.</p>'}</div>
      <div class="toolbar" style="margin-top:10px"><input id="d-cmt" placeholder="Ajouter un commentaire…" style="flex:1"><button id="d-addcmt" class="sm">Ajouter</button></div>
    </div>`;
  $('#d-actions').innerHTML=`
    <button id="d-mail" class="ghost sm">✉ Répondre par e-mail</button>
    <button id="d-wa" class="ghost sm">WhatsApp</button>
    <span style="flex:1"></span>
    <button id="d-print2" class="ghost sm">🖨 Imprimer</button>
    <button id="d-delete" class="danger sm">Supprimer</button>`;
  $('#drawer').style.display='block';
  document.body.style.overflow='hidden';
  $('#d-close').onclick=closeDrawer;
  $('#d-print').onclick=()=>window.print();
  $('#d-print2').onclick=()=>window.print();
  $('#d-save').onclick=saveDetail;
  $('#d-addcmt').onclick=addComment;
  $('#d-mail').onclick=()=>{ if(lead.email) location.href='mailto:'+lead.email+'?subject='+encodeURIComponent('Re: '+lead.reference+' — '+lead.company); };
  $('#d-wa').onclick=()=>{ if(lead.phone){const d=lead.phone.replace(/\D/g,'');if(d)window.open('https://wa.me/'+d,'_blank')} };
  $('#d-delete').onclick=openDeleteModal;
  $$('#d-body [data-chan]').forEach(b=>b.onclick=()=>resend(b.dataset.chan,b));
}

/* ---------- suppression / anonymisation ---------- */
function openDeleteModal(){
  if(!CURRENT)return;
  $('#md-ref').textContent=CURRENT.reference;
  $('#modal-delete').style.display='flex';
}
function closeDeleteModal(){ $('#modal-delete').style.display='none'; }
async function deleteLead(mode){
  if(!CURRENT)return;
  const id=CURRENT.id;
  closeDeleteModal();
  try{
    await api('',{method:'POST',body:JSON.stringify({action:'delete',id,mode})});
    toast(mode==='purge'?'Demande supprimée définitivement':'Données personnelles anonymisées');
    closeDrawer(); loadList(true); loadDashboard();
  }catch(e){ toast(e.message,true); }
}
function closeDrawer(){ $('#drawer').style.display='none'; document.body.style.overflow=''; CURRENT=null; }
async function saveDetail(){
  if(!CURRENT)return;
  await api('?id='+CURRENT.id,{method:'PATCH',body:JSON.stringify({status:$('#d-status').value,assignee:$('#d-assignee').value,internal_notes:$('#d-notes').value})});
  toast('Demande mise à jour'); openDetail(CURRENT.id); loadList(true); loadDashboard();
}
async function addComment(){
  const v=$('#d-cmt').value.trim(); if(!v||!CURRENT)return;
  await api('',{method:'POST',body:JSON.stringify({action:'comment',id:CURRENT.id,body:v,author:'admin'})});
  openDetail(CURRENT.id);
}
async function resend(channel,btn){
  btn.disabled=true;
  try{ await api('',{method:'POST',body:JSON.stringify({action:'resend',id:CURRENT.id,channel})}); toast('Renvoi lancé'); openDetail(CURRENT.id); }
  catch(e){ toast(e.message,true); }
  btn.disabled=false;
}

/* ---------- compte ---------- */
async function loadCompte(){
  try{
    const j = await apiAuth({action:'me'});
    USER = { ...(j.user || USER || {}), via: j.via };
    sessionStorage.setItem('df_admin_user', JSON.stringify(USER||{}));
  }catch(e){ /* session peut-être expirée — api() gèrera le 401 */ }
  $('#c-email').textContent = USER?.email || '—';
  $('#c-via').textContent = USER?.via==='token' ? 'Jeton maître (API)' : 'Session utilisateur';
  $('#c-cur').value=''; $('#c-new').value=''; $('#c-new2').value='';
}
async function changePassword(){
  const cur=$('#c-cur').value, n1=$('#c-new').value, n2=$('#c-new2').value;
  if(n1.length<10) return toast('10 caractères minimum',true);
  if(n1!==n2) return toast('Les deux mots de passe ne correspondent pas',true);
  try{
    await apiAuth({action:'change_password',current_password:cur,new_password:n1});
    $('#c-cur').value=''; $('#c-new').value=''; $('#c-new2').value='';
    toast('Mot de passe modifié — autres sessions fermées');
  }catch(e){ toast(e.message,true); }
}

/* ---------- init ---------- */
async function boot(){
  $('#login').style.display='none'; $('#app').style.display='block';
  $('#who').textContent = USER?.email || 'Connecté';
  initHandlers();
  showView('dashboard');
}
function initHandlers(){
  $$('#app aside nav button').forEach(b=>b.onclick=()=>showView(b.dataset.view));
  $('#btn-refresh').onclick=()=>{loadDashboard();toast('Actualisé')};
  $('#btn-search').onclick=()=>loadList(true);
  $('#q').addEventListener('keydown',e=>{if(e.key==='Enter')loadList(true)});
  $('#btn-reset').onclick=()=>{$('#q').value='';$('#f-status').value='';$('#f-type').value='';$('#f-from').value='';$('#f-to').value='';loadList(true)};
  $('#btn-more').onclick=()=>loadList(false);
  $('#btn-csv').onclick=exportCsv;
  $('#btn-test').onclick=testConnections;
  $('#btn-logout').onclick=logout;
  $('#c-save').onclick=changePassword;
  $('#md-anon').onclick=()=>deleteLead('anonymize');
  $('#md-purge').onclick=()=>deleteLead('purge');
  $('#md-cancel').onclick=closeDeleteModal;
  $('#modal-delete').addEventListener('click',e=>{if(e.target.id==='modal-delete')closeDeleteModal()});
  $('#d-close').onclick=closeDrawer;
  $('#drawer').addEventListener('click',e=>{if(e.target.id==='drawer')closeDrawer()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeDrawer()});
}
async function exportCsv(){
  const p=filters(); p.delete('limit'); p.delete('offset'); p.set('format','csv');
  try{
    const r=await fetch('/api/admin/leads?'+p,{headers:{'Authorization':'Bearer '+TOKEN}});
    if(r.status===401){logout();return}
    if(!r.ok)throw new Error('HTTP '+r.status);
    const blob=await r.blob();
    const a=document.createElement('a'); a.href=URL.createObjectURL(blob);
    a.download='leads-'+new Date().toISOString().slice(0,10)+'.csv'; a.click(); URL.revokeObjectURL(a.href);
    toast('Export CSV téléchargé');
  }catch(e){ toast('Export impossible : '+e.message,true); }
}
async function testConnections(){
  toast('Test des connexions en cours…');
  try{
    const r=await fetch('/api/admin/test',{method:'POST',headers:{'Authorization':'Bearer '+TOKEN,'Content-Type':'application/json'},body:'{"channel":"all"}'});
    const j=await r.json();
    const fmt=x=>x?(x.ok?'✓ OK':'✗ Échec — '+(x.detail||x.status||'')):'—';
    toast('E-mail : '+fmt(j.email)+' · WhatsApp : '+fmt(j.whatsapp), !(j.email?.ok||j.whatsapp?.ok));
  }catch(e){ toast('Test impossible : '+e.message,true); }
}

/* ---------- boot ---------- */
async function doLogin(){
  const email=$('#login-email').value.trim(), password=$('#login-pass').value;
  if(!email||!password){ $('#login-err').textContent='Renseignez email et mot de passe.'; return; }
  $('#btn-login').disabled=true;
  try{
    const j = await apiAuth({action:'login',email,password});
    TOKEN=j.token; USER={...j.user, via:'session'};
    sessionStorage.setItem('df_admin_token',TOKEN);
    sessionStorage.setItem('df_admin_user',JSON.stringify(USER));
    boot();
  }catch(e){
    $('#login-err').textContent = e.message==='Email ou mot de passe incorrect' ? 'Email ou mot de passe incorrect.' : ('Connexion impossible : '+e.message);
  }
  $('#btn-login').disabled=false;
}
$('#btn-login').onclick=doLogin;
$('#login-pass').addEventListener('keydown',e=>{if(e.key==='Enter')doLogin()});
if(TOKEN){ boot().catch(e=>{ $('#login').style.display='flex'; $('#login-err').textContent=e.message; }) }
else { $('#login').style.display='flex'; }
