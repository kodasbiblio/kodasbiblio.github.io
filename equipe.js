// Kodas : partie équipe (Tables, Messages, Stock) branchée sur Supabase.
// Chargé par admin.html : KodasEquipe.start({sb, getMenu, getTables, toast, onTab})
window.KodasEquipe = (() => {
const $ = i => document.getElementById(i);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dt = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
let TODAY = dt(new Date());
const fmt = n => (Math.round((+n||0)*1000)/1000).toLocaleString('fr-FR',{minimumFractionDigits:n%1?1:0,maximumFractionDigits:3})+' DT';
const ago = t => {const m=Math.round((Date.now()-t)/60000);return m<1?"à l'instant":m<60?m+' min':Math.floor(m/60)+' h '+(m%60)+' min'};
const rid = () => Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const ls = {get(k,d){try{const v=localStorage.getItem('kodas-'+k);return v?JSON.parse(v):d}catch{return d}},set(k,v){try{localStorage.setItem('kodas-'+k,JSON.stringify(v))}catch{}}};

let sb, CTX, toast;
const S={tDel:{},mDel:{},msgs:[],msgF:'new',stockF:'all',tab:(t=>t==='gestion'?'tables':t)(ls.get('tab','tables')),me:ls.get('me',''),stock:{},open:null};
const tables=()=>CTX.getTables();
const stockList=()=>Object.entries(S.stock).map(([id,v])=>({id,unit:'',min:0,...v})).sort((a,b)=>a.name.localeCompare(b.name,'fr'));
const writeErr=e=>{toast('Pas enregistré : '+(e?.message||'réessaie'));console.warn(e)};
const chk=async p=>{const {data,error}=await p;if(error)throw error;return data};

// ---------- Supabase ----------
const store={
  async saveStock(id,v){await chk(sb.from('stock').upsert({id,data:v}));S.stock[id]=v;render()},
  async delStock(id){await chk(sb.from('stock').delete().eq('id',id));delete S.stock[id];render()},
};
async function loadStock(){const o={};(await chk(sb.from('stock').select('id,data'))).forEach(r=>o[r.id]=r.data);S.stock=o}
/* deux tables : messages (Réserver) et commandes (l'app) ; une commande a l'id « c12 » ici pour ne pas croiser un message */
const tbl=id=>String(id)[0]==='c'?['commandes',String(id).slice(1)]:['messages',id];
async function loadMsgs(){const q=t=>chk(sb.from(t).select('*').order('created_at',{ascending:false}).limit(200));const [M,C]=await Promise.all([q('messages'),q('commandes')]);
  S.msgs=[...M,...C.map(c=>({...c,kind:'commande',id:'c'+c.id}))];badge()}
const sync=(t,c)=>{$('eqDot').style.background=c;$('eqDot').title=t};
async function loadAll(){
  const d=dt(new Date());if(d!==TODAY)TODAY=d
  try{await Promise.all([loadStock(),loadMsgs()]);sync('Synchronisé','#f4c430')}catch(e){sync('Erreur de synchro','#c0392b');console.warn(e)}
  S.ready=true;render();go();
}
let tmr;const soon=()=>{clearTimeout(tmr);tmr=setTimeout(loadAll,400)};
function live(){
  sb.channel('equipe').on('postgres_changes',{event:'*',schema:'public',table:'stock'},soon)
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'messages'},p=>{ding();toast('Nouveau : '+(KIND[p.new?.kind]||'message')+' de '+(p.new?.name||'client'));soon()})
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'commandes'},p=>{ding();toast('Nouvelle commande de '+(p.new?.name||'client'));soon()})
    .on('postgres_changes',{event:'*',schema:'public',table:'commandes'},soon)
    .on('postgres_changes',{event:'UPDATE',schema:'public',table:'messages'},soon)
    .on('postgres_changes',{event:'DELETE',schema:'public',table:'messages'},soon)
    .subscribe(s=>{if(s==='SUBSCRIBED')sync('En direct','#f4c430')});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')loadAll()});
  setInterval(loadAll,60000);
}

