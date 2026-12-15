/* MONTASTIER — noyau : Supabase (base, temps réel, fichiers, comptes), écritures hors ligne, conflits, droits, interface commune */
(()=>{
const A=window.APP={views:{},S:{},got:{},me:{id:null,email:'',role:'Compagnon',name:'',owner:false},writable:true,online:navigator.onLine,profils:new Map()};
const COLS=A.COLS=['chantiers','routes','branchements','interventions','journal','fournitures','carto','photos','documents','mouvements','historique','membres','parametres'];
COLS.forEach(c=>A.S[c]=[]);

/* ---------- configuration Supabase ----------
   Renseignez ces deux valeurs avant d'héberger l'application pour toute l'équipe
   (Supabase → Project Settings → API). Sinon, l'écran de configuration les demande
   et les garde sur l'appareil. */
const MT_SUPABASE_URL='';
const MT_SUPABASE_ANON_KEY='';
A.SB_LIB='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.117.3/dist/umd/supabase.js';
A.demoMode=()=>{try{return localStorage.getItem('mt_demo')==='1'}catch(e){return false}};
A.setDemo=on=>{try{on?localStorage.setItem('mt_demo','1'):localStorage.removeItem('mt_demo')}catch(e){}};
A.config=()=>{if(MT_SUPABASE_URL&&MT_SUPABASE_ANON_KEY)return{url:MT_SUPABASE_URL,key:MT_SUPABASE_ANON_KEY,fixed:true};if(A.demoMode())return{url:'https://demonstration.local',key:'demo',demo:true};try{const c=JSON.parse(localStorage.getItem('mt_supabase')||'null');if(c&&c.url&&c.key)return c}catch(e){}return null};
A.setConfig=c=>{try{c?localStorage.setItem('mt_supabase',JSON.stringify({url:c.url,key:c.key})):localStorage.removeItem('mt_supabase')}catch(e){}};

/* ---------- utilitaires ---------- */
const esc=A.esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
A.num=(n,d=0)=>(+n||0).toLocaleString('fr-FR',{minimumFractionDigits:d,maximumFractionDigits:d});
A.today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
A.dayStr=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
A.fmtD=s=>{if(!s)return'';const p=String(s).split('-');return p.length===3?`${p[2]}/${p[1]}/${p[0]}`:esc(s)};
A.fmtT=t=>t?new Date(t).toLocaleString('fr-FR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}):'';
A.uid=p=>(p||'')+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
A.get=(c,id)=>A.S[c].find(x=>x.id===id);
A.$=(s,r=document)=>r.querySelector(s);A.$$=(s,r=document)=>[...r.querySelectorAll(s)];
A.ico=(p,w=2)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
A.I={plus:'<path d="M12 5v14M5 12h14"/>',edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',back:'<path d="M15 18l-6-6 6-6"/>',cam:'<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="4"/>',img:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 17l-5-5-9 8"/>',doc:'<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6"/>',pin:'<path d="M12 22s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',up:'<path d="M12 19V5M5 12l7-7 7 7"/>',dl:'<path d="M12 5v14M5 12l7 7 7-7"/>',road:'<path d="M5 21L9 3M19 21L15 3M12 4v3M12 11v3M12 18v3"/>',br:'<path d="M3 12h10M13 12l4-6M13 12l4 6"/><circle cx="19" cy="6" r="2"/><circle cx="19" cy="18" r="2"/>',tool:'<path d="M14 6l4-4 4 4-4 4M18 6L8 16l-4 4-2-2 4-4 10-10"/>',
 ok:'<path d="M5 12l5 5L20 7"/>',warn:'<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',out:'<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4"/><path d="M10 16l-4-4 4-4M6 12h11"/>',cloud:'<path d="M7 18h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 18z"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',bolt:'<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',layers:'<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',km:'<path d="M3 17l5-5 4 4 8-8"/><path d="M14 8h6v6"/>',bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',site:'<path d="M2 20h20M5 20V9l7-5 7 5v11"/><path d="M9 20v-6h6v6"/>'};
A.reseauCls=r=>/eau|aep/i.test(r||'')?'eau':/lec/i.test(r||'')?'elec':'';
A.STATUTS=['En préparation','En cours','Suspendu','Terminé'];
A.RESEAUX=()=>{const p=A.get('parametres','reseaux');return p&&Array.isArray(p.liste)&&p.liste.length?p.liste:[{nom:'Eau potable',couleur:'#3b8cff'},{nom:'Électricité',couleur:'#ffc531'},{nom:'Assainissement',couleur:'#b07a4f'},{nom:'Télécom',couleur:'#a77bff'},{nom:'Autre',couleur:'#7d8aa0'}]};
A.reseauColor=r=>(A.RESEAUX().find(x=>x.nom===r)||{}).couleur||'#7d8aa0';
/* photothèque d'illustration : photos réelles importées par l'entreprise (Supabase Storage) */
A.ILLUS=[['accueil',"Accueil — galerie (image principale)"],['chantiers','En-tête Chantiers'],['fournitures','En-tête Fournitures'],['pelle','Pelle mécanique / terrassement'],['trancheuse','Trancheuse / réseau électrique'],['camion','Camion benne'],['forage','Forage dirigé'],['pose','Pose de canalisation'],['branchement','Branchement / raccordement'],['tranchee','Tranchée ouverte']];
A.ILLUS.push(['cat:Canalisations','Fourniture — Canalisations'],['cat:Gaines électriques','Fourniture — Gaines électriques'],['cat:Raccords','Fourniture — Raccords'],['cat:Vannes','Fourniture — Vannes'],['cat:Regards','Fourniture — Regards'],['cat:Coffrets','Fourniture — Coffrets'],['cat:Grillages avertisseurs','Fourniture — Grillages avertisseurs'],['cat:Sable','Fourniture — Sable'],['cat:Graviers','Fourniture — Graviers'],['cat:Matériaux de remblai','Fourniture — Matériaux de remblai'],['cat:Pièces de raccordement','Fourniture — Pièces de raccordement'],['cat:Fournitures diverses','Fourniture — Divers']);
A.illus=k=>{const p=A.get('parametres','illustrations');const v=p&&p.slots&&p.slots[k];if(!v)return'';return typeof v==='string'&&v.startsWith('http')?v:A.fileURL('photos',v)};
/* en-tête photo : photo importée (Ken Burns), sinon rendu 3D du studio */
A.headBg=(node,k,extra)=>{if(!node)return;const u=A.illus(k)||extra||'';if(node.dataset.bg===u)return;node.dataset.bg=u;let b=node.querySelector(':scope>.bgph');
 if(u){if(!b){b=document.createElement('div');b.className='bgph';node.prepend(b)}b.style.backgroundImage=`url("${u}")`}else if(b)b.remove();
 const a=node.querySelector('.art');if(a)a.style.display=u?'none':''};
A.UNITES=()=>{const p=A.get('parametres','unites');return p&&Array.isArray(p.liste)&&p.liste.length?p.liste:['m','m²','m³','u','t','kg','l','h','forfait']};
A.initials=s=>String(s||'?').trim().split(/[\s.@_-]+/).filter(Boolean).slice(0,2).map(x=>x[0].toUpperCase()).join('')||'?';
A.vibrate=(p=8)=>{try{if(navigator.userActivation&&!navigator.userActivation.hasBeenActive)return;navigator.vibrate&&navigator.vibrate(p)}catch(e){}};

/* ---------- chargement de bibliothèques ---------- */
const scripts={};
A.loadScript=src=>scripts[src]||(scripts[src]=new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.crossOrigin='anonymous';s.onload=res;s.onerror=()=>{delete scripts[src];rej(new Error('chargement impossible'))};document.head.appendChild(s)}));
A.loadCSS=href=>{if(A.$(`link[href="${href}"]`))return;const l=document.createElement('link');l.rel='stylesheet';l.href=href;document.head.appendChild(l)};
/* Three.js r160 (modules ES) : partagé par l'accueil, le studio, la coupe et la vue 3D du plan */
A.three=()=>A._three||(A._three=import('three').then(T=>{window.THREE=T;return T}).catch(e=>{A._three=null;throw e}));
A.addon=p=>import('three/addons/'+p);

/* ---------- rôles et droits ---------- */
A.ROLES=['Administrateur','Conducteur de travaux','Chef de chantier',"Chef d'équipe",'Compagnon'];
A.DATA_COLS=[['chantiers','Chantiers'],['routes','Routes'],['branchements','Branchements'],['interventions','Travaux spécifiques'],['journal','Saisies linéaire'],['carto','Plan (points, tracés)'],['photos','Photos'],['documents','Documents'],['fournitures','Fournitures'],['mouvements','Livraisons / consommations'],['parametres','Paramètres'],['membres','Utilisateurs et rôles']];
const all=v=>Object.fromEntries(A.DATA_COLS.map(([k])=>[k,v]));
A.PERM_DEF={
 'Administrateur':all('cud'),
 'Conducteur de travaux':{...all('cud'),parametres:'',membres:''},
 'Chef de chantier':{chantiers:'u',routes:'cud',branchements:'cud',interventions:'cud',journal:'cud',carto:'cud',photos:'cud',documents:'cud',fournitures:'cu',mouvements:'cud',parametres:'',membres:''},
 "Chef d'équipe":{chantiers:'',routes:'u',branchements:'cu',interventions:'cu',journal:'cu',carto:'cu',photos:'cu',documents:'c',fournitures:'',mouvements:'c',parametres:'',membres:''},
 'Compagnon':{chantiers:'',routes:'',branchements:'',interventions:'',journal:'c',carto:'c',photos:'c',documents:'',fournitures:'',mouvements:'c',parametres:'',membres:''}};
A.permTable=()=>{const p=A.get('parametres','droits');const t=JSON.parse(JSON.stringify(A.PERM_DEF));if(p&&p.table)for(const r of A.ROLES)if(p.table[r]&&r!=='Administrateur')Object.assign(t[r],p.table[r]);return t};
A.can=(col,act)=>{if(!A.db||!A.writable)return false;const t=A.permTable()[A.me.role]||{};return (t[col]||'').includes(act)};
/* miroir de la fonction SQL mt_role() : profil par identifiant, sinon par e-mail (invitation), base vierge = administrateur */
A.memberOf=()=>{const M=A.S.membres;const em=(A.me.email||'').toLowerCase();return M.find(x=>x.id===A.me.id&&A.ROLES.includes(x.role))||(em&&M.find(x=>String(x.email||'').toLowerCase()===em&&A.ROLES.includes(x.role)))||null};
function computeRole(){
 const m=A.me.id&&A.memberOf();
 A.me.role=m?m.role:(A.got.membres&&!server.membres.length&&!A.S.membres.length)?'Administrateur':'Compagnon';
 A.me.owner=A.me.role==='Administrateur';
}

/* ---------- rendu ---------- */
let rq=0;const refreshers=new Set();
A.onRefresh=fn=>{refreshers.add(fn);return()=>refreshers.delete(fn)};
A.refresh=()=>{if(rq)return;rq=requestAnimationFrame(()=>{rq=0;computeRole();
 const v=A.views[A.view];if(v&&v.render&&!A.$('#v-'+A.view).hidden)try{v.render(A.$('#v-'+A.view))}catch(e){console.error(e)}
 refreshers.forEach(f=>{try{f()}catch(e){console.error(e)}});syncUI()})};

/* ---------- cache local (IndexedDB) : démarrage instantané et consultation hors ligne ---------- */
const idb=(()=>{let p;return()=>p||(p=new Promise((res,rej)=>{try{const r=indexedDB.open('montastier',2);r.onupgradeneeded=()=>{const d=r.result;['up','cache','studio'].forEach(s=>{if(!d.objectStoreNames.contains(s))d.createObjectStore(s,{keyPath:'id'})})};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}}))})();
const idbAll=async(store='up')=>{try{const d=await idb();return await new Promise(r=>{const q=d.transaction(store).objectStore(store).getAll();q.onsuccess=()=>r(q.result||[]);q.onerror=()=>r([])})}catch(e){return[]}};
const idbGet=async(store,id)=>{try{const d=await idb();return await new Promise(r=>{const q=d.transaction(store).objectStore(store).get(id);q.onsuccess=()=>r(q.result||null);q.onerror=()=>r(null)})}catch(e){return null}};
const idbPut=async(v,store='up')=>{const d=await idb();return new Promise((r,j)=>{const t=d.transaction(store,'readwrite');t.objectStore(store).put(v);t.oncomplete=r;t.onerror=()=>j(t.error)})};
const idbDel=async(id,store='up')=>{try{const d=await idb();d.transaction(store,'readwrite').objectStore(store).delete(id)}catch(e){}};
A.idb={all:idbAll,get:idbGet,put:idbPut,del:idbDel};
const cacheKey=()=>{const c=A.config();return c&&A.me.id?c.url+'|'+A.me.id:null};
let cacheT=0;
function saveCacheSoon(){clearTimeout(cacheT);cacheT=setTimeout(()=>{const k=cacheKey();if(!k||!A.ready)return;idbPut({id:k,t:Date.now(),server,profils:[...A.profils.entries()]},'cache').catch(()=>{})},1500)}
async function loadCache(){const k=cacheKey();if(!k)return false;const c=await idbGet('cache',k);if(!c||!c.server)return false;
 COLS.forEach(col=>{if(Array.isArray(c.server[col])){server[col]=c.server[col];A.got[col]=true;overlay(col)}});(c.profils||[]).forEach(([id,p])=>A.profils.set(id,p));A.cachedAt=c.t;A.refresh();return true}

/* ---------- file d'attente hors ligne ---------- */
const QK='mt_queue_v1';
let Q=[];try{Q=JSON.parse(localStorage.getItem(QK)||'[]')}catch(e){Q=[]}
const saveQ=()=>{try{localStorage.setItem(QK,JSON.stringify(Q))}catch(e){A.toast('Stockage local plein : synchronisez avant de continuer','err')}};
const server={};COLS.forEach(c=>server[c]=[]);
const recent=[];/* écritures confirmées pas encore revenues par le temps réel */
function overlay(c){
 let list=server[c].slice();
 for(let i=recent.length-1;i>=0;i--){const q=recent[i];const [qc,id]=q.k.split('/');if(qc!==c)continue;const sv=list.find(x=>x.id===id);
  const seen=q.op==='delete'?!sv:(sv&&(sv.updatedAt||0)>=(q.data.updatedAt||0));if(seen||Date.now()-q.at>60000)recent.splice(i,1)}
 for(const q of [...recent,...Q]){const [qc,id]=q.k.split('/');if(qc!==c)continue;const i=list.findIndex(x=>x.id===id);
  if(q.op==='delete'){if(i>=0)list.splice(i,1)}else{const d={id,...q.data,_pending:true};if(i>=0)list[i]=d;else list.push(d)}}
 A.S[c]=list;
}
const withTimeout=(p,ms)=>Promise.race([p,new Promise((_,r)=>setTimeout(()=>r({code:'timeout'}),ms))]);
/* erreurs définitives (droits, donnée invalide) : l'écriture est abandonnée ; sinon on réessaie plus tard */
const permanent=r=>r&&r.error&&((r.status>=400&&r.status<500&&r.status!==408&&r.status!==429)||/^(42501|22|23|42P01|PGRST)/.test(r.error.code||''));
const sbDo=async(p,ms=20000)=>{const r=await withTimeout(p,ms);if(r&&r.error){if(permanent(r))throw{code:'refused',message:r.error.message,pg:r.error.code};throw{code:'network',message:r.error.message}}return r};
let flushing=false;
A.flush=async()=>{
 if(flushing||!A.db||!Q.length)return;flushing=true;syncUI();
 try{
  while(Q.length){
   const q=Q[0];const [col,id]=q.k.split('/');
   /* lot : écritures consécutives sans contrôle de version sur la même table → un seul aller-retour */
   if(q.op==='set'&&q.base==null){let n=0;while(n<Q.length&&n<250&&Q[n].op==='set'&&Q[n].base==null&&Q[n].k.startsWith(col+'/'))n++;
    if(n>1){const batch=Q.slice(0,n);try{await sbDo(A.db.from(col).upsert(batch.map(b=>({id:b.k.slice(col.length+1),data:b.data})),{onConflict:'id'}),60000);
      batch.forEach(b=>{const bid=b.k.slice(col.length+1);const i=server[col].findIndex(x=>x.id===bid);const d={id:bid,...b.data};if(i>=0)server[col][i]=d;else server[col].push(d);if(!b.hist)recent.push({...b,at:Date.now()})});
      Q.splice(0,n);saveQ();saveCacheSoon();continue}catch(e){if(!(e&&e.code==='refused'))break}}}
   if(q.op==='delete'&&q.base==null&&!q.file){let n=0;while(n<Q.length&&n<250&&Q[n].op==='delete'&&Q[n].base==null&&!Q[n].file&&Q[n].k.startsWith(col+'/'))n++;
    if(n>1){const ids=Q.slice(0,n).map(b=>b.k.slice(col.length+1));try{const r=await sbDo(A.db.from(col).delete().in('id',ids).select('id'),60000);const gone=new Set((r.data||[]).map(x=>x.id));
      server[col]=server[col].filter(x=>!gone.has(x.id));if(gone.size<ids.length)A.toast(`${ids.length-gone.size} suppression(s) refusée(s) par le serveur`,'err');Q.splice(0,n);saveQ();saveCacheSoon();continue}catch(e){if(!(e&&e.code==='refused'))break}}}
   try{
    if(q.base!=null){
     const r=await sbDo(A.db.from(col).select('data').eq('id',id).maybeSingle());
     const cur=r.data?r.data.data:null;
     if(cur&&cur.updatedAt!==q.base&&cur.updatedBy!==A.me.id){
      if(q.op==='delete'){Q.shift();saveQ();A.toast('Suppression annulée : l\'élément a été modifié par quelqu\'un d\'autre entre-temps','err');logH('conflit',q.k,'Suppression annulée (modifié ailleurs)');continue}
      const merged={...cur};(q.changed||Object.keys(q.data)).forEach(k=>{merged[k]=q.data[k]});merged.updatedAt=Date.now();merged.updatedBy=A.me.id;q.data=merged;
      logH('conflit',q.k,'Fusion automatique : '+(q.changed||[]).join(', '));
     }
    }
    if(q.op==='delete'){
     const r=await sbDo(A.db.from(col).delete().eq('id',id).select('id'));
     if(!(r.data||[]).length&&server[col].some(x=>x.id===id))throw{code:'refused',message:'suppression refusée'};
     server[col]=server[col].filter(x=>x.id!==id);
     if(q.file)A.storage.remove(q.file.bucket,[q.file.path]).catch(()=>{});
    }else{
     await sbDo(A.db.from(col).upsert({id,data:q.data},{onConflict:'id'}));
     const i=server[col].findIndex(x=>x.id===id);const d={id,...q.data};if(i>=0)server[col][i]=d;else server[col].push(d);
    }
    Q.shift();saveQ();if(!q.hist)recent.push({...q,at:Date.now()});saveCacheSoon();
   }catch(e){
    if(e&&e.code==='refused'){Q.shift();saveQ();A.toast(/42501|row-level|refus/i.test((e.pg||'')+(e.message||''))?'Écriture refusée par le serveur : droits insuffisants pour votre profil':'Écriture refusée (donnée invalide) : '+(e.message||''),'err');COLS.forEach(overlay);A.refresh();continue}
    break;
   }
  }
 }finally{flushing=false;COLS.forEach(overlay);A.refresh();if(Q.length)setTimeout(A.flush,20000)}
};
function enqueue(item){
 const i=Q.findIndex(q=>q.k===item.k&&!q.hist);
 if(i>=0&&Q[i].op!=='delete'&&item.op!=='delete'){item.base=Q[i].base;item.changed=[...new Set([...(Q[i].changed||[]),...(item.changed||[])])];Q.splice(i,1)}
 Q.push(item);saveQ();overlay(item.k.split('/')[0]);A.refresh();A.flush();
}
function logH(action,k,label){
 const id=A.uid('h');const [col,docId]=k.split('/');
 Q.push({k:'historique/'+id,op:'set',hist:1,data:{t:Date.now(),user:A.me.id,role:A.me.role,action,col,docId,label:String(label||'').slice(0,160)}});saveQ();
}
A.labelOf=(c,d)=>d?(d.nom||d.designation||d.numero||d.titre||d.type||d.legende||d.id):'';
/* écrit un document complet ; base = version lue à l'ouverture du formulaire (détection de conflit) */
A.save=async(c,id,changes,base)=>{
 const isNew=!id;id=id||A.uid(c.slice(0,2));
 const cur=A.get(c,id);
 if(!A.can(c,isNew||!cur?'c':'u')){A.toast('Action non autorisée pour votre profil ('+A.me.role+')','err');return null}
 let data;
 if(cur&&base&&cur.updatedAt!==base.updatedAt&&cur.updatedBy!==A.me.id){
  const choice=await conflictDlg(c,base,cur,changes);if(!choice)return null;
  data=choice==='mine'?{...cur,...changes}:choice==='merge'?{...cur,...Object.fromEntries(Object.entries(changes).filter(([k,v])=>JSON.stringify(v)!==JSON.stringify(base[k])))}:null;
  if(!data)return id;
 }else data={...(cur||{}),...changes};
 delete data.id;delete data._pending;
 const now=Date.now();if(isNew||!cur){data.createdAt=now;data.createdBy=A.me.id}
 data.updatedAt=now;data.updatedBy=A.me.id;
 const changed=Object.keys(changes);
 logH(isNew||!cur?'création':'modification',c+'/'+id,(isNew||!cur?'':changed.filter(k=>!['updatedAt','updatedBy'].includes(k)).slice(0,6).join(', ')+' — ')+A.labelOf(c,{...data,id}));
 enqueue({k:c+'/'+id,op:'set',data,base:cur?cur.updatedAt??null:null,changed});
 A.vibrate(6);
 return id;
};
A.remove=async(c,id,silent,file)=>{
 const cur=A.get(c,id);if(!cur)return;
 if(!A.can(c,'d')){A.toast('Suppression non autorisée pour votre profil','err');return false}
 if(!silent)logH('suppression',c+'/'+id,A.labelOf(c,cur));
 enqueue({k:c+'/'+id,op:'delete',base:cur._pending?null:cur.updatedAt??null,file:file||null});return true;
};
/* écritures en masse (restauration, purge, démonstration) : une seule ligne d'historique */
A.bulk=(ops,label)=>{logH('lot',ops[0]?.k||'x/x',label);for(const o of ops)Q.push({k:o.k,op:o.op,data:o.data,base:null});saveQ();A.COLS.forEach(overlay);A.refresh();A.flush()};
A.queueInfo=()=>({n:Q.length,items:Q.slice(0,5).map(q=>q.k)});
A.pendingCount=()=>Q.filter(q=>!q.hist).length+A.photoQueue;

function conflictDlg(c,base,cur,mine){
 const keys=Object.keys(mine).filter(k=>JSON.stringify(mine[k])!==JSON.stringify(cur[k]));
 return new Promise(res=>{
  const m=A.modal('Conflit de modification',`<p>Cet élément a été modifié par quelqu'un d'autre pendant que vous l'éditiez (${A.fmtT(cur.updatedAt)}).</p>
  <div class="scroll"><table class="t"><thead><tr><th>Champ</th><th>Leur version</th><th>Votre version</th></tr></thead><tbody>${keys.map(k=>`<tr><td>${esc(k)}</td><td>${esc(cur[k])}</td><td><b>${esc(mine[k])}</b></td></tr>`).join('')||'<tr><td colspan="3">Aucune différence sur vos champs.</td></tr>'}</tbody></table></div>`,
  {foot:`<button class="b d" data-r="">Annuler</button><button class="b d" data-r="theirs">Garder la leur</button><button class="b d" data-r="mine">Garder la mienne</button><button class="b p" data-r="merge">Fusionner</button>`,onClose:()=>res(null)});
  m.el.addEventListener('click',e=>{const b=e.target.closest('[data-r]');if(b){const r=b.dataset.r;m.close(true);res(r||null)}});
 });
}

/* ---------- fichiers : Supabase Storage (seaux privés, liens signés mis en cache) ---------- */
const BLANK='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const SK='mt_signed_v1';let signed={};try{signed=JSON.parse(localStorage.getItem(SK)||'{}')}catch(e){signed={}}
const toSign={};let signT=0;
function saveSigned(){try{const now=Date.now();for(const k in signed)if(signed[k].exp<now)delete signed[k];localStorage.setItem(SK,JSON.stringify(signed))}catch(e){}}
async function signBatch(){
 signT=0;if(!A.db)return;const jobs=Object.entries(toSign);for(const k in toSign)delete toSign[k];
 let changed=false;
 for(const [bucket,set] of jobs){const paths=[...set];for(let i=0;i<paths.length;i+=100){
  try{const {data,error}=await A.db.storage.from(bucket).createSignedUrls(paths.slice(i,i+100),7*86400);if(error)throw error;
   (data||[]).forEach(d=>{if(d.signedUrl&&!d.error){signed[bucket+'/'+d.path]={url:d.signedUrl,exp:Date.now()+7*86400e3};changed=true}})}catch(e){}}}
 if(changed){saveSigned();A.refresh()}
}
A.fileURL=(bucket,path)=>{if(!path)return'';const s=signed[bucket+'/'+path];if(s&&s.exp>Date.now()+3600e3)return s.url;
 (toSign[bucket]||(toSign[bucket]=new Set())).add(path);if(!signT)signT=setTimeout(signBatch,40);return s?s.url:BLANK};
A.BLANK=BLANK;
A.storage={
 async upload(bucket,blob,name){
  if(!A.db)throw{message:'Stockage Supabase indisponible'};
  const ext=((name||blob.name||'').match(/\.([a-z0-9]{2,5})$/i)||[])[1]||(/png/.test(blob.type)?'png':/webp/.test(blob.type)?'webp':/pdf/.test(blob.type)?'pdf':/jpe?g/.test(blob.type)?'jpg':'bin');
  const d=new Date();const path=`${d.getFullYear()}/${String(d.getMonth()+1).padStart(2,'0')}/${A.uid()}.${ext.toLowerCase()}`;
  const {error}=await withTimeout(A.db.storage.from(bucket).upload(path,blob,{contentType:blob.type||'application/octet-stream',cacheControl:'31536000',upsert:false}),120000);
  if(error)throw{code:/mime|type/i.test(error.message)?'unsupported_type':'upload',message:error.message};
  return{bucket,path};
 },
 async remove(bucket,paths){if(!A.db)return;await A.db.storage.from(bucket).remove(paths);paths.forEach(p=>delete signed[bucket+'/'+p]);saveSigned()},
 async link(bucket,path,download){const {data,error}=await A.db.storage.from(bucket).createSignedUrl(path,3600,download?{download}:undefined);if(error)throw error;return data.signedUrl},
 async list(bucket){const {data,error}=await A.db.storage.from(bucket).list('',{limit:200,sortBy:{column:'created_at',order:'desc'}});if(error)throw error;return(data||[]).filter(f=>f.id)}
};

/* ---------- photos : compression, envoi, file hors ligne (IndexedDB) ---------- */
A.photoQueue=0;const blobURL={};
A.localPhotos=[];
async function loadLocal(){A.localPhotos=await idbAll('up');A.photoQueue=A.localPhotos.length;A.localPhotos.forEach(p=>{if(!blobURL[p.id])blobURL[p.id]=URL.createObjectURL(p.blob)});A.refresh()}
async function compress(file){
 if(!/^image\/(jpeg|png|webp)/.test(file.type))return file;
 try{const bmp=await createImageBitmap(file);const m=2200,r=Math.min(1,m/Math.max(bmp.width,bmp.height));
  if(r===1&&file.size<1.5e6)return file;
  const c=document.createElement('canvas');c.width=Math.round(bmp.width*r);c.height=Math.round(bmp.height*r);const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(bmp,0,0,c.width,c.height);
  return await new Promise(res=>c.toBlob(b=>res(b||file),'image/jpeg',.86));}catch(e){return file}
}
A.compress=f=>compress(f);
A.photoURL=p=>p._local?blobURL[p.id]:p.path?A.fileURL(p.bucket||'photos',p.path):(p.url&&/^https?:/.test(p.url)?p.url:BLANK);
A.photosFor=f=>[...A.S.photos.filter(f),...A.localPhotos.map(p=>({...p.meta,id:p.id,_local:true})).filter(f)].sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.createdAt||0)-(a.createdAt||0));
let upBusy=false;
A.flushPhotos=async()=>{
 if(upBusy||!A.db||!A.online||!A.localPhotos.length)return;upBusy=true;syncUI();
 try{for(const p of [...A.localPhotos]){
  try{const r=await A.storage.upload('photos',p.blob,p.blob.name||'photo.jpg');
   await A.save('photos',null,{...p.meta,bucket:r.bucket,path:r.path,taille:p.blob.size||0});await idbDel(p.id);URL.revokeObjectURL(blobURL[p.id]);delete blobURL[p.id];
  }catch(e){if(e&&e.code==='unsupported_type'){await idbDel(p.id);A.toast(e.message||'Type de fichier refusé','err')}else break}
 }}finally{upBusy=false;await loadLocal()}
};
/* ouvre le formulaire d'ajout de photos ; links = {chantierId, routeId, ...}; opts.selects = sélecteurs d'association */
A.addPhotos=(links={},opts={})=>{
 if(!A.can('photos','c')){A.toast('Ajout de photos non autorisé pour votre profil','err');return}
 const sel=opts.selects||'';
 const m=A.modal('Ajouter des photos',`
  <div class="fgrid">
   <div class="f"><span>Photos</span><div style="display:flex;gap:10px;flex-wrap:wrap">
    <label class="b p">${A.ico(A.I.cam)}Prendre une photo<input type="file" accept="image/*" capture="environment" hidden data-in></label>
    <label class="b d">${A.ico(A.I.img)}Importer<input type="file" accept="image/*" multiple hidden data-in></label></div>
    <div class="gal" data-prev style="margin-top:12px"></div></div>
   ${sel}
   <label class="f"><span>Légende</span><input class="inp" name="legende" maxlength="200" placeholder="Ex. : pose de la vanne, regard n°4…"></label>
   <label class="f h"><span>Date</span><input class="inp" type="date" name="date" value="${A.today()}"></label>
  </div>`,{foot:`<button class="b d" data-close>Annuler</button><button class="b p" data-ok disabled>Enregistrer</button>`});
 let files=[];
 m.el.addEventListener('change',e=>{if(!e.target.matches('[data-in]'))return;files.push(...e.target.files);e.target.value='';
  A.$('[data-prev]',m.el).innerHTML=files.map(f=>`<button type="button" tabindex="-1"><img alt="" src="${URL.createObjectURL(f)}"></button>`).join('');A.$('[data-ok]',m.el).disabled=!files.length});
 A.$('[data-ok]',m.el).onclick=async()=>{
  const fd=Object.fromEntries(A.$$('[name]',m.el).map(i=>[i.name,i.value]));
  const meta={...links,legende:fd.legende||'',date:fd.date||A.today()};
  ['chantierId','routeId','branchementId','interventionId','pointId'].forEach(k=>{if(fd[k]!==undefined)meta[k]=fd[k]||''});
  A.$('[data-ok]',m.el).disabled=true;A.$('[data-ok]',m.el).textContent='Préparation…';
  for(const f of files){const blob=await compress(f);const id=A.uid('lp');try{await idbPut({id,blob,meta:{...meta,createdAt:Date.now()}})}catch(e){A.toast('Impossible de stocker la photo sur l\'appareil','err')}}
  m.close(true);await loadLocal();A.toast(files.length+' photo(s) enregistrée(s)'+(A.online&&A.db?' — envoi vers Supabase en cours':' — envoi au retour du réseau'),'ok');A.flushPhotos();
 };
};
A.gallery=list=>list.length?`<div class="gal">${list.map(p=>`<button data-ph="${esc(p.id)}" data-phl="${esc(list.map(x=>x.id).join(','))}"><img loading="lazy" alt="${esc(p.legende)}" src="${esc(A.photoURL(p))}"><span>${esc(p.legende||'')}${p.date?' · '+A.fmtD(p.date):''}</span>${p._local?'<i class="pend">À envoyer</i>':''}</button>`).join('')}</div>`:'<div class="empty">Aucune photo.</div>';

