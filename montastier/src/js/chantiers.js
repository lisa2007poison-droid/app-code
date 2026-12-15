/* MONTASTIER — module Chantiers : fiches, routes, branchements, travaux spécifiques, photos, documents */
(()=>{
const A=APP,esc=A.esc,num=A.num,ico=A.ico,I=A.I;
A.TYPES_INT=['Forage dirigé','Traversée de chaussée','Réparation','Raccordement','Terrassement particulier','Tranchage','Réfection de chaussée','Travaux imprévus'];
A.ETATS_BR=['À faire','En cours','Réalisé','Contrôlé'];
A.TYPES_BR=['Particulier','Professionnel','Collectif','Défense incendie','Coffret S20','Coffret REMBT','Arrosage','Autre'];
const pick=(list,id)=>list.find(x=>x.id===id);
const opt=(list,lab)=>list.map(x=>[x.id,lab(x)]);
/* visuel 3D selon le réseau dominant du chantier */
const artOf=cid=>{const R=A.S.routes.filter(r=>r.chantierId===cid);const n=t=>R.filter(r=>t.test(r.reseau||'')).length;return n(/lec|t[ée]l[ée]com|fibre/i)>R.length/2?'trancheuse':n(/assain|eu\b|pluvial/i)>R.length/2?'tranchee':'pelle'};

/* calcul d'avancement d'une route (mètres cumulés par état) */
A.routeStats=rid=>{
 const r=A.get('routes',rid)||{};const J=A.S.journal.filter(j=>j.routeId===rid);
 const sum=e=>J.filter(j=>j.etat===e).reduce((a,j)=>a+(+j.metres||0),0);
 const prevu=+r.longueur||0,pose=sum('pose');
 const dates=J.filter(j=>j.etat==='pose').map(j=>j.date).filter(Boolean).sort();
 return{prevu,pose,remblai:sum('remblai'),controle:sum('controle'),reception:sum('reception'),restant:Math.max(0,prevu-pose),pct:prevu?Math.min(100,pose/prevu*100):0,first:dates[0]||'',last:dates[dates.length-1]||'',depasse:pose>prevu};
};
A.chantierStats=cid=>{
 const R=A.S.routes.filter(r=>r.chantierId===cid);let prevu=0,pose=0;R.forEach(r=>{const s=A.routeStats(r.id);prevu+=s.prevu;pose+=s.pose});
 const B=A.S.branchements.filter(b=>b.chantierId===cid);
 return{routes:R.length,prevu,pose,pct:prevu?Math.min(100,pose/prevu*100):0,br:B.length,brOk:B.filter(b=>b.avancement==='Réalisé'||b.avancement==='Contrôlé').length,int:A.S.interventions.filter(i=>i.chantierId===cid).length,ph:A.photosFor(p=>p.chantierId===cid).length};
};

/* ---------- définitions des formulaires ---------- */
const F={
 chantier:[{k:'nom',l:'Nom du chantier',req:1},{k:'commune',l:'Commune',req:1,h:1},{k:'adresse',l:'Adresse',h:1},{k:'client',l:'Client',h:1},{k:'maitreOuvrage',l:"Maître d'ouvrage",h:1},
  {k:'conducteur',l:'Conducteur de travaux',h:1},{k:'chefChantier',l:'Chef de chantier',h:1},{k:'chefEquipe',l:"Chef d'équipe",h:1},{k:'statut',l:'Statut',t:'select',o:A.STATUTS,req:1,h:1,def:'En préparation'},
  {k:'dateDebut',l:'Date de début',t:'date',h:1},{k:'dateFin',l:'Date de fin prévisionnelle',t:'date',h:1},{k:'description',l:'Description',t:'textarea'}],
 route:cid=>[{k:'nom',l:'Nom ou numéro de route / secteur',req:1},{k:'longueur',l:'Longueur totale',u:'m',t:'number',min:0,req:1,h:1},{k:'reseau',l:'Type de réseau',t:'select',o:()=>A.RESEAUX().map(r=>r.nom),req:1,h:1},
  {k:'diametre',l:'Diamètre',h:1,ph:'Ø160'},{k:'materiau',l:'Matériau',h:1,ph:'PEHD, fonte, TPC…'},{k:'equipe',l:'Équipe affectée',h:1},{k:'dateIntervention',l:"Date d'intervention",t:'date',h:1},{k:'observations',l:'Observations',t:'textarea'}],
 branchement:cid=>[{k:'routeId',l:'Route',t:'select',o:()=>opt(A.S.routes.filter(r=>r.chantierId===cid),r=>r.nom),req:1},{k:'numero',l:'Numéro',req:1,h:1},{k:'adresse',l:'Adresse ou repère',h:1},
  {k:'type',l:'Type de branchement',t:'select',o:A.TYPES_BR,h:1},{k:'reseau',l:'Réseau concerné',t:'select',o:()=>A.RESEAUX().map(r=>r.nom),h:1},{k:'longueur',l:'Longueur',u:'m',t:'number',min:0,h:1},{k:'diametre',l:'Diamètre',h:1,ph:'Ø25'},
  {k:'materiau',l:'Matériau',h:1},{k:'profondeur',l:'Profondeur',u:'m',t:'number',min:0,max:20,h:1},{k:'date',l:'Date de réalisation',t:'date',h:1},{k:'avancement',l:"État d'avancement",t:'select',o:A.ETATS_BR,req:1,h:1,def:'À faire'},
  {k:'lat',l:'Latitude GPS',t:'number',min:-90,max:90,h:1,ph:'45.0335'},{k:'lng',l:'Longitude GPS',t:'number',min:-180,max:180,h:1,ph:'3.0921'},{k:'observations',l:'Observations',t:'textarea'}],
 intervention:cid=>[{k:'type',l:'Type de travaux',t:'select',o:A.TYPES_INT,req:1,h:1},{k:'date',l:'Date',t:'date',req:1,h:1,def:A.today()},{k:'routeId',l:'Route (facultatif)',t:'select',o:()=>opt(A.S.routes.filter(r=>r.chantierId===cid),r=>r.nom),h:1},
  {k:'localisation',l:'Localisation',req:1,h:1,ph:'PR, adresse, repère…'},{k:'quantite',l:'Quantité',t:'number',min:0,h:1},{k:'unite',l:'Unité',t:'select',o:()=>A.UNITES(),h:1,def:'m'},
  {k:'personnel',l:'Personnel',ph:'Noms, nombre de compagnons'},{k:'engins',l:'Engins',ph:'Pelle 14 t, trancheuse…'},{k:'observations',l:'Observations',t:'textarea'}]};
const vDates=d=>d.dateDebut&&d.dateFin&&d.dateFin<d.dateDebut?'La date de fin doit être postérieure à la date de début':'';
const vGps=d=>(d.lat==null)!==(d.lng==null)?'Renseignez la latitude ET la longitude (ou aucune)':'';

/* ---------- fiches indépendantes (modales vivantes) ---------- */
const kv=rows=>`<dl class="kv">${rows.filter(r=>r[1]!==''&&r[1]!=null).map(([k,v])=>`<dt>${esc(k)}</dt><dd>${v}</dd>`).join('')}</dl>`;
const actBtns=(col,id)=>`${A.can(col,'u')?`<button class="b d sm" data-ed>${ico(I.edit)}Modifier</button>`:''}${A.can(col,'d')?`<button class="b x sm" data-del>${ico(I.trash)}Supprimer</button>`:''}`;
const meta=d=>d.updatedAt?`<p style="color:var(--mut);font-size:13px;margin-top:14px">Dernière modification : ${A.fmtT(d.updatedAt)}${d._pending?' · <b style="color:var(--or)">en attente de synchronisation</b>':''}</p>`:'';

A.openRoute=rid=>{
 const r0=A.get('routes',rid);if(!r0)return;
 const m=A.modal('Route',`<div data-c></div>`,{wide:1});
 const draw=()=>{const r=A.get('routes',rid);if(!r){m.close(true);return}
  A.$('h2',m.el).textContent=r.nom;const s=A.routeStats(rid);const ch=A.get('chantiers',r.chantierId);
  const B=A.S.branchements.filter(b=>b.routeId===rid).sort((a,b)=>String(a.numero).localeCompare(String(b.numero),'fr',{numeric:true}));
  const ph=A.photosFor(p=>p.routeId===rid&&!p.branchementId);
  const st=[['Posé',s.pose],['Remblayé',s.remblai],['Contrôlé',s.controle],['Réceptionné',s.reception]];
  A.html(A.$('[data-c]',m.el),`
   <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px"><span class="tag ${A.reseauCls(r.reseau)}">${esc(r.reseau)}</span><span class="tag">${esc(ch?.nom||'')}</span><span style="flex:1"></span>${actBtns('routes',rid)}</div>
   <div class="mini" style="margin-bottom:12px"><div><b>${num(s.prevu)} m</b><span>Linéaire prévu</span></div><div><b>${num(s.pose)} m</b><span>Posé</span></div><div><b>${num(s.restant)} m</b><span>Restant</span></div><div><b>${num(s.pct,1)} %</b><span>Avancement</span></div></div>
   <div class="bar" style="height:14px;margin-bottom:6px"><i style="width:${s.pct}%"></i></div>
   ${s.depasse?`<p class="tag bad">Linéaire posé supérieur au prévu (+${num(s.pose-s.prevu)} m) : vérifiez la longueur de la route</p>`:''}
   <div class="mini" style="margin:12px 0 18px">${st.map(([l,v])=>`<div><b>${num(v)} m</b><span>${l} · ${num(s.prevu?v/s.prevu*100:0,0)} %</span></div>`).join('')}</div>
   ${kv([['Diamètre',esc(r.diametre)],['Matériau',esc(r.materiau)],['Équipe affectée',esc(r.equipe)],["Date d'intervention",A.fmtD(r.dateIntervention)],['Première pose',A.fmtD(s.first)],['Dernière pose',A.fmtD(s.last)],['Observations',esc(r.observations).replace(/\n/g,'<br>')]])}
   <h3 style="font-size:22px;margin:22px 0 10px;display:flex;justify-content:space-between;align-items:center">Branchements (${B.length})${A.can('branchements','c')?`<button class="b p sm" data-addbr>${ico(I.plus)}Ajouter</button>`:''}</h3>
   ${B.length?B.map(b=>`<button class="li" data-br="${esc(b.id)}"><span class="ic">${ico(I.br)}</span><span class="tx"><b>${esc(b.numero)} — ${esc(b.adresse||'')}</b><small>${esc(b.type||'')} · ${esc(b.diametre||'')} ${esc(b.materiau||'')} · ${b.longueur!=null?num(b.longueur,1)+' m':''}</small></span><span class="tag ${b.avancement==='Réalisé'||b.avancement==='Contrôlé'?'ok':b.avancement==='En cours'?'or':''}">${esc(b.avancement||'')}</span></button>`).join(''):'<div class="empty">Aucun branchement sur cette route.</div>'}
   <h3 style="font-size:22px;margin:22px 0 10px;display:flex;justify-content:space-between;align-items:center">Photos (${ph.length})${A.can('photos','c')?`<button class="b p sm" data-addph>${ico(I.cam)}Ajouter</button>`:''}</h3>
   ${A.gallery(ph)}${meta(r)}`);
 };
 m.el.addEventListener('click',async e=>{const r=A.get('routes',rid);if(!r)return;
  if(e.target.closest('[data-ed]'))A.edit({col:'routes',id:rid,fields:F.route(r.chantierId),title:'Modifier la route'});
  if(e.target.closest('[data-del]'))delRoute(rid,()=>m.close(true));
  if(e.target.closest('[data-addbr]'))newBr(r.chantierId,rid);
  if(e.target.closest('[data-addph]'))A.addPhotos({chantierId:r.chantierId,routeId:rid});
  const b=e.target.closest('[data-br]');if(b)A.openBranchement(b.dataset.br)});
 draw();m.live(draw);
};
A.openBranchement=bid=>{
 if(!A.get('branchements',bid))return;
 const m=A.modal('Branchement',`<div data-c></div>`,{wide:1});
 const draw=()=>{const b=A.get('branchements',bid);if(!b){m.close(true);return}
  A.$('h2',m.el).textContent='Branchement '+(b.numero||'');const r=A.get('routes',b.routeId);const ph=A.photosFor(p=>p.branchementId===bid);
  const gps=b.lat!=null&&b.lng!=null&&b.lat!==''?`${(+b.lat).toFixed(6)}, ${(+b.lng).toFixed(6)} <button class="b d sm" data-copy>Copier</button> <button class="b d sm" data-map>${ico(I.pin)}Voir sur le plan</button>`:'';
  A.html(A.$('[data-c]',m.el),`<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px"><span class="tag ${b.avancement==='Réalisé'||b.avancement==='Contrôlé'?'ok':b.avancement==='En cours'?'or':''}">${esc(b.avancement||'')}</span><span class="tag ${A.reseauCls(b.reseau)}">${esc(b.reseau||'')}</span><span style="flex:1"></span>${actBtns('branchements',bid)}</div>
   ${kv([['Route',esc(r?.nom||'')],['Chantier',esc(A.get('chantiers',b.chantierId)?.nom||'')],['Adresse / repère',esc(b.adresse)],['Type',esc(b.type)],['Longueur',b.longueur!=null&&b.longueur!==''?num(b.longueur,2)+' m':''],['Diamètre',esc(b.diametre)],['Matériau',esc(b.materiau)],['Profondeur',b.profondeur!=null&&b.profondeur!==''?num(b.profondeur,2)+' m':''],['Date de réalisation',A.fmtD(b.date)],['Coordonnées GPS',gps],['Observations',esc(b.observations).replace(/\n/g,'<br>')]])}
   <h3 style="font-size:22px;margin:22px 0 10px;display:flex;justify-content:space-between;align-items:center">Photos (${ph.length})${A.can('photos','c')?`<button class="b p sm" data-addph>${ico(I.cam)}Ajouter</button>`:''}</h3>${A.gallery(ph)}${meta(b)}`);
 };
 m.el.addEventListener('click',async e=>{const b=A.get('branchements',bid);if(!b)return;
  if(e.target.closest('[data-ed]'))A.edit({col:'branchements',id:bid,fields:F.branchement(b.chantierId),title:'Modifier le branchement',validate:vGps});
  if(e.target.closest('[data-del]')&&await A.confirm(`Supprimer le branchement ${b.numero} ?`,'Supprimer')){await A.remove('branchements',bid);m.close(true)}
  if(e.target.closest('[data-addph]'))A.addPhotos({chantierId:b.chantierId,routeId:b.routeId,branchementId:bid});
  if(e.target.closest('[data-copy]'))try{await navigator.clipboard.writeText(b.lat+', '+b.lng);A.toast('Coordonnées copiées','ok')}catch(x){A.toast('Copie refusée par le navigateur','err')}
  if(e.target.closest('[data-map]')){m.close(true);A.go('plan');A.views.plan?.goto?.(+b.lat,+b.lng)}});
 draw();m.live(draw);
};
A.openIntervention=iid=>{
 if(!A.get('interventions',iid))return;
 const m=A.modal('Intervention',`<div data-c></div>`,{wide:1});
 const draw=()=>{const i=A.get('interventions',iid);if(!i){m.close(true);return}
  A.$('h2',m.el).textContent=i.type;const ph=A.photosFor(p=>p.interventionId===iid);
  A.html(A.$('[data-c]',m.el),`<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px"><span class="tag ${i.type==='Travaux imprévus'?'bad':'or'}">${esc(i.type)}</span><span class="tag">${A.fmtD(i.date)}</span><span style="flex:1"></span>${actBtns('interventions',iid)}</div>
   ${kv([['Chantier',esc(A.get('chantiers',i.chantierId)?.nom||'')],['Route',esc(A.get('routes',i.routeId)?.nom||'')],['Localisation',esc(i.localisation)],['Quantité',i.quantite!=null&&i.quantite!==''?num(i.quantite,2).replace(/,00$/,'')+' '+esc(i.unite||''):''],['Personnel',esc(i.personnel)],['Engins',esc(i.engins)],['Observations',esc(i.observations).replace(/\n/g,'<br>')]])}
   <h3 style="font-size:22px;margin:22px 0 10px;display:flex;justify-content:space-between;align-items:center">Photos (${ph.length})${A.can('photos','c')?`<button class="b p sm" data-addph>${ico(I.cam)}Ajouter</button>`:''}</h3>${A.gallery(ph)}${meta(i)}`);
 };
 m.el.addEventListener('click',async e=>{const i=A.get('interventions',iid);if(!i)return;
  if(e.target.closest('[data-ed]'))A.edit({col:'interventions',id:iid,fields:F.intervention(i.chantierId),title:"Modifier l'intervention"});
  if(e.target.closest('[data-del]')&&await A.confirm(`Supprimer l'intervention « ${i.type} » du ${A.fmtD(i.date)} ?`,'Supprimer')){await A.remove('interventions',iid);m.close(true)}
  if(e.target.closest('[data-addph]'))A.addPhotos({chantierId:i.chantierId,routeId:i.routeId||'',interventionId:iid})});
 draw();m.live(draw);
};
const newBr=(cid,rid)=>{if(!A.S.routes.some(r=>r.chantierId===cid)){A.toast("Créez d'abord une route sur ce chantier",'err');return}
 const r=rid&&A.get('routes',rid);A.edit({col:'branchements',fields:F.branchement(cid),title:'Nouveau branchement',defaults:{chantierId:cid,routeId:rid||'',reseau:r?.reseau||'',avancement:'À faire'},validate:vGps,onSaved:id=>A.openBranchement(id)})};
async function delRoute(rid,after){
 const r=A.get('routes',rid);const nb=A.S.branchements.filter(b=>b.routeId===rid).length,nj=A.S.journal.filter(j=>j.routeId===rid).length;
 if(!await A.confirm(`Supprimer la route « ${r.nom} » ? ${nb} branchement(s) et ${nj} saisie(s) de linéaire liés seront aussi supprimés.`,'Supprimer'))return;
 for(const b of A.S.branchements.filter(b=>b.routeId===rid))await A.remove('branchements',b.id);
 for(const j of A.S.journal.filter(j=>j.routeId===rid))await A.remove('journal',j.id);
 await A.remove('routes',rid);after&&after();
}
async function delChantier(cid){
 const c=A.get('chantiers',cid);const n=k=>A.S[k].filter(x=>x.chantierId===cid);
 const cnt=`${n('routes').length} route(s), ${n('branchements').length} branchement(s), ${n('interventions').length} intervention(s), ${n('journal').length} saisie(s) de linéaire, ${n('carto').length} élément(s) du plan`;
 if(!await A.confirm(`Supprimer définitivement le chantier « ${c.nom} » ? Seront aussi supprimés : ${cnt}. Les photos et documents restent dans le stockage.`,'Supprimer le chantier'))return;
 for(const k of ['branchements','interventions','journal','carto','routes'])for(const x of n(k))await A.remove(k,x.id,1);
 await A.remove('chantiers',cid);st.sel=null;A.refresh();
}

/* ---------- page ---------- */
const st={sel:null,tab:'infos',q:'',statut:'',brRoute:'',brEtat:'',intType:''};
A.openChantier=cid=>{st.sel=cid;st.tab='infos';A.go('chantiers');built=null;A.refresh();window.scrollTo(0,0)};
let built=null;
function shell(el,key,html){if(built!==key){el.innerHTML=html;built=key;return true}return false}
A.views.chantiers={show(){built=null},render(el){
 if(st.sel&&!A.get('chantiers',st.sel)&&A.got.chantiers)st.sel=null;
 st.sel?fiche(el):liste(el);
}};

function liste(el){
 if(shell(el,'liste',`<div class="phead"><h1>${A.h1('Chantiers','chantiers')}</h1><p>Fiches, routes, branchements et travaux spécifiques — synchronisés en temps réel</p></div>
 <div class="band"><div class="toolbar"><input class="inp grow" type="search" data-q placeholder="Rechercher un chantier, une commune, un client…">${A.can('chantiers','c')?`<button class="b p" data-new>${ico(I.plus)}Nouveau chantier</button>`:''}</div>
 <div class="chips" data-st style="margin-bottom:18px"></div><div data-list></div></div>`)){
  const q=A.$('[data-q]',el);q.value=st.q;q.oninput=()=>{st.q=q.value;A.refresh()};
  el.onclick=e=>{
   if(e.target.closest('[data-new]'))A.edit({col:'chantiers',fields:F.chantier,title:'Nouveau chantier',defaults:{statut:'En préparation'},validate:vDates,onSaved:id=>A.openChantier(id)});
   const c=e.target.closest('[data-stf]');if(c){st.statut=c.dataset.stf;A.refresh()}
   const o=e.target.closest('[data-open]');if(o)A.openChantier(o.dataset.open)};
 }
 A.pageArt(A.$('.phead',el),'chantiers','pelle');
 const nb=s=>A.S.chantiers.filter(c=>!s||c.statut===s).length;
 A.html(A.$('[data-st]',el),[['','Tous'],...A.STATUTS.map(s=>[s,s])].map(([v,l])=>`<button class="chip" data-stf="${esc(v)}" aria-pressed="${st.statut===v}">${esc(l)} <small>${nb(v)}</small></button>`).join(''));
 const w=st.q.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').split(/\s+/).filter(Boolean);
 const L=A.S.chantiers.filter(c=>(!st.statut||c.statut===st.statut)&&w.every(t=>[c.nom,c.commune,c.client,c.adresse,c.maitreOuvrage].join(' ').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').includes(t)))
  .sort((a,b)=>(a.statut==='Terminé')-(b.statut==='Terminé')||(b.dateDebut||'').localeCompare(a.dateDebut||''));
 const box=A.$('[data-list]',el);
 if(!A.got.chantiers){box.innerHTML='<div class="empty">Chargement…</div>';return}
 A.html(box,L.length?`<div class="cards">${L.map((c,i)=>{const s=A.chantierStats(c.id);const R=A.S.routes.filter(r=>r.chantierId===c.id);const elec=R.filter(r=>/lec/i.test(r.reseau)).length>R.length/2;
  const late=c.statut!=='Terminé'&&c.dateFin&&c.dateFin<A.today();
  return `<button class="card3" data-open="${esc(c.id)}" style="animation-delay:${Math.min(i,8)*60}ms"><i class="glare"></i><div class="vis"><span class="pct">${num(s.pct,0)}<small>%</small></span><span class="st tag ${c.statut==='En cours'?'or':c.statut==='Terminé'?'ok':''}">${esc(c.statut||'')}</span>${late?'<span class="st tag bad" style="left:auto;right:12px">En retard</span>':''}${cover(c.id)}</div>
  <div class="cb"><h3>${esc(c.nom)}</h3><div class="meta">${esc(c.commune||'')}${c.client?' · '+esc(c.client):''}</div>
  <div class="bar"><i style="width:${s.pct}%"></i></div>
  <div class="foot"><span>${num(s.pose)} / ${num(s.prevu)} m · ${num(s.pct,0)} %</span><span>${s.routes} route(s) · ${s.brOk}/${s.br} branch.</span></div>
  <div class="foot"><span>${A.fmtD(c.dateDebut)} → ${A.fmtD(c.dateFin)}</span><span>${s.ph} photo(s)</span></div></div></button>`}).join('')}</div>`
  :`<div class="empty">${A.S.chantiers.length?'Aucun chantier ne correspond.':'Aucun chantier. '+(A.can('chantiers','c')?'Créez le premier avec « Nouveau chantier ».':'')}</div>`);
}

function cover(cid){const ph=A.photosFor(p=>p.chantierId===cid)[0];const k=artOf(cid);const u=ph?A.photoURL(ph):A.illus(k);if(u)return`<img class="cov" alt="" loading="lazy" src="${esc(u)}">`;const s=A.studio.url(k);return s?`<img class="obj" alt="" src="${esc(s)}">`:`<svg viewBox="0 0 260 150"><use href="#${k==='trancheuse'?'sv-tr':k==='tranchee'?'sv-pipe':'sv-exc'}"/></svg>`}
const TABS=[['infos','Informations'],['routes','Routes'],['branchements','Branchements'],['travaux','Travaux spécifiques'],['photos','Photos'],['documents','Documents']];
function fiche(el){
 const cid=st.sel;
 if(shell(el,'fiche:'+cid,`<div class="phead" data-h></div><div class="band"><div class="mini" data-k style="margin-bottom:18px"></div><div class="stabs" role="tablist" data-tabs></div><div data-body></div></div>`)){
  el.onclick=async e=>{
   const c=A.get('chantiers',cid);if(!c)return;
   if(e.target.closest('[data-back]')){st.sel=null;A.refresh();return}
   if(e.target.closest('[data-edc]'))A.edit({col:'chantiers',id:cid,fields:F.chantier,title:'Modifier le chantier',validate:vDates});
   if(e.target.closest('[data-delc]'))delChantier(cid);
   const t=e.target.closest('[data-tab]');if(t){st.tab=t.dataset.tab;A.refresh()}
   if(e.target.closest('[data-addr]'))A.edit({col:'routes',fields:F.route(cid),title:'Nouvelle route / secteur',defaults:{chantierId:cid},onSaved:id=>A.openRoute(id)});
   const r=e.target.closest('[data-route]');if(r)A.openRoute(r.dataset.route);
   if(e.target.closest('[data-addb]'))newBr(cid,st.brRoute);
   const b=e.target.closest('[data-br]');if(b)A.openBranchement(b.dataset.br);
   if(e.target.closest('[data-addi]'))A.edit({col:'interventions',fields:F.intervention(cid),title:'Nouvelle intervention',defaults:{chantierId:cid,date:A.today(),unite:'m'},onSaved:id=>A.openIntervention(id)});
   const it=e.target.closest('[data-int]');if(it)A.openIntervention(it.dataset.int);
   const ty=e.target.closest('[data-ity]');if(ty){st.intType=ty.dataset.ity;A.refresh()}
   if(e.target.closest('[data-addp]'))A.addPhotos({chantierId:cid},{selects:`
     <label class="f h"><span>Associer à une route</span><select class="inp" name="routeId"><option value="">—</option>${A.S.routes.filter(r=>r.chantierId===cid).map(r=>`<option value="${esc(r.id)}">${esc(r.nom)}</option>`).join('')}</select></label>
     <label class="f h"><span>Associer à un branchement</span><select class="inp" name="branchementId"><option value="">—</option>${A.S.branchements.filter(b=>b.chantierId===cid).map(b=>`<option value="${esc(b.id)}">${esc(b.numero)} — ${esc(b.adresse||'')}</option>`).join('')}</select></label>
     <label class="f"><span>Associer à une intervention</span><select class="inp" name="interventionId"><option value="">—</option>${A.S.interventions.filter(i=>i.chantierId===cid).map(i=>`<option value="${esc(i.id)}">${esc(i.type)} — ${A.fmtD(i.date)}</option>`).join('')}</select></label>`});
   if(e.target.closest('[data-addd]'))A.addDocs({chantierId:cid});
   const dd=e.target.closest('[data-deld]');if(dd){const d=A.get('documents',dd.dataset.deld);if(d&&await A.confirm(`Supprimer le document « ${d.nom} » ? Le fichier sera aussi effacé du stockage Supabase.`,'Supprimer'))A.remove('documents',d.id,false,d.path?{bucket:d.bucket||'documents',path:d.path}:null)}
   const od=e.target.closest('[data-opend]');if(od){const d=A.get('documents',od.dataset.opend);if(d)A.openDoc(d)}
  };
  el.onchange=e=>{if(e.target.matches('[data-fr]')){st.brRoute=e.target.value;A.refresh()}if(e.target.matches('[data-fe]')){st.brEtat=e.target.value;A.refresh()}};
 }
 const c=A.get('chantiers',cid);if(!c)return;const s=A.chantierStats(cid);
 const late=c.statut!=='Terminé'&&c.dateFin&&c.dateFin<A.today();
 const hd=A.$('[data-h]',el);let hb=A.$(':scope>.hc',hd);if(!hb){hb=document.createElement('div');hb.className='hc';hd.appendChild(hb)}
 A.html(hb,`<button class="b sm" data-back style="background:#ffffff18;border:0;color:#fff;margin-bottom:12px;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)">${ico(I.back)}Tous les chantiers</button>
  <h1>${A.h1(c.nom,'ch:'+cid)}</h1><p>${esc(c.commune||'')}${c.adresse?' · '+esc(c.adresse):''} · <span class="tag ${c.statut==='En cours'?'or':c.statut==='Terminé'?'ok':''}">${esc(c.statut||'')}</span>${late?' <span class="tag bad">En retard</span>':''}</p>
  <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">${A.can('chantiers','u')?`<button class="b p sm" data-edc>${ico(I.edit)}Modifier</button>`:''}${A.can('chantiers','d')?`<button class="b sm" data-delc style="background:none;border-color:#ffffff40;color:#fff">${ico(I.trash)}Supprimer</button>`:''}</div>`);
 {const ph=A.photosFor(p=>p.chantierId===cid)[0];A.pageArt(hd,'chantiers',artOf(cid),ph?A.photoURL(ph):'')}
 A.html(A.$('[data-k]',el),`<div><b>${num(s.prevu)} m</b><span>Linéaire prévu</span></div><div><b>${num(s.pose)} m</b><span>Linéaire posé</span></div><div><b>${num(s.pct,1)} %</b><span>Avancement</span></div><div><b>${s.brOk}/${s.br}</b><span>Branchements réalisés</span></div><div><b>${s.int}</b><span>Interventions</span></div><div><b>${s.ph}</b><span>Photos</span></div>`);
 const cnt={routes:s.routes,branchements:s.br,travaux:s.int,photos:s.ph,documents:A.S.documents.filter(d=>d.chantierId===cid).length};
 A.html(A.$('[data-tabs]',el),TABS.map(([k,l])=>`<button role="tab" data-tab="${k}" aria-selected="${st.tab===k}">${l}${cnt[k]!=null?`<small>${cnt[k]}</small>`:''}</button>`).join(''));
 const body=A.$('[data-body]',el);
 if(document.activeElement&&body.contains(document.activeElement)&&document.activeElement.matches('select'))return;
 if(A.html(body,({infos,routes,branchements,travaux,photos,documents})[st.tab](c)))requestAnimationFrame(()=>requestAnimationFrame(()=>A.$$('.bar i[data-w]',body).forEach(i=>i.style.width=i.dataset.w+'%')));
}
const infos=c=>`<div class="panel lit">${kv([['Nom',esc(c.nom)],['Commune',esc(c.commune)],['Adresse',esc(c.adresse)],['Client',esc(c.client)],["Maître d'ouvrage",esc(c.maitreOuvrage)],['Conducteur de travaux',esc(c.conducteur)],['Chef de chantier',esc(c.chefChantier)],["Chef d'équipe",esc(c.chefEquipe)],['Date de début',A.fmtD(c.dateDebut)],['Fin prévisionnelle',A.fmtD(c.dateFin)],['Statut',esc(c.statut)],['Description',esc(c.description).replace(/\n/g,'<br>')]])}${meta(c)}</div>`;
function routes(c){
 const R=A.S.routes.filter(r=>r.chantierId===c.id).sort((a,b)=>(a.dateIntervention||'').localeCompare(b.dateIntervention||''));
 return `<div class="toolbar"><span class="grow" style="color:var(--mut)">Chaque route ou secteur a sa fiche indépendante. L'avancement est calculé à partir des saisies du suivi linéaire.</span>${A.can('routes','c')?`<button class="b p" data-addr>${ico(I.plus)}Nouvelle route</button>`:''}</div>
 ${R.length?R.map(r=>{const s=A.routeStats(r.id);const nb=A.S.branchements.filter(b=>b.routeId===r.id).length;return `<button class="li" data-route="${esc(r.id)}" style="display:block"><div style="display:flex;gap:12px;align-items:center"><span class="ic" style="color:${esc(A.reseauColor(r.reseau))}">${ico(I.road)}</span><span class="tx"><b>${esc(r.nom)}</b><small>${esc(r.reseau)} · ${esc(r.diametre||'')} ${esc(r.materiau||'')} · ${esc(r.equipe||'')} · ${nb} branchement(s)</small></span><span class="rt"><b style="color:var(--ink)">${num(s.pct,0)} %</b><br>${num(s.pose)} / ${num(s.prevu)} m</span></div><div class="bar" style="margin-top:10px"><i data-w="${s.pct}"></i></div></button>`}).join(''):'<div class="empty">Aucune route sur ce chantier.</div>'}`;
}
function branchements(c){
 const R=A.S.routes.filter(r=>r.chantierId===c.id);
 const B=A.S.branchements.filter(b=>b.chantierId===c.id&&(!st.brRoute||b.routeId===st.brRoute)&&(!st.brEtat||b.avancement===st.brEtat)).sort((a,b)=>String(a.numero).localeCompare(String(b.numero),'fr',{numeric:true}));
 return `<div class="toolbar"><select class="inp" data-fr style="max-width:260px"><option value="">Toutes les routes</option>${R.map(r=>`<option value="${esc(r.id)}"${st.brRoute===r.id?' selected':''}>${esc(r.nom)}</option>`).join('')}</select>
  <select class="inp" data-fe style="max-width:200px"><option value="">Tous les états</option>${A.ETATS_BR.map(e=>`<option${st.brEtat===e?' selected':''}>${e}</option>`).join('')}</select><span class="grow"></span>${A.can('branchements','c')?`<button class="b p" data-addb>${ico(I.plus)}Nouveau branchement</button>`:''}</div>
 ${B.length?`<div class="scroll"><table class="t stack"><thead><tr><th>N°</th><th>Adresse / repère</th><th>Route</th><th>Type</th><th class="n">Long.</th><th>Ø / matériau</th><th class="n">Prof.</th><th>Date</th><th>État</th><th>GPS</th></tr></thead><tbody>
 ${B.map(b=>`<tr data-br="${esc(b.id)}" data-open><td><b>${esc(b.numero)}</b></td><td>${esc(b.adresse||'')}</td><td>${esc(A.get('routes',b.routeId)?.nom||'')}</td><td>${esc(b.type||'')}</td><td class="n">${b.longueur!=null&&b.longueur!==''?num(b.longueur,1)+' m':''}</td><td>${esc(b.diametre||'')} ${esc(b.materiau||'')}</td><td class="n">${b.profondeur!=null&&b.profondeur!==''?num(b.profondeur,2)+' m':''}</td><td>${A.fmtD(b.date)}</td><td><span class="tag ${b.avancement==='Réalisé'||b.avancement==='Contrôlé'?'ok':b.avancement==='En cours'?'or':''}">${esc(b.avancement||'')}</span></td><td>${b.lat!=null&&b.lat!==''?'✓':''}</td></tr>`).join('')}</tbody></table></div>
 <p style="color:var(--mut);font-size:14px">${B.length} branchement(s) · ${num(B.reduce((a,b)=>a+(+b.longueur||0),0),1)} m cumulés</p>`:'<div class="empty">Aucun branchement.</div>'}`;
}
function travaux(c){
 const L=A.S.interventions.filter(i=>i.chantierId===c.id&&(!st.intType||i.type===st.intType)).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
 const n=t=>A.S.interventions.filter(i=>i.chantierId===c.id&&(!t||i.type===t)).length;
 return `<div class="toolbar"><div class="chips grow">${[['','Tous'],...A.TYPES_INT.map(t=>[t,t])].filter(([t])=>!t||n(t)||st.intType===t).map(([t,l])=>`<button class="chip" data-ity="${esc(t)}" aria-pressed="${st.intType===t}">${esc(l)} (${n(t)})</button>`).join('')}</div>${A.can('interventions','c')?`<button class="b p" data-addi>${ico(I.plus)}Nouvelle intervention</button>`:''}</div>
 ${L.length?L.map(i=>{const ph=A.photosFor(p=>p.interventionId===i.id).length;return `<button class="li" data-int="${esc(i.id)}"><span class="ic" style="color:${i.type==='Travaux imprévus'?'var(--bad)':'var(--or)'}">${ico(I.tool)}</span><span class="tx"><b>${esc(i.type)} — ${esc(i.localisation||'')}</b><small>${i.quantite!=null&&i.quantite!==''?num(i.quantite,2).replace(/,00$/,'')+' '+esc(i.unite||'')+' · ':''}${esc(i.personnel||'')}${i.engins?' · '+esc(i.engins):''}${ph?' · '+ph+' photo(s)':''}</small></span><span class="rt">${A.fmtD(i.date)}</span></button>`}).join(''):'<div class="empty">Aucune intervention.</div>'}`;
}
function photos(c){
 const P=A.photosFor(p=>p.chantierId===c.id);
 return `<div class="toolbar"><span class="grow" style="color:var(--mut)">${P.length} photo(s). Prises depuis le téléphone ou importées, elles restent stockées et peuvent être associées à une route, un branchement ou une intervention.</span>${A.can('photos','c')?`<button class="b p" data-addp>${ico(I.cam)}Ajouter des photos</button>`:''}</div>${A.gallery(P)}`;
}
function documents(c){
 const D=A.S.documents.filter(d=>d.chantierId===c.id).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
 const sz=n=>n>1e6?num(n/1e6,1)+' Mo':num(n/1e3,0)+' ko';
 return `<div class="toolbar"><span class="grow" style="color:var(--mut)">Plans, DICT, PV, arrêtés… stockés dans Supabase Storage (liens sécurisés temporaires).</span>${A.can('documents','c')?`<button class="b p" data-addd>${ico(I.up)}Ajouter un document</button>`:''}</div>
 ${D.length?D.map(d=>`<div class="li" style="cursor:default"><span class="ic">${ico(I.doc)}</span><span class="tx"><b>${esc(d.nom)}</b><small>${A.fmtD(d.date)} · ${sz(+d.taille||0)}${d.path?'':' · ancien lien'}</small></span><button class="b d sm" data-opend="${esc(d.id)}">${ico(I.dl)}Ouvrir</button>${A.can('documents','d')?`<button class="b x sm" data-deld="${esc(d.id)}" aria-label="Supprimer">${ico(I.trash)}</button>`:''}</div>`).join(''):'<div class="empty">Aucun document.</div>'}`;
}
})();

