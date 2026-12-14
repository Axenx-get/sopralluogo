/* Sopralluogo — PWA per verbali sullo stato di conservazione.
   Tutti i dati restano sul telefono (IndexedDB). Nessun server. */
'use strict';
{
const VERSIONE='1.6';
const $=s=>document.querySelector(s);
const app=$('#app'),st=$('#st'),ttl=$('#ttl'),back=$('#back'),toastEl=$('#toast');
const STATI=['Buono','Discreto','Mediocre','Cattivo','Pessimo'];
const PRIO=['Alta','Media','Bassa'];
const PC={Alta:'#c8321e',Media:'#b8891f',Bassa:'#6d8f86'};
const SUPP=['Carta a mano','Carta meccanica','Carta da lucido','Carta patinata','Cartoncino','Pergamena','Carta e pergamena','Stampa fotografica'];
const LEG=['Assente','Brossura','Cartonato','Mezza tela','Piena tela','Mezza pelle','Piena pelle','Pergamena floscia','Pergamena su cartoni','Legatura d\'archivio','Legatura islamica','Legatura orientale'];
const DANNI_C=['Depositi di polvere','Macchie','Gore','Foxing','Ingiallimento','Imbrunimento','Infragilimento','Ossidazione degli inchiostri','Corrosione degli inchiostri','Sbiadimento della mediazione grafica','Pieghe','Grinze','Deformazioni','Strappi','Lacune','Abrasioni','Adesioni tra le carte','Nastri adesivi','Attacco microbiologico','Attacco entomatico','Rosicature di roditori','Restauri pregressi inadeguati'];
const DANNI_L=['Depositi di polvere','Abrasioni della coperta','Spellature della pelle','Degrado della pelle (red rot)','Lacune della coperta','Distacco della coperta','Distacco dei piatti','Cerniere lesionate','Cerniere rotte','Dorso lacunoso','Dorso distaccato','Cuffie lacerate','Angoli consumati','Deformazione dei piatti','Cucitura allentata','Cucitura rotta','Fascicoli sciolti','Capitelli mancanti','Fermagli o borchie mancanti','Attacco microbiologico','Attacco entomatico','Restauri pregressi inadeguati'];
const PARTI=[
  {k:'C',tit:'Carte',tipo:'supp',tipoLab:'Tipo di supporto',list:'dl_supp',danni:DANNI_C,ph:'Supporto, mediazione grafica, alterazioni…',nc:true,
   mis:[['mcH','Altezza','h'],['mcB','Larghezza','l']],misLab:'Misure (h × l)'},
  {k:'L',tit:'Legatura',tipo:'leg',tipoLab:'Tipo di legatura',list:'dl_leg',danni:DANNI_L,ph:'Coperta, dorso, cucitura, alterazioni…',
   mis:[['mlH','Altezza','h'],['mlB','Larghezza','l'],['mlS','Spessore','s']],misLab:'Misure (h × l × s)'}
];
const SC={Buono:'#2f7a62',Discreto:'#6d8f86',Mediocre:'#b8891f',Cattivo:'#ff6f59',Pessimo:'#c8321e'};
const DEF_RED='Alessandro De Cupis — Laboratorio De Cupis';
const DEF_FOOT='Laboratorio De Cupis · Via Carlo Cattaneo 74, 00012 Guidonia Montecelio (RM) · alessandro.decupis@gmail.com';
const CAM='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/></svg>';
const BIN='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>';
const GAL='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="m3 16 5-5 5 5 3-3 5 5"/><circle cx="16" cy="9" r="1.5"/></svg>';
const MIME={pdf:'application/pdf',odt:'application/vnd.oasis.opendocument.text',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',zip:'application/zip'};

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const fmtD=s=>{if(!s)return'';const p=s.split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:s};
let tt,toastEnd=null;
function toast(t,action,onAction,ms){
  if(toastEnd){const f=toastEnd;toastEnd=null;f()}
  clearTimeout(tt);toastEl.innerHTML='';const sp=document.createElement('span');sp.textContent=t;toastEl.appendChild(sp);
  if(action){const b=document.createElement('button');b.textContent=action;b.onclick=()=>{clearTimeout(tt);toastEnd=null;toastEl.hidden=true;onAction()};toastEl.appendChild(b)}
  toastEl.hidden=false;tt=setTimeout(()=>{toastEl.hidden=true;if(toastEnd){const f=toastEnd;toastEnd=null;f()}},ms||3200);
}

/* ---------- archivio sul telefono ---------- */
let dbP=null,noDb=false;
function idb(){
  if(!dbP)dbP=new Promise((res,rej)=>{
    try{const r=indexedDB.open('sopralluogo',1);
      r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains('sop'))d.createObjectStore('sop',{keyPath:'id'});if(!d.objectStoreNames.contains('foto'))d.createObjectStore('foto')};
      r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}
  });
  return dbP;
}
async function tx(store,mode,fn){
  try{const d=await idb();return await new Promise((res,rej)=>{const t=d.transaction(store,mode);const r=fn(t.objectStore(store));t.oncomplete=()=>res(r&&r.result);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})}
  catch(e){noDb=true;status();return null}
}
const sopAll=()=>tx('sop','readonly',s=>s.getAll());
const sopPut=o=>tx('sop','readwrite',s=>s.put(o));
const sopDel=id=>tx('sop','readwrite',s=>s.delete(id));
const fotoGet=k=>tx('foto','readonly',s=>s.get(k));
const fotoPut=(k,b)=>tx('foto','readwrite',s=>s.put(b,k));
const fotoDel=k=>tx('foto','readwrite',s=>s.delete(k));