/* visionneuse plein écran : fond flouté, zoom, pincement, balayage */
function lightbox(ids,start){
 const find=id=>A.photosFor(p=>p.id===id)[0];let i=start;
 const el=document.createElement('div');el.className='lb';el.innerHTML=`<div class="blurbg"></div><div class="stage"><img alt=""></div><div class="bar2"><button data-k="prev" aria-label="Précédente">‹</button><button data-k="next" aria-label="Suivante">›</button><span class="cap"></span><button data-k="zo" aria-label="Dézoomer">−</button><button data-k="zi" aria-label="Zoomer">+</button><button data-k="leg">Légende</button><button data-k="del">Supprimer</button><button data-k="close">Fermer</button></div>`;
 document.body.appendChild(el);const img=A.$('img',el),stage=A.$('.stage',el),bg=A.$('.blurbg',el);
 let s=1,tx=0,ty=0;const apply=()=>img.style.transform=`translate(${tx}px,${ty}px) scale(${s})`;
 const show=()=>{const p=find(ids[i]);if(!p){close();return}s=1;tx=ty=0;apply();img.classList.add('sw');const u=A.photoURL(p);
  const pre=new Image();pre.onload=pre.onerror=()=>{img.src=u;bg.style.backgroundImage=`url("${u}")`;requestAnimationFrame(()=>img.classList.remove('sw'))};pre.src=u;
  const lk=[p.routeId&&A.get('routes',p.routeId)?.nom,p.branchementId&&('Branchement '+(A.get('branchements',p.branchementId)?.numero||'')),p.interventionId&&A.get('interventions',p.interventionId)?.type].filter(Boolean).join(' · ');
  A.$('.cap',el).textContent=`${i+1}/${ids.length} — ${p.legende||'Sans légende'} · ${A.fmtD(p.date)}${lk?' · '+lk:''}`;
  A.$('[data-k=del]',el).hidden=p._local||!A.can('photos','d');A.$('[data-k=leg]',el).hidden=p._local||!A.can('photos','u')};
 const close=()=>{el.style.transition='opacity .25s';el.style.opacity='0';setTimeout(()=>el.remove(),250);removeEventListener('keydown',kd)};
 const nav=d=>{i=(i+d+ids.length)%ids.length;show()};
 const kd=e=>{if(e.key==='Escape')close();if(e.key==='ArrowRight')nav(1);if(e.key==='ArrowLeft')nav(-1)};addEventListener('keydown',kd);
 el.addEventListener('click',async e=>{const k=e.target.closest('[data-k]')?.dataset.k;if(!k)return;
  if(k==='close')close();if(k==='next')nav(1);if(k==='prev')nav(-1);
  if(k==='zi'){s=Math.min(6,s*1.5);apply()}if(k==='zo'){s=Math.max(1,s/1.5);if(s===1)tx=ty=0;apply()}
  if(k==='del'){const p=find(ids[i]);if(await A.confirm('Supprimer cette photo ?')){await A.remove('photos',p.id,false,p.path?{bucket:p.bucket||'photos',path:p.path}:null);ids.splice(i,1);if(!ids.length)close();else{i%=ids.length;show()}}}
  if(k==='leg'){const p=find(ids[i]);const v=await A.ask('Légende de la photo',p.legende||'');if(v!=null){await A.save('photos',p.id,{legende:v},p);setTimeout(show,50)}}});
 const pts=new Map();let last=null,sw=null;
 stage.addEventListener('pointerdown',e=>{stage.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pts.size===1)sw={x:e.clientX,y:e.clientY,t:Date.now()}});
 stage.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;const pr=pts.get(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pts.size===2){sw=null;const [a,b]=[...pts.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);if(last)s=Math.min(6,Math.max(1,s*d/last));last=d;apply()}
  else if(s>1){tx+=e.clientX-pr.x;ty+=e.clientY-pr.y;apply()}
  else if(sw){tx=e.clientX-sw.x;img.style.transform=`translateX(${tx}px) rotate(${tx/60}deg)`}});
 const up=e=>{pts.delete(e.pointerId);if(pts.size<2)last=null;
  if(sw&&s===1){const dx=e.clientX-sw.x;tx=0;if(Math.abs(dx)>70)nav(dx<0?1:-1);else apply()}sw=null};
 stage.addEventListener('pointerup',up);stage.addEventListener('pointercancel',up);
 stage.addEventListener('wheel',e=>{e.preventDefault();s=Math.min(6,Math.max(1,s*(e.deltaY<0?1.15:1/1.15)));if(s===1)tx=ty=0;apply()},{passive:false});
 stage.addEventListener('dblclick',()=>{s=s>1?1:2.5;tx=ty=0;apply()});
 show();
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-ph]');if(b){const ids=b.dataset.phl.split(',');lightbox(ids,ids.indexOf(b.dataset.ph))}});

