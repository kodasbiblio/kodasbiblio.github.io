// Kodas : musique de la TV 2, pilotée depuis l'admin (onglet « Musique TV 2 »). Tables : supabase/v9-musique.sql
// Chargé par admin.html (lecture des liens) et par la TV 2 (lecteur YouTube).

/* lien YouTube -> {list, v} ; null si ce n'est pas un lien YouTube utilisable */
window.KodasLien = raw => {
  try{
    const u=new URL(String(raw||'').trim()),h=u.hostname.replace(/^(www|m|music)\./,'');
    if(!/^(youtube\.com|youtube-nocookie\.com|youtu\.be)$/.test(h))return null;
    const list=u.searchParams.get('list')||'';
    const v=h==='youtu.be'?u.pathname.slice(1).split('/')[0]:(u.searchParams.get('v')||(/\/(?:embed|shorts|live)\/([^/?#]+)/.exec(u.pathname)||[])[1]||'');
    const id=v==='videoseries'?'':v;
    return list||id?{list,v:id}:null;
  }catch(e){return null}
};

window.KodasMusique = (() => {
const off={active:()=>false};
if(document.documentElement.dataset.tv!=='2')return off;
const TV=document.getElementById('tv'),CFG=window.KODAS_SUPABASE||{};
if(!TV||!CFG.url||!CFG.key)return off;

/* mémorisé sur la TV : dernier lancement reçu, playlist et morceau en cours (après un redémarrage, on reprend là) */
const K='kodas-tv2-musique';
let st={};try{st=JSON.parse(localStorage.getItem(K))||{}}catch(e){}
const save=()=>{try{localStorage.setItem(K,JSON.stringify(st))}catch(e){}};

const POLL=5000;
let ctl=null,lists=[],listAt=0,p=null,ready=false,apiT=0,solo=false,blocked=false,errs=0,badAt=0,badN=0,advT=0,online=false,repKey='',repAt=0;

const hd={apikey:CFG.key,'Content-Type':'application/json'};if(/^eyJ/.test(CFG.key))hd.Authorization='Bearer '+CFG.key;
const api=async(path,body)=>{const r=await fetch(CFG.url.replace(/\/$/,'')+'/rest/v1/'+path,{method:body?'POST':'GET',headers:hd,body:body&&JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(8000)});
  if(!r.ok)throw new Error(r.status);return body?null:r.json()};

/* ---------- playlists ---------- */
const cur=()=>lists.find(l=>l.id===st.id);
const after=()=>{const i=lists.findIndex(l=>l.id===st.id);return i<0?(lists.find(l=>l.position>(st.pos??-1))||lists[0]):lists[(i+1)%lists.length]};
const nextList=()=>{const l=after();if(!l)return stop();st.id=l.id;st.idx=0;play()};

/* ---------- lecteur YouTube ---------- */
const hint=on=>{blocked=on;let h=TV.querySelector('.tv-mus-ok');if(on&&!h){h=document.createElement('div');h.className='tv-mus-ok';h.textContent='Appuie sur OK pour lancer la musique';TV.append(h)}else if(!on&&h)h.remove()};
const stop=()=>{clearTimeout(advT);hint(false);try{p&&p.destroy()}catch(e){}p=null;ready=false;TV.querySelector('.tv-pip')?.remove()};
const make=()=>{
  TV.querySelector('.tv-pip')?.remove();
  const box=document.createElement('div');box.className='tv-pip yt';box.innerHTML='<div id="tvMus"></div>';TV.append(box);
  p=new YT.Player('tvMus',{host:'https://www.youtube-nocookie.com',width:'100%',height:'100%',playerVars:{autoplay:1,playsinline:1,rel:0,origin:location.origin},
    events:{onReady:()=>{ready=true;play()},onStateChange:e=>onState(e.data),onError:onErr,onAutoplayBlocked:()=>hint(true)}});
};
/* un lecteur dont la playlist n'a pas chargé reste bloqué : on le recrée */
const refaire=()=>{stop();boot()};
const boot=()=>{
  if(p)return;
  if(window.YT&&YT.Player)return make();
  if(Date.now()-apiT<20000)return; /* chargement en cours, ou nouvel essai plus tard si internet manque */
  apiT=Date.now();window.onYouTubeIframeAPIReady=()=>{if(!p&&cur())make()};
  const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';s.onerror=()=>s.remove();document.head.append(s);
};
const nb=()=>{try{return (p.getPlaylist()||[]).length}catch(e){return 0}};
const at=()=>{try{return Math.max(0,p.getPlaylistIndex())}catch(e){return 0}};
const state=()=>{try{return p.getPlayerState()}catch(e){return -1}};

function play(alone){
  const l=cur();if(!l)return nextList();
  st.pos=l.position;save();clearTimeout(advT);badAt=0;
  if(!ready)return boot();
  const k=KodasLien(l.url);if(!k){advT=setTimeout(nextList,5000);return}
  const go=ctl.playing;solo=!k.list||!!alone;
  if(solo)p[go?'loadVideoById':'cueVideoById'](k.v);
  else p[go?'loadPlaylist':'cuePlaylist']({listType:'playlist',list:k.list,index:st.idx||0});
  p.setVolume(ctl.volume);report();
}
/* morceau suivant ; au bout de la playlist : la playlist suivante, puis retour à la première */
const advance=()=>{const i=at();if(!solo&&i<nb()-1)p.playVideoAt(i+1);else nextList()};
const skip=d=>{if(!ready)return;clearTimeout(advT);badAt=0;
  if(solo){if(d>0)nextList();else{p.seekTo(0,true);p.playVideo()}return}
  const i=Math.max(0,at()+d);if(i>=nb())return nextList();st.idx=i;save();p.playVideoAt(i)};
function onState(s){
  if(s===1){errs=0;badAt=badN=0;clearTimeout(advT);hint(false);if(!solo){st.idx=at();save()}if(!ctl.playing)p.pauseVideo()}
  /* entre deux morceaux YouTube enchaîne seul : on n'agit qu'au dernier (les autres : rattrapés par watch) */
  if(s===0&&(solo||at()>=nb()-1))nextList();
  report();
}
/* playlist pas chargée (souvent passager) : 3 essais avant de changer ;
   vidéo supprimée, privée ou interdite hors de YouTube : on passe à la suite, de plus en plus lentement si tout échoue */
function onErr(e){
  errs++;console.warn('Musique TV 2 : erreur YouTube',e?.data,cur()?.name,st.idx,nb());clearTimeout(advT);const k=KodasLien(cur()?.url);
  advT=setTimeout(()=>{if(state()===1)return;if(!solo&&!nb()){if(errs<4)refaire();else if(k?.v)play(true);else nextList()}else advance()},errs>12?60000:2000);
}
/* la musique devrait jouer mais ne joue pas (pause « Toujours là ? », coupure) : on relance, puis on passe à la suite */
function watch(){
  if(!ready||!ctl.playing||blocked||!online||document.hidden||state()===1||errs>12){badAt=0;return}
  const n=Date.now();badAt=badAt||n;const t=n-badAt;
  if(!solo&&!nb()&&t>20000)refaire();
  else if(t>90000){badAt=0;badN++;badN>3?play():advance()}
  else if(t>15000){p.playVideo();if(t>30000&&state()===-1)hint(true)}
}

/* ---------- échanges avec la base ---------- */
async function apply(r){
  if(!r||!r.start_seq){ctl=r||null;return}
  const neuf=st.seq!==r.start_seq,first=!ctl||!ctl.start_seq;
  if(neuf||first||Date.now()-listAt>60000){lists=await api('music_playlists?select=id,name,url,position&order=position,id');listAt=Date.now()}
  ctl=r;
  if(neuf||first){
    TV.querySelector('.tv-pip')&&!p&&TV.querySelector('.tv-pip').remove(); /* l'ancien lien réglé sur la TV laisse la place */
    if(neuf)st={seq:r.start_seq,skip:0,id:r.playlist_id,idx:0};
    st.idx=Math.max(0,(st.idx||0)+r.skip-st.skip);st.skip=r.skip;play();return;
  }
  if(!lists.length){if(p)stop();return}
  if(!cur())return nextList(); /* la playlist en cours a été supprimée */
  if(!p)return boot();
  if(!ready)return;
  const d=r.skip-st.skip;if(d){st.skip=r.skip;save();skip(d)}
  const s=state();if(!r.playing&&(s===1||s===3))p.pauseVideo();else if(r.playing&&(s===2||s===5)&&!d&&!badAt)p.playVideo();
  if(p.isMuted())p.unMute();if(p.getVolume()!==r.volume)p.setVolume(r.volume);
}
function report(){
  if(!ctl?.start_seq||!lists.length)return;
  const s=ready?state():-1;let t='';try{t=p.getVideoData().title||''}catch(e){}
  const b={p_playlist:st.id,p_title:t,p_track:solo?1:at()+1,p_total:solo?1:nb()||null,p_state:blocked?'blocked':s===1?'playing':!ctl.playing?'paused':'loading'};
  const k=JSON.stringify(b);if(k===repKey&&Date.now()-repAt<25000)return;
  repKey=k;repAt=Date.now();api('rpc/music_report',b).catch(()=>{repKey=''});
}
async function tick(){
  try{const r=await api('music_player?select=*&id=eq.1');online=true;await apply(r[0])}catch(e){online=false}
  try{if(ctl?.start_seq){watch();report()}}catch(e){console.warn('Musique TV 2',e)}
  setTimeout(tick,POLL);
}
const ok=()=>{if(blocked&&p){badAt=0;p.playVideo()}};
addEventListener('keydown',ok,true);addEventListener('pointerdown',ok,true);
tick();
return {active:()=>!!(st.seq||ctl?.start_seq)};
})();
