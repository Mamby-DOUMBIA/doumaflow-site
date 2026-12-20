const $ = s => document.querySelector(s);
let TOKEN = sessionStorage.getItem('df_admin_token') || '';
let STATUS_FR = {};

function toast(m){const t=$('#toast');t.textContent=m;t.style.display='block';setTimeout(()=>t.style.display='none',3000)}
async function api(path, opts={}){
  const r = await fetch('/api/admin/leads'+path, {...opts, headers:{'Authorization':'Bearer '+TOKEN,'Content-Type':'application/json',...(opts.headers||{})}});
  if(r.status===401){logout();throw new Error('unauthorized')}
  if(!r.ok){const j=await r.json().catch(()=>({}));throw new Error(j.error||('HTTP '+r.status))}
  return r.json();
}
function esc(s){return String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
const fmtD = d => d?new Date(d).toLocaleString('fr-FR',{timeZone:'Africa/Bamako'}):'—';
const badge = (v,cls='') => `<span class="badge ${cls} st-${esc(v)}">${esc(STATUS_FR[v]||v||'—')}</span>`;
const chan = s => `<span class="badge st-${esc(s)}">${esc(s||'—')}</span>`;

function logout(){sessionStorage.removeItem('df_admin_token');TOKEN='';location.reload()}

async function loadStats(){
  try{
    const s = await api('?stats=1');
    const items=[['Total',s.total],['Aujourd\u2019hui',s.today],['7 jours',s.week],['Nouvelles',s.byStatus.new],['En cours',s.byStatus.in_progress],['En attente',s.byStatus.waiting],['Traitées',s.byStatus.done+s.byStatus.converted],['Rejetées',s.byStatus.rejected+s.byStatus.archived]];
    $('#cards').innerHTML = items.map(([k,v])=>`<div class="card"><b>${v}</b><span>${k}</span></div>`).join('');
  }catch(e){}
}

async function loadList(){
  const p = new URLSearchParams();
  if($('#f-status').value)p.set('status',$('#f-status').value);
  if($('#f-type').value)p.set('form_type',$('#f-type').value);
  if($('#q').value)p.set('q',$('#q').value);
  if($('#f-from').value)p.set('from',$('#f-from').value+'T00:00:00Z');
  if($('#f-to').value)p.set('to',$('#f-to').value+'T23:59:59Z');
  const {leads,statuses}=await api('?'+p);
  STATUS_FR=statuses||STATUS_FR;
  const sel=$('#f-status');
  if(sel.options.length<=1)Object.entries(STATUS_FR).forEach(([k,v])=>sel.insertAdjacentHTML('beforeend',`<option value="${k}">${v}</option>`));
  $('#rows').innerHTML = leads.map(l=>`<tr data-id="${l.id}">
    <td class="small">${esc(l.reference)}</td><td class="small">${fmtD(l.created_at)}</td>
    <td><b>${esc(l.name)}</b><br><span class="mut">${esc(l.company)}</span></td>
    <td class="small">${esc(l.email)}<br><span class="mut">${esc(l.phone||'')}</span></td>
    <td class="small">${esc(l.form_type)}</td><td>${badge(l.status)}</td>
    <td>${chan(l.email_status)}</td><td>${chan(l.whatsapp_status)}</td></tr>`).join('')||'<tr><td colspan="8" class="mut">Aucune demande</td></tr>';
  document.querySelectorAll('#rows tr[data-id]').forEach(tr=>tr.onclick=()=>openDetail(tr.dataset.id));
}

async function openDetail(id){
  const {lead,attempts,comments,statuses}=await api('?id='+id);
  STATUS_FR=statuses||STATUS_FR;
  const f=lead.fields||{};
  const kv=[['Référence',lead.reference],['Type',lead.form_type],['Langue',lead.locale],['Nom',lead.name],['Entreprise',lead.company],['Email',lead.email],['Téléphone',lead.phone],['Taille',f.size],['Objet',f.subject],['Page',lead.page_url],['Reçu le',fmtD(lead.created_at)]];
  $('#panel').innerHTML=`
    <button id="d-close" style="float:right">✕</button>
    <h2 style="margin-top:0">${esc(lead.name)} — ${esc(lead.company)}</h2>
    <div class="kv">${kv.map(([k,v])=>`<b>${k}</b><span>${esc(v||'—')}</span>`).join('')}</div>
    ${lead.need?`<p style="white-space:pre-wrap;background:#f8fbfa;padding:12px;border-radius:8px">${esc(lead.need)}</p>`:''}
    <h3>Traitement</h3>
    <div class="bar">
      <select id="d-status">${Object.entries(STATUS_FR).map(([k,v])=>`<option value="${k}" ${k===lead.status?'selected':''}>${v}</option>`).join('')}</select>
      <input id="d-assignee" placeholder="Assigné à" value="${esc(lead.assignee||'')}" size="14">
      <button id="d-save" class="primary">Enregistrer</button>
    </div>
    <textarea id="d-notes" placeholder="Notes internes…" style="width:100%;min-height:70px">${esc(lead.internal_notes||'')}</textarea>
    <h3>Notifications</h3>
    <div class="bar">
      <span class="small">E-mail admin : ${chan(lead.email_status)}</span>
      <span class="small">Accusé visiteur : ${chan(lead.ack_status)}</span>
      <span class="small">WhatsApp : ${chan(lead.whatsapp_status)}</span>
    </div>
    <div class="bar">
      <button data-chan="email_admin">Renvoyer e-mail</button>
      <button data-chan="email_ack">Renvoyer accusé</button>
      <button data-chan="whatsapp_admin">Renvoyer WhatsApp</button>
    </div>
    <h3 style="font-size:13px">Historique des envois</h3>
    ${attempts.map(a=>`<div class="att ${a.status}">${fmtD(a.created_at)} — ${esc(a.channel)} : <b>${esc(a.status)}</b> ${a.detail?`<span class="mut">(${esc(a.detail)})</span>`:''}</div>`).join('')||'<p class="mut small">Aucune tentative</p>'}
    <h3>Commentaires</h3>
    <div id="d-comments">${comments.map(c=>`<div class="cmt"><b>${esc(c.author)}</b> <span class="mut small">${fmtD(c.created_at)}</span><br>${esc(c.body)}</div>`).join('')||'<p class="mut small">Aucun</p>'}</div>
    <div class="bar" style="margin-top:8px"><input id="d-cmt" placeholder="Ajouter un commentaire" style="flex:1"><button id="d-addcmt">Ajouter</button></div>`;
  $('#detail').style.display='flex';
  $('#d-close').onclick=()=>$('#detail').style.display='none';
  $('#d-save').onclick=async()=>{await api('?id='+id,{method:'PATCH',body:JSON.stringify({status:$('#d-status').value,assignee:$('#d-assignee').value,internal_notes:$('#d-notes').value})});toast('Enregistré');openDetail(id);loadList();loadStats()};
  document.querySelectorAll('[data-chan]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await api('',{method:'POST',body:JSON.stringify({action:'resend',id,channel:b.dataset.chan})});toast('Renvoi lancé');openDetail(id)}catch(e){toast(e.message)}b.disabled=false});
  $('#d-addcmt').onclick=async()=>{const v=$('#d-cmt').value.trim();if(!v)return;await api('',{method:'POST',body:JSON.stringify({action:'comment',id,body:v})});openDetail(id)};
}

async function init(){
  $('#btn-login').onclick=async()=>{TOKEN=$('#token').value.trim();try{await api('?stats=1');sessionStorage.setItem('df_admin_token',TOKEN);boot()}catch(e){$('#login-err').textContent='Jeton invalide ou service indisponible.'}};
  $('#btn-logout').onclick=logout;
  $('#btn-search').onclick=()=>loadList();
  $('#btn-csv').onclick=async()=>{const p=new URLSearchParams();const map={status:$('#f-status').value,form_type:$('#f-type').value,q:$('#q').value,from:$('#f-from').value,to:$('#f-to').value};for(const[k,v]of Object.entries(map))if(v)p.set(k,v);if(p.get('from'))p.set('from',p.get('from')+'T00:00:00Z');if(p.get('to'))p.set('to',p.get('to')+'T23:59:59Z');try{const r=await fetch('/api/admin/leads?format=csv&'+p,{headers:{'Authorization':'Bearer '+TOKEN}});if(r.status===401){logout();return}if(!r.ok)throw new Error('HTTP '+r.status);const blob=await r.blob();const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='leads-'+new Date().toISOString().slice(0,10)+'.csv';a.click();URL.revokeObjectURL(a.href);toast('Export téléchargé')}catch(e){toast('Export impossible : '+e.message)}};
  $('#btn-test').onclick=async()=>{toast('Test en cours…');const r=await fetch('/api/admin/test',{method:'POST',headers:{'Authorization':'Bearer '+TOKEN,'Content-Type':'application/json'},body:'{"channel":"all"}'});const j=await r.json();toast('E-mail: '+(j.email?.ok?'OK':'ÉCHEC')+' · WhatsApp: '+(j.whatsapp?.ok?'OK':'ÉCHEC / non configuré'))};
}

async function boot(){
  $('#login').style.display='none';
  init();
  try{await loadStats()}catch(e){toast('Chargement impossible : '+e.message)}
  try{await loadList()}catch(e){}
}

// Si un jeton est déjà en session, on démarre directement.
if(TOKEN){boot()}else{$('#login').style.display='block';init()}