/* documents (seau « documents ») */
A.addDocs=links=>{
 if(!A.can('documents','c')){A.toast('Ajout de documents non autorisé pour votre profil','err');return}
 if(!A.db||!A.online){A.toast('Connexion requise pour envoyer un document vers Supabase','err');return}
 const inp=document.createElement('input');inp.type='file';inp.multiple=true;inp.accept='.pdf,image/*,.csv,.txt,.md,.json,.xlsx,.xls,.docx,.doc,.dwg,.dxf';
 inp.onchange=async()=>{for(const f of inp.files){A.toast('Envoi de '+f.name+'…');try{const r=await A.storage.upload('documents',f,f.name);await A.save('documents',null,{...links,nom:f.name,type:f.type,taille:f.size,bucket:r.bucket,path:r.path,date:A.today()});A.toast(f.name+' enregistré dans Supabase','ok')}catch(e){A.toast((e&&e.message)||'Envoi impossible','err')}}};
 inp.click();
};
A.openDoc=async d=>{try{const u=d.path?await A.storage.link(d.bucket||'documents',d.path):d.url;if(!u)throw 0;const a=document.createElement('a');a.href=u;a.target='_blank';a.rel='noopener';document.body.appendChild(a);a.click();a.remove()}catch(e){A.toast('Lien du document indisponible','err')}};