let list={},cur=null;
/* schede create con la versione 1.4 o precedenti: stato e descrizione unici diventano quelli delle carte */
function mig(o){
  for(const s of o.schede||[]){
    if(s.descrC===undefined){s.descrC=s.descr||'';s.statoC=s.stato||'';delete s.descr;delete s.stato}
    for(const k of['descrL','statoL','supp','leg','prio','seg','tit','nc','mcH','mcB','mlH','mlB','mlS'])if(s[k]===undefined)s[k]='';
  }
  return o;
}
const blobs=new Map(),urls=new Map();

function status(){st.textContent=noDb?'Attenzione: archivio non disponibile':(pend||saving)?'Salvataggio…':'Salvato sul telefono'}

let pend=null,saving=false,tmr=null;
function touch(){if(!cur)return;cur.upd=Date.now();list[cur.id]=cur;pend=cur;clearTimeout(tmr);tmr=setTimeout(flush,400);status()}
async function flush(){
  clearTimeout(tmr);if(!pend||saving)return;
  saving=true;const o=JSON.parse(JSON.stringify(pend));pend=null;status();
  await sopPut(o);
  saving=false;if(pend)flush();status();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});
window.addEventListener('pagehide',flush);

/* ---------- viste ---------- */
function render(){cur?renderEd():renderList();status()}

function renderList(){
  ttl.textContent='Sopralluoghi';back.hidden=true;
  const arr=Object.values(list).sort((a,b)=>(b.data||'').localeCompare(a.data||'')||(b.upd||0)-(a.upd||0));
  app.innerHTML='<button class="pri big" id="nuovo">+ Nuovo sopralluogo</button>'+(arr.length?arr.map(o=>{
    const nf=o.schede.reduce((n,s)=>n+s.foto.length,0);
    const sub=[fmtD(o.data),o.ogg?o.comm:'',o.luogo].filter(Boolean).join(' · ');
    return `<button class="it" data-open="${esc(o.id)}"><b>${esc(o.ogg||o.comm||'Sopralluogo senza titolo')}</b>${sub?`<span>${esc(sub)}</span>`:''}<span>${o.schede.length} ${o.schede.length===1?'scheda':'schede'} · ${nf} foto</span></button>`}).join('')
  :'<p class="empty">Nessun sopralluogo ancora. Crea il primo: dati generali, poi una scheda per ogni volume, fondo o documento, con foto e descrizione dello stato di conservazione.</p>')+
  `<div class="tools"><button class="sec" id="bk">Backup completo</button><label>Ripristina<input type="file" accept=".zip,application/zip" hidden id="rs"></label><span class="mute">v${VERSIONE}</span></div>`;
}

const F=(f,l,type)=>`<div class="field"><label for="m_${f}">${l}</label><input id="m_${f}" data-m="${f}" type="${type||'text'}" value="${esc(cur[f])}"></div>`;
function phHTML(s){
  return s.foto.map((f,j)=>`<figure data-k="${esc(f.k)}" data-j="${j}"><img alt="Foto ${j+1}"><figcaption>${j+1}</figcaption></figure>`).join('')+
  `<label class="add">${CAM}Scatta<input type="file" accept="image/*" capture="environment" hidden></label><label class="add">${GAL}Galleria<input type="file" accept="image/*" multiple hidden></label>`;
}
function parte(s,p){
  const st=s['stato'+p.k];
  return `<fieldset class="part"><legend>${p.tit}</legend>
<div class="field"><label for="${p.k}t_${s.id}">${p.tipoLab}</label><input id="${p.k}t_${s.id}" data-s="${p.tipo}" list="${p.list}" value="${esc(s[p.tipo])}" placeholder="Scegli o scrivi"></div>
${p.nc?`<div class="field"><label for="${p.k}c_${s.id}">Numero di carte</label><input id="${p.k}c_${s.id}" data-s="nc" value="${esc(s.nc)}" placeholder="es. 240, oppure II + 240 + I"></div>`:''}
<div class="field"><span class="lab">Misure in mm (${p.mis.map(m=>m[1].toLowerCase()).join(' × ')})</span><div class="mis">${p.mis.map(([k,l,h])=>`<input data-s="${k}" inputmode="decimal" aria-label="${l} ${p.tit.toLowerCase()} in mm" placeholder="${h}" value="${esc(s[k])}">`).join('<span>×</span>')}</div></div>
<div class="field"><span class="lab">Stato di conservazione</span><div class="stati">${STATI.map(x=>`<button class="sto${st===x?' on':''}" data-st="${x}" data-p="${p.k}" style="--c:${SC[x]}">${x}</button>`).join('')}</div></div>
<div class="field"><label for="${p.k}n_${s.id}">Danni</label><select id="${p.k}n_${s.id}" data-dn="${p.k}"><option value="">+ Aggiungi un danno…</option>${p.danni.map(a=>`<option>${esc(a)}</option>`).join('')}</select></div>
<div class="field"><label for="${p.k}d_${s.id}">Descrizione</label><textarea id="${p.k}d_${s.id}" data-s="descr${p.k}" placeholder="${p.ph}">${esc(s['descr'+p.k])}</textarea></div>
</fieldset>`;
}
function card(s,i){
  return `<article class="card" data-i="${i}"><h3><span class="n">${i+1}</span><span class="ct">${esc(s.tit||'Nuova scheda')}</span><button class="del" data-dels aria-label="Elimina scheda ${i+1}" title="Elimina scheda">${BIN}</button></h3>
<div class="row2"><div class="field"><label for="t_${s.id}">Oggetto</label><input id="t_${s.id}" data-s="tit" value="${esc(s.tit)}" placeholder="es. Registro delle delibere, vol. 3"></div>
<div class="field"><label for="g_${s.id}">Segnatura / collocazione</label><input id="g_${s.id}" data-s="seg" value="${esc(s.seg)}"></div></div>
${PARTI.map(p=>parte(s,p)).join('')}
<div class="field"><span class="lab">Priorità d'intervento</span><div class="stati">${PRIO.map(x=>`<button class="sto pr${s.prio===x?' on':''}" data-pr="${x}" style="--c:${PC[x]}">${x}</button>`).join('')}</div></div>
<div class="ph">${phHTML(s)}</div></article>`;
}
function renderEd(){
  ttl.textContent='Sopralluogo';back.hidden=false;
  app.innerHTML=`<section><h2>Dati generali</h2>
<div class="row2">${F('comm','Committente / ente')}${F('luogo','Sede / luogo')}</div>
<div class="row2">${F('data','Data','date')}${F('ogg','Oggetto del sopralluogo')}</div>
<div class="field"><label for="m_note">Note generali e condizioni ambientali</label><textarea id="m_note" data-m="note" style="min-height:90px">${esc(cur.note)}</textarea></div>
<details><summary>Intestazione del verbale</summary>${F('red','Redatto da')}${F('foot','Piè di pagina')}</details></section>
<h2>Schede <span>${cur.schede.length}</span></h2>
${cur.schede.map(card).join('')}
<button class="sec wide" id="addS">+ Aggiungi scheda</button>
<div class="danger"><button class="dan" id="delSop">Elimina sopralluogo</button></div>
<datalist id="dl_supp">${SUPP.map(x=>`<option value="${esc(x)}">`).join('')}</datalist><datalist id="dl_leg">${LEG.map(x=>`<option value="${esc(x)}">`).join('')}</datalist>
<div class="bar"><div class="in"><button class="sec" id="addS2">+ Scheda</button><button class="pri" id="exp">Esporta verbale</button></div></div>`;
  fillPhotos(app);
}