// ---------- nav ----------
const IC={musique:'<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',horaires:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',infos:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',reglages:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 16l5-5 4 4 3-3 6 6"/><circle cx="16" cy="9" r="1.5"/>',messages:'<path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5 4V6a1 1 0 0 1 1-1z"/><path d="M8 10h8M8 13h5"/>',tables:'<path d="M3 9h18M5 9v10M19 9v10M8 5h8l2 4H6z"/>',carte:'<path d="M5 3v18M5 8h4V3M15 3c-2 0-3 3-3 6s1 4 3 4v8M15 3c2 0 3 3 3 6s-1 4-3 4"/>',offres:'<path d="M20 12l-8 8-9-9V3h8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',stock:'<path d="M3 7l9-4 9 4-9 4zM3 7v10l9 4 9-4V7M12 11v10"/>',gestion:'<path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'};
const TABS=[['tables','Tables'],['messages','Messages'],['carte','La carte'],['offres','Offres'],['stock','Stock'],['horaires','Horaires'],['infos','Page Infos'],['reglages',"Accueil de l'app"],['musique','Musique TV 2']];
const shown=()=>S.msgs;
const msgs=()=>shown().filter(m=>m.kind!=='commande'); // onglet Messages : seulement ce qui vient de #reserver (réservations, messages)
const unread=()=>msgs().filter(m=>m.status==='new').length;
const toAccept=()=>shown().filter(m=>m.kind==='commande'&&m.order_status==='sent').length; // pastille sur Tables : commandes de l'app à accepter
function badge(){const n=unread();document.title=(n?'('+n+') ':'')+'Kodas Team';try{n?navigator.setAppBadge?.(n):navigator.clearAppBadge?.()}catch{}}
function nav(){const sw=$('pushSw');if(sw){const p=pushState();sw.checked=p==='on';sw.parentNode.hidden=p==='none'}
const TT=TABS,MORE=TABS.slice(5),on=k=>S.tab===k;$('bnav').style.gridTemplateColumns=`repeat(6,minmax(0,1fr))`;$('moreList').innerHTML=MORE.map(([k,l])=>`<button data-tab="${k}" class="${on(k)?'on':''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg><span>${l}</span></button>`).join('');$('bnav').innerHTML=TT.map(([k,l],i)=>`<button data-tab="${k}" class="${on(k)?'on':''}${i>4?' x':''}" aria-label="${l}">${(k==='messages'?unread():k==='tables'?toAccept():0)?`<i class="bdg">${k==='messages'?unread():toAccept()}</i>`:''}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg><span>${l}</span></button>`).join('')+`<button data-more class="${MORE.some(([k])=>on(k))?'on':''}" aria-label="Plus" aria-haspopup="dialog"><svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg><span>Plus</span></button>`+`<button class="fold" data-fold aria-label="${document.documentElement.classList.contains('fold')?'Ouvrir':'Fermer'} le menu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 10l-2 2 2 2"/></svg><span>Réduire</span></button>`}

// ---------- calculs ----------
const lowStock=()=>stockList().filter(s=>typeof s.qty==='number'&&s.qty<=s.min);

// ---------- vues ----------
const V={};
/* commandes de l'app encore à accepter ou en préparation : elles colorent la tuile de leur table */
const appOrders=()=>shown().filter(m=>m.kind==='commande'&&['sent','preparing'].includes(m.order_status)).sort((a,b)=>new Date(a.created_at)-new Date(b.created_at));
const appTable=m=>{const d=m.data||{};return d.at||knownTable(d)}; // acceptée : la table choisie ; sinon celle tapée par le client
const appFor=t=>{const A=appOrders().filter(m=>appTable(m)===t);return A.find(m=>m.order_status==='sent')||A[0]};
const first=n=>String(n||'Client').split(' ')[0];
const appCard=m=>{const d=m.data||{};return `<div class="acard" id="o-${m.id}"><p class="ahd"><b>${esc(m.name||'Client')}</b> · ${esc(appTable(m)||(d.mode==='sur place'?(d.table?'table '+d.table:'sur place'):'à emporter'))} · ${fmt(d.total)}<small>${esc(when(m.created_at))}</small></p>
  <ul class="alist">${(d.items||[]).map(i=>{const u=CTX.pic?.(i.n);return `<li>${u?`<img class="apic" src="${esc(u)}" alt="" loading="lazy">`:''}<b>${esc(i.q)} ×</b> ${esc(i.n)}</li>`}).join('')}</ul>${d.note?`<p class="note">${esc(d.note)}</p>`:''}<div class="aact">${ordAct(m)}</div></div>`};
const GO='<span class="tgo" aria-hidden="true"><svg class="chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg><svg class="plus" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></span>';
/* état d'une tuile : à accepter (jaune) → en préparation (crème) → libre */
const tileHtml=t=>{const a=appFor(t),k=a?.order_status,sel=t===S.open?' sel':'';
  const [cls,lab,amt]=k==='sent'?['st-acc','À accepter · '+esc(first(a.name)),fmt(a.data?.total)]:k==='preparing'?['st-prep','En préparation',fmt(a.data?.total)]:['','Libre',''];
  if(!a)return `<div class="tbl"><span class="n">${esc(t)}</span><span class="s">Libre</span></div>`; // vide : rien à ouvrir
  return `<button class="tbl ${cls}${sel}" data-table="${esc(t)}">${GO}<span class="n">${esc(t)}</span>${amt?`<span class="amt">${amt}</span>`:''}<span class="s">${lab}</span></button>`};
/* commande de l'app sans table reconnue (à emporter…) : sa propre tuile jaune ; la toucher fait choisir la table en acceptant */
const orphanHtml=m=>{const d=m.data||{};return `<button class="tbl st-acc" id="o-${m.id}" data-macc="${m.id}">${GO}<span class="n">${d.mode==='sur place'?'Sur place':'À emporter'}</span><span class="amt">${fmt(d.total)}</span><span class="s">À accepter · ${esc(first(m.name))}</span></button>`};
V.tables=()=>{
  const T=tables();
  const orph=appOrders().filter(m=>m.order_status==='sent'&&!T.includes(appTable(m)));
  return `<div class="vhd"><h2>Tables</h2>${CTX.setTables?`<button class="tedit${S.tEdit?' on':''}" id="tEdit">${S.tEdit?'✓ Terminé':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/></svg>Modifier les tables'}</button>`:''}</div>
  ${'<p class="legend"'+(S.tEdit?' style="visibility:hidden"':'')+'><span><i class="l-free"></i>Libre</span><span><i class="l-acc"></i>À accepter</span><span><i class="l-prep"></i>En préparation</span></p>'}
  <div class="tables${S.tEdit?' editing':''}">${S.tEdit&&CTX.setTables?tables().map(tTile).join('')+'<button class="tbl add" id="tAdd"><span class="n">+ Ajouter</span><span class="s">une table</span></button>':orph.map(orphanHtml).join('')+T.map(tileHtml).join('')}</div>`;
};
/* mode « Modifier les tables » (patron) : poignée pour déplacer, corbeille → « Annuler 5s » avec fond qui se vide, puis suppression */
const DEL_MS=5000,left=p=>Math.max(0,p.at-Date.now());
const tTile=t=>{const p=S.tDel[t],n=`<span class="n">${esc(t)}</span>`;
  return p?`<div class="tbl del" data-name="${esc(t)}" style="--d:${left(p)-DEL_MS}ms">${n}<button class="tundo" data-tundo="${esc(t)}">Annuler <b data-at="${p.at}">${Math.ceil(left(p)/1000)}s</b></button></div>`
  :`<div class="tbl" data-name="${esc(t)}"><span class="n" data-tren="${esc(t)}" contenteditable="plaintext-only" spellcheck="false" title="Toucher pour renommer">${esc(t)}</span><div class="tact"><span class="tmove" data-tmove title="Glisser pour déplacer" aria-label="Déplacer ${esc(t)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/></svg></span><button class="tview" data-table="${esc(t)}" aria-label="Ouvrir ${esc(t)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg></button><button class="tbin" data-tdel="${esc(t)}" aria-label="Supprimer ${esc(t)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3"/></svg></button></div></div>`};
function delTable(t){
  if(tables().filter(x=>!S.tDel[x]).length<2){toast('Garde au moins une table');return}
  S.tDel[t]={at:Date.now()+DEL_MS,id:setTimeout(()=>{delete S.tDel[t];CTX.setTables(tables().filter(x=>x!==t)).then(render,writeErr)},DEL_MS)};
  tick();render()}
/* compte à rebours des « Annuler Xs » (tables et messages) */
const tick=()=>{if(!S.tTick)S.tTick=setInterval(()=>{if(!Object.keys(S.tDel).length&&!Object.keys(S.mDel).length){clearInterval(S.tTick);S.tTick=0;return}
  document.querySelectorAll('b[data-at]').forEach(b=>b.textContent=Math.ceil(left({at:+b.dataset.at})/1000)+'s')},200)};
/* message : « Supprimer » → « Annuler 5s » avec fond qui se vide, puis suppression */
function delMsg(id){S.mDel[id]={at:Date.now()+DEL_MS,id:setTimeout(async()=>{delete S.mDel[id];try{const [t,r]=tbl(id);await chk(sb.from(t).delete().eq('id',r));S.msgs=S.msgs.filter(m=>m.id!=id);badge()}catch(er){writeErr(er)}render()},DEL_MS)};tick();render()}
V.stock=()=>{
  const l=stockList(),low=lowStock(),f=S.stockF==='low'&&low.length?'low':'all',shown=f==='low'?low:l;
  const row=s=>{const bas=typeof s.qty==='number'&&s.qty<=s.min;
    return `<div class="row"><div class="grow"><div class="stname">${esc(s.name)}${bas?' <span class="tag red">Bas</span>':''}</div><small>${typeof s.qty==='number'?'alerte à '+s.min+(s.unit?' '+esc(s.unit):''):'Pas encore compté'} · <a href="#" class="stedit" data-stedit="${esc(s.id)}">modifier</a></small></div>
   <div class="qty"><button data-st="${esc(s.id)}" data-d="-1" aria-label="Moins">−</button><input style="width:64px;text-align:center;padding:8px 4px" inputmode="decimal" data-stv="${esc(s.id)}" value="${typeof s.qty==='number'?s.qty:''}" placeholder="?" aria-label="Quantité ${esc(s.name)}"><button data-st="${esc(s.id)}" data-d="1" aria-label="Plus">+</button></div></div>`};
  return `<div class="vhd"><h2>Stock</h2><button class="stadd" id="stAdd">+ Ajouter</button></div>
  ${low.length?`<div class="card stalert"><b class="low">À racheter (${low.length}) : </b>${low.map(s=>esc(s.name)).join(', ')}</div>`:''}
  ${l.length?`<div class="chips" style="margin-bottom:10px"><button data-stf="all" class="${f==='all'?'on':''}">Tout (${l.length})</button><button data-stf="low" class="${f==='low'?'on':''}">À racheter (${low.length})</button></div>`:''}
  <div class="card">${shown.map(row).join('')||'<p class="note">Aucun article. Clique sur « + Ajouter » pour commencer.</p>'}</div>`;
};
const KIND={reservation:'Réservation',message:'Message',commande:'Commande'};
const when=t=>{const d=new Date(t),m=Math.round((Date.now()-d)/60000);return m<60?ago(+d):d.toLocaleString('fr-FR',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})};
const pushState=()=>!('Notification' in window)||!('serviceWorker' in navigator)||!('PushManager' in window)?'none':Notification.permission==='granted'&&ls.get('push',false)?'on':Notification.permission==='denied'?'denied':'off';
/* commande de l'app : Accepter / Refuser, puis Prête ; le client voit chaque étape sur son téléphone */
const ordAct=m=>{const d=m.data||{},st=m.order_status||(d.order_id?'preparing':'sent');
  return st==='sent'?`<div class="btns" style="margin-bottom:8px"><button class="acc" data-macc="${m.id}">Accepter</button><button class="dan" data-mref="${m.id}">Refuser</button></div>`
  :st==='preparing'?`<button class="aready" data-mready="${m.id}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>Commande prête</button>`
  :`<p class="note">${st==='ready'?'✓ Prête, le client est prévenu':'Refusée, le client est prévenu'}</p>`};
V.messages=()=>{
  const M=msgs(),list=S.msgF==='new'?M.filter(m=>m.status!=='done'):M;
  const card=m=>{const p=S.mDel[m.id],items=`<p style="white-space:pre-wrap;margin:8px 0">${esc(m.body)}</p>`;
    return `<div id="m-${m.id}" class="card mcard ${m.status}${p?' del" style="--d:'+(left(p)-DEL_MS)+'ms':''}">
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="tag ${m.status==='new'?'red':''}">${m.status==='new'?'Nouveau':m.status==='done'?'Traité':'Lu'}</span><b>${esc(KIND[m.kind]||m.kind)}</b><span class="note" style="margin-inline-start:auto">${esc(when(m.created_at))}</span></div>
      <h3 style="margin:8px 0 0">${esc(m.name||'Client')} ${m.phone?`<small class="note">· ${esc(m.phone)}</small>`:''}</h3>
      ${items}
      ${p?`<button class="tundo" data-mundo="${m.id}">Annuler <b data-at="${p.at}">${Math.ceil(left(p)/1000)}s</b></button>`:`<div class="btns">${m.phone?`<a class="ebtn" data-mread="${m.id}" href="tel:${esc(m.phone)}">Appeler</a>`:''}
      ${m.status!=='done'?`<button class="pri" data-mst="done" data-mid="${m.id}">Traité ✓</button>`:`<button data-mst="read" data-mid="${m.id}">Remettre à traiter</button>`}
      <button class="dan" data-mdel="${m.id}">Supprimer</button></div>`}</div>`};
  return `<div class="vhd"><h2>Messages</h2></div>
  <div class="chips" style="margin-bottom:10px"><button data-mf="new" class="${S.msgF==='new'?'on':''}">À traiter (${M.filter(m=>m.status!=='done').length})</button><button data-mf="all" class="${S.msgF==='all'?'on':''}">Tous (${M.length})</button></div>
  ${list.length?list.map(card).join(''):'<p class="note">Aucun message pour le moment. Les réservations et messages envoyés depuis « Réserver » arrivent ici.</p>'}`;
};
function guessTable(d){const T=tables();if(d.mode!=='sur place')return T.find(t=>/emport/i.test(t))||'À emporter';const n=String(d.table||'').trim();if(!n)return T[0];return T.find(t=>t.toLowerCase()===n.toLowerCase())||T.find(t=>(t.match(/\d+/)||[])[0]===n.replace(/\D/g,''))||T[0]}
function tableSheet(m){
  const d=m.data||{},T=[...new Set([...tables(),'À emporter'])],g=guessTable(d);
  $('eqSheetIn').innerHTML=`<h2>Accepter la commande</h2><p class="note">Commande de ${esc(m.name||'client')} · ${fmt(d.total)}</p>
  <label class="note">Table</label><select id="mcT">${T.map(t=>`<option ${t===g?'selected':''}>${esc(t)}</option>`).join('')}</select>
  <div class="btns" style="margin-top:14px"><button class="pri" id="mcOk">Accepter</button><button id="mcNo">Fermer</button></div>`;
  $('eqSheet').classList.add('on');
  $('mcNo').onclick=()=>$('eqSheet').classList.remove('on');
  $('mcOk').onclick=async()=>{
    try{await accept(m,$('mcT').value);$('eqSheet').classList.remove('on');toast('Acceptée · '+$('mcT').value)}catch(e){writeErr(e)}
  };
}
/* commande de l'app acceptée : la table choisie est gardée dans data.at */
async function accept(m,t){const patch={status:'read',order_status:'preparing',data:{...m.data,at:t}};const [tb,r]=tbl(m.id);await chk(sb.from(tb).update(patch).eq('id',r));
  const k=S.msgs.findIndex(x=>x.id===m.id);if(k>=0)S.msgs[k]={...S.msgs[k],...patch};badge();render()}
/* commande de l'app : l'équipe l'accepte (→ table, « En préparation » chez le client), puis « Prête » ; ou la refuse */
const knownTable=d=>{if(d.mode!=='sur place')return null;const n=String(d.table||'').trim().toLowerCase();if(!n)return null;
  return tables().find(t=>t.toLowerCase()===n)||tables().find(t=>(t.match(/\d+/)||[])[0]===n.replace(/\D/g,''))||null};
/* refuser : dialogue aux couleurs de l'admin, avec un mot facultatif que le client lit sur son téléphone */
function refuseDlg(m){if(!m)return;let dl=$('refDlg');
  if(!dl){$('eq').insertAdjacentHTML('beforeend',`<dialog class="rdlg" id="refDlg"><form method="dialog"><h2>Refuser la commande ?</h2><p class="note" id="refWho"></p>
    <label class="note" for="refMsg">Un mot pour le client (facultatif)</label><textarea id="refMsg" rows="3" maxlength="300" placeholder="Ex. plus de lait d'amande aujourd'hui, un autre lait ?"></textarea>
    <p class="note">Il verra aussi : « Passe nous voir au comptoir, on trouve une solution ensemble. »</p>
    <div class="btns"><button value="no" class="rno">Garder la commande</button><button value="yes" class="dan rfill">Refuser</button></div></form></dialog>`);dl=$('refDlg');
    dl.addEventListener('click',e=>{if(e.target===dl)dl.close('no')}); // toucher le voile ferme
    dl.addEventListener('close',()=>{const id=dl.dataset.id;if(dl.returnValue==='yes'&&id)setMsg(id,{order_status:'refused',status:'done',reply:$('refMsg').value.trim()||null}).then(()=>toast('Commande refusée, le client est prévenu'))})}
  dl.dataset.id=m.id;dl.returnValue='';$('refMsg').value='';$('refWho').textContent=`${m.name||'Client'} · ${fmt(m.data?.total)}`;dl.showModal();$('refMsg').focus()}
async function setMsg(id,patch){const k=S.msgs.findIndex(m=>m.id==id);try{const [t,r]=tbl(id);await chk(sb.from(t).update(patch).eq('id',r));if(k>=0)S.msgs[k]={...S.msgs[k],...patch};badge();render()}catch(e){writeErr(e)}}
let actx;function ding(){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();const o=actx.createOscillator(),g=actx.createGain();o.connect(g);g.connect(actx.destination);o.frequency.value=880;g.gain.setValueAtTime(.2,actx.currentTime);g.gain.exponentialRampToValueAtTime(.001,actx.currentTime+.6);o.start();o.stop(actx.currentTime+.6)}catch{}}
const b64=s=>{const p='='.repeat((4-s.length%4)%4),r=atob((s+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(r,c=>c.charCodeAt(0))};
async function disablePush(){
  ls.set('push',false);render();
  try{const sub=await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();if(sub){await sb.from('push_subscriptions').delete().eq('endpoint',sub.endpoint);await sub.unsubscribe()}toast('Notifications désactivées')}catch(e){console.warn(e)}
}
async function enablePush(){
  if(pushState()==='denied'){render();toast('Notifications bloquées : autorise-les dans les réglages du navigateur');return}
  if(pushState()==='none'){toast('Notifications impossibles sur ce navigateur');return}
  try{
    const perm=await Notification.requestPermission();if(perm!=='granted'){render();toast('Notifications refusées');return}
    const reg=await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready;
    const C=window.KODAS_SUPABASE,{data:{session}}=await sb.auth.getSession();
    const r=await fetch(C.url.replace(/\/$/,'')+'/functions/v1/notify',{headers:{apikey:C.key,Authorization:'Bearer '+(session?.access_token||C.key)}});
    const {publicKey}=await r.json();if(!publicKey)throw new Error('clé introuvable');
    let sub=await reg.pushManager.getSubscription();
    if(sub&&ls.get('pushkey','')!==publicKey){await sub.unsubscribe();sub=null}
    if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64(publicKey)});
    await chk(sb.from('push_subscriptions').upsert({endpoint:sub.endpoint,data:sub.toJSON(),email:session?.user?.email||null}));
    ls.set('push',true);ls.set('pushkey',publicKey);render();toast('Notifications activées');
  }catch(e){console.warn(e);toast('Activation impossible : '+(e.message||e))}
}

// ---------- table ----------
function openTable(t){S.detAnim=!$('tDet');S.open=t;sheet();$('tDet')?.scrollIntoView({block:'nearest',behavior:'smooth'})}
const markSel=()=>document.querySelectorAll('.eq .tbl').forEach(b=>b.classList.toggle('sel',b.dataset.table===S.open));
/* détail d'une table : ordinateur → déplié sous la ligne de la table, dans la grille ; téléphone/tablette → panneau plein écran avec flèche retour */
const INL=matchMedia('(min-width:1024px)');
function placeDet(){const tile=[...document.querySelectorAll('.eq .tables>.tbl')].find(b=>b.dataset.table===S.open);if(!tile)return null;
  let last=tile;while(last.nextElementSibling?.classList.contains('tbl')&&last.nextElementSibling.offsetTop===tile.offsetTop)last=last.nextElementSibling;
  last.insertAdjacentHTML('afterend',`<div class="tdet${S.detAnim?' anim':''}" id="tDet"></div>`);S.detAnim=false; /* animation seulement à l'ouverture, pas quand la grille est redessinée (retour sur l'onglet, temps réel…) */return $('tDet')}
function sheet(){
  if(S.open&&!appFor(S.open))S.open=null; // commande prête ou refusée : la table redevient libre, son détail se ferme
  markSel();const sh=$('eqSheet'),full=sh.classList.contains('full');
  if(!S.open){$('tDet')?.remove();if(full)sh.classList.remove('on','full');return}
  const T=INL.matches&&S.tab==='tables'&&($('tDet')||placeDet());
  if(!T&&INL.matches){S.open=null;markSel();$('tDet')?.remove();sh.classList.remove('on','full');return} // ordi : jamais le panneau plein écran du téléphone
  if(T){if(full)sh.classList.remove('on','full')}else $('tDet')?.remove();
  const t=S.open,a=appFor(t),ed=CTX.setTables&&tables().includes(t);
  (T||$('eqSheetIn')).innerHTML=`<div class="tk-head"><h2 ${ed?'id="tName" contenteditable="plaintext-only" spellcheck="false" title="Toucher pour renommer"':''}>${esc(t)}</h2>${ed?'<button class="x tren" id="tRen" aria-label="Renommer la table"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/></svg></button>':''}${T?'':'<button class="xc" aria-label="Fermer">✕</button>'}</div>
  ${a?appOrders().filter(m=>appTable(m)===t).map(m=>`<div class="tk-app">${appCard(m)}</div>`).join(''):'<p class="note">Aucune commande en cours.</p>'}${T?'':'<div class="btns"><button id="closeS">Fermer</button></div>'}`;
  if(!T)sh.classList.add('on','full');
}
INL.addEventListener('change',()=>{if(S.open)sheet()});
addEventListener('resize',()=>{clearTimeout(S.rz);S.rz=setTimeout(()=>{if(S.open&&$('tDet')){$('tDet').remove();sheet()}},150)}); // le nombre de colonnes change : on replace le détail sous la bonne ligne
function stockSheet(id){
  const s=id?S.stock[id]:null;
  $('eqSheetIn').innerHTML=`<h2>${s?esc(s.name):'Nouvel article'}<button class="xc" aria-label="Fermer">✕</button></h2>
  <label class="note">Nom</label><input id="seN" autocomplete="off" value="${s?esc(s.name):''}" placeholder="ex. Sucre">
  <div class="grid2" style="margin-top:8px"><div><label class="note">Unité</label><input id="seU" value="${s?esc(s.unit||''):''}" placeholder="kg, pièces…"></div><div><label class="note">Alerte quand ≤</label><input id="seM" inputmode="decimal" value="${s?+s.min||0:0}"></div></div>
  ${s?'':`<div style="margin-top:8px"><label class="note">Quantité actuelle</label><input id="seQ" inputmode="decimal" value="0"></div>`}
  <div class="btns" style="margin-top:14px">${s?'<button class="dan" id="seDel">Supprimer</button>':''}<button class="pri" id="seOk">${s?'Enregistrer':'Ajouter'}</button></div>`;
  $('eqSheet').classList.remove('full');$('eqSheet').classList.add('on'); // pas le plein écran de la fiche table
  if(!s&&INL.matches)$('seN').focus(); // téléphone : pas de clavier d'office, sinon iOS pousse le panneau vers le haut
  $('seOk').onclick=()=>{
    const name=$('seN').value.trim();
    if(!name){$('seN').focus();return}
    const unit=$('seU').value.trim(),min=Math.max(0,num($('seM').value)||0);
    if(s){
      store.saveStock(id,{...s,name,unit,min}).then(()=>{$('eqSheet').classList.remove('on');toast('Enregistré')}).catch(writeErr);
    }else{
      let nid=name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||rid();
      if(S.stock[nid])nid+='-'+rid().slice(-3);
      const qty=Math.max(0,num($('seQ').value)||0);
      store.saveStock(nid,{name,unit,min,qty}).then(()=>{$('eqSheet').classList.remove('on');toast('Ajouté')}).catch(writeErr);
    }
  };
  if(s)$('seDel').onclick=()=>{if(confirm('Supprimer « '+s.name+' » du stock ?'))store.delStock(id).then(()=>{$('eqSheet').classList.remove('on');toast('Supprimé')}).catch(writeErr)};
}

// ---------- rendu ----------
function render(){
  nav();if(!V[S.tab]||S.dragging)return; // pas de re-rendu en plein glisser
  const a=document.activeElement;if(a&&a.closest&&a.closest('#eqView')&&(/INPUT|TEXTAREA/.test(a.tagName)||a.isContentEditable)&&a.type!=='checkbox'&&a.type!=='date')return;
  $('eqView').dataset.tab=S.tab;
  /* tant que le 1er chargement n'est pas fini : loader plutôt que de fausses valeurs (« Libre », 0 DT) */
  if(!S.ready){const ti=`<h2>${TABS.find(([k])=>k===S.tab)?.[1]||''}</h2>`;$('eqView').innerHTML=`<div class="vhd">${ti}</div><div class="ld big" aria-label="Chargement…"><i></i><i></i><i></i></div>`;return}
  $('eqView').innerHTML=V[S.tab]();
  const box=document.querySelector('.eq .tables.editing');if(box)sortable(box);
  const fa=document.activeElement,typing=fa&&(fa.isContentEditable||/INPUT|TEXTAREA/.test(fa.tagName));
  if(S.open&&S.tab==='tables'&&(INL.matches||!typing))sheet(); // téléphone : le panneau suit l'état de la commande, sauf pendant qu'on renomme // la grille vient d'être refaite : on remet le détail déplié
}
/* glisser les tables : SortableJS (tactile + souris, animations), chargé seulement en mode édition */
let Sortable;
async function sortable(box){
  Sortable||=(await import('./vendor/sortable.esm.js')).default;
  if(!box.isConnected)return;
  Sortable.create(box,{handle:'[data-tmove]',draggable:'.tbl[data-name]',animation:220,forceFallback:true,ghostClass:'ghost',fallbackClass:'drag',
    onStart:()=>S.dragging=true,
    // une table supprimée pendant le glisser est encore dans le DOM : on la filtre, sinon elle revient
    onEnd:()=>{S.dragging=false;const T=tables(),L=[...box.querySelectorAll('.tbl[data-name]:not(.drag)')].map(x=>x.dataset.name).filter(n=>T.includes(n));
      if(L.join('\n')!==T.join('\n'))CTX.setTables(L).then(render,er=>{writeErr(er);render()});else render()}});
}
/* notification touchée : #cmd=<id> ou #msg=<id> → onglet, table ouverte, défilement jusqu'à la commande / au message */
function go(){const h=location.hash.match(/^#(cmd|msg)=(.+)$/);if(!h)return;
  const c=h[1]==='cmd',id=(c?'c':'')+h[2],m=S.msgs.find(x=>String(x.id)===id);if(!m)return; // pas encore chargé : réessayé au prochain chargement
  history.replaceState(null,'',location.pathname+(c?'':'#messages'));
  if(c){if(S.tab!=='tables')setTab('tables');const t=appOrders().includes(m)&&appTable(m);if(t&&tables().includes(t)){S.open=t;render()}}
  else{if(S.tab!=='messages')setTab('messages');if(m.status==='done'&&S.msgF!=='all'){S.msgF='all';render()}}
  setTimeout(()=>{const el=$((c?'o-':'m-')+m.id);if(el){el.scrollIntoView({block:'center',behavior:'smooth'});el.classList.add('flash')}},350)}
function setTab(t){S.tab=t;ls.set('tab',t);CTX.onTab(t);$('eqView').innerHTML='';render();scrollTo(0,0)}

// ---------- événements ----------
const num=v=>+String(v).replace(',','.');
function bind(){
  $('bnav').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-fold')){const f=document.documentElement.classList.toggle('fold');ls.set('fold',f);nav();return}
    if(b.hasAttribute('data-more')){$('more').showModal();return}
    setTab(b.dataset.tab)});
  {const d=$('more'),sh=d.firstElementChild;let y0=null,dy=0;
  d.addEventListener('click',e=>{const b=e.target.closest('button');if(e.target===d||b?.hasAttribute('data-close'))d.close();else if(b?.dataset.tab){d.close();setTab(b.dataset.tab)}});
  /* glisser vers le bas pour fermer */
  sh.addEventListener('touchstart',e=>{y0=e.touches[0].clientY;dy=0;sh.style.transition='none'},{passive:true});
  sh.addEventListener('touchmove',e=>{if(y0==null)return;dy=Math.max(0,e.touches[0].clientY-y0);if(e.cancelable)e.preventDefault();sh.style.transform=`translateY(${dy}px)`},{passive:false});
  const end=()=>{sh.style.transition=sh.style.transform='';if(dy>60)d.close();y0=null};sh.addEventListener('touchend',end);sh.addEventListener('touchcancel',end)}
  $('eqWho').addEventListener('click',editName);
  $('pushSw')?.addEventListener('change',e=>e.target.checked?enablePush():disablePush());
  const root=$('eq');
  root.addEventListener('click',async e=>{
    const ml=e.target.closest('[data-mread]');if(ml){const m=S.msgs.find(x=>x.id==ml.dataset.mread);if(m&&m.status==='new')setMsg(m.id,{status:'read'});return}
    const sl=e.target.closest('[data-stedit]');if(sl){e.preventDefault();stockSheet(sl.dataset.stedit);return}
    const b=e.target.closest('button,input[type=checkbox]');if(!b)return;const d=b.dataset;
    if(d.go){setTab(d.go);return}
    if(d.table!==undefined){if(S.open===d.table&&$('tDet')){closeEq();return}openTable(d.table);return} // re-cliquer la table ouverte replie son détail
    if(b.id==='tEdit'){if(S.open)closeEq();S.tEdit=!S.tEdit;render();return} // le détail ouvert se replie : en mode édition les cartes ne s'ouvrent pas
    if(b.id==='tAdd'){let k=tables().length+1;while(tables().includes('Table '+k))k++;const n='Table '+k;CTX.setTables([...tables(),n]).then(()=>{render();
      const el=[...document.querySelectorAll('.tables.editing [data-tren]')].find(x=>x.dataset.tren===n);if(el){el.focus();const g=getSelection();g.selectAllChildren(el);g.collapseToEnd()}},writeErr);return} // nouvelle table : curseur à la fin du nom
    if(d.tdel){delTable(d.tdel);return}
    if(d.tundo){clearTimeout(S.tDel[d.tundo]?.id);delete S.tDel[d.tundo];render();return}
    if(b.id==='tRen'){const h=$('tName');h.focus();const sel=getSelection();sel.selectAllChildren(h);sel.collapseToEnd();return}
    if(b.id==='whoS'){askName(()=>sheet());return}
    if(b.id==='closeS'){S.open=null;sheet();return}
    if(d.st){const s=S.stock[d.st];const q=Math.max(0,(typeof s.qty==='number'?s.qty:0)+ +d.d);store.saveStock(d.st,{...s,qty:q}).catch(writeErr);return}
    if(b.id==='stAdd'){stockSheet();return}
    if(d.stf){S.stockF=d.stf;render();return}
    if(d.mf){S.msgF=d.mf;render();return}
    if(d.macc){const m=S.msgs.find(x=>x.id==d.macc);if(!m)return;const t=knownTable(m.data||{});if(!t){tableSheet(m);return} // table inconnue ou à emporter : on choisit
      b.disabled=true;try{await accept(m,t);toast('Acceptée · '+t)}catch(er){b.disabled=false;writeErr(er)}return}
    if(d.mready){setMsg(d.mready,{order_status:'ready',status:'done'});toast('Le client voit « Prête »');return}
    if(d.mref){refuseDlg(S.msgs.find(x=>x.id==d.mref));return}
    if(d.mst){setMsg(d.mid,{status:d.mst});return}
    if(d.mdel){delMsg(d.mdel);return}
    if(d.mundo){clearTimeout(S.mDel[d.mundo]?.id);delete S.mDel[d.mundo];render();return}
  });
  /* titre du panneau = nom de la table (patron) : la tuile suit pendant la frappe, enregistré en quittant le titre ou avec Entrée */
  const tile=t=>[...document.querySelectorAll('.eq .tbl')].find(b=>b.dataset.table===t);
  root.addEventListener('input',e=>{if(e.target.id!=='tName')return;const n=tile(S.open)?.querySelector('.n');if(n)n.textContent=e.target.textContent.trim()||S.open});
  const isName=t=>t.id==='tName'||t.dataset?.tren!==undefined; // titre du panneau ou nom d'une tuile en mode édition
  root.addEventListener('keydown',e=>{if(isName(e.target)&&e.key==='Enter'){e.preventDefault();e.target.blur()}});
  root.addEventListener('focusout',async e=>{if(!isName(e.target))return;const h=e.target,old=h.id==='tName'?S.open:h.dataset.tren,n=h.textContent.replace(/\s+/g,' ').trim();
    const undo=()=>{h.textContent=old;const x=tile(old)?.querySelector('.n');if(x)x.textContent=old};
    if(!old||!n||n===old){undo();return}
    if(tables().includes(n)){toast(n+' existe déjà');undo();return}
    try{await CTX.setTables(tables().map(t=>t===old?n:t));
      if(S.open===old)S.open=n;render();
      markSel();toast('Renommée en '+n)}catch(er){undo();writeErr(er)}});
  root.addEventListener('change',e=>{
    const t=e.target,d=t.dataset;
    if(d.stv){const s=S.stock[d.stv];if(t.value==='')return;const q=Math.max(0,num(t.value));t.blur();store.saveStock(d.stv,{...s,qty:q}).catch(writeErr);return}
  });
  addEventListener('keydown',e=>{if(e.key==='Escape'&&($('eqSheet').classList.contains('on')||$('tDet')))closeEq()});
}
function closeEq(){S.open=null;markSel();$('tDet')?.remove();$('eqSheet').classList.remove('on','full')}
/* menu du compte : « Modifier » ouvre le profil sur place (prénom, nom, identifiant, email, mot de passe), avec Annuler */
function editName(){
  const P=window.KodasProfile||{},f=$('acName');
  const fld=(id,l,v,t='text',x='')=>`<label>${l}<input id="${id}" type="${t}" value="${esc(v||'')}" ${x}></label>`;
  f.innerHTML=fld('acF','Prénom et nom',[P.first_name,P.last_name].filter(Boolean).join(' '),'text','autocomplete="name"')
    +fld('acU','Identifiant',P.username,'text','autocomplete="username" autocapitalize="none"')+fld('acE','Email',P.email,'email','autocomplete="email" required')
    +fld('acP','Nouveau mot de passe','','password','minlength="6" placeholder="Laisser vide pour garder l\'actuel" autocomplete="new-password"')
    +`<div class="acnb"><button type="button" id="acNo">Annuler</button><button class="pri">Enregistrer</button></div>`;
  f.hidden=false;$('acF').focus();
  const close=()=>{f.hidden=true;f.innerHTML=''};
  f.onsubmit=async e=>{e.preventDefault();
    const v=id=>$(id).value.trim(),N={first_name:v('acF'),last_name:'',username:v('acU').toLowerCase(),email:v('acE').toLowerCase()},pw=$('acP').value;
    const b=f.querySelector('.pri');b.disabled=true;
    const {error}=await sb.rpc('update_profile',{p_first:N.first_name,p_last:N.last_name,p_username:N.username,p_email:N.email});
    if(!error&&N.email!==(P.email||'').toLowerCase())await sb.auth.refreshSession();
    const e2=!error&&pw?(await sb.auth.updateUser({password:pw})).error:null;
    b.disabled=false;if(error||e2){toast('Erreur : '+(error||e2).message);return}
    window.KodasProfile=N;window.KodasSetLogin(N);close();toast('Enregistré')};
  $('acNo').onclick=close;
}
function askName(after){
  const names=ls.get('names',[]);
  $('eqSheetIn').innerHTML=`<div style="display:flex;align-items:center;gap:8px"><h2 style="margin:0;flex:1">Qui utilise ce téléphone ?</h2><button class="x" id="nmNo">✕ Fermer</button></div><p class="note">Ton prénom apparaît sur les commandes et la checklist.</p>
  ${names.length?`<div class="btns" style="margin-bottom:10px">${names.map(n=>`<button data-name="${esc(n)}">${esc(n)}</button>`).join('')}</div>`:''}
  <input id="nm" placeholder="Prénom" value="${esc(S.me)}"><button class="pri" id="nmOk" style="width:100%;margin-top:10px">C'est moi</button>`;
  $('eqSheet').classList.add('on');
  const done=n=>{n=n.trim();if(!n){$('nm').focus();toast('Écris ton prénom');return}S.me=n;ls.set('me',n);ls.set('names',[...new Set([n,...names])].slice(0,6));$('eqWho').textContent=n;$('eqSheet').classList.remove('on');after&&after()};
  $('nmOk').onclick=()=>done($('nm').value);
  $('nmNo').onclick=()=>{$('eqSheet').classList.remove('on');after&&after()};
  $('eqSheetIn').querySelectorAll('[data-name]').forEach(x=>x.onclick=()=>done(x.dataset.name));
}

return {
  start(ctx){document.documentElement.classList.toggle('fold',ls.get('fold',false));sb=ctx.sb;CTX=ctx;toast=ctx.toast;if(!TABS.some(([k])=>k===S.tab))S.tab='tables';ctx.onTab(S.tab);if(location.hash==='#messages'){S.tab='messages';ctx.onTab('messages')}addEventListener('hashchange',()=>{if(location.hash==='#messages')setTab('messages');else go()});if(!S.me&&ctx.me)S.me=ctx.me;if(S.me)$('eqWho').textContent=S.me;bind();render();loadAll();live()},
  stock:()=>S.stock,
  /* avant même que Supabase soit chargé (admin.html, si une session et un rôle sont connus) : menu + loader tout de suite */
  pre(){CTX={};const g=!V[S.tab];$('eq').hidden=g;$('gestion').hidden=!g;render()},
  setMe:n=>{if(n){S.me=n;ls.set('me',n);$('eqWho').textContent=n}},
  refresh:()=>render(),close:closeEq,go:t=>setTab(t)
};
})();