/* ---------- fichiers produits par l'application (exports, sauvegardes) ----------
   Le fichier est téléchargé sur l'appareil ET archivé dans le seau Supabase « exports ». */
A.stamp=()=>A.today()+'_'+new Date().toTimeString().slice(0,5).replace(':','h');
A.download=async(filename,data,mime)=>{
 const blob=data instanceof Blob?data:new Blob([data],{type:mime||(/\.json$/.test(filename)?'application/json':/\.md$/.test(filename)?'text/markdown':/\.xlsx$/.test(filename)?'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':'application/octet-stream')});
 try{const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}catch(e){}
 if(!A.db||!A.online){A.toast('Fichier téléchargé : '+filename+' (archivage Supabase au prochain export en ligne)','ok');return true}
 try{const path=A.stamp()+'_'+filename.replace(/[^\w.-]+/g,'-');const {error}=await A.db.storage.from('exports').upload(path,blob,{contentType:blob.type,upsert:true});if(error)throw error;
  A.toast('Fichier prêt et archivé dans Supabase : '+filename,'ok');A.refresh();return true}
 catch(e){A.toast('Fichier téléchargé ; archivage Supabase impossible : '+((e&&e.message)||''),'err');return true}
};

/* ---------- modales, formulaires, messages ---------- */
const TI={ok:A.I.ok,err:A.I.warn,'':A.I.info};
A.toast=(msg,cls='')=>{let w=A.$('.toasts');if(!w){w=document.createElement('div');w.className='toasts';document.body.appendChild(w)}while(w.children.length>2)w.firstChild.remove();
 const d=cls==='err'?5200:3200;const t=document.createElement('div');t.className='toast '+cls;t.setAttribute('role','status');t.style.setProperty('--d',d+'ms');t.innerHTML=`<span class="ti">${A.ico(TI[cls]||TI[''],2.4)}</span><span></span>`;t.lastChild.textContent=msg;w.appendChild(t);
 if(cls==='err')A.vibrate([10,40,10]);setTimeout(()=>{t.classList.add('out');setTimeout(()=>t.remove(),350)},d)};