function findF(k){if(!cur)return null;for(const s of cur.schede)for(const f of s.foto)if(f.k===k)return f;return null}
async function blobOf(k){let b=blobs.get(k);if(!b){b=await fotoGet(k);if(b)blobs.set(k,b)}return b||null}
async function urlOf(k){if(urls.has(k))return urls.get(k);const b=await blobOf(k);if(!b)return'';const u=URL.createObjectURL(b);urls.set(k,u);return u}
function fillPhotos(root){root.querySelectorAll('.ph figure').forEach(fig=>{const img=fig.querySelector('img');urlOf(fig.dataset.k).then(u=>{if(u)img.src=u})})}
function refreshCard(s){const c=app.querySelector(`.card[data-i="${cur.schede.indexOf(s)}"]`);if(c){c.querySelector('.ph').innerHTML=phHTML(s);fillPhotos(c)}}

/* ---------- foto ---------- */
async function shrink(file){
  let src;
  try{src=await createImageBitmap(file,{imageOrientation:'from-image'})}
  catch(e){src=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=URL.createObjectURL(file)})}
  const W=src.width,H=src.height,k=Math.min(1,1800/Math.max(W,H));
  const c=document.createElement('canvas');c.width=Math.round(W*k);c.height=Math.round(H*k);
  c.getContext('2d').drawImage(src,0,0,c.width,c.height);
  const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.84));
  if(!b)throw new Error('img');
  return{b,w:c.width,h:c.height};
}
async function addPhotos(s,files){
  st.textContent='Elaboro le foto…';
  for(const file of files){
    try{const{b,w,h}=await shrink(file);const k=uid();blobs.set(k,b);await fotoPut(k,b);s.foto.push({k,w,h})}
    catch(e){toast('Una foto non è leggibile')}
  }
  touch();refreshCard(s);
}
function lightbox(s,j){
  const f=s.foto[j];const ov=document.createElement('div');ov.className='ov lb';
  ov.innerHTML=`<div class="lbx"><img alt="Foto ${j+1}"><div class="lbb"><button class="dan" data-x>Elimina foto</button><button class="pri" data-c>Chiudi</button></div></div>`;
  urlOf(f.k).then(u=>ov.querySelector('img').src=u);
  ov.addEventListener('click',e=>{
    if(e.target.closest('[data-c]')||e.target===ov)return ov.remove();
    const x=e.target.closest('[data-x]');
    if(x&&armed(x)){s.foto.splice(j,1);fotoDel(f.k);touch();ov.remove();refreshCard(s)}
  });
  document.body.appendChild(ov);
}
function armed(b,label){
  if(b.dataset.arm)return true;
  b.dataset.arm=1;const o=b.textContent;b.textContent=label||'Tocca ancora per confermare';
  setTimeout(()=>{if(b.isConnected){delete b.dataset.arm;b.textContent=o}},3500);
  return false;
}

const newS=()=>({id:uid(),tit:'',seg:'',supp:'',nc:'',mcH:'',mcB:'',statoC:'',descrC:'',leg:'',mlH:'',mlB:'',mlS:'',statoL:'',descrL:'',prio:'',foto:[]});
function nuovo(){
  const last=Object.values(list).sort((a,b)=>(b.upd||0)-(a.upd||0))[0];
  cur={id:uid(),data:today(),comm:'',luogo:'',ogg:'',red:(last&&last.red)||DEF_RED,foot:(last&&last.foot)||DEF_FOOT,note:'',schede:[newS()],upd:Date.now()};
  touch();render();window.scrollTo(0,0);
}
function open(id){cur=list[id];if(!cur)return;render();window.scrollTo(0,0)}
async function delSop(){
  const o=cur;
  for(const s of o.schede)for(const f of s.foto)fotoDel(f.k);
  delete list[o.id];if(pend&&pend.id===o.id)pend=null;await sopDel(o.id);
  cur=null;render();toast('Sopralluogo eliminato');
}

