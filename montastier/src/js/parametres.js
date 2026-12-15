/* MONTASTIER — Paramètres : compte, entreprise, photothèque, utilisateurs Supabase, droits, réseaux, unités, notifications, exports, sauvegardes, affichage, historique, Supabase */
(()=>{
const A=APP,esc=A.esc,num=A.num,ico=A.ico,I=A.I;
const XLSX_URL='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js',PDF_URL='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
const SECTIONS=[['compte','Mon compte',I.user],['entreprise','Entreprise et logo',I.site],['phototheque','Photothèque',I.img],['utilisateurs','Utilisateurs et rôles',I.user],['demandes','Demandes de contact',I.bell],['droits',"Droits d'accès",I.ok],['reseaux','Réseaux et couleurs',I.layers],['unites','Unités',I.tool],['notifications','Notifications',I.bell],['exports','Exports PDF et Excel',I.dl],['sauvegardes','Sauvegardes',I.cloud],['affichage','Affichage',I.bolt],['historique','Historique des modifications',I.doc],['demo','Données de démonstration',I.plus],['production','Supabase et mise en ligne',I.cloud]];
let sec='compte',el,built=false;
const canP=()=>A.can('parametres','u')||A.can('parametres','c');
const who=id=>{if(!id)return'';if(id===A.me.id)return A.me.name||A.me.email||'Vous';const p=A.profils.get(id);return p?(p.nom||p.email):'Utilisateur'};
const dl=(filename,data)=>A.download(filename,data);
const stamp=A.stamp;
const sz=n=>n>1e6?num(n/1e6,1)+' Mo':num(n/1e3,0)+' ko';
const tog=(attr,on,label,extra='')=>`<label class="tgl"><input type="checkbox" ${attr} ${on?'checked':''} ${extra}><i></i><span>${label}</span></label>`;

A.views.parametres={show(e){el=e;if(!built)build();else body()},render(){if(built)body()},section(k){if(SECTIONS.some(s=>s[0]===k))sec=k;A.go('parametres');setTimeout(body,30)}};
function build(){
 built=true;
 el.innerHTML=`<div class="phead"><h1>${A.h1('Paramètres','parametres')}</h1><p>Compte, utilisateurs, droits, exports et sauvegardes — tout est stocké dans votre projet Supabase</p></div>
 <div class="band"><div class="pset"><nav data-nav></nav><div data-b></div></div></div>`;
 el.addEventListener('click',onClick);el.addEventListener('change',onChange);el.addEventListener('submit',e=>{e.preventDefault();const b=e.target.matches('[data-form=invite]')?A.$('[data-k=invite]',el):e.target.matches('[data-form=compte]')?A.$('[data-k=saveMe]',el):e.target.matches('[data-form=entreprise]')?A.$('[data-k=saveEnt]',el):null;b&&b.click()});
 body();
}
function body(){
 if(!el)return;
 A.pageArt(A.$('.phead',el),'parametres','camion');
 A.html(A.$('[data-nav]',el),SECTIONS.filter(([k])=>k!=='demandes'||canDem()).map(([k,l,ic])=>`<button data-sec="${k}" aria-current="${sec===k}">${ico(ic||I.doc,1.8)}<span>${l}</span></button>`).join(''));
 const b=A.$('[data-b]',el);if(b.contains(document.activeElement)&&document.activeElement.matches('input:not([type=checkbox]):not([type=radio]),select,textarea'))return;
 A.html(b,`<div class="panel lit" data-s="${sec}">${R[sec]()}</div>`);
 if(sec==='exports')loadExports();
 if(sec==='demandes')loadDem();
}
const ro=()=>canP()?'':`<p class="tag or" style="white-space:normal">Lecture seule : seul un administrateur peut modifier cette section (votre profil : ${esc(A.me.role)}).</p>`;
const note=h=>`<div class="pinfo">${h}</div>`;
let exportsList=null,exportsT=0;
/* demandes de contact déposées par le site vitrine (table « demandes ») */
let dem=null,demT=0,demErr='';
const canDem=()=>['Administrateur','Conducteur de travaux'].includes(A.me.role);
async function loadDem(force){
 if(!A.db||!canDem()||(!force&&dem&&Date.now()-demT<15000))return;demT=Date.now();
 try{const {data,error}=await A.db.from('demandes').select('*').order('created_at',{ascending:false}).limit(200);if(error)throw error;dem=data||[];demErr=''}
 catch(e){const m=((e&&e.message)||'')+' '+((e&&e.code)||'');demErr=/42P01|PGRST205|does not exist|schema cache|404/i.test(m)?'missing':(e&&e.message)||'lecture impossible';dem=dem||[]}
 body();
}
async function loadExports(force){
 if(!A.db||(!force&&exportsList&&Date.now()-exportsT<20000))return;exportsT=Date.now();
 try{exportsList=await A.storage.list('exports')}catch(e){exportsList={err:(e&&e.message)||'lecture impossible'}}body();
}
const R={
 demandes(){
  if(!canDem())return `<h2>Demandes de contact</h2><p>Réservé à l'administrateur et au conducteur de travaux.</p>`;
  const L=dem,STS=['nouvelle','en cours','traitée','archivée'],nb=L?L.filter(d=>d.statut==='nouvelle').length:0;
  return `<h2>Demandes de contact <span>${L?L.length+' demande(s)'+(nb?', dont '+nb+' nouvelle(s)':''):''}</span></h2>
  <p>Les demandes envoyées depuis le formulaire du site vitrine arrivent ici. Changez leur statut au fil du traitement.</p>
  ${demErr==='missing'?note('La table <b>demandes</b> n\'existe pas encore dans votre projet : exécutez la dernière version de <code>supabase/schema.sql</code> (section Supabase et mise en ligne, bouton Copier le script SQL).'):demErr?`<p class="tag bad" style="white-space:normal">${esc(demErr)}</p>`:''}
  <div style="margin:4px 0 14px"><button class="b d sm" data-k="refreshDem">Actualiser</button></div>
  ${!L?'<div class="skel" style="height:80px"></div>':L.length?L.map(d=>`<article class="dem${d.statut==='nouvelle'?' new':''}"><header><b>${esc(d.nom)}</b>${d.organisme?`<span>${esc(d.organisme)}</span>`:''}<time>${A.fmtT(d.created_at)}</time></header>
   <p class="dm">${esc(d.message)}</p>
   <div class="dmeta">${d.commune?`<span class="tag">${esc(d.commune)}</span>`:''}${(d.travaux||[]).map(t=>`<span class="tag or">${esc(t)}</span>`).join('')}</div>
   <footer><a class="b d sm" href="mailto:${esc(d.email)}?subject=${encodeURIComponent('Votre demande de travaux')}">${ico(I.doc)}Répondre à ${esc(d.email)}</a>${d.telephone?`<a class="b d sm" href="tel:${esc(String(d.telephone).replace(/[^\d+]/g,''))}">${esc(d.telephone)}</a>`:''}
   <select class="inp" data-dst="${esc(d.id)}" aria-label="Statut de la demande" style="max-width:170px">${STS.map(x=>`<option${x===d.statut?' selected':''}>${x}</option>`).join('')}</select>
   ${A.me.role==='Administrateur'?`<button class="b x sm" data-ddel="${esc(d.id)}" aria-label="Supprimer la demande">${ico(I.trash)}</button>`:''}</footer></article>`).join(''):'<div class="empty">Aucune demande pour l\'instant. Le formulaire de contact du site vitrine les dépose ici.</div>'}`},
 compte(){const p=A.profils.get(A.me.id)||{};const c=A.config()||{};return `<h2>Mon compte</h2>
  <div class="acct"><span class="av">${esc(A.initials(A.me.name||A.me.email))}</span><div><b>${esc(A.me.name||'Sans nom')}</b><small>${esc(A.me.email)}</small><span class="tag or">${esc(A.me.role)}</span></div></div>
  <form data-form="compte"><div class="fgrid"><label class="f h"><span>Nom affiché</span><input class="inp" name="nom" maxlength="80" value="${esc(A.me.name||p.nom||'')}"></label>
  <label class="f h"><span>Nouveau mot de passe</span><input class="inp" name="pwd" type="password" minlength="8" autocomplete="new-password" placeholder="8 caractères minimum"></label></div></form>
  <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px"><button class="b p" data-k="saveMe">Enregistrer</button><button class="b d" data-act="logout">${ico(I.out||I.x)}Se déconnecter</button></div>
  ${note(`Connecté à <b>${esc((c.url||'').replace(/^https?:\/\//,''))}</b>${A.live?' · temps réel actif':''}. Vos saisies sont envoyées à Supabase ; hors connexion, elles patientent sur cet appareil (${A.pendingCount()} en attente).`)}`},
 entreprise(){const e=A.get('parametres','entreprise')||{};return `<h2>Entreprise et logo</h2>${ro()}
  <div style="display:flex;gap:16px;align-items:center;margin-bottom:16px;flex-wrap:wrap"><div class="logo">${e.logoPath?`<img alt="Logo" src="${esc(A.fileURL('photos',e.logoPath))}">`:`<svg viewBox="0 0 40 40" aria-hidden="true"><use href="#mk"/></svg>`}</div>
  ${canP()?`<label class="b d">${ico(I.up)}Changer le logo<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden data-logo></label>${e.logoPath?'<button class="b x sm" data-k="nologo">Logo par défaut</button>':''}`:''}</div>
  <form data-form="entreprise">${A.formHTML(FE,e)}</form>${canP()?`<div style="margin-top:14px"><button class="b p" data-k="saveEnt">Enregistrer</button></div>`:''}`},
 phototheque(){const can=canP();return `<h2>Photothèque d'illustration</h2>
  <p>Vos propres photos remplacent les rendus 3D dans les en-têtes, les cartes de chantier sans photo, les fournitures et la galerie d'accueil. Elles sont stockées dans le compartiment privé <b>photos</b> de Supabase Storage. Les photos prises sur les chantiers s'affichent déjà automatiquement.</p>
  ${note(`<b>Par défaut</b>, MONTASTIER génère sur l'appareil des rendus 3D réalistes (matériaux physiques, ombres douces, éclairage studio). <b>Photos libres de droits</b> si vous préférez de vraies photos : <a href="https://unsplash.com/fr/s/photos/terrassement" target="_blank" rel="noopener">Unsplash</a> · <a href="https://www.pexels.com/fr-fr/chercher/pelleteuse/" target="_blank" rel="noopener">Pexels</a> · <a href="https://pixabay.com/fr/images/search/tranch%C3%A9e/" target="_blank" rel="noopener">Pixabay</a> (vérifiez la licence de chaque image).`)}
  ${ro()}
  <div class="illus">${A.ILLUS.map(([k,l])=>{const u=A.illus(k);const sk=k.startsWith('cat:')?A.CAT_ART[k.slice(4)]:k==='accueil'?'tranchee':k==='chantiers'?'bg:chantiers':k==='fournitures'?'bg:fournitures':k;const r=!u&&A.studio.url(sk);return `<div class="ic"><div class="iv">${u?`<img alt="" src="${esc(u)}">`:r?`<img alt="" src="${esc(r)}" class="${sk.startsWith('bg:')?'':'r3d'}"><span class="tag">Rendu 3D</span>`:'<span style="color:var(--mut);font-size:13px">Rendu 3D en préparation…</span>'}</div><div class="it"><b>${esc(l)}</b><div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">${can?`<label class="b d sm">${u?'Remplacer':'Importer une photo'}<input type="file" accept="image/jpeg,image/png,image/webp" hidden data-ill="${esc(k)}"></label>${u?`<button class="b x sm" data-illdel="${esc(k)}">Retirer</button>`:''}`:''}</div></div></div>`}).join('')}</div>`},
 utilisateurs(){
  const M=A.S.membres;const P=[...A.profils.values()];const em=s=>String(s||'').toLowerCase();
  const rows=M.map(m=>{const p=A.profils.get(m.id)||P.find(x=>m.email&&em(x.email)===em(m.email));return{m,p}});
  const sans=P.filter(p=>!M.some(m=>m.id===p.id||(m.email&&em(m.email)===em(p.email))));
  const roleSel=(id,r)=>canP()?`<select class="inp" data-mrole="${esc(id)}" style="max-width:220px">${A.ROLES.map(x=>`<option${x===r?' selected':''}>${x}</option>`).join('')}</select>`:esc(r);
  return `<h2>Utilisateurs et rôles</h2>
  <p>Vous êtes <b>${esc(A.me.name||A.me.email)}</b> — profil <b>${esc(A.me.role)}</b>.</p>
  ${note(`<b>Comptes Supabase Auth.</b> Chaque personne se connecte avec son e-mail (mot de passe ou lien magique). Pour donner accès à un collègue : invitez son e-mail ci-dessous avec un rôle, puis envoyez-lui le lien de l'application — il crée son compte avec <b>la même adresse</b> et reçoit automatiquement ce rôle. Sans rôle attribué, une personne connectée est « Compagnon ». Les droits sont appliqués par le serveur (politiques RLS), pas seulement par l'interface.`)}
  ${canP()?`<form class="toolbar" data-form="invite"><input class="inp grow" name="email" type="email" required placeholder="E-mail du collègue (ex. prenom.nom@entreprise.fr)"><input class="inp" name="nom" placeholder="Nom (facultatif)" style="max-width:200px"><select class="inp" name="role" style="max-width:220px">${A.ROLES.map(r=>`<option${r==='Compagnon'?' selected':''}>${r}</option>`).join('')}</select><button type="button" class="b p" data-k="invite">${ico(I.plus)}Inviter</button></form>`:''}
  <div class="scroll"><table class="t stack"><thead><tr><th>Utilisateur</th><th>Profil</th><th>Compte</th><th>Dernière connexion</th><th></th></tr></thead><tbody>
  ${rows.length?rows.map(({m,p})=>`<tr><td><b>${esc((p&&p.nom)||m.nom||m.email||who(m.id))}</b>${m.id===A.me.id||(p&&p.id===A.me.id)?' <span class="tag">vous</span>':''}<br><small style="color:var(--mut)">${esc((p&&p.email)||m.email||'')}</small></td><td>${roleSel(m.id,m.role)}</td><td>${p?'<span class="tag ok">Actif</span>':'<span class="tag or">Invitation en attente</span>'}</td><td>${p&&p.last_seen?A.fmtT(p.last_seen):'—'}</td><td style="white-space:nowrap">${!p&&m.email?`<button class="b d sm" data-mail="${esc(m.id)}">${ico(I.doc)}E-mail d'invitation</button> `:''}${canP()&&m.id!==A.me.id?`<button class="b x sm" data-mdel="${esc(m.id)}">Retirer</button>`:''}</td></tr>`).join(''):'<tr><td colspan="5">Aucun profil attribué pour l\'instant.</td></tr>'}</tbody></table></div>
  ${sans.length?`<h3 style="font-size:20px;margin:20px 0 8px">Comptes sans rôle attribué (${sans.length})</h3><div class="scroll"><table class="t stack"><tbody>${sans.map(p=>`<tr><td><b>${esc(p.nom||p.email)}</b><br><small style="color:var(--mut)">${esc(p.email||'')}</small></td><td>${canP()?`<select class="inp" data-padd="${esc(p.id)}" style="max-width:240px"><option value="">Compagnon (par défaut)</option>${A.ROLES.map(r=>`<option>${r}</option>`).join('')}</select>`:'Compagnon'}</td><td>${p.last_seen?A.fmtT(p.last_seen):''}</td></tr>`).join('')}</tbody></table></div>`:''}
  <h3 style="font-size:20px;margin:18px 0 8px">Les 5 profils</h3>
  <ul style="margin:0;padding-left:20px;color:var(--mut)"><li><b>Administrateur</b> : tout, y compris paramètres et rôles.</li><li><b>Conducteur de travaux</b> : toutes les données (création, modification, suppression), sans les paramètres.</li><li><b>Chef de chantier</b> : modifie ses chantiers, gère routes, branchements, interventions, linéaire, plan, photos et stocks.</li><li><b>Chef d'équipe</b> : ajoute et modifie branchements, interventions, linéaire, plan et photos ; pas de suppression.</li><li><b>Compagnon</b> : saisit le linéaire, les points du plan, les photos et les consommations ; consulte le reste.</li></ul>`},
 droits(){const T=A.permTable();return `<h2>Droits d'accès</h2>${ro()}<p style="color:var(--mut)">C = créer · M = modifier · S = supprimer. L'administrateur a toujours tous les droits. La consultation est ouverte à toute personne connectée.</p>
  <div class="scroll"><table class="mx"><thead><tr><th>Données</th>${A.ROLES.map(r=>`<th colspan="3">${esc(r)}</th>`).join('')}</tr><tr><th></th>${A.ROLES.map(()=>'<th>C</th><th>M</th><th>S</th>').join('')}</tr></thead><tbody>
  ${A.DATA_COLS.map(([k,l])=>`<tr><td>${esc(l)}</td>${A.ROLES.map(r=>['c','u','d'].map(a=>`<td><input type="checkbox" data-perm="${esc(r)}|${k}|${a}" ${(T[r][k]||'').includes(a)?'checked':''} ${r==='Administrateur'||!canP()?'disabled':''} aria-label="${esc(r)} ${esc(l)} ${a}"></td>`).join('')).join('')}</tr>`).join('')}</tbody></table></div>
  ${canP()?'<div style="margin-top:14px;display:flex;gap:10px;flex-wrap:wrap"><button class="b p" data-k="savePerm">Enregistrer les droits</button><button class="b d" data-k="resetPerm">Revenir aux droits par défaut</button></div>':''}
  ${note('Ces droits pilotent l\'interface <b>et</b> le serveur : les politiques RLS de Supabase lisent cette même matrice (fonction <code>mt_can</code>) et refusent toute écriture non autorisée, même depuis un client modifié.')}`},
 reseaux(){const L=A.RESEAUX();return `<h2>Types de réseaux et couleurs</h2>${ro()}<p style="color:var(--mut)">Utilisés dans les fiches, le plan, la légende et le suivi linéaire.</p><div data-rl>${L.map((r,i)=>`<div class="rl"><input type="color" value="${esc(r.couleur)}" data-rc="${i}" ${canP()?'':'disabled'}><input class="inp" value="${esc(r.nom)}" data-rn="${i}" maxlength="40" ${canP()?'':'disabled'}>${canP()?`<button class="b x sm" data-rdel="${i}" aria-label="Retirer">${ico(I.x)}</button>`:''}</div>`).join('')}</div>
  ${canP()?`<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:8px"><button class="b d" data-k="addRes">${ico(I.plus)}Ajouter un réseau</button><button class="b p" data-k="saveRes">Enregistrer</button></div>`:''}
  <p style="font-size:13px;color:var(--mut)">Renommer un réseau ne modifie pas les fiches déjà saisies avec l'ancien nom.</p>`},
 unites(){const U=A.UNITES();return `<h2>Unités</h2>${ro()}<p style="color:var(--mut)">Proposées pour les fournitures et les quantités des travaux spécifiques. Une unité par ligne.</p><textarea class="inp" data-units rows="8" ${canP()?'':'disabled'}>${esc(U.join('\n'))}</textarea>${canP()?'<div style="margin-top:12px"><button class="b p" data-k="saveUnits">Enregistrer</button></div>':''}`},
 notifications(){const n={stock:true,retard:true,imprevus:true,anomalies:true,...(A.get('parametres','notifications')||{})};const L=[['stock','Stocks faibles et ruptures de fournitures'],['retard','Chantiers en retard sur leur date de fin'],['imprevus','Travaux imprévus du mois en cours'],['anomalies','Anomalies non résolues sur le plan']];
  return `<h2>Notifications</h2>${ro()}<p style="color:var(--mut)">Alertes affichées en temps réel sur le tableau de bord de tous les utilisateurs.</p>${L.map(([k,l])=>tog(`data-nf="${k}"`,n[k],l,canP()?'':'disabled')).join('')}
  ${note('Notifications push et e-mails automatiques : possibles avec une fonction Supabase (Edge Function + webhook de base de données), non incluse dans cette version.')}`},
 exports(){const L=exportsList;return `<h2>Exports PDF et Excel</h2>
  <h3 style="font-size:20px;margin:6px 0 8px">Classeur Excel complet</h3><p style="color:var(--mut);margin-top:0">Un onglet par sujet : chantiers, routes avec avancement, branchements, travaux spécifiques, saisies du linéaire, fournitures avec stocks, mouvements, éléments du plan.</p>
  <button class="b p" data-k="xlsx">${ico(I.dl)}Exporter en Excel (.xlsx)</button>
  <h3 style="font-size:20px;margin:22px 0 8px">Rapport PDF</h3><div class="toolbar"><select class="inp" data-pdfch style="max-width:340px"><option value="">Rapport global (tous les chantiers)</option>${A.S.chantiers.map(c=>`<option value="${esc(c.id)}">${esc(c.nom)}</option>`).join('')}</select><button class="b p" data-k="pdf">${ico(I.doc)}Générer le PDF</button></div>
  <p style="font-size:13px;color:var(--mut)">Le rapport contient : synthèse, avancement par route et par état, branchements, travaux spécifiques et fournitures du chantier.</p>
  <h3 style="font-size:20px;margin:22px 0 8px;display:flex;justify-content:space-between;align-items:center">Archives Supabase <button class="b d sm" data-k="refreshExp">Actualiser</button></h3>
  <p style="color:var(--mut);margin-top:0">Chaque export est téléchargé sur l'appareil <b>et</b> archivé dans le compartiment privé <b>exports</b> de Supabase Storage, consultable par toute l'équipe.</p>
  ${!L?'<div class="skel" style="height:52px"></div>':L.err?`<p class="tag bad" style="white-space:normal">Lecture des archives impossible : ${esc(L.err)}</p>`:L.length?L.map(f=>`<div class="li" style="cursor:default"><span class="ic">${ico(/\.pdf$/i.test(f.name)?I.doc:/\.xlsx$/i.test(f.name)?I.layers:I.cloud)}</span><span class="tx"><b>${esc(f.name.replace(/^\d{4}-\d\d-\d\d_\d\dh\d\d_/,''))}</b><small>${A.fmtT(f.created_at)} · ${sz((f.metadata&&f.metadata.size)||0)}</small></span><button class="b d sm" data-expdl="${esc(f.name)}">${ico(I.dl)}Télécharger</button>${canP()?`<button class="b x sm" data-expdel="${esc(f.name)}" aria-label="Supprimer">${ico(I.trash)}</button>`:''}</div>`).join(''):'<div class="empty">Aucun export archivé pour l\'instant.</div>'}`},
 sauvegardes(){const q=A.queueInfo();const tot=A.COLS.reduce((a,c)=>a+A.S[c].length,0);return `<h2>Sauvegardes</h2>
  <p>Les données vivent dans votre base Supabase (PostgreSQL, ${tot} enregistrements) et sont gardées en cache sur chaque appareil pour un démarrage instantané et la consultation hors ligne. Photos et documents sont dans Supabase Storage.</p>
  <div class="mini" style="margin-bottom:16px"><div><b>${tot}</b><span>Enregistrements</span></div><div><b>${q.n}</b><span>Écritures en attente sur cet appareil</span></div><div><b>${A.localPhotos.length}</b><span>Photos en attente d'envoi</span></div></div>
  <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="b p" data-k="backup">${ico(I.dl)}Télécharger une sauvegarde complète (.json)</button><button class="b d" data-k="sync">Forcer la synchronisation</button>${A.can('chantiers','c')&&canP()?`<label class="b d">${ico(I.up)}Restaurer une sauvegarde<input type="file" accept=".json,application/json" hidden data-restore></label>`:''}</div>
  ${note('Conseil : téléchargez une sauvegarde chaque semaine (elle est aussi archivée dans Supabase). La restauration réécrit les éléments de la sauvegarde (même identifiant) sans supprimer ceux créés depuis. Supabase propose en plus des sauvegardes automatiques de la base selon votre offre.')}`},
 affichage(){let th='dark',na=false,n3=false,q='';try{th=localStorage.getItem('mt_theme')||'dark';na=localStorage.getItem('mt_noanim')==='1';n3=localStorage.getItem('mt_no3d')==='1';q=localStorage.getItem('mt_q3d')||''}catch(e){}
  return `<h2>Affichage</h2><p style="color:var(--mut)">Réglages propres à cet appareil.</p>
  <div class="themes">${[['dark','Nuit de chantier','Sombre, verre fumé'],['light','Plein soleil','Clair, contrasté'],['auto','Automatique','Suit l\'appareil']].map(([v,l,s])=>`<button class="th th-${v}" data-th="${v}" aria-pressed="${th===v}"><i></i><b>${l}</b><small>${s}</small></button>`).join('')}</div>
  <label class="f" style="max-width:360px;margin-top:16px"><span>Qualité de la 3D</span><select class="inp" data-q3d><option value=""${!q?' selected':''}>Automatique (selon l'appareil)</option><option value="2"${q==='2'?' selected':''}>Cinéma (ombres 4K, reflets, bloom)</option><option value="1"${q==='1'?' selected':''}>Équilibrée</option><option value="0"${q==='0'?' selected':''}>Économie de batterie</option></select></label>
  ${tog('data-no3d',n3,'Désactiver les scènes 3D (économie de batterie)')}
  ${tog('data-noanim',na,'Réduire les animations')}
  <div style="margin-top:12px"><button class="b d sm" data-k="studio">Régénérer les rendus 3D</button></div>`},
 historique(){const H=[...A.S.historique].sort((a,b)=>(b.t||0)-(a.t||0)).slice(0,150);
  const lbl=Object.fromEntries(A.DATA_COLS);return `<h2>Historique des modifications <span>${A.S.historique.length} entrée(s)</span></h2>
  ${H.length?`<div class="scroll"><table class="t stack"><thead><tr><th>Date</th><th>Utilisateur</th><th>Action</th><th>Élément</th><th>Détail</th></tr></thead><tbody>${H.map(h=>`<tr><td style="white-space:nowrap">${A.fmtT(h.t)}</td><td>${esc(who(h.user))}<br><small style="color:var(--mut)">${esc(h.role||'')}</small></td><td><span class="tag ${h.action==='suppression'?'bad':h.action==='création'?'ok':h.action==='conflit'?'or':''}">${esc(h.action)}</span></td><td>${esc(lbl[h.col]||h.col||'')}</td><td>${esc(h.label||'')}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">Aucune modification enregistrée pour l\'instant.</div>'}
  ${canP()&&A.S.historique.length>500?`<button class="b d" data-k="purgeH" style="margin-top:12px">Purger les entrées de plus de 12 mois</button>`:''}`},
 demo(){const D=A.COLS.flatMap(c=>A.S[c].filter(x=>x.demo).map(x=>[c,x.id]));const by={};D.forEach(([c])=>by[c]=(by[c]||0)+1);
  return `<h2>Données de démonstration</h2><p>Un jeu d'exemples réalistes (4 chantiers dans le Lot, routes, branchements, saisies sur 30 jours, plan, fournitures) pour découvrir toutes les vues. Ils sont marqués « démo » ; les éléments que vous créez ne sont jamais concernés.</p>
  ${D.length?`<ul>${Object.entries(by).map(([c,n])=>`<li>${esc((A.DATA_COLS.find(x=>x[0]===c)||[0,c])[1])} : ${n}</li>`).join('')}</ul>`:'<p class="ok-l">Aucune donnée de démonstration : la base ne contient que vos données.</p>'}
  <div style="display:flex;gap:10px;flex-wrap:wrap">${A.can('chantiers','c')?`<button class="b p" data-k="loadDemo">${ico(I.plus)}${D.length?'Recharger':'Charger'} la démonstration</button>`:''}${D.length&&canP()?`<button class="b x" data-k="delDemo">${ico(I.trash)}Supprimer les ${D.length} éléments de démonstration</button>`:''}</div>`},
 production(){const c=A.config()||{};return `<h2>Supabase et mise en ligne</h2>
  <div class="mini" style="margin-bottom:16px"><div><b>${A.ready?'Connecté':'Hors ligne'}</b><span>Base de données</span></div><div><b>${A.live?'Actif':'Inactif'}</b><span>Temps réel</span></div><div><b>${A.pendingCount()}</b><span>En attente d'envoi</span></div></div>
  <dl class="kv"><dt>Projet</dt><dd>${esc(c.url||'')}</dd><dt>Clé publique (anon)</dt><dd>${esc(c.key?c.key.slice(0,12)+'…'+c.key.slice(-6):'')}</dd><dt>Configuration</dt><dd>${c.demo?'Mode démonstration : Supabase simulé, données enregistrées dans ce navigateur':c.fixed?'Intégrée au fichier (constantes MT_SUPABASE_URL / MT_SUPABASE_ANON_KEY)':'Saisie sur cet appareil'}</dd></dl>
  <div style="display:flex;gap:10px;flex-wrap:wrap;margin:14px 0"><button class="b d" data-k="copySql">${ico(I.doc)}Copier le script SQL</button><button class="b d" data-k="dlSql">${ico(I.dl)}Télécharger schema.sql</button>${c.demo?`<button class="b p" data-k="leaveDemo">Quitter la démonstration et connecter Supabase</button>`:!c.fixed&&canP()?`<button class="b x" data-k="resetCfg">Changer de projet Supabase</button>`:''}</div>
  <div class="scroll"><table class="t"><thead><tr><th>Fonction</th><th>État</th></tr></thead><tbody>${PROD.map(([f,ok,d])=>`<tr><td><b>${esc(f)}</b><br><small style="color:var(--mut)">${esc(d)}</small></td><td class="${ok?'ok-l':'no-l'}">${ok?'Opérationnel':'À ajouter'}</td></tr>`).join('')}</tbody></table></div>
  <h3 style="font-size:20px;margin:20px 0 8px">Mise en ligne pas à pas</h3><div class="md">${esc(GUIDE)}</div>
  <div style="display:flex;gap:10px;margin-top:10px;flex-wrap:wrap"><button class="b d" data-k="copyGuide">Copier le guide</button><button class="b d" data-k="dlGuide">${ico(I.dl)}Télécharger le guide (.md)</button></div>`}
};
const FE=[{k:'nom',l:"Nom de l'entreprise",req:1,def:'MONTASTIER'},{k:'slogan',l:'Activité (sous le logo et sur l\'accueil)',def:'Réseaux · TP · VRD'},{k:'adresse',l:'Adresse'},{k:'telephone',l:'Téléphone',h:1},{k:'email',l:'E-mail',t:'email',h:1},{k:'siret',l:'SIRET',h:1},{k:'responsable',l:'Responsable',h:1}];
const PROD=[['Base de données PostgreSQL',1,'13 tables Supabase, une ligne JSON par enregistrement, horodatage serveur'],['Authentification',1,'Supabase Auth : mot de passe, lien magique, réinitialisation, invitations par e-mail'],['Rôles et droits côté serveur',1,'Politiques RLS calquées sur la matrice des droits ; premier compte = administrateur'],['Temps réel',1,'Les modifications des collègues apparaissent instantanément (Supabase Realtime)'],['Photos, documents, fonds de plan',1,'Supabase Storage (compartiments privés, liens signés temporaires), compression avant envoi'],['Exports PDF / Excel / sauvegardes',1,'Générés sur l\'appareil, archivés dans le compartiment « exports »'],['Hors connexion',1,'Cache local de la base, file d\'attente des écritures et des photos, fusion des conflits'],['Application installable',1,'Manifeste + service worker : « Ajouter à l\'écran d\'accueil » une fois hébergée en HTTPS'],['Fonds de carte IGN / OpenStreetMap',1,'Photos aériennes et Plan IGN (Géoplateforme), OpenStreetMap ; grille de secours hors ligne'],['GPS',1,'Géolocalisation du navigateur (HTTPS requis)'],['Site vitrine et demandes de contact',1,'Formulaire du site → table « demandes » (dépôt seul pour le public), traitement dans Paramètres'],['Notifications push / e-mail',0,'À brancher sur une Edge Function Supabase']];
const GUIDE=`1. Créer un projet sur supabase.com (offre gratuite suffisante pour démarrer).
2. SQL Editor → coller et exécuter supabase/schema.sql (bouton « Copier le
   script SQL » ci-dessus). Le script est rejouable sans risque.
   Il crée : 13 tables, les tables profils et demandes, mt_role / mt_can,
   les politiques RLS, le temps réel et 3 compartiments privés
   (photos, documents, exports).
3. Authentication → URL Configuration : mettre l'adresse publique de
   l'application dans « Site URL » et « Redirect URLs » (liens magiques
   et réinitialisation de mot de passe).
4. Authentication → Sign In / Providers → Email : laisser activé.
   Pour une équipe fermée : désactiver « Allow new users to sign up »
   et inviter chaque personne (Authentication → Users → Invite),
   ou garder l'inscription ouverte : sans rôle attribué, un nouveau
   compte n'est que « Compagnon ».
5. Héberger le dossier site/dist/ : le site vitrine à la racine et
   l'application dans app/ (ou seulement dist/ pour l'application seule)
   sur Netlify, Vercel, Cloudflare Pages ou GitHub Pages (HTTPS
   obligatoire pour le GPS, l'appareil photo et l'installation).
   Dans site/dist/config.js, renseigner l'URL et la clé anon pour que
   le formulaire de contact dépose les demandes dans Supabase.
6. Facultatif : renseigner MT_SUPABASE_URL et MT_SUPABASE_ANON_KEY en
   tête de src/js/core.js puis « node build.mjs » pour que personne
   n'ait à saisir la configuration. La clé « anon » est publique par
   nature : la sécurité repose sur les politiques RLS.
7. Première connexion : le premier compte créé devient administrateur.
   Charger éventuellement la démonstration (Paramètres → Données de
   démonstration), puis inviter l'équipe (Utilisateurs et rôles).
8. Téléphones : ouvrir l'adresse, puis « Ajouter à l'écran d'accueil ».`;

/* ---------- actions ---------- */
async function onClick(e){
 const s=e.target.closest('[data-sec]');if(s){sec=s.dataset.sec;body();if(sec==='demandes')loadDem(true);A.$('[data-b]',el).scrollIntoView({behavior:'smooth',block:'nearest'});return}
 const th=e.target.closest('[data-th]');if(th){const v=th.dataset.th;try{localStorage.setItem('mt_theme',v)}catch(x){}document.documentElement.dataset.theme=v;body();A.movePills&&A.movePills();return}
 const md=e.target.closest('[data-mdel]');if(md){if(await A.confirm('Retirer le rôle de cette personne ? Elle repassera « Compagnon » (son compte Supabase n\'est pas supprimé).','Retirer'))A.remove('membres',md.dataset.mdel);return}
 const ml=e.target.closest('[data-mail]');if(ml){const m=A.get('membres',ml.dataset.mail);if(m)inviteMail(m);return}
 const idl=e.target.closest('[data-illdel]');if(idl){const cur=A.get('parametres','illustrations');const sl={...((cur&&cur.slots)||{})};const old=sl[idl.dataset.illdel];delete sl[idl.dataset.illdel];await A.save('parametres','illustrations',{slots:sl},cur);if(old&&!/^https?:/.test(old))A.storage.remove('photos',[old]).catch(()=>{});return}
 const rd=e.target.closest('[data-rdel]');if(rd){const L=readRes();L.splice(+rd.dataset.rdel,1);resDraft=L;renderRes();return}
 const xd=e.target.closest('[data-expdl]');if(xd){try{const u=await A.storage.link('exports',xd.dataset.expdl,xd.dataset.expdl.replace(/^\d{4}-\d\d-\d\d_\d\dh\d\d_/,''));const a=document.createElement('a');a.href=u;a.rel='noopener';document.body.appendChild(a);a.click();a.remove()}catch(x){A.toast('Lien indisponible','err')}return}
 const xr=e.target.closest('[data-expdel]');if(xr){if(await A.confirm('Supprimer cet export archivé ?','Supprimer')){try{await A.storage.remove('exports',[xr.dataset.expdel]);A.toast('Export supprimé','ok')}catch(x){A.toast('Suppression refusée','err')}loadExports(true)}return}
 const dd=e.target.closest('[data-ddel]');if(dd){if(await A.confirm('Supprimer définitivement cette demande ?','Supprimer')){const {error}=await A.db.from('demandes').delete().eq('id',dd.dataset.ddel);if(error)A.toast('Suppression refusée : '+error.message,'err');else{dem=(dem||[]).filter(x=>x.id!==dd.dataset.ddel);A.toast('Demande supprimée','ok');body()}}return}
 const k=e.target.closest('[data-k]')?.dataset.k;if(!k)return;
 if(k==='refreshDem'){loadDem(true);return}
 if(k==='saveMe'){const f=A.$('[data-form=compte]',el);const nom=A.$('[name=nom]',f).value.trim(),pwd=A.$('[name=pwd]',f).value;
  if(pwd&&pwd.length<8){A.toast('Mot de passe : 8 caractères minimum','err');return}
  try{const {error}=await A.db.auth.updateUser({...(pwd?{password:pwd}:{}),data:{nom}});if(error)throw error;
   if(nom!==A.me.name){A.me.name=nom;await A.db.from('profils').upsert({id:A.me.id,email:A.me.email,nom});const p=A.profils.get(A.me.id);A.profils.set(A.me.id,{...(p||{}),id:A.me.id,email:A.me.email,nom})}
   A.toast(pwd?'Profil et mot de passe mis à jour':'Profil mis à jour','ok');A.refresh()}catch(x){A.toast('Mise à jour impossible : '+((x&&x.message)||''),'err')}}
 if(k==='invite'){const f=A.$('[data-form=invite]',el);const email=A.$('[name=email]',f).value.trim().toLowerCase(),nom=A.$('[name=nom]',f).value.trim(),role=A.$('[name=role]',f).value;
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){A.toast('Adresse e-mail invalide','err');return}
  const ex=A.S.membres.find(m=>String(m.email||'').toLowerCase()===email);const p=[...A.profils.values()].find(x=>String(x.email||'').toLowerCase()===email);
  const id=ex?ex.id:p?p.id:A.uid('mb');const nid=await A.save('membres',id,{email,nom:nom||(p&&p.nom)||'',role},ex||null);
  if(nid){A.toast(p?`Rôle « ${role} » attribué à ${p.nom||email}`:`Invitation enregistrée pour ${email}`,'ok');if(!p)inviteMail(A.get('membres',nid)||{email,role})}}
 if(k==='saveEnt'){const d=A.readForm(A.$('[data-form=entreprise]',el),FE);if(!d)return;await A.save('parametres','entreprise',d,A.get('parametres','entreprise'));A.toast('Enregistré','ok')}
 if(k==='nologo'){const e0=A.get('parametres','entreprise');const old=e0&&e0.logoPath;await A.save('parametres','entreprise',{logoPath:''},e0);if(old)A.storage.remove('photos',[old]).catch(()=>{})}
 if(k==='savePerm'){const t={};A.ROLES.forEach(r=>{if(r==='Administrateur')return;t[r]={};A.DATA_COLS.forEach(([c])=>t[r][c]=['c','u','d'].filter(a=>A.$(`[data-perm="${r}|${c}|${a}"]`,el).checked).join(''))});await A.save('parametres','droits',{table:t},A.get('parametres','droits'));A.toast('Droits enregistrés (appliqués aussi par le serveur)','ok')}
 if(k==='resetPerm'&&await A.confirm('Revenir aux droits par défaut pour tous les profils ?')){await A.save('parametres','droits',{table:{}},A.get('parametres','droits'));body()}
 if(k==='addRes'){const L=readRes();L.push({nom:'Nouveau réseau',couleur:'#7d8aa0'});resDraft=L;renderRes()}
 if(k==='saveRes'){const L=readRes().filter(r=>r.nom.trim());if(!L.length){A.toast('Gardez au moins un réseau','err');return}if(new Set(L.map(r=>r.nom.trim().toLowerCase())).size!==L.length){A.toast('Deux réseaux portent le même nom','err');return}await A.save('parametres','reseaux',{liste:L.map(r=>({nom:r.nom.trim(),couleur:r.couleur}))},A.get('parametres','reseaux'));resDraft=null;A.toast('Réseaux enregistrés','ok')}
 if(k==='saveUnits'){const U=[...new Set(A.$('[data-units]',el).value.split('\n').map(x=>x.trim()).filter(Boolean))];if(!U.length){A.toast('Gardez au moins une unité','err');return}await A.save('parametres','unites',{liste:U},A.get('parametres','unites'));A.toast('Unités enregistrées','ok')}
 if(k==='xlsx')exportXlsx(e.target.closest('button'));
 if(k==='pdf')exportPdf(A.$('[data-pdfch]',el).value,e.target.closest('button'));
 if(k==='refreshExp')loadExports(true);
 if(k==='backup'){const out={app:'MONTASTIER',version:2,source:'supabase',date:new Date().toISOString(),collections:{}};A.COLS.forEach(c=>out.collections[c]=A.S[c].map(({_pending,...x})=>x));await dl(`montastier-sauvegarde-${stamp()}.json`,JSON.stringify(out,null,1));loadExports(true)}
 if(k==='sync'){A.flush();A.flushPhotos();A.resync&&A.resync();A.toast(A.online?'Synchronisation avec Supabase lancée':'Hors connexion : la synchronisation reprendra au retour du réseau')}
 if(k==='loadDemo')A.demo.load();
 if(k==='delDemo')A.demo.clear();
 if(k==='studio'){await A.studio.clear();A.toast('Les rendus 3D vont être régénérés','ok')}
 if(k==='purgeH'){const lim=Date.now()-365*864e5;const D=A.S.historique.filter(h=>(h.t||0)<lim).map(h=>({k:'historique/'+h.id,op:'delete'}));if(D.length&&await A.confirm(`Purger ${D.length} entrées ?`))A.bulk(D,'Purge historique')}
 if(k==='copySql'){try{await navigator.clipboard.writeText(A.SQL);A.toast('Script SQL copié : collez-le dans Supabase → SQL Editor','ok')}catch(x){A.toast('Copie refusée par le navigateur','err')}}
 if(k==='dlSql')dl('schema.sql',new Blob([A.SQL],{type:'text/plain'}));
 if(k==='leaveDemo'&&await A.confirm('Quitter la démonstration ? Les données d\'exemple restent dans ce navigateur mais ne seront plus affichées. Vous allez saisir l\'adresse de votre projet Supabase.','Continuer')){A.setDemo(false);location.reload()}
 if(k==='resetCfg'&&await A.confirm('Se déconnecter et saisir un autre projet Supabase sur cet appareil ?','Changer')){try{await A.db.auth.signOut()}catch(x){}A.setConfig(null);location.reload()}
 if(k==='copyGuide'){try{await navigator.clipboard.writeText(GUIDE);A.toast('Guide copié','ok')}catch(x){A.toast('Copie refusée par le navigateur','err')}}
 if(k==='dlGuide')dl('montastier-guide-mise-en-ligne.md','# MONTASTIER — mise en ligne avec Supabase\n\n'+GUIDE+'\n');
}
function inviteMail(m){
 const url=location.href.split('#')[0];const ent=(A.get('parametres','entreprise')||{}).nom||'MONTASTIER';
 const sub=`Invitation à ${ent} — gestion de chantier`;
 const txt=`Bonjour${m.nom?' '+m.nom:''},\n\nVous avez accès à l'application de gestion de chantier ${ent} avec le profil « ${m.role} ».\n\n1. Ouvrez ${url}\n2. Choisissez « Créer un compte » avec cette adresse : ${m.email}\n3. Validez le lien reçu par e-mail.\n\nSur téléphone, ajoutez ensuite l'application à l'écran d'accueil.\n\n${A.me.name||''}`;
 location.href=`mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent(sub)}&body=${encodeURIComponent(txt)}`;
}
let resDraft=null;
function readRes(){const L=resDraft||A.RESEAUX().map(r=>({...r}));A.$$('[data-rn]',el).forEach(i=>{L[+i.dataset.rn].nom=i.value});A.$$('[data-rc]',el).forEach(i=>{L[+i.dataset.rc].couleur=i.value});return L}
function renderRes(){const b=A.$('[data-b] .panel',el);const save=A.RESEAUX;A.RESEAUX=()=>resDraft;b.innerHTML=R.reseaux();A.RESEAUX=save;A.$('[data-b]',el)._h=null}
async function saveMember(id,role){
 const cur=A.get('membres',id);const p=A.profils.get(id);const nid=await A.save('membres',id,{role,...(cur?{}:{email:(p&&p.email)||'',nom:(p&&p.nom)||''})},cur);if(nid)A.toast('Rôle enregistré','ok');
}
async function onChange(e){
 const t=e.target;
 if(t.matches('[data-dst]')){const id=t.dataset.dst,v=t.value;const {error}=await A.db.from('demandes').update({statut:v,traite_par:A.me.id,traite_le:new Date().toISOString()}).eq('id',id);if(error){A.toast('Mise à jour refusée : '+error.message,'err');loadDem(true)}else{const d=(dem||[]).find(x=>x.id===id);if(d)d.statut=v;A.toast('Statut : '+v,'ok');body()}return}
 if(t.matches('[data-mrole]'))saveMember(t.dataset.mrole,t.value);
 if(t.matches('[data-padd]')&&t.value)saveMember(t.dataset.padd,t.value);
 if(t.matches('[data-nf]')){const n={stock:true,retard:true,imprevus:true,anomalies:true,...(A.get('parametres','notifications')||{})};n[t.dataset.nf]=t.checked;delete n.id;['createdAt','createdBy','updatedAt','updatedBy','_pending'].forEach(k=>delete n[k]);await A.save('parametres','notifications',n,A.get('parametres','notifications'))}
 if(t.matches('[data-q3d]')){try{t.value?localStorage.setItem('mt_q3d',t.value):localStorage.removeItem('mt_q3d')}catch(x){}A.toast('Qualité 3D enregistrée — rechargez la page pour l\'appliquer','ok')}
 if(t.matches('[data-no3d]')){try{localStorage.setItem('mt_no3d',t.checked?'1':'0')}catch(x){}A.toast(t.checked?'3D désactivée — rechargez la page pour libérer la mémoire':'3D réactivée — rechargez la page','ok')}
 if(t.matches('[data-noanim]')){try{localStorage.setItem('mt_noanim',t.checked?'1':'0')}catch(x){}document.documentElement.classList.toggle('noanim',t.checked)}
 if(t.matches('[data-logo]')){const f=t.files[0];if(!f)return;try{A.toast('Envoi du logo vers Supabase…');const e0=A.get('parametres','entreprise');const old=e0&&e0.logoPath;const r=await A.storage.upload('photos',/svg/.test(f.type)?f:await A.compress(f),f.name);await A.save('parametres','entreprise',{logoPath:r.path},e0);if(old)A.storage.remove('photos',[old]).catch(()=>{});A.toast('Logo mis à jour','ok')}catch(x){A.toast((x&&x.message)||'Envoi impossible','err')}}
 if(t.matches('[data-restore]'))restore(t.files[0]);
 if(t.matches('[data-ill]')){const f=t.files[0];if(!f)return;try{A.toast('Envoi de la photo vers Supabase…');const r=await A.storage.upload('photos',await A.compress(f),f.name);const cur=A.get('parametres','illustrations');const old=cur&&cur.slots&&cur.slots[t.dataset.ill];await A.save('parametres','illustrations',{slots:{...((cur&&cur.slots)||{}),[t.dataset.ill]:r.path}},cur);if(old&&!/^https?:/.test(old))A.storage.remove('photos',[old]).catch(()=>{});A.toast('Photo enregistrée','ok')}catch(x){A.toast((x&&x.message)||'Envoi impossible','err')}}
}
async function restore(file){
 if(!file)return;let data;try{data=JSON.parse(await file.text())}catch(e){A.toast('Fichier illisible','err');return}
 if(!data||data.app!=='MONTASTIER'||!data.collections){A.toast("Ce fichier n'est pas une sauvegarde MONTASTIER",'err');return}
 const ops=[];for(const c of A.COLS){if(c==='historique'||c==='membres')continue;for(const d of data.collections[c]||[]){if(!d||!d.id||!/^[\w.~:@+-]+$/.test(d.id))continue;const {id,...rest}=d;ops.push({k:c+'/'+id,op:'set',data:rest})}}
 if(!ops.length){A.toast('Sauvegarde vide','err');return}
 const old=data.version<2?' Cette sauvegarde provient de l\'ancienne version : les liens vers les anciennes photos et documents ne seront plus accessibles.':'';
 if(!await A.confirm(`Restaurer ${ops.length} éléments de la sauvegarde du ${new Date(data.date).toLocaleString('fr-FR')} dans Supabase ? Les éléments de même identifiant seront remplacés.${old}`,'Restaurer'))return;
 A.bulk(ops,`Restauration de ${ops.length} éléments`);A.toast('Restauration en cours…','ok');
}

function rows(){
 const ch=id=>A.get('chantiers',id)?.nom||'',rt=id=>A.get('routes',id)?.nom||'';
 return{
  Chantiers:A.S.chantiers.map(c=>{const s=A.chantierStats(c.id);return{'Nom':c.nom,'Commune':c.commune,'Adresse':c.adresse,'Client':c.client,"Maître d'ouvrage":c.maitreOuvrage,'Conducteur':c.conducteur,'Chef de chantier':c.chefChantier,"Chef d'équipe":c.chefEquipe,'Début':c.dateDebut,'Fin prévue':c.dateFin,'Statut':c.statut,'Linéaire prévu (m)':s.prevu,'Linéaire posé (m)':s.pose,'Avancement (%)':+s.pct.toFixed(1),'Branchements':s.br,'Branchements réalisés':s.brOk,'Description':c.description}}),
  Routes:A.S.routes.map(r=>{const s=A.routeStats(r.id);return{'Chantier':ch(r.chantierId),'Route':r.nom,'Réseau':r.reseau,'Diamètre':r.diametre,'Matériau':r.materiau,'Équipe':r.equipe,"Date d'intervention":r.dateIntervention,'Prévu (m)':s.prevu,'Posé (m)':s.pose,'Remblayé (m)':s.remblai,'Contrôlé (m)':s.controle,'Réceptionné (m)':s.reception,'Restant (m)':s.restant,'Avancement (%)':+s.pct.toFixed(1),'Première pose':s.first,'Dernière pose':s.last,'Observations':r.observations}}),
  Branchements:A.S.branchements.map(b=>({'Chantier':ch(b.chantierId),'Route':rt(b.routeId),'Numéro':b.numero,'Adresse / repère':b.adresse,'Type':b.type,'Réseau':b.reseau,'Longueur (m)':b.longueur,'Diamètre':b.diametre,'Matériau':b.materiau,'Profondeur (m)':b.profondeur,'Date':b.date,'État':b.avancement,'Latitude':b.lat,'Longitude':b.lng,'Observations':b.observations})),
  'Travaux spécifiques':A.S.interventions.map(i=>({'Chantier':ch(i.chantierId),'Route':rt(i.routeId),'Type':i.type,'Date':i.date,'Localisation':i.localisation,'Quantité':i.quantite,'Unité':i.unite,'Personnel':i.personnel,'Engins':i.engins,'Observations':i.observations})),
  'Linéaire (saisies)':[...A.S.journal].sort((a,b)=>(a.date||'').localeCompare(b.date||'')).map(j=>({'Date':j.date,'Chantier':ch(j.chantierId),'Route':rt(j.routeId),'Réseau':j.reseau,'État':(A.ETATS_LIN.find(e=>e[0]===j.etat)||[0,j.etat])[1],'Mètres':j.metres,'Équipe':j.equipe,'Observations':j.observations})),
  Fournitures:A.S.fournitures.map(f=>{const s=A.stock(f);return{'Désignation':f.designation,'Référence':f.reference,'Catégorie':f.categorie,'Diamètre':f.diametre,'Matériau':f.materiau,'Unité':f.unite,'Prévu':s.prevu,'Livré':s.livre,'Disponible':s.dispo,'Consommé':s.conso,'Restant':s.restant,'À approvisionner':s.aCommander,'Seuil':f.seuil,'Fournisseur':f.fournisseur,'Commande':f.dateCommande,'Livraison':f.dateLivraison,'Chantier':ch(f.chantierId)}}),
  Mouvements:A.S.mouvements.map(m=>({'Date':m.date,'Fourniture':A.get('fournitures',m.fournitureId)?.designation||'','Type':m.type,'Quantité':m.quantite,'Bon':m.bon,'Fournisseur':m.fournisseur,'Chantier':ch(m.chantierId),'Route':rt(m.routeId),'Observations':m.observations})),
  Plan:A.S.carto.filter(x=>x.kind!=='fond').map(x=>({'Type':x.kind==='line'?'Tracé':x.kind==='note'?'Annotation':x.type,'Réseau':x.reseau,'État':x.etat,'Chantier':ch(x.chantierId),'Route':rt(x.routeId),'Longueur (m)':x.kind==='line'?+A.lineLength(x.coords).toFixed(1):'','Latitude':x.lat??'','Longitude':x.lng??'','Coordonnées (tracé)':x.kind==='line'?x.coords.map(c=>c.join(' ')).join(' ; '):'','Description':x.description||x.texte||''}))};
}
async function exportXlsx(btn){
 btn.disabled=true;const t=btn.innerHTML;btn.textContent='Préparation…';
 try{await A.loadScript(XLSX_URL);const wb=XLSX.utils.book_new();
  Object.entries(rows()).forEach(([n,r])=>{const ws=XLSX.utils.json_to_sheet(r.length?r:[{'(vide)':''}]);const keys=Object.keys(r[0]||{});ws['!cols']=keys.map(k=>({wch:Math.min(45,Math.max(k.length,...r.map(x=>String(x[k]??'').length))+2)}));XLSX.utils.book_append_sheet(wb,ws,n.slice(0,31))});
  const buf=XLSX.write(wb,{type:'array',bookType:'xlsx'});await dl(`montastier-export-${stamp()}.xlsx`,buf);
 }catch(e){A.toast('Export Excel impossible (bibliothèque non chargée)','err')}finally{btn.disabled=false;btn.innerHTML=t}
}

/* ---------- PDF ---------- */
async function exportPdf(cid,btn){
 btn.disabled=true;const t0=btn.innerHTML;btn.textContent='Génération…';
 try{await A.loadScript(PDF_URL);const {jsPDF}=window.jspdf;const doc=new jsPDF({unit:'mm',format:'a4'});
  const W=210,M=14;let y=0;const ent=A.get('parametres','entreprise')||{};
  const clean=s=>String(s??'').replace(/[^\x20-\x7E -ÿ–—’…€Œœ]/g,'');
  const head=()=>{doc.setFillColor(10,14,20);doc.rect(0,0,W,18,'F');doc.setFillColor(255,106,19);doc.rect(0,18,W,1.5,'F');doc.setTextColor(255);doc.setFont('helvetica','bold');doc.setFontSize(14);doc.text(clean(ent.nom||'MONTASTIER'),M,11.5);doc.setFont('helvetica','normal');doc.setFontSize(9);doc.text('Édité le '+new Date().toLocaleDateString('fr-FR'),W-M,11.5,{align:'right'});doc.setTextColor(14,20,30);y=28};
  const need=h=>{if(y+h>282){doc.addPage();head()}};
  const h2=s=>{need(14);doc.setFont('helvetica','bold');doc.setFontSize(13);doc.text(clean(s),M,y);y+=2;doc.setDrawColor(255,106,19);doc.setLineWidth(.6);doc.line(M,y,M+30,y);y+=6};
  const table=(cols,data)=>{const tw=W-2*M,ws=cols.map(c=>c[1]*tw);doc.setFontSize(8.5);
   const hdr=()=>{need(10);doc.setFillColor(238,241,245);doc.rect(M,y-4.5,tw,7,'F');doc.setFont('helvetica','bold');let x=M;cols.forEach((c,i)=>{doc.text(clean(c[0]),c[2]?x+ws[i]-1.5:x+1.5,y,{align:c[2]?'right':'left'});x+=ws[i]});y+=6;doc.setFont('helvetica','normal')};
   hdr();if(!data.length){doc.text('Aucune donnée.',M+1.5,y);y+=7;return}
   data.forEach(r=>{const lines=r.map((v,i)=>doc.splitTextToSize(clean(v),ws[i]-3));const h=Math.max(...lines.map(l=>l.length))*3.8+2;if(y+h>282){doc.addPage();head();hdr()}
    let x=M;lines.forEach((l,i)=>{doc.text(l,cols[i][2]?x+ws[i]-1.5:x+1.5,y,{align:cols[i][2]?'right':'left'});x+=ws[i]});y+=h;doc.setDrawColor(221,227,234);doc.setLineWidth(.2);doc.line(M,y-3,M+tw,y-3)});y+=4};
  const n=v=>num(v),C=cid?[A.get('chantiers',cid)]:A.S.chantiers;
  head();doc.setFont('helvetica','bold');doc.setFontSize(20);doc.text(clean(cid?C[0].nom:'Rapport général des chantiers'),M,y+4);y+=11;doc.setFont('helvetica','normal');doc.setFontSize(10);
  if(cid){const c=C[0];doc.text(clean([c.commune,c.adresse].filter(Boolean).join(' – ')),M,y);y+=5;doc.text(clean(`Client : ${c.client||'–'}   MOA : ${c.maitreOuvrage||'–'}   Statut : ${c.statut||'–'}`),M,y);y+=5;doc.text(clean(`Conducteur : ${c.conducteur||'–'}   Chef de chantier : ${c.chefChantier||'–'}   Chef d'équipe : ${c.chefEquipe||'–'}`),M,y);y+=5;doc.text(clean(`Du ${A.fmtD(c.dateDebut)||'–'} au ${A.fmtD(c.dateFin)||'–'}`),M,y);y+=8}
  const R=A.S.routes.filter(r=>!cid||r.chantierId===cid);const tot={p:0,po:0,re:0,co:0,rc:0};R.forEach(r=>{const s=A.routeStats(r.id);tot.p+=s.prevu;tot.po+=s.pose;tot.re+=s.remblai;tot.co+=s.controle;tot.rc+=s.reception});
  /* synthèse en tuiles */
  const tiles=[['Prévu',n(tot.p)+' m'],['Posé',n(tot.po)+' m'],['Remblayé',n(tot.re)+' m'],['Contrôlé',n(tot.co)+' m'],['Réceptionné',n(tot.rc)+' m'],['Avancement',num(tot.p?tot.po/tot.p*100:0,1)+' %']];
  const tw=(W-2*M-10)/6;tiles.forEach(([l,v],i)=>{const x=M+i*(tw+2);doc.setFillColor(i===5?255:246,i===5?106:248,i===5?19:250);doc.roundedRect(x,y,tw,16,2,2,'F');doc.setFont('helvetica','bold');doc.setFontSize(11);doc.text(clean(v),x+2.5,y+7);doc.setFont('helvetica','normal');doc.setFontSize(8);doc.text(clean(l),x+2.5,y+12.5)});y+=24;
  if(!cid){h2('Chantiers');table([['Chantier',.3],['Commune',.18],['Statut',.13],['Prévu',.13,1],['Posé',.13,1],['%',.13,1]],C.map(c=>{const s=A.chantierStats(c.id);return[c.nom,c.commune,c.statut,n(s.prevu)+' m',n(s.pose)+' m',num(s.pct,1)+' %']}))}
  h2('Avancement par route');table([['Route',.24],['Réseau',.13],['Prévu',.1,1],['Posé',.1,1],['Rembl.',.1,1],['Contr.',.1,1],['Récep.',.1,1],['%',.13,1]],R.map(r=>{const s=A.routeStats(r.id);return[r.nom+(cid?'':' ('+(A.get('chantiers',r.chantierId)?.nom||'')+')'),r.reseau,n(s.prevu),n(s.pose),n(s.remblai),n(s.controle),n(s.reception),num(s.pct,1)+' %']}));
  const B=A.S.branchements.filter(b=>!cid||b.chantierId===cid);h2(`Branchements (${B.length})`);table([['N°',.11],['Adresse',.24],['Type',.15],['Ø / mat.',.16],['Long.',.09,1],['Date',.12],['État',.13]],B.map(b=>[b.numero,b.adresse,b.type,[b.diametre,b.materiau].filter(Boolean).join(' '),b.longueur!=null&&b.longueur!==''?num(b.longueur,1)+' m':'',A.fmtD(b.date),b.avancement]));
  const T=A.S.interventions.filter(i=>!cid||i.chantierId===cid).sort((a,b)=>(a.date||'').localeCompare(b.date||''));h2(`Travaux spécifiques (${T.length})`);table([['Date',.12],['Type',.2],['Localisation',.26],['Quantité',.12,1],['Observations',.3]],T.map(i=>[A.fmtD(i.date),i.type,i.localisation,i.quantite!=null&&i.quantite!==''?num(i.quantite,2).replace(/,00$/,'')+' '+(i.unite||''):'',i.observations]));
  const Fo=A.S.fournitures.filter(f=>!cid||f.chantierId===cid);h2('Fournitures');table([['Désignation',.32],['Unité',.08],['Prévu',.12,1],['Livré',.12,1],['Dispo.',.12,1],['Consommé',.12,1],['Alerte',.12]],Fo.map(f=>{const s=A.stock(f);return[f.designation,f.unite,n(s.prevu),n(s.livre),n(s.dispo),n(s.conso),s.rupture?'Rupture':s.faible?'Stock faible':'']}));
  const pages=doc.getNumberOfPages();for(let i=1;i<=pages;i++){doc.setPage(i);doc.setFontSize(8);doc.setTextColor(120);doc.text(`Page ${i} / ${pages}`,W-M,292,{align:'right'})}
  const name=cid?C[0].nom.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^\w]+/g,'-').slice(0,40):'general';
  await dl(`montastier-rapport-${name}-${A.today()}.pdf`,doc.output('blob'));
 }catch(e){console.error(e);A.toast('Génération du PDF impossible (bibliothèque non chargée)','err')}finally{btn.disabled=false;btn.innerHTML=t0}
}
})();