A.modal=(title,html,o={})=>{
 const ov=document.createElement('div');ov.className='ovl'+(o.cls?' '+o.cls:'');
 ov.innerHTML=`<div class="dlg ${o.wide?'w':''}" role="dialog" aria-modal="true"><i class="grab" aria-hidden="true"></i><header><h2></h2><button class="tbtn" data-close aria-label="Fermer">${A.ico(A.I.x)}</button></header><div class="bd">${html}</div>${o.foot?`<footer>${o.foot}</footer>`:''}</div>`;
 A.$('h2',ov).textContent=title;A.$('#modals').appendChild(ov);
 const prevFocus=document.activeElement;let off=null,closed=false;
 const m={el:ov,body:A.$('.bd',ov),close(silent){if(closed)return;closed=true;ov.classList.add('out');ov.style.pointerEvents='none';setTimeout(()=>ov.remove(),260);removeEventListener('keydown',kd);off&&off();if(!silent&&o.onClose)o.onClose();try{prevFocus&&prevFocus.focus&&prevFocus.focus({preventScroll:true})}catch(e){}},live(fn){off=A.onRefresh(fn);return m}};
 const top=()=>A.$$('#modals>.ovl:not(.out)').pop();
 const kd=e=>{if(e.key==='Escape'&&ov===top())m.close()};addEventListener('keydown',kd);
 ov.addEventListener('click',e=>{if(e.target===ov||e.target.closest('[data-close]'))m.close()});
 /* feuille mobile : glisser vers le bas pour fermer */
 const dlg=A.$('.dlg',ov),hd=A.$('header',ov);let y0=null,dy=0;
 const sd=e=>{if(innerWidth>600)return;y0=e.touches[0].clientY;dy=0;dlg.style.transition='none'};
 const sm=e=>{if(y0==null)return;dy=Math.max(0,e.touches[0].clientY-y0);dlg.style.transform=`translateY(${dy}px)`};
 const se=()=>{if(y0==null)return;y0=null;dlg.style.transition='transform .35s var(--e-out)';if(dy>110)m.close();else dlg.style.transform=''};
 [hd,A.$('.grab',ov)].forEach(h=>{h.addEventListener('touchstart',sd,{passive:true});h.addEventListener('touchmove',sm,{passive:true});h.addEventListener('touchend',se)});
 setTimeout(()=>{const f=A.$('input:not([type=file]):not([type=hidden]),select,textarea',ov);if(f&&matchMedia('(min-width:861px)').matches)f.focus()},60);
 return m;
};
A.confirm=(msg,ok='Confirmer')=>new Promise(res=>{const m=A.modal('Confirmation',`<p style="margin:0;font-size:17px">${esc(msg)}</p>`,{foot:`<button class="b d" data-close>Annuler</button><button class="b p" data-y>${esc(ok)}</button>`,onClose:()=>res(false)});A.$('[data-y]',m.el).onclick=()=>{m.close(true);res(true)}});
A.ask=(label,val='',type='text')=>new Promise(res=>{const m=A.modal(label,`<input class="inp" data-v maxlength="300" type="${type}">`,{foot:`<button class="b d" data-close>Annuler</button><button class="b p" data-y>Valider</button>`,onClose:()=>res(null)});const i=A.$('[data-v]',m.el);i.value=val;const ok=()=>{m.close(true);res(i.value)};A.$('[data-y]',m.el).onclick=ok;i.addEventListener('keydown',e=>{if(e.key==='Enter')ok()})});
/* champs : {k,l,t,o,req,h,min,max,step,ph} ; t = text|number|date|select|textarea|email */
A.formHTML=(fields,v={})=>`<div class="fgrid">${fields.map(f=>{
 const val=v[f.k]??f.def??'';const req=f.req?' required':'';
 let inp;
 if(f.t==='select'){const opts=typeof f.o==='function'?f.o(v):f.o;inp=`<select class="inp" name="${f.k}"${req}>${f.blank!==false?'<option value="">—</option>':''}${opts.map(o=>{const [ov,ol]=Array.isArray(o)?o:[o,o];return `<option value="${esc(ov)}"${String(ov)===String(val)?' selected':''}>${esc(ol)}</option>`}).join('')}</select>`}
 else if(f.t==='textarea')inp=`<textarea class="inp" name="${f.k}" maxlength="4000">${esc(val)}</textarea>`;
 else inp=`<input class="inp" name="${f.k}" type="${f.t==='number'?'text':f.t||'text'}"${f.t==='number'?' inputmode="decimal"':''} value="${esc(val)}"${f.ph?` placeholder="${esc(f.ph)}"`:''}${req} maxlength="300">`;
 return `<label class="f ${f.h?'h':''}" data-f="${f.k}"><span>${esc(f.l)}${f.req?' *':''}${f.u?` (${esc(f.u)})`:''}</span>${inp}<em hidden></em></label>`}).join('')}</div>`;