function delScheda(i){
  const o=cur,s=o.schede[i];if(!s)return;
  const y=window.scrollY;
  o.schede.splice(i,1);let auto=null;
  if(!o.schede.length){auto=newS();o.schede.push(auto)}
  touch();render();window.scrollTo(0,y);
  let undone=false;
  toast(`Scheda ${i+1} eliminata`,'Annulla',()=>{
    undone=true;
    if(auto&&o.schede.length===1&&o.schede[0]===auto&&!auto.tit&&!auto.descrC&&!auto.descrL&&!auto.foto.length)o.schede=[];
    o.schede.splice(Math.min(i,o.schede.length),0,s);
    if(cur===o){touch();render();window.scrollTo(0,y)}else{o.upd=Date.now();list[o.id]=o;sopPut(JSON.parse(JSON.stringify(o)))}
  },7000);
  toastEnd=()=>{if(!undone)for(const f of s.foto)fotoDel(f.k)};
}

/* ---------- eventi ---------- */
app.addEventListener('input',e=>{
  const t=e.target;if(!cur)return;
  if(t.dataset.m){cur[t.dataset.m]=t.value;touch()}
  else if(t.dataset.s){const c=t.closest('.card');const s=cur.schede[+c.dataset.i];s[t.dataset.s]=t.value;if(t.dataset.s==='tit')c.querySelector('.ct').textContent=t.value||'Nuova scheda';touch()}
});
app.addEventListener('change',e=>{
  const t=e.target;
  if(t.dataset.dn&&cur){
    const a=t.value;t.value='';if(!a)return;
    const c=t.closest('.card'),s=cur.schede[+c.dataset.i],key='descr'+t.dataset.dn;
    const ta=c.querySelector(`textarea[data-s="${key}"]`);let v=ta.value.replace(/\s+$/,'');
    v=v?(/[.;:,]$/.test(v)?v+' ':v+', ')+a.toLowerCase():a;ta.value=v;s[key]=v;touch();return;
  }
  if(t.type!=='file'||!t.files||!t.files.length)return;
  const files=[...t.files];t.value='';
  if(t.id==='rs')return restore(files[0]);
  if(!cur)return;const c=t.closest('.card');addPhotos(cur.schede[+c.dataset.i],files);
});
app.addEventListener('click',e=>{
  const b=e.target.closest('button,figure');if(!b)return;
  if(b.id==='nuovo')return nuovo();
  if(b.id==='bk')return backup();
  if(b.dataset.open)return open(b.dataset.open);
  if(b.id==='addS'||b.id==='addS2'){
    cur.schede.push(newS());touch();render();
    const cs=app.querySelectorAll('.card'),c=cs[cs.length-1];c.scrollIntoView({block:'start'});c.querySelector('input').focus({preventScroll:true});return;
  }
  if(b.id==='exp')return exportSheet();
  if(b.id==='delSop'){if(armed(b,'Tocca ancora: elimina tutto, foto comprese'))delSop();return}
  const c=b.closest('.card');if(!c||!cur)return;const s=cur.schede[+c.dataset.i];
  if(b.dataset.st){const k='stato'+b.dataset.p;s[k]=s[k]===b.dataset.st?'':b.dataset.st;c.querySelectorAll(`[data-p="${b.dataset.p}"]`).forEach(x=>x.classList.toggle('on',x.dataset.st===s[k]));touch();return}
  if(b.dataset.pr){s.prio=s.prio===b.dataset.pr?'':b.dataset.pr;c.querySelectorAll('[data-pr]').forEach(x=>x.classList.toggle('on',x.dataset.pr===s.prio));touch();return}
  if(b.tagName==='FIGURE')return lightbox(s,+b.dataset.j);
  if(b.hasAttribute('data-dels'))return delScheda(+c.dataset.i);
});
back.addEventListener('click',()=>{flush();cur=null;render();window.scrollTo(0,0)});

/* ---------- consegna dei file ---------- */
function download(blob,name){
  const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=name;
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
}
function deliver(box,blob,name){
  const ext=name.split('.').pop();const file=new File([blob],name,{type:MIME[ext]||blob.type||'application/octet-stream'});
  let canShare=false;try{canShare=!!(navigator.share&&navigator.canShare&&navigator.canShare({files:[file]}))}catch(e){}
  box.innerHTML=`<div class="res"><b></b><span class="mute">${(blob.size/1048576).toFixed(1)} MB</span><div class="r"><button class="pri" data-dl>Salva</button><button class="sec" data-sh>Condividi…</button></div><p class="mute" data-msg></p></div>`;
  box.querySelector('b').textContent=name;
  const msg=box.querySelector('[data-msg]');
  box.querySelector('[data-dl]').onclick=()=>{download(blob,name);msg.textContent='Salvato nella cartella Download.'};
  box.querySelector('[data-sh]').onclick=async()=>{
    if(!canShare){msg.textContent=navigator.share
      ?`Android non permette di condividere file .${ext} da un'app web. Tocca Salva, poi condividilo dall'app File (cartella Download).`
      :'Questo browser non supporta la condivisione: tocca Salva e invia il file dalla cartella Download.';return}
    try{await navigator.share({files:[file]});msg.textContent=''}
    catch(e){
      const n=e&&e.name;
      if(n==='AbortError')return;
      msg.textContent=n==='NotAllowedError'?'Condivisione bloccata da Android: tocca di nuovo Condividi, oppure Salva e invia dalla cartella Download.':`Condivisione non riuscita (${n||'errore'}). Usa Salva e invia dalla cartella Download.`;
    }
  };
}

