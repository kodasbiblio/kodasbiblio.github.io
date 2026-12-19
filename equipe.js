// Kodas : partie équipe (Tables, Caisse, Stock, Journée) branchée sur Supabase.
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
const DEF_TASKS=['Ouvrir la salle et allumer les lumières','Machine à café chaude + test express','Vitrine remplie (cookies, viennoiseries)','Photo de la vitrine pour la story','Fond de caisse compté','Wifi + prises coworking vérifiées','Tables essuyées à la fermeture','Caisse comptée et notée'];

let sb, CTX, toast;
const S={histC:{},tDel:{},msgs:[],msgF:'new',tab:ls.get('tab','tables'),cat:null,me:ls.get('me',''),orders:[],stock:{},day:null,caisseDay:TODAY,caisseOrders:null,open:null,cart:null};
const menu=()=>CTX.getMenu(), tables=()=>CTX.getTables();
const stockList=()=>Object.entries(S.stock).map(([id,v])=>({id,unit:'',min:0,...v})).sort((a,b)=>a.name.localeCompare(b.name,'fr'));
const dayData=()=>S.day||{tasks:DEF_TASKS.map(t=>({t,done:false})),notes:'',fond:0,dep:[]};
const writeErr=e=>{toast('Pas enregistré : '+(e?.message||'réessaie'));console.warn(e)};
const chk=async p=>{const {data,error}=await p;if(error)throw error;return data};

// ---------- Supabase ----------
const store={
  async saveOrder(o){await chk(sb.from('orders').upsert({id:o.id,day:o.day,data:o}));const k=S.orders.findIndex(x=>x.id===o.id);k<0?S.orders.push(o):S.orders[k]=o;render()},
  async delOrder(id){await chk(sb.from('orders').delete().eq('id',id));S.orders=S.orders.filter(o=>o.id!==id);render()},
  async saveStock(id,v){await chk(sb.from('stock').upsert({id,data:v}));S.stock[id]=v;render()},
  async delStock(id){await chk(sb.from('stock').delete().eq('id',id));delete S.stock[id];render()},
  async saveDay(v){await chk(sb.from('days').upsert({day:TODAY,data:v}));S.day=v;render()}
};
async function loadOrders(){S.orders=(await chk(sb.from('orders').select('data').eq('day',TODAY))).map(r=>r.data)}
async function loadStock(){const o={};(await chk(sb.from('stock').select('id,data'))).forEach(r=>o[r.id]=r.data);S.stock=o}
async function loadDay(){const r=await chk(sb.from('days').select('data').eq('day',TODAY));S.day=r[0]?.data||null}
async function loadMsgs(){S.msgs=await chk(sb.from('messages').select('*').order('created_at',{ascending:false}).limit(200));badge()}
async function loadCaisse(){S.caisseOrders=S.caisseDay===TODAY?null:(await chk(sb.from('orders').select('data').eq('day',S.caisseDay))).map(r=>r.data);render()}
const sync=(t,c)=>{const e=$('eqSync');if(e){e.textContent=t;$('eqDot').style.background=c}};
async function loadAll(){
  const d=dt(new Date());if(d!==TODAY){TODAY=d;S.caisseDay=d}
  try{await Promise.all([loadOrders(),loadStock(),loadDay(),loadMsgs(),loadCode()]);sync('Synchronisé','#f4c430')}catch(e){sync('Erreur de synchro','#c0392b');console.warn(e)}
  S.ready=true;render();
}
let tmr;const soon=()=>{clearTimeout(tmr);tmr=setTimeout(loadAll,400)};
function live(){
  sb.channel('equipe').on('postgres_changes',{event:'*',schema:'public',table:'orders'},soon)
    .on('postgres_changes',{event:'*',schema:'public',table:'stock'},soon)
    .on('postgres_changes',{event:'*',schema:'public',table:'days'},soon)
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'messages'},p=>{if(waWait(p.new)){soon();return}ding();toast('Nouveau : '+(KIND[p.new?.kind]||'message')+' de '+(p.new?.name||'client'));soon()})
    .on('postgres_changes',{event:'UPDATE',schema:'public',table:'messages'},soon)
    .on('postgres_changes',{event:'DELETE',schema:'public',table:'messages'},soon)
    .subscribe(s=>{if(s==='SUBSCRIBED')sync('En direct','#f4c430')});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')loadAll()});
  setInterval(loadAll,60000);
}

