/* MONTASTIER — Fournitures : catalogue illustré, livraisons, consommations, stocks faibles, manquants */
(()=>{
const A=APP,esc=A.esc,num=A.num,ico=A.ico,I=A.I;
A.CATS=['Canalisations','Gaines électriques','Raccords','Vannes','Regards','Coffrets','Grillages avertisseurs','Sable','Graviers','Matériaux de remblai','Pièces de raccordement','Fournitures diverses'];
const n2=v=>num(v,2).replace(/,00$/,'');
/* stock calculé : quantités initiales de la fiche + mouvements enregistrés (pas de compteur écrasable) */
A.stock=f=>{const M=A.S.mouvements.filter(m=>m.fournitureId===f.id);
 const liv=(+f.qLivree||0)+M.filter(m=>m.type==='livraison').reduce((a,m)=>a+(+m.quantite||0),0);
 const con=(+f.qConsommee||0)+M.filter(m=>m.type==='consommation').reduce((a,m)=>a+(+m.quantite||0),0);
 const prevu=+f.qPrevue||0,dispo=liv-con;
 return{prevu,livre:liv,conso:con,dispo,restant:Math.max(0,prevu-con),aCommander:Math.max(0,prevu-liv),faible:f.seuil!=null&&f.seuil!==''&&dispo<=+f.seuil,manquant:prevu-con>dispo+1e-9,rupture:dispo<=0&&prevu-con>0,
  lastLiv:M.filter(m=>m.type==='livraison').map(m=>m.date).sort().pop()||f.dateLivraison||''}};

/* illustrations 3D par catégorie */
const G=`<defs><linearGradient id="fg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".55"/><stop offset=".5" stop-color="#ffffff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient></defs>`;
const sh='<ellipse cx="100" cy="112" rx="70" ry="7" fill="#0005"/>';
const ART={
 'Canalisations':`${sh}<rect x="22" y="70" width="150" height="34" rx="17" fill="url(#gBl)"/><ellipse cx="172" cy="87" rx="10" ry="17" fill="#173f85"/><ellipse cx="172" cy="87" rx="6" ry="11" fill="#0a1f45"/><rect x="34" y="38" width="140" height="30" rx="15" fill="url(#gBl)"/><ellipse cx="174" cy="53" rx="9" ry="15" fill="#173f85"/><ellipse cx="174" cy="53" rx="5" ry="9" fill="#0a1f45"/>`,
 'Gaines électriques':`${sh}<g fill="none" stroke-width="13"><ellipse cx="100" cy="72" rx="62" ry="30" stroke="#7d1a12"/><ellipse cx="100" cy="66" rx="62" ry="30" stroke="url(#gRd)"/><ellipse cx="100" cy="60" rx="62" ry="30" stroke="#e8574a"/></g><ellipse cx="100" cy="60" rx="62" ry="30" fill="none" stroke="#fff6" stroke-width="2"/>`,
 'Raccords':`${sh}<path d="M40 100V62a26 26 0 0 1 26-26h70" fill="none" stroke="#173f85" stroke-width="30"/><path d="M40 100V62a26 26 0 0 1 26-26h70" fill="none" stroke="url(#gBl)" stroke-width="24"/><rect x="28" y="92" width="24" height="14" rx="3" fill="#2b2f36"/><rect x="132" y="24" width="14" height="24" rx="3" fill="#2b2f36"/>`,
 'Vannes':`${sh}<rect x="30" y="74" width="140" height="26" rx="6" fill="url(#gAn)"/><rect x="78" y="44" width="44" height="54" rx="8" fill="#3a3f47"/><rect x="94" y="22" width="12" height="26" fill="#5b616b"/><ellipse cx="100" cy="20" rx="40" ry="10" fill="none" stroke="#2f6fd6" stroke-width="8"/><path d="M60 20h80M100 10v20" stroke="#2f6fd6" stroke-width="5"/>`,
 'Regards':`${sh}<path d="M45 40v60a55 14 0 0 0 110 0V40" fill="#8a9099"/><path d="M45 40v60a55 14 0 0 0 110 0V40" fill="url(#fg1)"/><ellipse cx="100" cy="40" rx="55" ry="14" fill="#5b616b"/><ellipse cx="100" cy="38" rx="44" ry="10" fill="#2b2f36"/><g stroke="#4a505a" stroke-width="2"><path d="M70 38h60M78 33h44M78 43h44"/></g>`,
 'Coffrets':`${sh}<path d="M60 18h70l12 8v80H60z" fill="#e7e2d4"/><path d="M130 18l12 8v80l-12-6z" fill="#b9b2a0"/><rect x="66" y="26" width="58" height="72" rx="3" fill="#d6cfbd"/><rect x="82" y="40" width="26" height="12" rx="2" fill="#2b2f36"/><path d="M90 66l8-10-3 9h7l-9 12 3-11z" fill="#f2c200"/>`,
 'Grillages avertisseurs':`${sh}<rect x="40" y="40" width="44" height="64" rx="22" fill="#2f6fd6"/><ellipse cx="62" cy="72" rx="22" ry="32" fill="none" stroke="#173f85" stroke-width="3"/><path d="M84 52h90v40H84" fill="#2f6fd6" opacity=".9"/><g stroke="#cfe0ff" stroke-width="2"><path d="M90 52l30 40M110 52l30 40M130 52l30 40M150 52l24 32M90 92l30-40M110 92l30-40M130 92l30-40M150 92l24-32"/></g>`,
 'Sable':`${sh}<path d="M20 108Q60 30 100 32t80 76z" fill="#e3c88f"/><path d="M20 108Q60 30 100 32t80 76z" fill="url(#fg1)"/><g fill="#c7a86a"><circle cx="70" cy="80" r="2"/><circle cx="110" cy="62" r="2"/><circle cx="130" cy="90" r="2"/><circle cx="90" cy="96" r="2"/></g>`,
 'Graviers':`${sh}<path d="M20 108Q60 34 100 36t80 72z" fill="#9aa1aa"/><g fill="#6b737d">${Array.from({length:26},(_,i)=>`<ellipse cx="${36+((i*37)%128)}" cy="${60+((i*23)%44)}" rx="5" ry="3.5"/>`).join('')}</g><path d="M20 108Q60 34 100 36t80 72z" fill="url(#fg1)"/>`,
 'Matériaux de remblai':`${sh}<path d="M20 108Q60 30 100 32t80 76z" fill="#8a6a45"/><g fill="#5c4029">${Array.from({length:18},(_,i)=>`<circle cx="${40+((i*41)%120)}" cy="${62+((i*17)%42)}" r="${2+(i%3)}"/>`).join('')}</g><path d="M20 108Q60 30 100 32t80 76z" fill="url(#fg1)"/>`,
 'Pièces de raccordement':`${sh}<rect x="26" y="58" width="148" height="30" rx="8" fill="url(#gBl)"/><rect x="85" y="18" width="30" height="50" rx="6" fill="url(#gBl)"/><rect x="20" y="54" width="16" height="38" rx="4" fill="#2b2f36"/><rect x="164" y="54" width="16" height="38" rx="4" fill="#2b2f36"/><rect x="81" y="12" width="38" height="14" rx="4" fill="#2b2f36"/>`,
 'Fournitures diverses':`${sh}<path d="M40 44l60-22 60 22v56l-60 14-60-14z" fill="#c99a5b"/><path d="M100 66v48l60-14V44z" fill="#a87a40"/><path d="M40 44l60 22 60-22" fill="none" stroke="#7a5528" stroke-width="2"/><rect x="62" y="64" width="24" height="10" fill="#f28c28" transform="skewY(20)"/>`};
/* rendu 3D photoréaliste de la catégorie (studio), dessin vectoriel en attendant */
const svgArt=c=>`<svg viewBox="0 0 200 120" aria-hidden="true">${G}${ART[c]||ART['Fournitures diverses']}</svg>`;
A.supplyArt=c=>{const u=A.studio.url(A.CAT_ART[c]||'divers');return u?`<img class="obj3d" alt="" src="${u}">`:svgArt(c)};

const F=[{k:'designation',l:'Désignation',req:1},{k:'reference',l:'Référence',h:1},{k:'categorie',l:'Catégorie',t:'select',o:A.CATS,req:1,h:1},
 {k:'diametre',l:'Diamètre',h:1},{k:'materiau',l:'Matériau',h:1},{k:'unite',l:'Unité',t:'select',o:()=>A.UNITES(),req:1,h:1,def:'m'},{k:'seuil',l:"Seuil d'alerte stock",t:'number',min:0,h:1},
 {k:'qPrevue',l:'Quantité prévue',t:'number',min:0,h:1},{k:'qLivree',l:'Stock initial livré (hors livraisons saisies)',t:'number',min:0,h:1,def:0},{k:'qConsommee',l:'Consommé initial (hors saisies)',t:'number',min:0,h:1,def:0},
 {k:'fournisseur',l:'Fournisseur',h:1},{k:'dateCommande',l:'Date de commande',t:'date',h:1},{k:'dateLivraison',l:'Date de livraison prévue',t:'date',h:1},{k:'chantierId',l:'Chantier concerné',t:'select',o:()=>A.S.chantiers.map(c=>[c.id,c.nom])}];
const vF=d=>(+d.qConsommee||0)>(+d.qLivree||0)?'Le consommé initial ne peut pas dépasser le stock initial livré':'';

function mouvement(fid,type){
 const f=A.get('fournitures',fid);if(!f)return;
 if(!A.can('mouvements','c')){A.toast('Saisie non autorisée pour votre profil','err');return}
 const s=A.stock(f);const liv=type==='livraison';
 const fields=liv?[{k:'date',l:'Date de livraison',t:'date',req:1,h:1,def:A.today()},{k:'quantite',l:'Quantité livrée',u:f.unite,t:'number',min:0.001,req:1,h:1},{k:'bon',l:'N° de bon de livraison',h:1},{k:'fournisseur',l:'Fournisseur',h:1,def:f.fournisseur||''},{k:'observations',l:'Observations',t:'textarea'}]
  :[{k:'date',l:'Date',t:'date',req:1,h:1,def:A.today()},{k:'quantite',l:'Quantité consommée',u:f.unite,t:'number',min:0.001,req:1,h:1},{k:'chantierId',l:'Chantier',t:'select',o:()=>A.S.chantiers.map(c=>[c.id,c.nom]),h:1,def:f.chantierId||''},{k:'routeId',l:'Route',t:'select',o:v=>A.S.routes.filter(r=>!v.chantierId||r.chantierId===v.chantierId).map(r=>[r.id,r.nom]),h:1},{k:'observations',l:'Observations',t:'textarea'}];
 const m=A.edit({col:'mouvements',fields,title:(liv?'Livraison — ':'Consommation — ')+f.designation,defaults:{fournitureId:fid,type,date:A.today(),fournisseur:f.fournisseur||'',chantierId:f.chantierId||''},
  validate:d=>!liv&&d.quantite>s.dispo+1e-9?`Quantité supérieure au stock disponible (${n2(s.dispo)} ${f.unite||''})`:d.date>A.today()?'La date ne peut pas être dans le futur':'',
  onSaved:id=>{const mv=A.get('mouvements',id);const ff=A.get('fournitures',fid);if(liv&&mv&&ff&&A.can('fournitures','u')&&(!ff.dateLivraison||mv.date>ff.dateLivraison||ff.dateLivraison>A.today()))A.save('fournitures',fid,{dateLivraison:mv.date},ff)}});
 if(m)A.$('.bd',m.el).insertAdjacentHTML('afterbegin',`<p style="margin-top:0">Disponible actuellement : <b>${n2(s.dispo)} ${esc(f.unite||'')}</b> · prévu ${n2(s.prevu)} · livré ${n2(s.livre)} · consommé ${n2(s.conso)}</p>`);
}

const st={q:'',cat:'',ch:'',flt:''};let built=false,el;
A.views.fournitures={show(e){el=e;if(!built)build()},render(){if(built)update()},open:id=>setTimeout(()=>fiche(id),60)};
function build(){
 built=true;
 el.innerHTML=` <div class="phead"><h1>${A.h1('Fournitures','fournitures')}</h1><p>Matériaux, livraisons, consommations et stocks par chantier</p><div class="sk" data-sk></div></div>
 <div class="band"><div class="toolbar"><input class="inp grow" type="search" data-q placeholder="Désignation, référence, fournisseur, diamètre…"><select class="inp" data-ch style="max-width:260px"></select>${A.can('fournitures','c')?`<button class="b p" data-new>${ico(I.plus)}Nouvelle fourniture</button>`:''}</div>
 <div class="chips" data-cats style="margin-bottom:18px"></div><div data-list></div></div>`;
 const q=A.$('[data-q]',el);q.oninput=()=>{st.q=q.value;update()};
 el.addEventListener('change',e=>{if(e.target.matches('[data-ch]')){st.ch=e.target.value;update()}});
 el.addEventListener('click',e=>{
  if(e.target.closest('[data-new]'))A.edit({col:'fournitures',fields:F,title:'Nouvelle fourniture',defaults:{unite:'m',qLivree:0,qConsommee:0,chantierId:st.ch},validate:vF});
  const c=e.target.closest('[data-cat]');if(c){st.cat=c.dataset.cat;update()}
  const k=e.target.closest('[data-flt]');if(k){st.flt=st.flt===k.dataset.flt?'':k.dataset.flt;update()}
  const o=e.target.closest('[data-fo]');if(o)fiche(o.dataset.fo);
  const lv=e.target.closest('[data-liv]');if(lv)mouvement(lv.dataset.liv,'livraison');
  const cs=e.target.closest('[data-con]');if(cs)mouvement(cs.dataset.con,'consommation');
 });
 update();
}
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
function update(){
 if(!el)return;
 const sc=A.$('[data-ch]',el);const h=`<option value="">Tous les chantiers</option>${A.S.chantiers.map(c=>`<option value="${esc(c.id)}"${st.ch===c.id?' selected':''}>${esc(c.nom)}</option>`).join('')}`;if(sc.dataset.c!==h){sc.innerHTML=h;sc.dataset.c=h}
 const base=A.S.fournitures.filter(f=>!st.ch||f.chantierId===st.ch);const S=new Map(base.map(f=>[f.id,A.stock(f)]));
 const cnt={all:base.length,faible:base.filter(f=>S.get(f.id).faible).length,manquant:base.filter(f=>S.get(f.id).manquant).length,attente:base.filter(f=>f.dateLivraison&&f.dateLivraison>=A.today()&&S.get(f.id).aCommander>0).length};
 A.html(A.$('[data-sk]',el),`<button data-flt="" aria-pressed="${!st.flt}"><b>${cnt.all}</b><span>Articles</span></button><button data-flt="faible" aria-pressed="${st.flt==='faible'}"><b>${cnt.faible}</b><span>Stocks faibles</span></button><button data-flt="manquant" aria-pressed="${st.flt==='manquant'}"><b>${cnt.manquant}</b><span>Fournitures manquantes</span></button><button data-flt="attente" aria-pressed="${st.flt==='attente'}"><b>${cnt.attente}</b><span>Livraisons attendues</span></button>`);
 A.pageArt(A.$('.phead',el),'fournitures','canalisations');
 A.html(A.$('[data-cats]',el),[['','Toutes'],...A.CATS.filter(c=>base.some(f=>f.categorie===c)||st.cat===c).map(c=>[c,c])].map(([v,l])=>`<button class="chip" data-cat="${esc(v)}" aria-pressed="${st.cat===v}">${esc(l)} <small>${base.filter(f=>!v||f.categorie===v).length}</small></button>`).join(''));
 const w=norm(st.q).split(/\s+/).filter(Boolean);
 const L=base.filter(f=>{const s=S.get(f.id);return(!st.cat||f.categorie===st.cat)&&(!st.flt||(st.flt==='faible'&&s.faible)||(st.flt==='manquant'&&s.manquant)||(st.flt==='attente'&&f.dateLivraison>=A.today()&&s.aCommander>0))&&w.every(t=>norm([f.designation,f.reference,f.fournisseur,f.diametre,f.materiau,f.categorie].join(' ')).includes(t))})
  .sort((a,b)=>(S.get(b.id).faible-S.get(a.id).faible)||(S.get(b.id).manquant-S.get(a.id).manquant)||String(a.designation).localeCompare(b.designation));
 const box=A.$('[data-list]',el);
 if(!A.got.fournitures){box.innerHTML='<div class="empty">Chargement…</div>';return}
 A.html(box,L.length?`<div class="cards">${L.map((f,i)=>{const s=S.get(f.id);const mx=Math.max(s.prevu,s.livre,1);const ph=A.photosFor(p=>p.fournitureId===f.id)[0];
  return `<div class="fc" style="animation-delay:${Math.min(i,10)*40}ms"><button class="im" data-fo="${esc(f.id)}" aria-label="Ouvrir ${esc(f.designation)}">${ph?`<img alt="" loading="lazy" src="${esc(A.photoURL(ph))}">`:A.illus('cat:'+f.categorie)?`<img alt="" loading="lazy" src="${esc(A.illus('cat:'+f.categorie))}">`:A.supplyArt(f.categorie)}<span class="tg">${s.rupture?'<span class="tag bad" style="background:var(--bad);color:#fff">Rupture</span>':s.faible?'<span class="tag" style="background:var(--or);color:var(--nuit)">Stock faible</span>':''}${s.manquant&&s.aCommander>0?`<span class="tag" style="background:#fff;color:var(--nuit)">À commander : ${n2(s.aCommander)}</span>`:''}</span></button>
  <div class="cb"><h3 data-fo="${esc(f.id)}">${esc(f.designation)}</h3><div class="rf">${esc(f.reference||'')}${f.reference?' · ':''}${esc(f.categorie||'')}${f.chantierId?' · '+esc(A.get('chantiers',f.chantierId)?.nom||''):''}</div>
  <div class="qbar" title="Livré / prévu"><i style="width:${s.livre/mx*100}%;background:#9fb3c8"></i><i style="width:${Math.max(0,s.conso)/mx*100}%;background:${s.faible?'var(--bad)':'var(--or)'}"></i></div>
  <div class="qn"><span><b>${n2(s.dispo)}</b>disponible</span><span><b>${n2(s.conso)}</b>consommé</span><span><b>${n2(s.prevu)}</b>prévu (${esc(f.unite||'')})</span></div>
  <div class="ac">${A.can('mouvements','c')?`<button class="b d sm" data-liv="${esc(f.id)}">${ico(I.dl)}Livraison</button><button class="b d sm" data-con="${esc(f.id)}">${ico(I.up)}Conso.</button>`:''}</div></div></div>`}).join('')}</div>`
  :`<div class="empty">${A.S.fournitures.length?'Aucune fourniture ne correspond.':'Aucune fourniture enregistrée.'}</div>`);
}
function fiche(fid){
 if(!A.get('fournitures',fid))return;
 const m=A.modal('Fourniture',`<div data-c></div>`,{wide:1});
 const draw=()=>{const f=A.get('fournitures',fid);if(!f){m.close(true);return}A.$('h2',m.el).textContent=f.designation;const s=A.stock(f);
  const M=A.S.mouvements.filter(x=>x.fournitureId===fid).sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.createdAt||0)-(a.createdAt||0));
  const ph=A.photosFor(p=>p.fournitureId===fid);
  A.html(A.$('[data-c]',m.el),`<div style="display:grid;grid-template-columns:minmax(0,200px) minmax(0,1fr);gap:16px;align-items:center;margin-bottom:14px"><div class="fvis" style="background:radial-gradient(circle at 50% 120%,#2b4a70,#0d1b2e 70%);border-radius:14px;${ph[0]||A.illus('cat:'+f.categorie)?'overflow:hidden;aspect-ratio:3/2':'padding:10px'}">${ph[0]?`<img alt="" src="${esc(A.photoURL(ph[0]))}" style="width:100%;height:100%;object-fit:cover">`:A.illus('cat:'+f.categorie)?`<img alt="" src="${esc(A.illus('cat:'+f.categorie))}" style="width:100%;height:100%;object-fit:cover">`:A.supplyArt(f.categorie)}</div>
   <div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">${f.categorie?`<span class="tag">${esc(f.categorie)}</span>`:''}${s.rupture?'<span class="tag bad">Rupture</span>':s.faible?'<span class="tag or">Stock faible</span>':'<span class="tag ok">Stock correct</span>'}${s.manquant?'<span class="tag bad">Manquant</span>':''}</div>
   <div style="display:flex;gap:8px;flex-wrap:wrap">${A.can('mouvements','c')?`<button class="b p sm" data-l>${ico(I.dl)}Livraison</button><button class="b p sm" data-cn>${ico(I.up)}Consommation</button>`:''}${A.can('fournitures','u')?`<button class="b d sm" data-ed>${ico(I.edit)}Modifier</button>`:''}${A.can('photos','c')?`<button class="b d sm" data-ph>${ico(I.cam)}Photo</button>`:''}${A.can('fournitures','d')?`<button class="b x sm" data-del>${ico(I.trash)}</button>`:''}</div></div></div>
   <div class="mini" style="margin-bottom:16px"><div><b>${n2(s.prevu)}</b><span>Prévu (${esc(f.unite||'')})</span></div><div><b>${n2(s.livre)}</b><span>Livré</span></div><div><b>${n2(s.dispo)}</b><span>Disponible</span></div><div><b>${n2(s.conso)}</b><span>Consommé</span></div><div><b>${n2(s.restant)}</b><span>Restant à consommer</span></div><div><b>${n2(s.aCommander)}</b><span>Reste à approvisionner</span></div></div>
   <dl class="kv">${[['Référence',f.reference],['Diamètre',f.diametre],['Matériau',f.materiau],['Unité',f.unite],["Seuil d'alerte",f.seuil!=null&&f.seuil!==''?n2(f.seuil):''],['Fournisseur',f.fournisseur],['Date de commande',A.fmtD(f.dateCommande)],['Livraison prévue / dernière',A.fmtD(f.dateLivraison)],['Chantier',A.get('chantiers',f.chantierId)?.nom||'']].filter(r=>r[1]).map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
   <h3 style="font-size:22px;margin:20px 0 8px">Mouvements (${M.length})</h3>
   ${(+f.qLivree||+f.qConsommee)?`<p style="color:var(--mut);font-size:14px;margin:0 0 8px">Stock initial de la fiche : ${n2(+f.qLivree||0)} livré, ${n2(+f.qConsommee||0)} consommé.</p>`:''}
   ${M.length?`<div class="scroll"><table class="t stack"><thead><tr><th>Date</th><th>Type</th><th class="n">Quantité</th><th>Détail</th><th></th></tr></thead><tbody>${M.map(x=>`<tr><td>${A.fmtD(x.date)}</td><td><span class="tag ${x.type==='livraison'?'ok':'or'}">${x.type==='livraison'?'Livraison':'Consommation'}</span></td><td class="n"><b>${x.type==='livraison'?'+':'−'}${n2(x.quantite)} ${esc(f.unite||'')}</b></td><td>${esc([x.bon&&'BL '+x.bon,x.fournisseur,A.get('chantiers',x.chantierId)?.nom,A.get('routes',x.routeId)?.nom,x.observations].filter(Boolean).join(' · '))}${x._pending?' <span class="tag or">en attente</span>':''}</td><td>${A.can('mouvements','d')?`<button class="b x sm" data-mdel="${esc(x.id)}" aria-label="Supprimer">${ico(I.trash)}</button>`:''}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">Aucun mouvement saisi.</div>'}
   ${ph.length?`<h3 style="font-size:22px;margin:20px 0 8px">Photos</h3>${A.gallery(ph)}`:''}`);
 };
 m.el.addEventListener('click',async e=>{const f=A.get('fournitures',fid);if(!f)return;
  if(e.target.closest('[data-l]'))mouvement(fid,'livraison');
  if(e.target.closest('[data-cn]'))mouvement(fid,'consommation');
  if(e.target.closest('[data-ed]'))A.edit({col:'fournitures',id:fid,fields:F,title:'Modifier la fourniture',validate:vF});
  if(e.target.closest('[data-ph]'))A.addPhotos({fournitureId:fid,chantierId:f.chantierId||''});
  const md=e.target.closest('[data-mdel]');if(md&&await A.confirm('Supprimer ce mouvement ? Le stock sera recalculé.','Supprimer'))A.remove('mouvements',md.dataset.mdel);
  if(e.target.closest('[data-del]')){const M=A.S.mouvements.filter(x=>x.fournitureId===fid);if(await A.confirm(`Supprimer « ${f.designation} » et ses ${M.length} mouvement(s) ?`,'Supprimer')){for(const x of M)await A.remove('mouvements',x.id);await A.remove('fournitures',fid);m.close(true)}}});
 draw();m.live(draw);
}
})();