A.readForm=(root,fields)=>{
 const out={};let ok=true;
 for(const f of fields){
  const el=A.$(`[name="${f.k}"]`,root),box=A.$(`[data-f="${f.k}"]`,root),em=A.$('em',box);let v=el.value.trim(),err='';
  if(f.t==='number'&&v!==''){const n=Number(v.replace(/\s/g,'').replace(',','.'));if(!isFinite(n))err='Nombre invalide';else if(f.min!=null&&n<f.min)err='Minimum '+f.min;else if(f.max!=null&&n>f.max)err='Maximum '+f.max;else v=n}
  if(f.req&&(v===''||v==null))err='Champ obligatoire';
  box.classList.toggle('err',!!err);em.hidden=!err;em.textContent=err;if(err)ok=false;
  out[f.k]=v===''&&f.t==='number'?null:v;
 }
 return ok?out:null;
};
/* formulaire d'édition complet : retourne la modale */
A.edit=({col,id,fields,title,defaults={},validate,onSaved})=>{
 const base=id?{...A.get(col,id)}:null;
 if(!A.can(col,base?'u':'c')){A.toast('Action non autorisée pour votre profil ('+A.me.role+')','err');return}
 const m=A.modal(title,`<form novalidate>${A.formHTML(fields,base||defaults)}</form>`,{wide:fields.length>8,foot:`<button class="b d" data-close>Annuler</button><button class="b p" data-save>Enregistrer</button>`});
 const form=A.$('form',m.el);
 const go=async e=>{e&&e.preventDefault();const d=A.readForm(form,fields);if(!d){A.toast('Corrigez les champs en rouge','err');return}
  if(!base)Object.entries(defaults).forEach(([k,v])=>{if(!(k in d))d[k]=v});
  const msg=validate&&validate(d,base);if(msg){A.toast(msg,'err');return}
  const nid=await A.save(col,id,d,base);if(nid){m.close(true);A.toast('Enregistré','ok');onSaved&&onSaved(nid)}};
 form.addEventListener('submit',go);A.$('[data-save]',m.el).onclick=go;
 return m;
};

/* ---------- recherche générale : palette de commandes (Ctrl/⌘ K) ---------- */
A.searchIndex=()=>{const r=[];const S=A.S;
 S.chantiers.forEach(c=>r.push({t:'Chantier',i:A.I.site,l:c.nom,s:[c.commune,c.client,c.adresse].filter(Boolean).join(' · '),q:[c.nom,c.commune,c.client,c.adresse,c.maitreOuvrage,c.conducteur,c.chefChantier,c.chefEquipe,c.description].join(' '),go:()=>A.openChantier(c.id)}));
 S.routes.forEach(x=>r.push({t:'Route',i:A.I.road,l:x.nom,s:(A.get('chantiers',x.chantierId)?.nom||'')+' · '+(x.reseau||''),q:[x.nom,x.reseau,x.equipe,x.observations].join(' '),go:()=>A.openRoute(x.id)}));
 S.branchements.forEach(x=>r.push({t:'Branchement',i:A.I.br,l:(x.numero||'')+' — '+(x.adresse||''),s:A.get('chantiers',x.chantierId)?.nom||'',q:[x.numero,x.adresse,x.type,x.reseau,x.observations].join(' '),go:()=>A.openBranchement(x.id)}));
 S.interventions.forEach(x=>r.push({t:'Intervention',i:A.I.tool,l:x.type+' — '+(x.localisation||''),s:A.fmtD(x.date)+' · '+(A.get('chantiers',x.chantierId)?.nom||''),q:[x.type,x.localisation,x.personnel,x.engins,x.observations].join(' '),go:()=>A.openIntervention(x.id)}));
 S.fournitures.forEach(x=>r.push({t:'Fourniture',i:A.I.layers,l:x.designation,s:[x.reference,x.categorie,x.fournisseur].filter(Boolean).join(' · '),q:[x.designation,x.reference,x.categorie,x.fournisseur,x.materiau].join(' '),go:()=>{A.go('fournitures');A.views.fournitures?.open?.(x.id)}}));
 S.carto.forEach(x=>r.push({t:'Plan',i:A.I.pin,l:(x.type||x.kind)+(x.description?' — '+x.description:''),s:A.get('chantiers',x.chantierId)?.nom||'',q:[x.type,x.description,x.texte].join(' '),go:()=>{A.go('plan');A.views.plan?.focus?.(x.id)}}));
 return r};