/* ---------- esportazione ---------- */
function exportSheet(){
  flush();
  const nf=cur.schede.reduce((n,s)=>n+s.foto.length,0);
  const ov=document.createElement('div');ov.className='ov';
  ov.innerHTML=`<div class="sh"><h2>Esporta verbale</h2><p class="mute">${cur.schede.length} ${cur.schede.length===1?'scheda':'schede'} · ${nf} foto</p>
<div class="fmt"><button class="pri" data-f="pdf">PDF</button><button class="sec" data-f="odt">ODT</button><button class="sec" data-f="docx">DOCX</button><button class="sec" data-f="md">Markdown + foto</button><button class="sec full" data-f="pack">Pacchetto: PDF + ODT + foto</button></div>
<p class="mute" id="xp" role="status"></p><div id="xr"></div>
<button data-c>Chiudi</button></div>`;
  const xp=ov.querySelector('#xp'),xr=ov.querySelector('#xr');let busy=false;
  ov.addEventListener('click',async e=>{
    if(e.target===ov||e.target.closest('[data-c]')){if(!busy)ov.remove();return}
    const b=e.target.closest('[data-f]');if(!b||busy)return;
    busy=true;xr.innerHTML='';ov.querySelectorAll('button').forEach(x=>x.disabled=true);
    try{const r=await build(b.dataset.f,t=>xp.textContent=t);xp.textContent=r.miss?`${r.miss} foto non trovate sul telefono.`:'Pronto.';deliver(xr,r.blob,r.name)}
    catch(err){console.error(err);xp.textContent='Esportazione non riuscita.'}
    busy=false;ov.querySelectorAll('button').forEach(x=>x.disabled=false);
  });
  document.body.appendChild(ov);
}
function slug(s){return String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^A-Za-z0-9]+/g,'_').replace(/^_|_$/g,'').slice(0,40)}
function schedaRows(s){return[['Segnatura',s.seg],["Priorità d'intervento",s.prio]].filter(r=>r[1])}
function misura(s,p){const v=p.mis.map(([k])=>String(s[k]||'').trim());return v.some(Boolean)?v.map(x=>x||'?').join(' × ')+' mm':''}
function parti(s){return PARTI.map(p=>({tit:p.tit,rows:[[p.tipoLab,s[p.tipo]],...(p.nc?[['Numero di carte',s.nc]]:[]),[p.misLab,misura(s,p)],['Stato di conservazione',s['stato'+p.k]]].filter(r=>r[1]),descr:s['descr'+p.k]||''})).filter(x=>x.rows.length||x.descr)}
function metaRows(o){return[['Committente',o.comm],['Sede / luogo',o.luogo],['Data',fmtD(o.data)],['Oggetto',o.ogg],['Redatto da',o.red]].filter(r=>r[1])}
async function gather(o,msg){
  const out=[];let n=0,miss=0;const tot=o.schede.reduce((a,s)=>a+s.foto.length,0);
  for(const s of o.schede){
    const fs=[];
    for(const f of s.foto){
      n++;msg(`Preparo le foto ${n}/${tot}…`);
      const b=await blobOf(f.k);if(!b){miss++;continue}
      fs.push({n,u8:new Uint8Array(await b.arrayBuffer()),w:f.w||1,h:f.h||1});
    }
    out.push({s,fs});
  }
  return{out,miss};
}
async function build(fmt,msg){
  const o=cur;msg('Preparo…');
  const g=await gather(o,msg);
  const base='Sopralluogo_'+(o.data||today())+(slug(o.comm||o.ogg)?'_'+slug(o.comm||o.ogg):'');
  msg('Compongo il documento…');
  let blob,name;
  if(fmt==='pdf'){blob=makePdf(o,g.out);name=base+'.pdf'}
  else if(fmt==='odt'){blob=await makeOdt(o,g.out);name=base+'.odt'}
  else if(fmt==='docx'){blob=await makeDocx(o,g.out);name=base+'.docx'}
  else if(fmt==='pack'){blob=await makePack(o,g.out,base,msg);name=base+'_pacchetto.zip'}
  else{blob=await makeMd(o,g.out,base);name=base+'_md.zip'}
  return{blob,name,miss:g.miss};
}