// ---------- nav ----------
const IC={messages:'<path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5 4V6a1 1 0 0 1 1-1z"/><path d="M8 10h8M8 13h5"/>',tables:'<path d="M3 9h18M5 9v10M19 9v10M8 5h8l2 4H6z"/>',caisse:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M7 7V4h10v3M7 12h4M7 16h10"/>',stock:'<path d="M3 7l9-4 9 4-9 4zM3 7v10l9 4 9-4V7M12 11v10"/>',journee:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8 15l2 2 4-4"/>',gestion:'<path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'};
const TABS=[['tables','Tables'],['messages','Messages'],['caisse','Caisse'],['stock','Stock'],['journee',"Aujourd'hui"],['stock','Stock'],['gestion','Réglages']];
function waWait(m){return !!(m?.data?.wa&&!m.data.ok)} // commande WhatsApp pas encore collée dans l'admin : invisible
const shown=()=>S.msgs.filter(m=>!waWait(m));
const unread=()=>shown().filter(m=>m.status==='new').length;
const toAccept=()=>shown().filter(m=>m.kind==='commande'&&m.order_status==='sent').length; // pastille sur Tables : commandes de l'app à accepter
function badge(){const n=unread();document.title=(n?'('+n+') ':'')+'Kodas Team';try{n?navigator.setAppBadge?.(n):navigator.clearAppBadge?.()}catch{}}
function nav(){const TT=TABS.filter(([k])=>CTX.staffOnly?k!=='gestion':k!=='stock'),on=k=>S.tab===k||(k==='gestion'&&S.tab==='stock'&&!CTX.staffOnly);$('bnav').style.gridTemplateColumns=`repeat(${TT.length},minmax(0,1fr))`;$('bnav').innerHTML=TT.map(([k,l])=>`<button data-tab="${k}" class="${on(k)?'on':''}" aria-label="${l}">${(k==='messages'?unread():k==='tables'?toAccept():0)?`<i class="bdg">${k==='messages'?unread():toAccept()}</i>`:''}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg><span>${l}</span></button>`).join('')+`<button class="fold" data-fold aria-label="${document.documentElement.classList.contains('fold')?'Ouvrir':'Fermer'} le menu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 10l-2 2 2 2"/></svg><span>Réduire</span></button>`}

// ---------- calculs ----------
const sum=o=>o.items.reduce((a,i)=>a+i.price*i.qty,0);
const openOrders=()=>S.orders.filter(o=>o.status==='open');
function stats(list){
  const paid=list.filter(o=>o.status==='paid');
  const ca=paid.filter(o=>o.method!=='offert').reduce((a,o)=>a+sum(o),0);
  const by={especes:0,offert:0};paid.forEach(o=>by[o.method]=(by[o.method]||0)+sum(o));
  const it={};paid.forEach(o=>o.items.forEach(i=>{it[i.name]=it[i.name]||{q:0,v:0};it[i.name].q+=i.qty;it[i.name].v+=i.qty*i.price}));
  const top=Object.entries(it).sort((a,b)=>b[1].v-a[1].v);
  return {paid,ca,by,top,n:paid.length,avg:paid.length?ca/Math.max(1,paid.filter(o=>o.method!=='offert').length):0};
}
const lowStock=()=>stockList().filter(s=>typeof s.qty==='number'&&s.qty<=s.min);

// ---------- vues ----------
const V={};
/* commandes de l'app encore à accepter ou en préparation : elles colorent la tuile de leur table */
const appOrders=()=>shown().filter(m=>m.kind==='commande'&&['sent','preparing'].includes(m.order_status)).sort((a,b)=>new Date(a.created_at)-new Date(b.created_at));
const appTable=m=>{const d=m.data||{};return d.order_id&&S.orders.find(o=>o.id===d.order_id)?.table||knownTable(d)}; // acceptée : la table choisie ; sinon celle tapée par le client
const appFor=t=>{const A=appOrders().filter(m=>appTable(m)===t);return A.find(m=>m.order_status==='sent')||A[0]};
const first=n=>String(n||'Client').split(' ')[0];
const appCard=m=>{const d=m.data||{};return `<div class="acard"><p class="ahd"><b>${esc(m.name||'Client')}</b> · ${esc(appTable(m)||(d.mode==='sur place'?(d.table?'table '+d.table:'sur place'):'à emporter'))} · ${fmt(d.total)}<small>${esc(when(m.created_at))}</small></p>
  <p class="note">${(d.items||[]).map(i=>esc(i.q+' × '+i.n)).join(', ')}${d.note?' · '+esc(d.note):''}</p>${ordAct(m)}</div>`};
const GO='<span class="tgo" aria-hidden="true"><svg class="chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg><svg class="plus" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></span>';
/* état d'une tuile, par ordre d'urgence : à accepter (jaune) → en préparation (crème, le papier du ticket) → à encaisser (vert) → libre */
const tileHtml=(t,op)=>{const o=op.find(o=>o.table===t),a=appFor(t),k=a?.order_status,sel=t===S.open?' sel':'',n=o?o.items.reduce((x,i)=>x+i.qty,0):0;
  const [cls,lab,amt]=k==='sent'?['st-acc','À accepter · '+esc(first(a.name)),fmt(a.data?.total)]:k==='preparing'?['st-prep','En préparation',o?fmt(sum(o)):'']:o?['busy',`${n} article${n>1?'s':''} · ${ago(o.createdAt)}`,fmt(sum(o))]:['','Libre',''];
  return `<button class="tbl ${cls}${sel}" data-table="${esc(t)}">${GO}<span class="n">${esc(t)}</span>${amt?`<span class="amt">${amt}</span>`:''}<span class="s">${lab}</span></button>`};
/* commande de l'app sans table reconnue (à emporter…) : sa propre tuile jaune ; la toucher fait choisir la table en acceptant */
const orphanHtml=m=>{const d=m.data||{};return `<button class="tbl st-acc" data-macc="${m.id}">${GO}<span class="n">${d.mode==='sur place'?'Sur place':'À emporter'}</span><span class="amt">${fmt(d.total)}</span><span class="s">À accepter · ${esc(first(m.name))}</span></button>`};
V.tables=()=>{
  const op=openOrders(),st=stats(S.orders),T=[...tables(),...new Set(op.map(o=>o.table).filter(t=>!tables().includes(t)))];
  const orph=appOrders().filter(m=>m.order_status==='sent'&&!T.includes(appTable(m)));
  return `<div class="vhd"><h2>Tables</h2>${S.tEdit?'':'<button class="tedit" id="waPaste"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 18.7z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.6-2-1-1 .8c-1-.4-1.8-1.2-2.2-2.2l.8-1-1-2z"/></svg>WhatsApp</button>'}${CTX.setTables?`<button class="tedit${S.tEdit?' on':''}" id="tEdit">${S.tEdit?'✓ Terminé':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/></svg>Modifier les tables'}</button>`:''}</div>
  <div class="kpis"><div class="kpi big"><span>Caisse du jour</span><b>${fmt(st.ca)}</b></div><div class="kpi"><span>Tables ouvertes</span><b>${op.length}</b></div><div class="kpi"><span>À encaisser</span><b>${fmt(op.reduce((a,o)=>a+sum(o),0))}</b></div></div>
  ${S.tEdit?'':'<p class="legend"><span><i class="l-free"></i>Libre</span><span><i class="l-acc"></i>À accepter</span><span><i class="l-prep"></i>En préparation</span><span><i class="l-busy"></i>À encaisser</span></p>'}
  <div class="tables${S.tEdit?' editing':''}">${S.tEdit&&CTX.setTables?tables().map(tTile).join('')+'<button class="tbl add" id="tAdd"><span class="n">+ Ajouter</span><span class="s">une table</span></button>':orph.map(orphanHtml).join('')+T.map(t=>tileHtml(t,op)).join('')}</div>`;
};
/* mode « Modifier les tables » (patron) : poignée pour déplacer, corbeille → « Annuler 5s » avec fond qui se vide, puis suppression */
const DEL_MS=5000,left=p=>Math.max(0,p.at-Date.now());
const tTile=t=>{const p=S.tDel[t],n=`<span class="n">${esc(t)}</span>`;
  return p?`<div class="tbl del" data-name="${esc(t)}" style="--d:${left(p)-DEL_MS}ms">${n}<button class="tundo" data-tundo="${esc(t)}">Annuler <b>${Math.ceil(left(p)/1000)}s</b></button></div>`
  :`<div class="tbl" data-name="${esc(t)}"><span class="n" data-tren="${esc(t)}" contenteditable="plaintext-only" spellcheck="false" title="Toucher pour renommer">${esc(t)}</span><div class="tact"><span class="tmove" data-tmove title="Glisser pour déplacer" aria-label="Déplacer ${esc(t)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/></svg></span><button class="tview" data-table="${esc(t)}" aria-label="Ouvrir ${esc(t)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg></button><button class="tbin" data-tdel="${esc(t)}" aria-label="Supprimer ${esc(t)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3"/></svg></button></div></div>`};
function delTable(t){
  if(openOrders().some(o=>o.table===t)){toast(t+' a une commande ouverte : encaisse-la d\'abord');return}
  if(tables().filter(x=>!S.tDel[x]).length<2){toast('Garde au moins une table');return}
  S.tDel[t]={at:Date.now()+DEL_MS,id:setTimeout(()=>{delete S.tDel[t];CTX.setTables(tables().filter(x=>x!==t)).then(render,writeErr)},DEL_MS)};
  if(!S.tTick)S.tTick=setInterval(()=>{if(!Object.keys(S.tDel).length){clearInterval(S.tTick);S.tTick=0;return}
    document.querySelectorAll('[data-tundo]').forEach(b=>{const p=S.tDel[b.dataset.tundo];if(p)b.querySelector('b').textContent=Math.ceil(left(p)/1000)+'s'})},200);
  render()}
V.caisse=()=>{
  const list=S.caisseDay===TODAY?S.orders:(S.caisseOrders||[]);const st=stats(list);const d=S.caisseDay===TODAY?dayData():null;
  const max=st.top[0]?.[1].v||1;
  const dep=d?d.dep.reduce((a,x)=>a+(+x.amount||0),0):0;
  return `<h2>Caisse</h2>
  <div class="card"><label for="cday" class="note">Jour</label><input type="date" id="cday" value="${S.caisseDay}" max="${TODAY}"></div>
  <div class="kpis"><div class="kpi big"><span>Chiffre d'affaires</span><b>${fmt(st.ca)}</b></div><div class="kpi"><span>Commandes</span><b>${st.n}</b></div><div class="kpi"><span>Ticket moyen</span><b>${fmt(st.avg)}</b></div></div>
  <div class="card"><h3 style="margin-top:0">Par paiement</h3>
   <div class="row"><span class="grow">Espèces</span><b>${fmt(st.by.especes)}</b></div>
   <div class="row"><span class="grow">Offert <small>non compté dans le CA</small></span><b>${fmt(st.by.offert)}</b></div></div>
  ${d?`<div class="card"><h3 style="margin-top:0">Tiroir espèces</h3>
   <div class="grid2"><div><label class="note" for="fond">Fond de caisse (DT)</label><input id="fond" inputmode="decimal" value="${+d.fond||0}"></div><div><label class="note">Dépenses du jour</label><div style="padding:10px 0;font-weight:600">${fmt(dep)}</div></div></div>
   ${d.dep.map((x,i)=>`<div class="row"><span class="grow">${esc(x.label)}</span><b>${fmt(x.amount)}</b><button class="dan" data-deldep="${i}" aria-label="Supprimer">✕</button></div>`).join('')}
   <div class="grid2" style="margin-top:8px"><input id="depL" placeholder="Dépense (ex. lait)"><input id="depA" inputmode="decimal" placeholder="Montant"></div>
   <button id="addDep" style="margin-top:8px;width:100%">Ajouter la dépense</button>
   <div class="total"><span>Espèces attendues</span><span>${fmt((+d.fond||0)+st.by.especes-dep)}</span></div></div>`:''}
  <div class="card"><h3 style="margin-top:0">Meilleures ventes</h3>${st.top.length?`<div class="bars">${st.top.slice(0,8).map(([n,v])=>`<div class="b"><div class="track"><div class="fill" style="width:${Math.max(4,v.v/max*100)}%"></div><span class="lbl">${esc(n)} × ${v.q}</span></div><span class="v">${fmt(v.v)}</span></div>`).join('')}</div>`:'<p class="note">Aucune vente encaissée pour ce jour.</p>'}</div>
  <div class="card"><h3 style="margin-top:0">Commandes encaissées</h3>${st.paid.sort((a,b)=>b.paidAt-a.paidAt).map(o=>`<div class="row"><div class="grow">${esc(o.table)}<small>${new Date(o.paidAt).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}${o.method==='offert'?' · Offert':o.method==='especes'?' · Espèces':''}${o.paidBy?' · '+esc(o.paidBy):''}</small></div><b>${fmt(sum(o))}</b></div>`).join('')||'<p class="note">Rien pour l\'instant.</p>'}</div>
  <button class="acc" id="copyZ" style="width:100%">Copier le résumé de la journée</button>`;
};
V.stock=()=>{
  const l=stockList();const low=lowStock();
  return `${CTX.staffOnly?'':'<button class="back" data-go="gestion">← Réglages</button>'}<h2>Stock</h2>
  ${low.length?`<div class="card" style="border-color:var(--red)"><b class="low">À racheter : </b>${low.map(s=>esc(s.name)).join(', ')}</div>`:''}
  <div class="card">${l.map(s=>`<div class="row"><div class="grow">${esc(s.name)}<small>${typeof s.qty==='number'?(s.qty<=s.min?'<span class="low">Bas</span> · ':'')+'alerte à '+s.min+' '+esc(s.unit):'Pas encore compté'} · <a href="#" data-stedit="${esc(s.id)}" style="color:inherit">modifier</a></small></div>
   <div class="qty"><button data-st="${esc(s.id)}" data-d="-1" aria-label="Moins">−</button><input style="width:64px;text-align:center;padding:8px 4px" inputmode="decimal" data-stv="${esc(s.id)}" value="${typeof s.qty==='number'?s.qty:''}" placeholder="?" aria-label="Quantité ${esc(s.name)}"><button data-st="${esc(s.id)}" data-d="1" aria-label="Plus">+</button></div></div>`).join('')||'<p class="note">Aucun article.</p>'}</div>
  <p class="note">Les articles du menu reliés à un stock (Gestion → Menu → article → « Baisse le stock ») le font baisser à chaque encaissement.</p>
  <div class="card"><h3 style="margin-top:0">Ajouter un article</h3><div class="grid2"><input id="nsN" placeholder="Nom (ex. Sucre)"><input id="nsU" placeholder="Unité (kg, pièces…)"></div><button id="nsAdd" style="width:100%;margin-top:8px">Ajouter</button></div>`;
};
const KIND={reservation:'Réservation',message:'Message',commande:'Commande'};
const waNum=p=>{let d=String(p||'').replace(/\D/g,'');if(d.startsWith('00'))d=d.slice(2);if(d.length===8)d='216'+d;return d};
const when=t=>{const d=new Date(t),m=Math.round((Date.now()-d)/60000);return m<60?ago(+d):d.toLocaleString('fr-FR',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})};
const pushState=()=>!('Notification' in window)||!('serviceWorker' in navigator)||!('PushManager' in window)?'none':Notification.permission==='granted'&&ls.get('push',false)?'on':Notification.permission==='denied'?'denied':'off';
/* commande de l'app : Accepter / Refuser, puis Prête ; le client voit chaque étape sur son téléphone */
const ordAct=m=>{const d=m.data||{},st=m.order_status||(d.order_id?'preparing':'sent');
  return st==='sent'?`<div class="btns" style="margin-bottom:8px"><button class="acc" data-macc="${m.id}">Accepter</button><button class="dan" data-mref="${m.id}">Refuser</button></div>`
  :st==='preparing'?`<p class="note">En préparation${d.order_id?' · ajoutée à la caisse':''}</p><button class="aready" data-mready="${m.id}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>Commande prête</button>`
  :`<p class="note">${st==='ready'?'✓ Prête, le client est prévenu':'Refusée, le client est prévenu'}</p>`};
V.messages=()=>{
  const ps=pushState();
  const M=shown(),list=S.msgF==='new'?M.filter(m=>m.status!=='done'):M;
  const card=m=>{const d=m.data||{},wa=waNum(m.phone),first=(m.name||'').split(' ')[0];
    const items=m.kind==='commande'&&Array.isArray(d.items)?`<div class="card" style="background:var(--soft);border:0;margin:8px 0">${d.items.map(i=>`<div class="row"><span class="grow">${esc(i.q)} × ${esc(i.n)}</span><b>${fmt((+i.p||0)*(+i.q||0))}</b></div>`).join('')}<div class="total"><span>Total</span><span>${fmt(d.total)}</span></div><p class="note">${esc(d.mode||'')}${d.table?' · table '+esc(d.table):''}${d.note?' · '+esc(d.note):''}</p></div>`:`<p style="white-space:pre-wrap;margin:8px 0">${esc(m.body)}</p>`;
    return `<div class="card mcard ${m.status}">
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="tag ${m.status==='new'?'red':''}">${m.status==='new'?'Nouveau':m.status==='done'?'Traité':'Lu'}</span><b>${esc(KIND[m.kind]||m.kind)}</b><span class="note" style="margin-inline-start:auto">${esc(when(m.created_at))}</span></div>
      <h3 style="margin:8px 0 0">${esc(m.name||'Client')} ${m.phone?`<small class="note">· ${esc(m.phone)}</small>`:''}</h3>
      ${items}
      ${m.kind==='commande'?ordAct(m):''}
      <div class="btns">${wa?`<a class="ebtn wa" data-mread="${m.id}" href="https://wa.me/${wa}?text=${encodeURIComponent('Bonjour '+first+', ici Kodas Biblio ! ')}" target="_blank" rel="noopener">WhatsApp</a><a class="ebtn" data-mread="${m.id}" href="tel:${esc(m.phone)}">Appeler</a>`:''}
      ${m.status!=='done'?`<button class="pri" data-mst="done" data-mid="${m.id}">Traité ✓</button>`:`<button data-mst="read" data-mid="${m.id}">Remettre à traiter</button>`}
      <button class="dan" data-mdel="${m.id}">Supprimer</button></div></div>`};
  return `<h2>Messages des clients</h2>
  <div class="card" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span class="grow" style="flex:1">${ps==='on'?'🔔 Notifications activées sur cet appareil.':ps==='denied'?'Notifications bloquées : autorise-les dans les réglages du navigateur (cadenas à côté de l\'adresse).':ps==='none'?'Ce navigateur ne gère pas les notifications. Sur iPhone : ajoute d\'abord l\'app à l\'écran d\'accueil.':'Reçois une notification pour chaque message et chaque commande.'}</span>${ps==='off'?'<button class="acc" id="pushOn">Activer les notifications</button>':ps==='on'?'<button id="pushOn">Réactiver</button>':''}</div>
  <div class="chips" style="margin-bottom:10px"><button data-mf="new" class="${S.msgF==='new'?'on':''}">À traiter (${M.filter(m=>m.status!=='done').length})</button><button data-mf="all" class="${S.msgF==='all'?'on':''}">Tous (${M.length})</button></div>
  ${list.length?list.map(card).join(''):'<p class="note">Aucun message pour le moment. Les réservations, messages et commandes envoyés depuis l\'app client arrivent ici.</p>'}`;
};
function guessTable(d){const T=tables();if(d.mode!=='sur place')return T.find(t=>/emport/i.test(t))||'À emporter';const n=String(d.table||'').trim();if(!n)return T[0];return T.find(t=>t.toLowerCase()===n.toLowerCase())||T.find(t=>(t.match(/\d+/)||[])[0]===n.replace(/\D/g,''))||T[0]}
function caisseSheet(m){
  const d=m.data||{},T=[...new Set([...tables(),'À emporter'])],g=guessTable(d);
  $('eqSheetIn').innerHTML=`<h2>Accepter la commande</h2><p class="note">Commande de ${esc(m.name||'client')} · ${fmt(d.total)}</p>
  <label class="note">Table</label><select id="mcT">${T.map(t=>`<option ${t===g?'selected':''}>${esc(t)}</option>`).join('')}</select>
  <p class="note" style="margin-top:8px">Si la table a déjà une commande ouverte, les articles s'ajoutent dessus.</p>
  <div class="btns" style="margin-top:14px"><button class="pri" id="mcOk">Accepter</button><button id="mcNo">Fermer</button></div>`;
  $('eqSheet').classList.add('on');
  $('mcNo').onclick=()=>$('eqSheet').classList.remove('on');
  $('mcOk').onclick=async()=>{
    try{await addToTable(m,$('mcT').value);$('eqSheet').classList.remove('on');if(S.open===$('mcT').value)openTable(S.open);toast('Acceptée · ajoutée à '+$('mcT').value);render()}catch(e){writeErr(e)}
  };
}
/* commande de l'app → articles sur la table (ouverte ou nouvelle) */
async function addToTable(m,t){
    const d=m.data||{},M=menu(),cur=openOrders().find(o=>o.table===t);
    const o=cur?{...cur,items:cur.items.map(i=>({...i}))}:{id:rid(),table:t,items:[],status:'open',day:TODAY,createdAt:Date.now(),by:S.me};
    (d.items||[]).forEach(it=>{const n=String(it.n||''),p=+it.p||0,q=+it.q||1,flat=n.replace(' · ',' ');
      const mi=M.find(x=>x.name===n||x.name===flat)||M.find(x=>x.price===p&&(n.endsWith(x.short)||flat.endsWith(x.name)));
      const id=mi?mi.id:'client-'+n,ex=o.items.find(i=>i.id===id);ex?ex.qty+=q:o.items.push({id,name:mi?mi.name:n,price:mi?mi.price:p,qty:q})});
    const note=[d.note,'App : '+(m.name||'client')+(m.phone?' '+m.phone:'')].filter(Boolean).join(' · ');o.note=uniqNote((o.note||'')+' · '+note); // 2e commande du même client sur la table : pas de doublon dans la note
    await store.saveOrder(o);const patch={status:'read',order_status:'preparing',data:{...d,order_id:o.id}};await chk(sb.from('messages').update(patch).eq('id',m.id));
    const k=S.msgs.findIndex(x=>x.id===m.id);if(k>=0)S.msgs[k]={...S.msgs[k],...patch};
    badge();
}
/* commande de l'app : l'équipe l'accepte (→ table, « En préparation » chez le client), puis « Prête » ; ou la refuse */
const knownTable=d=>{if(d.mode!=='sur place')return null;const n=String(d.table||'').trim().toLowerCase();if(!n)return null;
  return tables().find(t=>t.toLowerCase()===n)||tables().find(t=>(t.match(/\d+/)||[])[0]===n.replace(/\D/g,''))||null};
async function loadCode(){try{const {data}=await sb.rpc('code_du_jour');const e=$('eqCode');if(e)e.textContent=data?'🎟 '+data:''}catch(e){}}
/* refuser : dialogue aux couleurs de l'admin, avec un mot facultatif que le client lit sur son téléphone */
function refuseDlg(m){if(!m)return;let dl=$('refDlg');
  if(!dl){$('eq').insertAdjacentHTML('beforeend',`<dialog class="rdlg" id="refDlg"><form method="dialog"><h2>Refuser la commande ?</h2><p class="note" id="refWho"></p>
    <label class="note" for="refMsg">Un mot pour le client (facultatif)</label><textarea id="refMsg" rows="3" maxlength="300" placeholder="Ex. plus de lait d'amande aujourd'hui, un autre lait ?"></textarea>
    <p class="note">Il verra aussi : « Passe nous voir au comptoir, on trouve une solution ensemble. »</p>
    <div class="btns"><button value="no" class="rno">Garder la commande</button><button value="yes" class="dan rfill">Refuser</button></div></form></dialog>`);dl=$('refDlg');
    dl.addEventListener('click',e=>{if(e.target===dl)dl.close('no')}); // toucher le voile ferme
    dl.addEventListener('close',()=>{const id=dl.dataset.id;if(dl.returnValue==='yes'&&id)setMsg(id,{order_status:'refused',status:'done',reply:$('refMsg').value.trim()||null}).then(()=>toast('Commande refusée, le client est prévenu'))})}
  dl.dataset.id=m.id;dl.returnValue='';$('refMsg').value='';$('refWho').textContent=`${m.name||'Client'} · ${fmt(m.data?.total)}`;dl.showModal();$('refMsg').focus()}
async function setMsg(id,patch){const k=S.msgs.findIndex(m=>m.id==id);try{await chk(sb.from('messages').update(patch).eq('id',id));if(k>=0)S.msgs[k]={...S.msgs[k],...patch};badge();render()}catch(e){writeErr(e)}}
let actx;function ding(){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();const o=actx.createOscillator(),g=actx.createGain();o.connect(g);g.connect(actx.destination);o.frequency.value=880;g.gain.setValueAtTime(.2,actx.currentTime);g.gain.exponentialRampToValueAtTime(.001,actx.currentTime+.6);o.start();o.stop(actx.currentTime+.6)}catch{}}
const b64=s=>{const p='='.repeat((4-s.length%4)%4),r=atob((s+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(r,c=>c.charCodeAt(0))};
async function enablePush(){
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
V.journee=()=>{
  const d=dayData(),st=stats(S.orders),op=openOrders(),low=lowStock();const done=d.tasks.filter(t=>t.done).length;
  return `<h2>Aujourd'hui</h2><div id="todaySlot"></div>
  <div class="kpis"><div class="kpi big"><span>Encaissé</span><b>${fmt(st.ca)}</b></div><div class="kpi"><span>Tables ouvertes</span><b>${op.length}</b></div><div class="kpi"><span>Checklist</span><b>${done}/${d.tasks.length}</b></div></div>
  ${low.length?`<div class="card"><b class="low">Stock bas :</b> ${low.map(s=>esc(s.name)+' ('+s.qty+')').join(', ')}</div>`:''}
  <div class="card"><h3 style="margin-top:0">Checklist de l'équipe</h3>${d.tasks.map((t,i)=>`<label class="task ${t.done?'done':''}"><input type="checkbox" data-task="${i}" ${t.done?'checked':''}><span>${esc(t.t)}${t.by?` <small class="note">· ${esc(t.by)}</small>`:''}</span></label>`).join('')}
   <div class="grid2" style="grid-template-columns:minmax(0,1fr) auto;margin-top:10px"><input id="ntask" placeholder="Ajouter une tâche"><button id="addTask">Ajouter</button></div></div>
  <div class="card"><h3 style="margin-top:0">Notes pour l'équipe</h3><textarea id="notes" rows="4" placeholder="Ex. match ce soir 21h, réserver 2 tables ; livraison lait à 10h…">${esc(d.notes)}</textarea><button id="saveNotes" class="pri" style="margin-top:8px;width:100%">Enregistrer la note</button></div>`;
};

// ---------- commande ----------
/* historique d'une table : ses commandes encaissées des 30 derniers jours, chargé quand on ouvre « Historique » */
async function loadHist(t){const since=dt(new Date(Date.now()-30*864e5));
  const L=(await chk(sb.from('orders').select('data').gte('day',since).eq('data->>table',t).limit(300))).map(r=>r.data).filter(o=>o.status==='paid').sort((a,b)=>(b.paidAt||0)-(a.paidAt||0));
  S.histC[t]=L;if(S.open===t&&$('tHistIn'))$('tHistIn').innerHTML=histHtml(L)}
const histHtml=L=>{if(!L.length)return '<p class="note">Aucune commande encaissée ces 30 derniers jours.</p>';const by={};L.forEach(o=>(by[o.day]=by[o.day]||[]).push(o));
  return Object.entries(by).map(([d,os])=>`<p class="hday">${d===TODAY?"Aujourd'hui":new Date(d+'T12:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})}<b>${fmt(os.reduce((a,o)=>a+sum(o),0))}</b></p>`
    +os.map(o=>`<div class="hord"><span class="ht">${o.paidAt?new Date(o.paidAt).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}):''}</span><span class="grow">${esc(o.items.map(i=>i.qty+' × '+i.name).join(', '))}${o.method==='offert'?'<small>Offert</small>':''}</span><b>${fmt(sum(o))}</b></div>`).join('')).join('')};
/* commande WhatsApp : on colle le message reçu (ou on tape sa réf.) ; avec la réf. on retrouve la commande enregistrée par le site,
   sans réf. on lit les produits du texte. Le texte collé gagne (c'est ce que le client a vraiment envoyé). */
function parseWa(txt){const ref=((txt.match(/R[ée]f\.?\s*:?\s*([A-Z0-9]{4})\b/i)||[])[1]||(/^\s*[A-Z0-9]{4}\s*$/i.test(txt)?txt.trim():'')).toUpperCase();
  const items=[...txt.matchAll(/^\s*\+?\s*(\d+)\s*[×x]\s*(.+?)\s*\(([\d\s.,]+)\s*DT\)\s*$/gmi)].map(m=>{const q=+m[1],t=+m[3].replace(/\s/g,'').replace(',','.');return {n:m[2].trim(),q,p:Math.round(t/q*1000)/1000}});
  const g=re=>(txt.match(re)||[])[1]?.trim()||'',sp=/^\s*sur place/im.test(txt);
  return {ref,items,total:Math.round(items.reduce((a,i)=>a+i.p*i.q,0)*1000)/1000,mode:sp?'sur place':'à emporter',table:sp?g(/^\s*sur place\s*·\s*(.+)$/im).replace(/^table\s*/i,''):'',name:g(/^\s*Prénom\s*:\s*(.+)$/im).replace(/^…$/,''),phone:g(/^\s*Tél\s*:\s*(.+)$/im),note:g(/^\s*Note\s*:\s*(.+)$/im)}}
async function waFind(txt){const P=parseWa(txt);let m=P.ref&&S.msgs.find(x=>x.data?.ref===P.ref);
  if(!m&&P.ref){m=(await chk(sb.from('messages').select('*').eq('data->>ref',P.ref).limit(1)))[0];if(m)S.msgs.unshift(m)}
  if(m){const d={...m.data,ok:true,...(P.items.length?{items:P.items,total:P.total}:{})};await chk(sb.from('messages').update({data:d,status:'read'}).eq('id',m.id));Object.assign(m,{data:d,status:'read'});return m}
  if(!P.items.length)throw new Error(P.ref?'Aucune commande avec la réf. '+P.ref+'. Colle le message en entier.':'Rien reconnu : colle le message WhatsApp en entier.');
  const [n]=await chk(sb.from('messages').insert({kind:'commande',name:P.name||'WhatsApp',phone:P.phone||null,body:txt.slice(0,2000),order_status:'sent',status:'read',notified:true,
    data:{items:P.items,total:P.total,mode:P.mode,table:P.table,note:P.note,wa:true,ok:true}}).select());S.msgs.unshift(n);return n}
function waSheet(){
  $('eqSheetIn').innerHTML=`<div class="tk-head"><h2>Commande WhatsApp</h2><button class="x" id="waNo" style="margin-inline-start:auto">✕ Fermer</button></div>
  <p class="note">Colle le message reçu sur WhatsApp, ou tape juste sa référence (ex. K7F3).</p>
  <textarea id="waTxt" rows="8" placeholder="Bonjour Kodas ! Ma commande :&#10;2 × Cappuccino (9 DT)&#10;…&#10;Réf. K7F3"></textarea>
  <p class="note" id="waErr" style="color:var(--red)"></p>
  <div class="btns" style="margin-top:10px"><button class="pri" id="waOk">Retrouver la commande</button></div>`;
  $('eqSheet').classList.add('on');$('waTxt').focus();
  $('waNo').onclick=()=>$('eqSheet').classList.remove('on');
  $('waOk').onclick=async()=>{const b=$('waOk');b.disabled=true;$('waErr').textContent='';
    try{const m=await waFind($('waTxt').value);$('eqSheet').classList.remove('on');toast('Commande de '+(m.name||'client')+' : à accepter');badge();
      const t=appTable(m);if(S.tab!=='tables')setTab('tables');else render();if(t)openTable(t)}catch(er){$('waErr').textContent=er.message||'Réessaie';b.disabled=false}};
}
const uniqNote=n=>[...new Set(String(n||'').split(' · ').map(x=>x.trim()).filter(Boolean))].join(' · ');
function openTable(t){S.detAnim=!$('tDet');const o=openOrders().find(o=>o.table===t);S.open=t;S.cart=o?{...o,note:uniqNote(o.note),items:o.items.map(i=>({...i}))}:{id:rid(),table:t,items:[],status:'open',day:TODAY,createdAt:Date.now(),by:S.me};const cats=[...new Set(menu().map(i=>i.cat))];if(!cats.includes(S.cat))S.cat=cats[0];sheet();$('tDet')?.scrollIntoView({block:'nearest',behavior:'smooth'})}
/* barre du bas de la table : enregistrer / encaisser le montant ; puis, dans la même barre, le mode de paiement */
/* « Enregistrer » seulement s'il y a quelque chose de nouveau (ex. juste après Accepter, tout est déjà enregistré) */
const dirty=c=>{const o=openOrders().find(x=>x.id===c.id);return o?JSON.stringify([o.items,o.note||''])!==JSON.stringify([c.items,c.note||'']):c.items.length>0};
const barHtml=c=>`${dirty(c)?'<button class="pri" id="saveO">Enregistrer sans encaisser</button>':''}<button class="acc" id="payO" ${c.items.length?'':'disabled'}>Encaisser ${fmt(sum(c))}</button>`;
const payHtml=c=>`<p class="note" style="flex:1 1 100%;margin:0">Le client paie ${fmt(sum(c))} en :</p><button class="acc" data-pay="especes">Espèces</button><button data-pay="offert">Offert</button><button id="payNo" style="flex:0 1 auto;background:none">Retour</button>`;
const markSel=()=>document.querySelectorAll('.eq .tbl').forEach(b=>b.classList.toggle('sel',b.dataset.table===S.open));
/* icônes des catégories : les mêmes que la carte du site (index.html, ICO) */
const ICO=[[/petit/i,'M5.2 9.6c1.3-3.6 5.6-5.3 9-3.6 2.6-.4 5.1 1.6 4.8 4.4 1.3 2.4-.2 5.4-2.9 5.8-1.2 2.9-5.1 3.9-7.6 2-2.8.4-5.2-2.2-4.4-4.9-.8-1.3-.4-2.9 1.1-3.7z','M9.4 11.8a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0-5.6 0z'],
  [/& ?go\b|emporter/i,'M7 8.5h10l-1.2 11.7a1 1 0 0 1-1 .8H9.2a1 1 0 0 1-1-.8zM6 6h12v2.5H6zM8.4 6l.7-2.2h5.8l.7 2.2','M7.6 12.3h8.8l-.36 4H7.96z'],
  [/frapp/i,'M7.5 11l1.2 9.2a1 1 0 0 0 1 .8h4.6a1 1 0 0 0 1-.8L16.5 11M6 11h12M13 7.2l1.9-4.7h2.1','M7 11a5 4.2 0 0 1 10 0z'],
  [/iced|glac/i,'M6 4h12l-1.5 16.2a1 1 0 0 1-1 .8H8.5a1 1 0 0 1-1-.8zM14.2 4l1.6-2.5','M8.6 9.6l2.7-.8.8 2.7-2.7.8zM12.4 13.4l2.7.6-.6 2.7-2.7-.6z'],
  [/macchiato/i,'M7 4h10l-1.4 16.2a1 1 0 0 1-1 .8H9.4a1 1 0 0 1-1-.8zM7.5 9.5h9','M7.95 11.5h8.1l-.36 4.3H8.31z'],
  [/milk|shake/i,'M8 10.5h8l-1 7.5H9zM12 18v2.5M8.5 20.8h7M7.4 10.5c-.2-1.9 1.3-2.9 2.6-2.6.6-1.5 3.4-1.5 4 0 1.3-.3 2.8.7 2.6 2.6M12 4.3c.2-1 .9-1.7 2-2','M10.6 5.6a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0-2.8 0z'],
  [/mojito/i,'M6.5 6h11l-1 14.2a1 1 0 0 1-1 .8h-7a1 1 0 0 1-1-.8zM14.6 6l2-4M9.6 16.4l3.4-3.4','M9.6 16.4c0-2.8 2.1-4.8 5-4.8 0 2.9-2.1 4.8-5 4.8z'],
  [/jus|smoothie/i,'M6.5 8h9l-1.2 12.2a1 1 0 0 1-1 .8H8.7a1 1 0 0 1-1-.8zM11 8l1.7-6h2.3','M15 8a3 3 0 0 1 6 0z'],
  [/tea|th[ée]/i,'M8.5 9h7l-.9 10.6a1.5 1.5 0 0 1-1.5 1.4h-2.2a1.5 1.5 0 0 1-1.5-1.4zM13 9c.2-2.6 2.4-4.3 5-4.1-.1 2.7-2.3 4.4-5 4.1zM13 9l2.4-2.4','M9.2 13.5h5.6l-.5 5.9a.8.8 0 0 1-.8.7h-3a.8.8 0 0 1-.8-.7z'],
  [/coffee|caf/i,'M5.5 10h10v2.6a5 5 0 0 1-10 0zM15.5 11h1.3a2 2 0 0 1 0 4h-1.6M3.5 20.5h15M8.5 3.5c-.8.9.8 1.9 0 3M12 3.5c-.8.9.8 1.9 0 3','M5.8 10h9.4v1.4H5.8z'],
  [/sucr|g[aâ]teau|dessert|cr[êe]pe|pancake/i,'M4 11c0-1.4 3.6-2.5 8-2.5s8 1.1 8 2.5-3.6 2.5-8 2.5S4 12.4 4 11zM4 11v2.6c0 1.4 3.6 2.5 8 2.5s8-1.1 8-2.5V11M4 13.6v2.6c0 1.4 3.6 2.5 8 2.5s8-1.1 8-2.5v-2.6M16.5 12.8v3','M10.4 9.4l1.7-1.1 2 .9-1.7 1.1z'],
  [/sal[ée]|sandwich|plat/i,'M3.5 11c0-3 3.8-5 8.5-5s8.5 2 8.5 5zM3.5 14c1.4 1 2.8 1 4.2 0s2.8-1 4.3 0 2.8 1 4.3 0 2.8-1 4.2 0M3.5 16.5h17V18a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18zM9 8.3l.6-.3M13 7.8h.7M16 8.6l.5.3','M3.8 11h16.4v1.5H3.8z']];
const catIco=c=>{const f=ICO.find(([re])=>re.test(c));return f?`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${f[1]}"/><path class="f" d="${f[2]}"/></svg>`:''};
/* détail d'une table : ordinateur → déplié sous la ligne de la table, dans la grille ; téléphone/tablette → panneau plein écran avec flèche retour */
const INL=matchMedia('(min-width:1024px)');
function placeDet(){const tile=[...document.querySelectorAll('.eq .tables>.tbl')].find(b=>b.dataset.table===S.open);if(!tile)return null;
  let last=tile;while(last.nextElementSibling?.classList.contains('tbl')&&last.nextElementSibling.offsetTop===tile.offsetTop)last=last.nextElementSibling;
  last.insertAdjacentHTML('afterend',`<div class="tdet${S.detAnim?' anim':''}" id="tDet"></div>`);S.detAnim=false; /* animation seulement à l'ouverture, pas quand la grille est redessinée (retour sur l'onglet, temps réel…) */return $('tDet')}
function sheet(){
  markSel();const sh=$('eqSheet'),full=sh.classList.contains('full');
  if(!S.open){$('tDet')?.remove();if(full)sh.classList.remove('on','full');return}
  const T=INL.matches&&S.tab==='tables'&&($('tDet')||placeDet());
  if(T){if(full)sh.classList.remove('on','full')}else $('tDet')?.remove();
  const c=S.cart,m=menu(),cats=[...new Set(m.map(i=>i.cat))],ed=CTX.setTables&&tables().includes(c.table),inCart=id=>c.items.find(i=>i.id===id)?.qty||0;
  /* ticket crème (comme la fiche commande du site) : lignes « nom ··· prix », bord perforé ; la carte à côté (ordinateur) ou en dessous (téléphone) */
  (T||$('eqSheetIn')).innerHTML=`<div class="tk-head">${T?'':'<button class="x back" id="closeS" aria-label="Retour aux tables"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>'}<h2 ${ed?'id="tName" contenteditable="plaintext-only" spellcheck="false" title="Toucher pour renommer"':''}>${esc(c.table)}</h2>${ed?'<button class="x tren" id="tRen" aria-label="Renommer la table"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/></svg></button>':''}</div>
  ${appFor(c.table)?`<div class="tk-app">${appCard(appFor(c.table))}</div>`:''}
  <section class="tk" aria-label="Commande de ${esc(c.table)}">
    <p class="tk-eye">Commande${c.items.length?` · ${c.items.reduce((a,i)=>a+i.qty,0)} article${c.items.reduce((a,i)=>a+i.qty,0)>1?'s':''}`:''}</p>
    ${c.items.length?c.items.map((i,k)=>`<div class="tl"><span class="tn">${esc(i.name)}</span><i></i><span class="tp">${fmt(i.price*i.qty)}</span><span class="tq"><button data-q="${k}" data-d="-1" aria-label="Un ${esc(i.name)} de moins">−</button><b>${i.qty}</b><button data-q="${k}" data-d="1" aria-label="Un ${esc(i.name)} de plus">+</button></span></div>`).join(''):'<p class="tk-empty">Touche un produit de la carte pour l\'ajouter.</p>'}
    <input id="onote" placeholder="Note (sans sucre, à emporter…)" value="${esc(c.note||'')}">
    <div class="tk-tot"><span>Total</span><b>${fmt(sum(c))}</b></div>
    <div id="payBox"></div>
    ${openOrders().some(o=>o.id===c.id)?'<button class="tk-cancel" id="cancelO">Annuler la commande</button>':''}
  </section>
  <section class="tk-carte" aria-label="Carte">
    <div class="chips">${cats.map(k=>`<button data-cat="${esc(k)}" class="${k===S.cat?'on':''}">${catIco(k)}${esc(k)}</button>`).join('')}</div>
    <div class="menu">${m.filter(i=>i.cat===S.cat).map(i=>{const q=inCart(i.id);return `<button class="item${i.available===false?' off':''}" data-add="${esc(i.id)}"><b>${esc(i.short)}</b><span>${fmt(i.price)}${i.available===false?' · épuisé':''}</span>${q?`<em class="iq" aria-label="${q} dans la commande">${q}</em>`:''}</button>`}).join('')}</div>
  </section>
  <details class="thist" id="tHist" ${S.histOpen?'open':''}><summary>Historique</summary><div id="tHistIn">${S.histC[c.table]?histHtml(S.histC[c.table]):'<p class="note">Chargement…</p>'}</div></details>
  ${appFor(c.table)?'':`<div class="btns" id="payBar">${barHtml(c)}</div>`}`; // commande de l'app en cours : seulement Accepter / Refuser puis Prête ; Encaisser revient une fois prête
  if(!T)sh.classList.add('on','full');
}
INL.addEventListener('change',()=>{if(S.open)sheet()});
addEventListener('resize',()=>{clearTimeout(S.rz);S.rz=setTimeout(()=>{if(S.open&&$('tDet')){$('tDet').remove();sheet()}},150)}); // le nombre de colonnes change : on replace le détail sous la bonne ligne
async function pay(method){
  const c={...S.cart,note:$('onote')?.value||'',status:'paid',method,paidAt:Date.now(),paidBy:S.me};
  try{await store.saveOrder(c)}catch(e){return writeErr(e)}
  const need={};c.items.forEach(i=>{const mi=menu().find(m=>m.id===i.id);if(mi?.stock)need[mi.stock]=(need[mi.stock]||0)+i.qty});
  for(const [id,q] of Object.entries(need)){const s=S.stock[id];if(s&&typeof s.qty==='number'){try{await store.saveStock(id,{...s,qty:Math.max(0,s.qty-q)})}catch(e){console.warn(e)}}}
  delete S.histC[c.table];toast(`${c.table} encaissée · ${fmt(sum(c))}`);S.open=null;S.cart=null;sheet();
}
function stockSheet(id){
  const s=S.stock[id];
  $('eqSheetIn').innerHTML=`<h2>${esc(s.name)}</h2>
  <label class="note">Nom</label><input id="seN" value="${esc(s.name)}">
  <div class="grid2" style="margin-top:8px"><div><label class="note">Unité</label><input id="seU" value="${esc(s.unit||'')}"></div><div><label class="note">Alerte quand ≤</label><input id="seM" inputmode="decimal" value="${+s.min||0}"></div></div>
  <div class="btns" style="margin-top:14px"><button class="pri" id="seOk">Enregistrer</button><button id="seNo">Fermer</button></div>
  <button class="dan" id="seDel" style="width:100%;margin-top:10px">Supprimer cet article du stock</button>`;
  $('eqSheet').classList.add('on');
  $('seNo').onclick=()=>$('eqSheet').classList.remove('on');
  $('seOk').onclick=()=>store.saveStock(id,{...s,name:$('seN').value.trim()||s.name,unit:$('seU').value.trim(),min:+String($('seM').value).replace(',','.')||0}).then(()=>{$('eqSheet').classList.remove('on');toast('Enregistré')}).catch(writeErr);
  $('seDel').onclick=()=>{if(confirm('Supprimer « '+s.name+' » du stock ?'))store.delStock(id).then(()=>{$('eqSheet').classList.remove('on');toast('Supprimé')}).catch(writeErr)};
}

// ---------- rendu ----------
function render(){
  nav();if(S.tab==='gestion'||S.dragging)return; // pas de re-rendu en plein glisser
  const a=document.activeElement;if(a&&a.closest&&a.closest('#eqView')&&(/INPUT|TEXTAREA/.test(a.tagName)||a.isContentEditable)&&a.type!=='checkbox'&&a.type!=='date')return;
  $('eqView').dataset.tab=S.tab;
  /* tant que le 1er chargement n'est pas fini : loader plutôt que de fausses valeurs (« Libre », 0 DT) */
  if(!S.ready){const ti=`<h2>${TABS.find(([k])=>k===S.tab)?.[1]||''}</h2>`;$('eqView').innerHTML=`${S.tab==='tables'?`<div class="vhd">${ti}</div>`:ti}<div class="ld big" aria-label="Chargement…"><i></i><i></i><i></i></div>`;return}
  $('eqView').innerHTML=V[S.tab]();CTX.afterRender?.(S.tab);
  const box=document.querySelector('.eq .tables.editing');if(box)sortable(box);
  if(S.open&&INL.matches&&S.tab==='tables')sheet(); // la grille vient d'être refaite : on remet le détail déplié
}
/* glisser les tables : SortableJS (tactile + souris, animations), chargé seulement en mode édition */
let Sortable;
async function sortable(box){
  Sortable||=(await import('./vendor/sortable.esm.js')).default;
  if(!box.isConnected)return;
  Sortable.create(box,{handle:'[data-tmove]',draggable:'.tbl[data-name]',animation:220,forceFallback:true,ghostClass:'ghost',fallbackClass:'drag',
    onStart:()=>S.dragging=true,
    onEnd:()=>{S.dragging=false;const L=[...box.querySelectorAll('.tbl[data-name]:not(.drag)')].map(x=>x.dataset.name);
      if(L.join('\n')!==tables().join('\n'))CTX.setTables(L).catch(er=>{writeErr(er);render()})}});
}
function setTab(t){S.tab=t;ls.set('tab',t);CTX.onTab(t);$('eqView').innerHTML='';render();scrollTo(0,0)}

// ---------- événements ----------
const num=v=>+String(v).replace(',','.');
function bind(){
  $('bnav').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-fold')){const f=document.documentElement.classList.toggle('fold');ls.set('fold',f);nav();return}
    setTab(b.dataset.tab)});
  $('eqWho').addEventListener('click',()=>askName());
  const root=$('eq');
  root.addEventListener('click',async e=>{
    const ml=e.target.closest('[data-mread]');if(ml){const m=S.msgs.find(x=>x.id==ml.dataset.mread);if(m&&m.status==='new')setMsg(m.id,{status:'read'});return}
    const sl=e.target.closest('[data-stedit]');if(sl){e.preventDefault();stockSheet(sl.dataset.stedit);return}
    const b=e.target.closest('button,input[type=checkbox]');if(!b)return;const d=b.dataset;
    if(d.go){setTab(d.go);return}
    if(d.table!==undefined){if(S.open===d.table&&$('tDet')){closeEq();return}openTable(d.table);return} // re-cliquer la table ouverte replie son détail
    if(b.id==='waPaste'){waSheet();return}
    if(b.id==='tEdit'){if(S.open)closeEq();S.tEdit=!S.tEdit;render();return} // le détail ouvert se replie : en mode édition les cartes ne s'ouvrent pas
    if(b.id==='tAdd'){let k=tables().length+1;while(tables().includes('Table '+k))k++;const n='Table '+k;CTX.setTables([...tables(),n]).then(()=>{render();
      const el=[...document.querySelectorAll('.tables.editing [data-tren]')].find(x=>x.dataset.tren===n);if(el){el.focus();const g=getSelection();g.selectAllChildren(el);g.collapseToEnd()}},writeErr);return} // nouvelle table : curseur à la fin du nom
    if(d.tdel){delTable(d.tdel);return}
    if(d.tundo){clearTimeout(S.tDel[d.tundo]?.id);delete S.tDel[d.tundo];render();return}
    if(b.id==='tRen'){const h=$('tName');h.focus();const sel=getSelection();sel.selectAllChildren(h);sel.collapseToEnd();return}
    if(b.id==='whoS'){askName(()=>sheet());return}
    if(b.id==='closeS'){S.open=null;S.cart=null;sheet();return}
    if(d.cat!==undefined&&S.cart){S.cat=d.cat;S.cart.note=$('onote').value;sheet();return}
    if(d.add){const mi=menu().find(i=>i.id===d.add);const ex=S.cart.items.find(i=>i.id===mi.id);ex?ex.qty++:S.cart.items.push({id:mi.id,name:mi.name,price:+mi.price,qty:1});S.cart.note=$('onote').value;sheet();return}
    if(d.q!==undefined){const it=S.cart.items[+d.q];it.qty+=+d.d;if(it.qty<=0)S.cart.items.splice(+d.q,1);S.cart.note=$('onote').value;sheet();return}
    if(b.id==='saveO'){const c={...S.cart,note:$('onote').value};if(!c.items.length){S.open=null;S.cart=null;sheet();return}try{await store.saveOrder(c);toast('Commande enregistrée');S.open=null;S.cart=null;sheet()}catch(er){writeErr(er)}return}
    if(b.id==='payO'){S.cart.note=$('onote').value;$('payBar').innerHTML=payHtml(S.cart);return}
    if(b.id==='payNo'){$('payBar').innerHTML=barHtml(S.cart);return}
    if(d.pay){pay(d.pay);return}
    if(b.id==='cancelO'){$('payBox').innerHTML=`<p class="note" style="margin:12px 0 6px">Supprimer la commande de ${esc(S.cart.table)} ?</p><div class="btns"><button class="dan" id="cancelYes">Oui, annuler</button><button id="cancelNo">Non</button></div>`;return}
    if(b.id==='cancelNo'){$('payBox').innerHTML='';return}
    if(b.id==='cancelYes'){try{await store.delOrder(S.cart.id);toast('Commande annulée');S.open=null;S.cart=null;sheet()}catch(er){writeErr(er)}return}
    if(d.st){const s=S.stock[d.st];const q=Math.max(0,(typeof s.qty==='number'?s.qty:0)+ +d.d);store.saveStock(d.st,{...s,qty:q}).catch(writeErr);return}
    if(b.id==='nsAdd'){const n=$('nsN').value.trim();if(!n)return;let id=n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||rid();if(S.stock[id])id+='-'+rid().slice(-3);store.saveStock(id,{name:n,unit:$('nsU').value.trim(),min:0,qty:0}).then(()=>toast('Ajouté')).catch(writeErr);$('nsN').value='';$('nsU').value='';return}
    if(d.task!==undefined){const v=structuredClone(dayData());const t=v.tasks[+d.task];t.done=b.checked;t.by=b.checked?S.me:'';store.saveDay(v).catch(writeErr);return}
    if(b.id==='addTask'){const t=$('ntask').value.trim();if(!t)return;const v=structuredClone(dayData());v.tasks.push({t,done:false});$('ntask').value='';store.saveDay(v).catch(writeErr);return}
    if(b.id==='saveNotes'){const v=structuredClone(dayData());v.notes=$('notes').value;b.blur();store.saveDay(v).then(()=>toast('Note enregistrée')).catch(writeErr);return}
    if(b.id==='addDep'){const l=$('depL').value.trim(),a=num($('depA').value);if(!l||!a)return;const v=structuredClone(dayData());v.dep.push({label:l,amount:a,by:S.me});b.blur();$('depL').value='';$('depA').value='';store.saveDay(v).catch(writeErr);return}
    if(d.deldep!==undefined){const v=structuredClone(dayData());v.dep.splice(+d.deldep,1);store.saveDay(v).catch(writeErr);return}
    if(b.id==='copyZ'){copyZ();return}
    if(d.mf){S.msgF=d.mf;render();return}
    if(d.macc){const m=S.msgs.find(x=>x.id==d.macc);if(!m)return;const t=knownTable(m.data||{});if(!t){caisseSheet(m);return} // table inconnue ou à emporter : on choisit
      b.disabled=true;try{await addToTable(m,t);toast('Acceptée · ajoutée à '+t);if(S.open===t)openTable(t);render()}catch(er){b.disabled=false;writeErr(er)}return}
    if(d.mready){setMsg(d.mready,{order_status:'ready',status:'done'});toast('Le client voit « Prête »');return}
    if(d.mref){refuseDlg(S.msgs.find(x=>x.id==d.mref));return}
    if(d.mst){setMsg(d.mid,{status:d.mst});return}
    if(d.mdel){if(confirm('Supprimer ce message ?'))try{await chk(sb.from('messages').delete().eq('id',d.mdel));S.msgs=S.msgs.filter(m=>m.id!=d.mdel);badge();render();toast('Supprimé')}catch(er){writeErr(er)}return}
    if(b.id==='pushOn'){enablePush();return}
  });
  /* titre du panneau = nom de la table (patron) : la tuile suit pendant la frappe, enregistré en quittant le titre ou avec Entrée */
  const tile=t=>[...document.querySelectorAll('.eq .tbl')].find(b=>b.dataset.table===t);
  root.addEventListener('input',e=>{if(e.target.id==='onote'&&S.cart&&!!$('saveO')!==dirty({...S.cart,note:e.target.value})&&$('payBar')&&!$('payBar').querySelector('[data-pay]')){S.cart.note=e.target.value;$('payBar').innerHTML=barHtml(S.cart);return}
    if(e.target.id!=='tName')return;const n=tile(S.open)?.querySelector('.n');if(n)n.textContent=e.target.textContent.trim()||S.open});
  const isName=t=>t.id==='tName'||t.dataset?.tren!==undefined; // titre du panneau ou nom d'une tuile en mode édition
  root.addEventListener('keydown',e=>{if(isName(e.target)&&e.key==='Enter'){e.preventDefault();e.target.blur()}});
  root.addEventListener('focusout',async e=>{if(!isName(e.target))return;const h=e.target,old=h.id==='tName'?S.open:h.dataset.tren,n=h.textContent.replace(/\s+/g,' ').trim();
    const undo=()=>{h.textContent=old;const x=tile(old)?.querySelector('.n');if(x)x.textContent=old};
    if(!old||!n||n===old){undo();return}
    if(tables().includes(n)){toast(n+' existe déjà');undo();return}
    try{await CTX.setTables(tables().map(t=>t===old?n:t));
      const cur=openOrders().find(o=>o.table===old);if(S.open===old){S.open=n;if(S.cart)S.cart.table=n}
      if(cur)await store.saveOrder({...cur,table:n});else render();
      markSel();toast('Renommée en '+n)}catch(er){undo();writeErr(er)}});
  root.addEventListener('toggle',e=>{if(e.target.id!=='tHist')return;S.histOpen=e.target.open;if(S.histOpen&&S.open&&!S.histC[S.open])loadHist(S.open).catch(writeErr)},true);
  root.addEventListener('change',e=>{
    const t=e.target,d=t.dataset;
    if(t.id==='cday'){S.caisseDay=t.value||TODAY;t.blur();loadCaisse().catch(writeErr);return}
    if(d.stv){const s=S.stock[d.stv];if(t.value==='')return;const q=Math.max(0,num(t.value));t.blur();store.saveStock(d.stv,{...s,qty:q}).catch(writeErr);return}
    if(t.id==='fond'){const v=structuredClone(dayData());v.fond=num(t.value)||0;t.blur();store.saveDay(v).catch(writeErr);return}
  });
  addEventListener('keydown',e=>{if(e.key==='Escape'&&($('eqSheet').classList.contains('on')||$('tDet')))closeEq()});
}
function closeEq(){S.open=null;S.cart=null;markSel();$('tDet')?.remove();$('eqSheet').classList.remove('on','full')}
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
async function copyZ(){
  const list=S.caisseDay===TODAY?S.orders:(S.caisseOrders||[]);const st=stats(list);
  const txt=`KODAS · Caisse du ${S.caisseDay}\nCA : ${fmt(st.ca)} (${st.n} commandes, ticket moyen ${fmt(st.avg)})\nEspèces : ${fmt(st.by.especes)} · Offert : ${fmt(st.by.offert)}\nTop : ${st.top.slice(0,5).map(([n,v])=>n+' ×'+v.q).join(', ')}`;
  try{await navigator.clipboard.writeText(txt);toast('Résumé copié')}catch{toast('Copie impossible ici')}
}

return {
  start(ctx){document.documentElement.classList.toggle('fold',ls.get('fold',false));sb=ctx.sb;CTX=ctx;toast=ctx.toast;if(!V[S.tab]&&S.tab!=='gestion'||ctx.staffOnly&&S.tab==='gestion')S.tab='tables';ctx.onTab(S.tab);if(location.hash==='#messages'){S.tab='messages';ctx.onTab('messages')}addEventListener('hashchange',()=>{if(location.hash==='#messages')setTab('messages')});if(!S.me&&ctx.me)S.me=ctx.me;if(S.me)$('eqWho').textContent=S.me;bind();render();loadAll();live()},
  stock:()=>S.stock,
  /* avant même que Supabase soit chargé (admin.html, si une session et un rôle sont connus) : menu + loader tout de suite */
  pre(staffOnly){CTX={staffOnly};if(staffOnly&&S.tab==='gestion')S.tab='tables';$('eq').hidden=S.tab==='gestion';$('gestion').hidden=S.tab!=='gestion';render()},
  refresh:()=>render(),close:closeEq,go:t=>setTab(t)
};
})();