const norm=A.norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
function searchDlg(){
 if(A.$('#modals .cmd:not(.out)'))return;
 const m=A.modal('Recherche générale',`<div class="qbox">${A.ico('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>')}<input data-q placeholder="Chantier, route, n° de branchement, fourniture, commune…" type="search" autocomplete="off" aria-label="Rechercher"><kbd>Échap</kbd></div><div class="res" data-r role="listbox"></div><div class="hint"><span>↑↓ naviguer</span><span>↵ ouvrir</span></div>`,{cls:'cmd'});
 const q=A.$('[data-q]',m.el),out=A.$('[data-r]',m.el);let res=[],sel=0;
 const acts=[['Saisie du linéaire du jour',A.I.plus,()=>A.saisieLineaire&&A.saisieLineaire()],['Nouveau chantier',A.I.site,()=>{A.go('chantiers');setTimeout(()=>A.$('#v-chantiers [data-new]')?.click(),80)}],['Ouvrir le plan',A.I.pin,()=>A.go('plan')],['Fournitures',A.I.layers,()=>A.go('fournitures')],['Exports PDF et Excel',A.I.dl,()=>{A.go('parametres');A.views.parametres?.section?.('exports')}]];
 const paint=()=>{A.$$('.li',out).forEach((b,i)=>b.setAttribute('aria-selected',i===sel));const s=A.$$('.li',out)[sel];s&&s.scrollIntoView({block:'nearest'})};
 const run=()=>{const w=norm(q.value).split(/\s+/).filter(Boolean);sel=0;
  if(!w.length){res=acts.map(([l,i,go])=>({t:'Action',i,l,s:'',go}));out.innerHTML='<div class="grp">Actions rapides</div>'+res.map((x,i)=>`<button class="li" data-i="${i}"><span class="ic">${A.ico(x.i)}</span><span class="tx"><b>${esc(x.l)}</b></span></button>`).join('');paint();return}
  res=A.searchIndex().filter(x=>{const h=norm(x.l+' '+x.s+' '+x.q);return w.every(t=>h.includes(t))}).slice(0,40);
  let g='';out.innerHTML=res.length?res.map((x,i)=>{const hd=x.t!==g?`<div class="grp">${esc(x.t)}s</div>`:'';g=x.t;return `${hd}<button class="li" data-i="${i}"><span class="ic">${A.ico(x.i)}</span><span class="tx"><b>${esc(x.l)}</b><small>${esc(x.s)}</small></span></button>`}).join(''):'<div class="empty" style="padding:22px">Aucun résultat.</div>';paint()};
 q.addEventListener('input',run);run();setTimeout(()=>q.focus(),60);
 q.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();sel=Math.min(res.length-1,sel+1);paint()}if(e.key==='ArrowUp'){e.preventDefault();sel=Math.max(0,sel-1);paint()}if(e.key==='Enter'&&res[sel]){e.preventDefault();m.close(true);res[sel].go()}});
 out.addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(b){m.close(true);res[+b.dataset.i].go()}});
}
A.search=searchDlg;
addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&A.db){e.preventDefault();searchDlg()}});

/* ---------- navigation ---------- */
const NI={accueil:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',chantiers:'<path d="M2 20h20M5 20V9l7-5 7 5v11"/><path d="M9 20v-6h6v6"/>',plan:'<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',lineaire:'<path d="M3 17l5-5 4 4 8-8"/><path d="M14 8h6v6"/>',fournitures:'<path d="M21 8l-9-5-9 5 9 5z"/><path d="M3 8v8l9 5 9-5V8M12 13v8"/>',parametres:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>'};
A.NAV=[['accueil','Accueil'],['chantiers','Chantiers'],['plan','Plan'],['lineaire','Suivi linéaire'],['fournitures','Fournitures']];
function movePills(){
 [['#navSide',false],['#navSet',false],['#navTabs',true]].forEach(([s,h])=>{const n=A.$(s);if(!n)return;const p=A.$('.pill',n);const b=A.$('button[aria-current=page]',n);if(!p)return;
  if(!b||!b.offsetParent){p.style.opacity=0;return}p.style.opacity=1;
  if(h){p.style.width=b.offsetWidth+'px';p.style.transform=`translateX(${b.offsetLeft}px)`}else{p.style.height=b.offsetHeight+'px';p.style.transform=`translateY(${b.offsetTop}px)`}})}
A.movePills=movePills;addEventListener('resize',()=>requestAnimationFrame(movePills));
A.go=k=>{
 if(!NI[k])k='accueil';const prev=A.view;A.view=k;
 A.$$('[data-go]').forEach(b=>b.dataset.go===k?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
 A.$$('.view').forEach(s=>s.hidden=s.id!=='v-'+k);
 const el=A.$('#v-'+k);
 if(location.hash.slice(1)!==k)history.replaceState(null,'','#'+k);
 if(prev!==k){window.scrollTo({top:0,behavior:'instant'});el.classList.remove('enter');void el.offsetWidth;el.classList.add('enter');setTimeout(()=>el.classList.remove('enter'),900);if(prev)A.vibrate(5)}
 A.views[k]?.show?.(el);A.refresh();A.onView&&A.onView(k);requestAnimationFrame(movePills);
};
function buildNav(){
 const btn=([k,l])=>`<button data-go="${k}">${A.ico(NI[k])}<span>${l}</span></button>`;
 A.$('#navSide').innerHTML='<i class="pill" aria-hidden="true"></i>'+A.NAV.map(btn).join('');A.$('#navSet').innerHTML='<i class="pill" aria-hidden="true"></i>'+btn(['parametres','Paramètres']);
 A.$('#navTabs').innerHTML='<i class="pill" aria-hidden="true"></i>'+A.NAV.map(([k,l])=>btn([k,k==='lineaire'?'Linéaire':l])).join('');
 const mac=/Mac|iPhone|iPad/.test(navigator.platform||navigator.userAgent);const kb=A.$('#kbdHint');if(kb)kb.textContent=mac?'⌘ K':'Ctrl K';
}
A.logoHTML=()=>{const e=A.get('parametres','entreprise')||{};return e.logoPath?`<img alt="" src="${esc(A.fileURL('photos',e.logoPath))}">`:`<svg viewBox="0 0 40 40" aria-hidden="true"><use href="#mk"/></svg>`};
A.brand=()=>{const e=A.get('parametres','entreprise')||{};const nom=e.nom||'MONTASTIER';
 const h=`${A.logoHTML()}<div><b>${esc(nom)}</b><small>${esc(e.slogan||'Réseaux · TP · VRD')}</small></div>`;
 if(A.$('#brandSide').innerHTML!==h){A.$('#brandSide').innerHTML=h;A.$('#brandTop').innerHTML=h.replace('<small>','<small hidden>')}};
function syncUI(){
 A.brand();
 const n=A.pendingCount();let cls,txt;
 if(!A.db){cls='off';txt=A.cachedAt?'Données de l\'appareil':'Base indisponible'}
 else if(!A.online){cls='off';txt=n?`Hors connexion · ${n} en attente`:'Hors connexion'}
 else if(!A.live){cls='wait';txt=n?`Reconnexion… ${n} en attente`:'Connexion au temps réel…'}
 else if(n){cls='wait';txt=`Synchronisation… ${n} en attente`}
 else{cls='on';txt=(A.config()||{}).demo?'Démonstration · données locales':'Synchronisé · Supabase'}
 ['#syncSide','#syncTop'].forEach(s=>{const e=A.$(s);e.className='sync '+cls;A.$('span',e).textContent=txt;e.title=txt});
 const mc=A.$('#meCard');if(mc&&A.me.id){const h=`<span class="av">${esc(A.initials(A.me.name||A.me.email))}</span><span class="who"><b>${esc(A.me.name||A.me.email)}</b><span>${esc(A.me.role)}</span></span><button data-act="logout" aria-label="Se déconnecter" title="Se déconnecter">${A.ico(A.I.out)}</button>`;if(mc.dataset.h!==h){mc.innerHTML=h;mc.dataset.h=h}}
}
A.syncUI=syncUI;
document.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b){A.go(b.dataset.go);return}if(e.target.closest('[data-act=search]'))searchDlg();if(e.target.closest('[data-act=logout]'))A.logout()});
addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(h!==A.view&&NI[h])A.go(h)});
addEventListener('online',()=>{A.online=true;A.flush();A.flushPhotos();A.resync&&A.resync();A.refresh()});
addEventListener('offline',()=>{A.online=false;A.refresh()});