/* PDF */
function makePdf(o,out){
  const{jsPDF}=window.jspdf;const d=new jsPDF({unit:'mm',format:'a4'});
  const M=18,W=174,BOT=276,INK=[20,32,29],GR=[90,105,102],GN=[0,70,60];
  let y=M;
  const need=h=>{if(y+h>BOT){d.addPage();y=M}};
  const text=(t,sz,style,col,gap)=>{
    d.setFont('helvetica',style||'normal');d.setFontSize(sz);d.setTextColor(...(col||INK));
    const lh=sz*.3528*1.42;
    for(const ln of d.splitTextToSize(String(t),W)){need(lh);d.text(ln,M,y+sz*.3528);y+=lh}
    y+=gap||0;
  };
  d.setFillColor(...GN);d.rect(0,0,210,5,'F');
  text('Verbale di sopralluogo',20,'bold',GN,1);
  text('Stato di conservazione',12,'normal',GR,5);
  for(const[k,v]of metaRows(o)){
    d.setFontSize(10);const ls=d.splitTextToSize(String(v),W-36);need(ls.length*5+1);
    d.setFont('helvetica','bold');d.setTextColor(...GR);d.text(k,M,y+3.6);
    d.setFont('helvetica','normal');d.setTextColor(...INK);ls.forEach((l,i)=>d.text(l,M+36,y+3.6+i*5));
    y+=ls.length*5+1.2;
  }
  y+=3;d.setDrawColor(200,212,208);d.line(M,y,M+W,y);y+=7;
  if(o.note){text('Note generali',12,'bold',GN,1.5);text(o.note,10.5,'normal',INK,6)}
  const cw=(W-6)/2,maxH=95;
  out.forEach(({s,fs},i)=>{
    need(28);
    text(`Scheda ${i+1}${s.tit?' — '+s.tit:''}`,14,'bold',GN,1.5);
    const kv=rows=>{for(const[k,v]of rows){
      d.setFontSize(10);const ls=d.splitTextToSize(String(v),W-46);need(ls.length*4.8+.6);
      d.setFont('helvetica','bold');d.setTextColor(...GR);d.text(k,M,y+3.5);
      d.setFont('helvetica','normal');d.setTextColor(...INK);ls.forEach((l,q)=>d.text(l,M+46,y+3.5+q*4.8));
      y+=ls.length*4.8+.6;
    }if(rows.length)y+=1.5};
    kv(schedaRows(s));
    for(const pt of parti(s)){need(16);text(pt.tit,11.5,'bold',INK,.8);kv(pt.rows);if(pt.descr)text(pt.descr,10.5,'normal',INK,2.5)}
    y+=1.5;
    for(let k=0;k<fs.length;k+=2){
      const pair=fs.slice(k,k+2).map(f=>{let w=cw,h=cw*f.h/f.w;if(h>maxH){h=maxH;w=h*f.w/f.h}return{...f,dw:w,dh:h}});
      const rh=Math.max(...pair.map(p=>p.dh))+7;need(rh);
      pair.forEach((p,j)=>{
        const x0=M+j*(cw+6);
        d.addImage(p.u8,'JPEG',x0+(cw-p.dw)/2,y,p.dw,p.dh,'f'+p.n,'FAST');
        d.setFont('helvetica','normal');d.setFontSize(9);d.setTextColor(...GR);d.text('Fig. '+p.n,x0+cw/2,y+p.dh+4.6,{align:'center'});
      });
      y+=rh+3;
    }
    y+=3;
    if(i<out.length-1){need(6);d.setDrawColor(200,212,208);d.line(M,y,M+W,y);y+=7}
  });
  const N=d.getNumberOfPages();
  for(let p=1;p<=N;p++){
    d.setPage(p);d.setFont('helvetica','normal');d.setFontSize(8);d.setTextColor(120,132,128);
    if(o.foot)d.text(d.splitTextToSize(o.foot,W-22)[0],M,288);
    d.text(`pag. ${p}/${N}`,M+W,288,{align:'right'});
  }
  return d.output('blob');
}

/* ODT */
function makeOdt(o,out){
  const z=new window.JSZip();
  z.file('mimetype','application/vnd.oasis.opendocument.text',{compression:'STORE'});
  const NS='xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" office:version="1.3"';
  const T=t=>String(t).split('\n').map(esc).join('<text:line-break/>');
  const p=(sty,inner)=>`<text:p text:style-name="${sty}">${inner}</text:p>`;
  const lab=(k,v)=>p('Meta',`<text:span text:style-name="L">${esc(k)}: </text:span>${T(v)}`);
  let b='',pics='';
  b+=`<text:h text:style-name="Tit" text:outline-level="1">Verbale di sopralluogo</text:h>`;
  b+=p('Sub','Stato di conservazione');
  for(const[k,v]of metaRows(o))b+=lab(k,v);
  if(o.note){b+=`<text:h text:style-name="H" text:outline-level="2">Note generali</text:h>`;b+=p('Body',T(o.note))}
  out.forEach(({s,fs},i)=>{
    b+=`<text:h text:style-name="H" text:outline-level="2">${T(`Scheda ${i+1}${s.tit?' — '+s.tit:''}`)}</text:h>`;
    for(const[k,v]of schedaRows(s))b+=lab(k,v);
    for(const pt of parti(s)){b+=`<text:h text:style-name="H3" text:outline-level="3">${esc(pt.tit)}</text:h>`;for(const[k,v]of pt.rows)b+=lab(k,v);if(pt.descr)b+=p('Body',T(pt.descr))}
    for(const f of fs){
      const nm=`Pictures/fig${String(f.n).padStart(3,'0')}.jpg`;z.file(nm,f.u8);
      pics+=`<manifest:file-entry manifest:full-path="${nm}" manifest:media-type="image/jpeg"/>`;
      let w=15,h=15*f.h/f.w;if(h>11){h=11;w=11*f.w/f.h}
      b+=p('Img',`<draw:frame draw:style-name="fr" draw:name="Fig${f.n}" text:anchor-type="as-char" svg:width="${w.toFixed(2)}cm" svg:height="${h.toFixed(2)}cm" draw:z-index="0"><draw:image xlink:href="${nm}" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad"/></draw:frame>`);
      b+=p('Cap','Fig. '+f.n);
    }
  });
  if(o.foot)b+=p('Foot',T(o.foot));
  const auto=`<office:automatic-styles>
<style:style style:name="Tit" style:family="paragraph"><style:paragraph-properties fo:margin-bottom="0.1cm"/><style:text-properties fo:font-size="20pt" fo:font-weight="bold" fo:color="#00463c"/></style:style>
<style:style style:name="Sub" style:family="paragraph"><style:paragraph-properties fo:margin-bottom="0.5cm"/><style:text-properties fo:font-size="12pt" fo:color="#5b6966"/></style:style>
<style:style style:name="Meta" style:family="paragraph"><style:paragraph-properties fo:margin-bottom="0.1cm"/></style:style>
<style:style style:name="H" style:family="paragraph"><style:paragraph-properties fo:margin-top="0.6cm" fo:margin-bottom="0.15cm" fo:keep-with-next="always"/><style:text-properties fo:font-size="14pt" fo:font-weight="bold" fo:color="#00463c"/></style:style>
<style:style style:name="H3" style:family="paragraph"><style:paragraph-properties fo:margin-top="0.35cm" fo:margin-bottom="0.1cm" fo:keep-with-next="always"/><style:text-properties fo:font-size="12pt" fo:font-weight="bold"/></style:style>
<style:style style:name="Body" style:family="paragraph"><style:paragraph-properties fo:margin-top="0.15cm" fo:margin-bottom="0.25cm"/></style:style>
<style:style style:name="Img" style:family="paragraph"><style:paragraph-properties fo:text-align="center" fo:margin-top="0.2cm" fo:margin-bottom="0cm" fo:keep-with-next="always"/></style:style>
<style:style style:name="Cap" style:family="paragraph"><style:paragraph-properties fo:text-align="center" fo:margin-bottom="0.3cm"/><style:text-properties fo:font-size="9pt" fo:font-style="italic" fo:color="#5b6966"/></style:style>
<style:style style:name="Foot" style:family="paragraph"><style:paragraph-properties fo:margin-top="0.8cm"/><style:text-properties fo:font-size="8pt" fo:color="#5b6966"/></style:style>
<style:style style:name="L" style:family="text"><style:text-properties fo:font-weight="bold" fo:color="#5b6966"/></style:style>
<style:style style:name="fr" style:family="graphic"><style:graphic-properties style:wrap="none" style:vertical-pos="top" style:vertical-rel="baseline"/></style:style>
</office:automatic-styles>`;
  z.file('content.xml',`<?xml version="1.0" encoding="UTF-8"?><office:document-content ${NS}>${auto}<office:body><office:text>${b}</office:text></office:body></office:document-content>`);
  z.file('styles.xml',`<?xml version="1.0" encoding="UTF-8"?><office:document-styles ${NS}><office:styles><style:default-style style:family="paragraph"><style:paragraph-properties fo:margin-bottom="0.2cm"/><style:text-properties fo:font-family="Arial" fo:font-size="11pt" fo:language="it" fo:country="IT"/></style:default-style></office:styles><office:automatic-styles><style:page-layout style:name="pm1"><style:page-layout-properties fo:page-width="21cm" fo:page-height="29.7cm" fo:margin-top="2cm" fo:margin-bottom="2cm" fo:margin-left="2cm" fo:margin-right="2cm"/></style:page-layout></office:automatic-styles><office:master-styles><style:master-page style:name="Standard" style:page-layout-name="pm1"/></office:master-styles></office:document-styles>`);
  z.file('META-INF/manifest.xml',`<?xml version="1.0" encoding="UTF-8"?><manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.3"><manifest:file-entry manifest:full-path="/" manifest:version="1.3" manifest:media-type="application/vnd.oasis.opendocument.text"/><manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/><manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/>${pics}</manifest:manifest>`);
  return z.generateAsync({type:'blob',mimeType:MIME.odt,compression:'DEFLATE'});
}

/* DOCX */
function makeDocx(o,out){
  const z=new window.JSZip();
  const run=(t,{b,i,sz,c}={})=>{
    const pr=(b?'<w:b/>':'')+(i?'<w:i/>':'')+(c?`<w:color w:val="${c}"/>`:'')+(sz?`<w:sz w:val="${sz}"/>`:'');
    return String(t).split('\n').map((l,k)=>(k?'<w:r><w:br/></w:r>':'')+`<w:r>${pr?'<w:rPr>'+pr+'</w:rPr>':''}<w:t xml:space="preserve">${esc(l)}</w:t></w:r>`).join('');
  };
  const para=(inner,{jc,before,after,lvl,keep}={})=>`<w:p><w:pPr>${keep?'<w:keepNext/>':''}${before!=null||after!=null?`<w:spacing${before!=null?` w:before="${before}"`:''}${after!=null?` w:after="${after}"`:''}/>`:''}${jc?`<w:jc w:val="${jc}"/>`:''}${lvl!=null?`<w:outlineLvl w:val="${lvl}"/>`:''}</w:pPr>${inner}</w:p>`;
  const G='00463C',GR='5B6966';
  let body='',rels='',rid=10,pid=1;
  body+=para(run('Verbale di sopralluogo',{b:1,sz:40,c:G}),{after:0,lvl:0});
  body+=para(run('Stato di conservazione',{sz:24,c:GR}),{after:280});
  for(const[k,v]of metaRows(o))body+=para(run(k+': ',{b:1,c:GR})+run(v),{after:60});
  if(o.note){body+=para(run('Note generali',{b:1,sz:28,c:G}),{before:360,after:80,lvl:1,keep:1});body+=para(run(o.note))}
  out.forEach(({s,fs},i)=>{
    body+=para(run(`Scheda ${i+1}${s.tit?' — '+s.tit:''}`,{b:1,sz:28,c:G}),{before:360,after:80,lvl:1,keep:1});
    for(const[k,v]of schedaRows(s))body+=para(run(k+': ',{b:1,c:GR})+run(v),{after:40});
    for(const pt of parti(s)){
      body+=para(run(pt.tit,{b:1,sz:24}),{before:200,after:60,lvl:2,keep:1});
      for(const[k,v]of pt.rows)body+=para(run(k+': ',{b:1,c:GR})+run(v),{after:40});
      if(pt.descr)body+=para(run(pt.descr),{after:120});
    }
    for(const f of fs){
      const nm=`media/fig${String(f.n).padStart(3,'0')}.jpg`;z.file('word/'+nm,f.u8);
      const id='rId'+(rid++);rels+=`<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="${nm}"/>`;
      let w=15,h=15*f.h/f.w;if(h>11){h=11;w=11*f.w/f.h}
      const cx=Math.round(w*360000),cy=Math.round(h*360000),n=pid++;
      body+=para(`<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${n}" name="Fig ${f.n}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${n}" name="fig${f.n}.jpg"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`,{jc:'center',keep:1,before:120,after:0});
      body+=para(run('Fig. '+f.n,{i:1,sz:18,c:GR}),{jc:'center',after:160});
    }
  });
  if(o.foot)body+=para(run(o.foot,{sz:16,c:GR}),{before:480});
  const W='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
  z.file('[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>');
  z.file('_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  z.file('word/_rels/document.xml.rels',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>${rels}</Relationships>`);
  z.file('word/styles.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:sz w:val="22"/><w:lang w:val="it-IT"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults></w:styles>`);
  z.file('word/document.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${W} xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`);
  return z.generateAsync({type:'blob',mimeType:MIME.docx,compression:'DEFLATE'});
}

/* Pacchetto: PDF + ODT + foto, in una cartella con il nome del sopralluogo */
async function makePack(o,out,base,msg){
  const z=new window.JSZip();const dir=z.folder(base);
  msg('Compongo il PDF…');dir.file(base+'.pdf',makePdf(o,out));
  msg("Compongo l'ODT…");dir.file(base+'.odt',await makeOdt(o,out));
  const fd=dir.folder('foto');
  out.forEach(({s,fs},i)=>{
    const sc='Scheda'+String(i+1).padStart(2,'0')+(slug(s.tit)?'_'+slug(s.tit):'');
    for(const f of fs)fd.file(`${sc}_Fig${String(f.n).padStart(3,'0')}.jpg`,f.u8);
  });
  msg('Comprimo il pacchetto…');
  return z.generateAsync({type:'blob',mimeType:MIME.zip});
}

/* Markdown */
function makeMd(o,out,base){
  const z=new window.JSZip();const br=t=>String(t).replace(/\n/g,'  \n');
  let m='# Verbale di sopralluogo\n\n*Stato di conservazione*\n\n';
  for(const[k,v]of metaRows(o))m+=`- **${k}:** ${v}\n`;
  if(o.note)m+=`\n## Note generali\n\n${br(o.note)}\n`;
  out.forEach(({s,fs},i)=>{
    m+=`\n## Scheda ${i+1}${s.tit?' — '+s.tit:''}\n\n`;
    for(const[k,v]of schedaRows(s))m+=`- **${k}:** ${v}\n`;
    for(const pt of parti(s)){m+=`\n### ${pt.tit}\n\n`;for(const[k,v]of pt.rows)m+=`- **${k}:** ${v}\n`;if(pt.descr)m+=`\n${br(pt.descr)}\n`}
    for(const f of fs){const nm=`foto/fig${String(f.n).padStart(3,'0')}.jpg`;z.file(nm,f.u8);m+=`\n![Fig. ${f.n}](${nm})  \n*Fig. ${f.n}*\n`}
  });
  if(o.foot)m+=`\n---\n\n${o.foot}\n`;
  z.file(base+'.md',m);
  return z.generateAsync({type:'blob',mimeType:MIME.zip,compression:'DEFLATE'});
}

/* ---------- backup e ripristino ---------- */
async function backup(){
  await flush();
  const ov=document.createElement('div');ov.className='ov';
  ov.innerHTML='<div class="sh"><h2>Backup completo</h2><p class="mute" id="xp">Preparo…</p><div id="xr"></div><button data-c>Chiudi</button></div>';
  ov.addEventListener('click',e=>{if(e.target===ov||e.target.closest('[data-c]'))ov.remove()});
  document.body.appendChild(ov);
  const xp=ov.querySelector('#xp');
  try{
    const z=new window.JSZip();const all=Object.values(list);let n=0;
    for(const o of all)for(const s of o.schede)for(const f of s.foto){const b=await blobOf(f.k);if(b){z.file('foto/'+f.k+'.jpg',b);n++}}
    z.file('sopralluoghi.json',JSON.stringify({app:'sopralluogo',versione:VERSIONE,creato:new Date().toISOString(),sopralluoghi:all}));
    xp.textContent=`Comprimo ${all.length} sopralluoghi e ${n} foto…`;
    const blob=await z.generateAsync({type:'blob',mimeType:MIME.zip});
    xp.textContent='Pronto. Conservalo sul PC o sul NAS.';
    deliver(ov.querySelector('#xr'),blob,`Sopralluoghi_backup_${today()}.zip`);
  }catch(e){xp.textContent='Backup non riuscito.'}
}
async function restore(file){
  try{
    const z=await window.JSZip.loadAsync(file);const j=z.file('sopralluoghi.json');
    if(!j)return toast('Questo file non è un backup di Sopralluogo');
    const data=JSON.parse(await j.async('string'));let n=0;
    for(const o of data.sopralluoghi||[]){
      if(!o||!o.id||!Array.isArray(o.schede))continue;
      const l=list[o.id];if(l&&(l.upd||0)>=(o.upd||0))continue;
      for(const s of o.schede)for(const f of s.foto){const e=z.file('foto/'+f.k+'.jpg');if(e){const b=new Blob([await e.async('uint8array')],{type:'image/jpeg'});await fotoPut(f.k,b);blobs.set(f.k,b)}}
      mig(o);await sopPut(o);list[o.id]=o;n++;
    }
    render();toast(n?`Ripristinati ${n} sopralluoghi`:'Nessun sopralluogo nuovo nel backup');
  }catch(e){toast('Ripristino non riuscito')}
}

/* ---------- avvio ---------- */
(async()=>{
  try{if(navigator.storage&&navigator.storage.persist)await navigator.storage.persist()}catch(e){}
  const all=await sopAll();
  for(const o of all||[])list[o.id]=mig(o);
  render();
})();
if('serviceWorker' in navigator&&location.protocol!=='file:'){
  const had=!!navigator.serviceWorker.controller;let fatto=false;
  navigator.serviceWorker.addEventListener('controllerchange',async()=>{
    if(!had||fatto)return;fatto=true;
    if(!cur){await flush();location.reload()}
    else toast('Aggiornamento pronto: chiudi e riapri l\'app',null,null,6000);
  });
  navigator.serviceWorker.register('sw.js').then(r=>r.update()).catch(()=>{});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)navigator.serviceWorker.getRegistration().then(r=>r&&r.update()).catch(()=>{})});
}
}