/* ---------- Supabase : comptes, chargement, temps réel ---------- */
A.logout=async()=>{if(!await A.confirm(Q.length?`${Q.length} écriture(s) ne sont pas encore synchronisées et resteront sur cet appareil. Se déconnecter quand même ?`:'Se déconnecter de MONTASTIER ?','Se déconnecter'))return;try{await A.db.auth.signOut()}catch(e){}location.reload()};
async function loadAll(){
 const sb=A.db;
 await Promise.all(COLS.map(async c=>{
  const rows=[];const step=1000;let from=0;
  for(;;){let q=sb.from(c).select('id,data');q=c==='historique'?q.order('updated_at',{ascending:false}):q.order('id');
   const r=await sbDo(q.range(from,from+step-1),30000);rows.push(...(r.data||[]));if((r.data||[]).length<step||(c==='historique'&&rows.length>=2000))break;from+=step}
  server[c]=rows.map(x=>({...(x.data||{}),id:x.id}));A.got[c]=true;overlay(c);
 }));
 try{const r=await sbDo(sb.from('profils').select('id,email,nom'));A.profils.clear();(r.data||[]).forEach(p=>A.profils.set(p.id,p))}catch(e){}
}
function onChange(c,p){
 if(c==='profils'){const r=p.new&&p.new.id?p.new:null;if(r)A.profils.set(r.id,r);A.refresh();return}
 const id=(p.new&&p.new.id)||(p.old&&p.old.id);if(!id)return;
 const arr=server[c];const i=arr.findIndex(x=>x.id===id);
 if(p.eventType==='DELETE'){if(i>=0)arr.splice(i,1)}
 else{const d={...(p.new.data||{}),id};if(i>=0)arr[i]=d;else arr.push(d)}
 overlay(c);saveCacheSoon();A.refresh();
}
let resyncing=false;
A.resync=async()=>{if(resyncing||!A.db)return;resyncing=true;try{await loadAll();A.ready=true;A.loadMsg='';saveCacheSoon();A.refresh()}catch(e){if(!A.got.chantiers)A.loadMsg=errMsg(e)}finally{resyncing=false;A.refresh()}};
const errMsg=e=>/42P01|does not exist|relation/i.test((e&&(e.pg||''))+' '+(e&&e.message||''))?'Les tables MONTASTIER n\'existent pas encore dans Supabase : exécutez le script SQL (Paramètres → Mise en production).':'Erreur de lecture Supabase : '+((e&&e.message)||'réseau indisponible')+'. Les données de l\'appareil restent consultables.';
async function boot(sb,session){
 A.db=sb;const u=session.user;A.me.id=u.id;A.me.email=u.email||'';A.me.name=(u.user_metadata&&(u.user_metadata.nom||u.user_metadata.name))||'';
 A.splash('Synchronisation des données…');
 const hadCache=await loadCache();if(hadCache)A.splash(null);
 const ch=sb.channel('montastier-db');
 [...COLS,'profils'].forEach(c=>ch.on('postgres_changes',{event:'*',schema:'public',table:c},p=>onChange(c,p)));
 ch.subscribe(st=>{const was=A.live;A.live=st==='SUBSCRIBED';if(A.live&&!was&&A.ready)A.resync();A.refresh()});
 const timer=setTimeout(()=>{if(!A.ready){A.loadMsg='Supabase ne répond pas encore. Les données déjà enregistrées sur cet appareil restent consultables.';A.splash(null);A.refresh()}},12000);
 try{await loadAll();A.ready=true;A.loadMsg='';clearTimeout(timer);saveCacheSoon()}
 catch(e){clearTimeout(timer);A.loadMsg=errMsg(e);COLS.forEach(c=>A.got[c]=A.got[c]||!!hadCache)}
 const p=A.profils.get(A.me.id);if(p&&p.nom&&!A.me.name)A.me.name=p.nom;
 A.splash(null);computeRole();A.refresh();
 /* profil lisible par les collègues + base vierge : le premier compte devient administrateur */
 if(A.ready){
  sb.from('profils').upsert({id:A.me.id,email:A.me.email,nom:A.me.name||(p&&p.nom)||A.me.email.split('@')[0],last_seen:new Date().toISOString()}).then(()=>{},()=>{});
  if(!server.membres.length)A.save('membres',A.me.id,{role:'Administrateur',email:A.me.email,nom:A.me.name||''});
 }
 A.flush();A.flushPhotos();setInterval(()=>{if(Q.length)A.flush();if(A.localPhotos.length)A.flushPhotos()},30000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&A.online&&A.ready&&Date.now()-(A._lastSync||0)>60000){A._lastSync=Date.now();A.resync()}});
}
A.splash=msg=>{const s=A.$('#splash');if(!s)return;if(msg==null){if(!s.classList.contains('done')){s.classList.add('done');setTimeout(()=>s.remove(),1000)}}else{const m=A.$('#splashMsg');if(m)m.textContent=msg}};

/* ---------- démarrage ---------- */
A.start=async()=>{
 buildNav();
 const wm=A.$('#splashWm');if(wm)wm.innerHTML=[...wm.textContent].map((c,i)=>`<i style="animation-delay:${.25+i*.05}s">${c}</i>`).join('');
 A.go(NI[location.hash.slice(1)]?location.hash.slice(1):'accueil');syncUI();loadLocal();
 if('serviceWorker' in navigator&&/^https?:/.test(location.protocol)&&!/claude|sandbox/.test(location.host))navigator.serviceWorker.register('sw.js').catch(()=>{});
 const cfg=A.config();
 if(!cfg){A.splash(null);A.auth.setup();return}
 let sb=null;
 /* mode démonstration : client Supabase simulé, données dans ce navigateur, données d'exemple au premier lancement */
 if(cfg.demo&&A.mockSupabase&&!(window.supabase&&window.supabase.createClient))A.mockSupabase();
 if(cfg.demo){let n=0;const f=()=>{if(++n>240)return;if(!A.ready||!A.me||!A.me.id||!A.can('chantiers','c')||!A.demo)return setTimeout(f,500);if(!A.S.chantiers.length&&!A.demo.count())A.demo.load()};setTimeout(f,600)}
 try{if(!window.supabase||!window.supabase.createClient)await withTimeout(A.loadScript(A.SB_LIB),20000);sb=window.supabase.createClient(cfg.url,cfg.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storageKey:'mt-auth'},realtime:{params:{eventsPerSecond:20}}})}
 catch(e){A.splash(null);A.loadMsg='Bibliothèque Supabase non chargée (hors connexion ?). Rechargez la page avec du réseau.';A.refresh();A.toast(A.loadMsg,'err');return}
 A.sb=sb;
 sb.auth.onAuthStateChange((ev,session)=>{
  /* hors du rappel : supabase-js interdit d'enchaîner ses appels ici */
  if(ev==='PASSWORD_RECOVERY')setTimeout(()=>A.auth.recovery(),0);
  if(ev==='SIGNED_IN'&&session&&!A.db)setTimeout(()=>{if(A.db)return;A.auth.close();boot(sb,session)},0);
  if(ev==='SIGNED_OUT'&&A.db)setTimeout(()=>location.reload(),0);
 });
 let session=null;try{session=(await sb.auth.getSession()).data.session}catch(e){}
 if(session){if(!A.db)boot(sb,session)}else{A.splash(null);A.auth.login()}
};
})();
