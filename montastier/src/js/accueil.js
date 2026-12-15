/* MONTASTIER — accueil : tableau de bord + scène 3D cinématique (Three.js r160, rendu physique) */
(()=>{
const A=APP,esc=A.esc,num=A.num;
const KI=[A.I.site||A.I.pin,A.I.km||A.I.road,A.I.br,A.I.bell||A.I.warn];
A.$$('#v-accueil .kpi .ki').forEach((k,i)=>k.innerHTML=A.ico(KI[i]||A.I.ok,1.8));
const hn=A.$('#heroName');

A.alerts=()=>{
 const S=A.S,td=A.today(),al=[];const nf={stock:true,retard:true,imprevus:true,anomalies:true,...(A.get('parametres','notifications')||{})};
 if(nf.stock)S.fournitures.forEach(f=>{const k=A.stock?A.stock(f):{dispo:(+f.qLivree||0)-(+f.qConsommee||0),faible:f.seuil!=null&&f.seuil!==''&&(+f.qLivree||0)-(+f.qConsommee||0)<=+f.seuil};if(k.faible)al.push({k:'stock',t:`${k.rupture?'Rupture':'Stock faible'} : ${f.designation}`,s:`${num(k.dispo,2).replace(/,00$/,'')} ${f.unite||''} disponible(s), seuil ${num(+f.seuil)}`,go:'fournitures'})});
 if(nf.retard)S.chantiers.forEach(c=>{if(c.statut!=='Terminé'&&c.dateFin&&c.dateFin<td)al.push({k:'retard',t:`Retard : ${c.nom}`,s:`Fin prévue le ${A.fmtD(c.dateFin)}`,ch:c.id})});
 const m0=td.slice(0,8)+'01';
 if(nf.imprevus)S.interventions.forEach(i=>{if(i.type==='Travaux imprévus'&&(i.date||'')>=m0)al.push({k:'imprevu',t:`Imprévu : ${i.localisation||''}`,s:A.fmtD(i.date)+' — '+(i.observations||''),int:i.id})});
 if(nf.anomalies)S.carto.forEach(p=>{if(p.type==='Anomalie'&&!p.resolu)al.push({k:'anomalie',t:`Anomalie sur plan : ${p.description||'sans description'}`,s:A.get('chantiers',p.chantierId)?.nom||'',go:'plan'})});
 return al;
};
A.posePar=(filter)=>A.S.journal.filter(j=>j.etat==='pose'&&filter(j)).reduce((a,j)=>a+(+j.metres||0),0);
const ALC={stock:'var(--warn,#ffc531)',retard:'var(--bad)',imprevu:'var(--sig)',anomalie:'#a77bff'};
const ALI={stock:A.I.box||A.I.doc,retard:A.I.clock||A.I.warn,imprevu:A.I.warn||A.I.bolt,anomalie:A.I.pin};

function spark(el,vals){
 const w=200,h=30,mx=Math.max(1,...vals);const pts=vals.map((v,i)=>[i/(vals.length-1)*w,h-2-(v/mx)*(h-6)]);
 const d=pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ');
 el.setAttribute('viewBox',`0 0 ${w} ${h}`);
 const key=d;if(el.dataset.k===key)return;el.dataset.k=key;
 el.innerHTML=`<defs><linearGradient id="spG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6a13" stop-opacity=".45"/><stop offset="1" stop-color="#ff6a13" stop-opacity="0"/></linearGradient></defs><path d="${d} L${w} ${h} L0 ${h}Z" fill="url(#spG)"/><path d="${d}" fill="none" stroke="#ff8a2a" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" pathLength="1" style="stroke-dasharray:1;stroke-dashoffset:1;animation:draw 1.6s var(--e-out) forwards .3s"/><circle cx="${pts.at(-1)[0]}" cy="${pts.at(-1)[1]}" r="3.2" fill="#ffb04a" style="filter:drop-shadow(0 0 5px #ff6a13)"/>`;
}
function ring(el,p,label){const C=2*Math.PI*12;const k=p.toFixed(1)+label;if(el.dataset.k===k)return;el.dataset.k=k;
 el.innerHTML=`<span class="ring"><svg viewBox="0 0 30 30"><circle class="bgc" cx="15" cy="15" r="12"/><circle class="fgc" cx="15" cy="15" r="12" stroke-dasharray="${C}" stroke-dashoffset="${C}"/></svg>${esc(label)}</span>`;
 requestAnimationFrame(()=>requestAnimationFrame(()=>{const c=A.$('.fgc',el);if(c)c.style.strokeDashoffset=String(C*(1-p/100))}))}

A.views.accueil={render(){
 const S=A.S,st=A.$('#dbStatus');
 const td=new Date();A.$('#today').textContent=td.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 if(A.loadMsg){st.className='status off';A.$('span',st).textContent=A.loadMsg}
 else if(A.ready){st.className='status on';A.$('span',st).textContent=`Supabase connecté${A.live?' · temps réel actif':''} · ${A.me.name||A.me.email||'utilisateur'} (${A.me.role})`}
 const e=A.get('parametres','entreprise');const nom=(e&&e.nom)||'MONTASTIER';
 if(hn.dataset.n!==nom){hn.dataset.n=nom;hn.setAttribute('aria-label',nom);hn.innerHTML=A.h1(nom,'hero:'+nom)}
 A.$('#heroSub').textContent=(e&&e.slogan)||'Réseaux · Travaux publics · VRD';
 const cta=[];if(A.can('journal','c'))cta.push(`<button class="b p big mag" data-act="saisie">${A.ico(A.I.plus)}Saisie du jour</button>`);
 cta.push(`<button class="b d big mag" data-go="chantiers">${A.ico(A.I.site||A.I.pin)}Voir les chantiers</button>`);
 const ch=A.$('#heroCta'),ck=cta.join('');if(ch.dataset.k!==ck){ch.dataset.k=ck;ch.innerHTML=ck}
 ch.onclick=ev=>{const b=ev.target.closest('[data-act="saisie"]');if(b)A.saisieLineaire({})};
 if(!A.COLS.every(c=>A.got[c]))return;
 const enCours=S.chantiers.filter(c=>c.statut==='En cours');
 const metres=A.posePar(()=>true);
 const brOk=S.branchements.filter(b=>b.avancement==='Réalisé'||b.avancement==='Contrôlé').length;
 const al=A.alerts();
 A.countUp(A.$('#kChantiers'),enCours.length);A.countUp(A.$('#kKm'),metres/1000,2);A.countUp(A.$('#kBr'),brOk);A.countUp(A.$('#kAl'),al.length);
 /* micro-visualisations des KPI */
 const xc=A.$('#kxCh'),dk=S.chantiers.map(c=>c.statut==='En cours'?1:0).join('');if(xc.dataset.k!==dk){xc.dataset.k=dk;xc.innerHTML=S.chantiers.length?`<div class="dots">${S.chantiers.slice(0,24).map(c=>`<i class="${c.statut==='En cours'?'on':''}" title="${esc(c.nom)}"></i>`).join('')}</div>`:''}
 const days=[];for(let i=13;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);days.push(A.dayStr(d))}
 const per={};S.journal.forEach(j=>{if(j.etat==='pose')per[j.date]=(per[j.date]||0)+(+j.metres||0)});spark(A.$('#kxKm'),days.map(d=>per[d]||0));
 ring(A.$('#kxBr'),S.branchements.length?brOk/S.branchements.length*100:0,S.branchements.length?`${num(brOk/S.branchements.length*100)} % sur ${S.branchements.length}`:'Aucun prévu');
 const ka=A.$('.kpi.al');ka.classList.toggle('calm',!al.length);A.$('#kxAl').textContent=al.length?[...new Set(al.map(a=>a.k))].map(k=>({stock:'stock',retard:'retard',imprevu:'imprévu',anomalie:'anomalie'})[k]).join(' · '):'Tout est sous contrôle';
 /* données de démonstration pour une base vide */
 const band=A.$('#v-accueil>.band:not(.kband)');let eh=A.$('#emptyHero');
 const vide=!S.chantiers.length&&!S.journal.length;
 if(vide&&A.ready){if(!eh){eh=document.createElement('div');eh.id='emptyHero';eh.className='emptyhero reveal';band.prepend(eh)}
  const adm=A.can('chantiers','c');eh.innerHTML=`<div><h3>Bienvenue sur votre base Supabase</h3><p>${adm?'Créez votre premier chantier, ou chargez un jeu de données de démonstration pour découvrir toutes les vues (supprimable en un clic dans Paramètres).':'Aucun chantier n\'a encore été créé. Un administrateur ou un conducteur de travaux peut en créer depuis la page Chantiers.'}</p></div>${adm?`<div class="row" style="border:0;gap:10px;flex-wrap:wrap"><button class="b d" data-go="chantiers">${A.ico(A.I.plus)}Créer un chantier</button>${A.demo?`<button class="b p" data-act="demo">${A.ico(A.I.bolt||A.I.plus)}Charger la démonstration</button>`:''}</div>`:''}`;
  const db=A.$('[data-act="demo"]',eh);if(db)db.onclick=()=>A.demo.load()}
 else if(eh)eh.remove();
 /* alertes */
 const ae=A.$('#alList'),ak=JSON.stringify(al);if(ae.dataset.k!==ak){ae.dataset.k=ak;
  ae.innerHTML=al.length?al.map((a,i)=>`<div class="row" data-al="${i}" style="cursor:pointer"><span class="dot" style="background:${ALC[a.k]};color:${ALC[a.k]}"></span><div style="flex:1;min-width:0"><div class="t">${esc(a.t)}</div><div class="s">${esc(a.s)}</div></div><span class="tag" style="flex:none">${A.ico(ALI[a.k]||A.I.warn,2)}</span></div>`).join(''):`<div class="empty">${A.ico(A.I.ok||A.I.plus)} Aucune alerte — tout est sous contrôle.</div>`}
 ae.onclick=ev=>{const r=ev.target.closest('[data-al]');if(!r)return;const a=al[+r.dataset.al];if(!a)return;if(a.ch)A.openChantier(a.ch);else if(a.int)A.openIntervention(a.int);else if(a.go)A.go(a.go)};
 /* avancement */
 const pl=S.chantiers.filter(c=>c.statut!=='Terminé').map(c=>{
  const prevu=S.routes.filter(r=>r.chantierId===c.id).reduce((a,r)=>a+(+r.longueur||0),0);
  const fait=A.posePar(j=>j.chantierId===c.id);const p=prevu?Math.min(100,fait/prevu*100):0;
  return `<div class="prog" data-ch="${esc(c.id)}" style="cursor:pointer"><div class="h"><span><span class="dot" style="display:inline-block;margin:0 8px 0 0;vertical-align:middle;background:${A.reseauColor(c.reseau)};color:${A.reseauColor(c.reseau)}"></span>${esc(c.nom)} <span class="tag">${esc(c.statut||'')}</span></span><span>${num(fait)} / ${num(prevu)} m<b class="pc">${num(p)}%</b></span></div><div class="bar"><i data-w="${p}"></i></div></div>`}).join('');
 const pe=A.$('#progList'),phtml=pl||'<div class="empty">Aucun chantier actif.</div>';if(pe.dataset.k!==phtml){pe.dataset.k=phtml;pe.innerHTML=phtml;requestAnimationFrame(()=>requestAnimationFrame(()=>A.$$('#progList .bar i').forEach(i=>i.style.width=i.dataset.w+'%')))}
 pe.onclick=ev=>{const r=ev.target.closest('[data-ch]');if(r)A.openChantier(r.dataset.ch)};
 /* interventions */
 const it=[...S.interventions].sort((a,b)=>(b.date||'').localeCompare(a.date||'')).slice(0,6);
 const ie=A.$('#intList');const ih=it.length?it.map(i=>`<div class="row" data-int="${esc(i.id)}" style="cursor:pointer"><span class="dot" style="background:${i.type==='Travaux imprévus'?'var(--bad)':'#3b8cff'};color:${i.type==='Travaux imprévus'?'var(--bad)':'#3b8cff'}"></span><div style="flex:1;min-width:0"><div class="t">${esc(i.type)} — ${esc(i.localisation)}</div><div class="s">${esc(A.get('chantiers',i.chantierId)?.nom||'')} · ${esc(i.quantite??'')} ${esc(i.unite||'')} · ${esc(i.personnel||'')}</div></div><span class="tag" style="flex:none">${A.fmtD(i.date)}</span></div>`).join(''):'<div class="empty">Aucune intervention enregistrée.</div>';
 if(ie.dataset.k!==ih){ie.dataset.k=ih;ie.innerHTML=ih}
 ie.onclick=ev=>{const r=ev.target.closest('[data-int]');if(r)A.openIntervention(r.dataset.int)};
 /* mosaïque : photos de chantier, puis photothèque, puis rendus 3D studio */
 const all=A.photosFor(p=>!!p.chantierId),P=all.slice(0,9);const IL=A.ILLUS.map(([k,l])=>[A.illus(k),l]).filter(x=>x[0]);
 const items=[...P.map(p=>`<button data-ph="${esc(p.id)}" data-phl="${esc(P.map(x=>x.id).join(','))}"><img loading="lazy" alt="${esc(p.legende||'')}" src="${esc(A.photoURL(p))}"><span>${esc(p.legende||'')}${p.legende?' · ':''}${esc(A.get('chantiers',p.chantierId)?.nom||'')} · ${A.fmtD(p.date)}</span></button>`),...IL.slice(0,Math.max(0,9-P.length)).map(([u,l])=>`<div><img loading="lazy" alt="" src="${esc(u)}"><span>${esc(l)}</span></div>`)];
 const SR=[['pelle','Pelle mécanique · terrassement'],['camion','Camion benne'],['tranchee','Tranchée ouverte · pose'],['trancheuse','Trancheuse · réseau électrique'],['canalisations','Canalisations PEHD'],['regards','Regards béton']];
 for(const [k,l] of SR){if(items.length>=9)break;const u=A.studio&&A.studio.url(k);if(u)items.push(`<div><img loading="lazy" alt="" src="${u}"><span>${esc(l)} · rendu 3D</span></div>`)}
 A.$('#galCount').textContent=all.length?`${all.length} photo(s) de chantier`:'';
 const gh=A.$('#galHome');const gHtml=items.length?`<div class="mosaic">${items.join('')}</div>`:`<div class="empty">Aucune photo pour l'instant. Les photos prises sur les chantiers apparaîtront ici automatiquement.${A.can('parametres','u')?' Vous pouvez aussi importer vos photos d\'illustration dans <a href="#" data-go="parametres">Paramètres → Photothèque</a>.':''}</div>`;if(gh.dataset.c!==gHtml){gh.innerHTML=gHtml;gh.dataset.c=gHtml}
}};
A.$('#v-accueil').addEventListener('click',ev=>{const s=ev.target.closest('[data-scroll]');if(s){const t=A.$('#'+s.dataset.scroll);if(t)t.closest('.panel').scrollIntoView({behavior:'smooth',block:'center'})}});

/* =================== scène 3D cinématique =================== */
let running=false,startLoop=null,heroVisible=true,loading=false,quality=null;
const ld=A.$('#ld3d'),chip=A.$('#hchip');
const no3d=()=>{try{return localStorage.getItem('mt_no3d')==='1'}catch(e){return false}};
function want(){return !no3d()&&(A.view==='accueil'||document.body.classList.contains('authing'))&&!document.hidden&&heroVisible}
function toggle(){if(want()){if(!startLoop){load();return}if(!running){running=true;startLoop()}}else running=false}
A.onView=toggle;A.hero3d=toggle;
new IntersectionObserver(e=>{heroVisible=e[0].isIntersecting;toggle()}).observe(A.$('#hero'));
document.addEventListener('visibilitychange',toggle);
let mode='auto';/* auto = heure réelle ; jour ; nuit */
chip.addEventListener('click',()=>{if(!startLoop)return;mode=mode==='auto'?'jour':mode==='jour'?'nuit':'auto';A.toast(mode==='auto'?'Lumière : heure réelle':mode==='jour'?'Lumière : plein jour':'Lumière : chantier de nuit','',1600);A.hero3dMode&&A.hero3dMode(mode)});
function load(){
 if(loading)return;loading=true;
 if(no3d()){ld.textContent='Scène 3D désactivée (Paramètres)';return}
 ld.textContent='Chargement de la scène 3D…';
 A.kit().then(K=>{try{build(K);toggle()}catch(e){console.error(e);ld.textContent='3D indisponible sur cet appareil'}}).catch(e=>{console.warn(e);ld.textContent='3D indisponible (hors connexion ?)';loading=false});
}
function tier(){const mob=matchMedia('(max-width:700px)').matches||/Android|iPhone|iPad/i.test(navigator.userAgent);const cores=navigator.hardwareConcurrency||4;let q=mob?(cores>=8?1:0):(cores>=6?2:1);try{const s=localStorage.getItem('mt_q3d');if(s)q=+s}catch(e){}return q}
function build(K){
 const T=K.T,cv=A.$('#scene'),hero=A.$('#hero');quality=tier();
 const R=new T.WebGLRenderer({canvas:cv,antialias:quality>0,powerPreference:'high-performance',alpha:false});
 R.setPixelRatio(Math.min(devicePixelRatio,quality===2?2:quality===1?1.5:1));
 R.shadowMap.enabled=true;R.shadowMap.type=quality?T.PCFSoftShadowMap:T.PCFShadowMap;R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.62;
 const W=A.workshop(K,R),{M,mesh,rbox,box,cyl,grp,rnd}=W;
 const sc=new T.Scene();
 /* ciel physique (diffusion de Rayleigh/Mie) + environnement d'éclairage indirect */
 const sky=new K.Sky();sky.scale.setScalar(4000);sc.add(sky);const su=sky.material.uniforms;su.turbidity.value=6;su.rayleigh.value=1.6;su.mieCoefficient.value=.004;su.mieDirectionalG.value=.86;
 const pm=new T.PMREMGenerator(R);let envRT=null;
 const skyScene=new T.Scene();const sky2=new K.Sky();sky2.scale.setScalar(450);skyScene.add(sky2);
 const roomEnv=pm.fromScene(new K.RoomEnvironment(),.04).texture;
 sc.fog=new T.FogExp2(0xb8c6d4,.0095);
 const cam=new T.PerspectiveCamera(38,1,.1,5000);
 const hemi=new T.HemisphereLight(0xcfe2f5,0x5b4632,.6);sc.add(hemi);
 const sun=new T.DirectionalLight(0xffe6c4,3);sun.castShadow=true;const sm=quality===2?4096:quality===1?2048:1024;sun.shadow.mapSize.set(sm,sm);
 Object.assign(sun.shadow.camera,{left:-30,right:30,top:24,bottom:-24,near:1,far:120});sun.shadow.bias=-.0003;sun.shadow.normalBias=.025;sun.shadow.radius=quality?4:1;sc.add(sun);sc.add(sun.target);
 const moon=new T.DirectionalLight(0x9db8ff,0);moon.position.set(30,40,-20);sc.add(moon);
 /* terrain */
 const TE=4,TW=1.2,TD=1.3;
 const gnd=(w,d,x,z,m,rep)=>{const geo=new T.PlaneGeometry(w,d);if(rep){const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/rep,uv.getY(i)*d/rep)}const o=new T.Mesh(geo,m);o.rotation.x=-Math.PI/2;o.position.set(x,0,z);o.receiveShadow=true;sc.add(o);return o};
 gnd(400,200,0,-101,M.grass,5);gnd(220,3.4,0,2.3,M.soil,6);gnd(400,4,0,6,M.grass,5);gnd(400,200,0,111.3,M.grass,5);
 gnd(80+TE,TW,(-80+TE)/2,0,M.sand,4).position.y=-TD;gnd(80-TE,TW,(80+TE)/2,0,M.soil,6);
 const wl=(z,r)=>{const geo=new T.PlaneGeometry(80+TE,TD,60,6);const ps=geo.attributes.position;for(let i=0;i<ps.count;i++)ps.setZ(i,(rnd()-.5)*.06);geo.computeVertexNormals();const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(80+TE)/6,uv.getY(i)*TD/6);const o=new T.Mesh(geo,M.soilD);o.position.set((-80+TE)/2,-TD/2,z);o.rotation.y=r;o.receiveShadow=true;sc.add(o)};wl(-TW/2,0);wl(TW/2,Math.PI);
 box(.02,TD,TW,M.soilD,sc,TE,-TD/2,0);
 gnd(400,3.4,0,9.6,M.asph,7).position.y=.01;
 const lineM=new T.MeshStandardMaterial({color:0xf3f3ee,roughness:.55});for(let x=-120;x<120;x+=4)box(1.8,.012,.13,lineM,sc,x,.018,9.6);box(400,.012,.1,lineM,sc,0,.018,8.05);box(400,.012,.1,lineM,sc,0,.018,11.15);
 /* collines lointaines, maisons, poteaux */
 const hillM=new T.MeshStandardMaterial({color:0x5f7550,roughness:1});
 for(let i=0;i<18;i++){const a=i/18*Math.PI*2,r=110+rnd()*40;const h=new T.Mesh(new T.SphereGeometry(30+rnd()*20,24,12,0,Math.PI*2,0,Math.PI/2),hillM);h.scale.y=.25+rnd()*.2;h.position.set(Math.cos(a)*r,-2,Math.sin(a)*r-10);sc.add(h)}
 const wallM=new T.MeshStandardMaterial({color:0xece4d6,roughness:.92}),roofM=new T.MeshStandardMaterial({color:0x9c4a32,roughness:.75}),winM=new T.MeshPhysicalMaterial({color:0x1b2633,roughness:.08,metalness:.2,clearcoat:1}),doorM=new T.MeshStandardMaterial({color:0x6b4a2e,roughness:.7});
 const winLit=[];
 [[-36,-26,0],[-26,-30,.3],[22,-27,-.2],[34,-24,.1],[44,22,.4],[-44,24,-.3],[56,-30,.2],[-58,-22,-.1]].forEach(([x,z,ry])=>{const g=grp(sc,x,0,z);g.rotation.y=ry;rbox(7,3.2,5.5,wallM,g,0,1.6,0,.05);const roof=W.shadow(new T.Mesh(new T.CylinderGeometry(.01,4.6,2.2,4,1),roofM));roof.rotation.y=Math.PI/4;roof.scale.set(1.08,1,.85);roof.position.y=4.3;g.add(roof);
  [-1.6,1.6].forEach(px=>{const w=box(1,1.3,.05,winM.clone(),g,px,1.8,2.76);winLit.push(w)});box(1,2,.05,doorM,g,0,1,2.76)});
 const woodM=new T.MeshStandardMaterial({color:0x5a4632,roughness:1});
 for(let x=-80;x<80;x+=22){const p=cyl(.12,.16,8,woodM,10);p.position.set(x,4,13.2);sc.add(p);box(1.6,.1,.1,woodM,sc,x,7.6,13.2)}
 /* lit de pose, canalisation PEHD, gaine, grillage avertisseur */
 box(42,.12,TW*.9,M.sand,sc,-19,-TD+.06,0);
 const pipe=cyl(.16,.16,34,M.blue,36);pipe.rotation.z=Math.PI/2;pipe.position.set(-23,-TD+.3,-.2);sc.add(pipe);
 for(let x=-38;x<-6;x+=6){const j=cyl(.19,.19,.35,M.blueD,36);j.rotation.z=Math.PI/2;j.position.set(x,-TD+.3,-.2);sc.add(j)}
 const gaine=cyl(.08,.08,30,M.red,18);gaine.rotation.z=Math.PI/2;gaine.position.set(-25,-TD+.22,.3);sc.add(gaine);
 const meshC=document.createElement('canvas');meshC.width=meshC.height=64;{const g=meshC.getContext('2d');g.strokeStyle='#2f6fd6';g.lineWidth=4;for(let i=-64;i<128;i+=16){g.beginPath();g.moveTo(i,0);g.lineTo(i+64,64);g.stroke();g.beginPath();g.moveTo(i+64,0);g.lineTo(i,64);g.stroke()}}
 const meshT=new T.CanvasTexture(meshC);meshT.wrapS=meshT.wrapT=T.RepeatWrapping;meshT.repeat.set(60,1);meshT.colorSpace=T.SRGBColorSpace;
 const grill=new T.Mesh(new T.PlaneGeometry(26,.32),new T.MeshStandardMaterial({map:meshT,transparent:true,alphaTest:.3,side:T.DoubleSide}));grill.rotation.x=-Math.PI/2;grill.position.set(-27,-TD+.62,-.2);sc.add(grill);
 /* déblais */
 const hg=W.heapGeo();
 const heap=W.shadow(new T.Mesh(hg,M.soil));heap.scale.set(2.8,1.5,1.9);heap.position.set(-.4,0,-6.4);sc.add(heap);
 for(let i=0;i<7;i++){const h=W.shadow(new T.Mesh(hg,M.soil));h.scale.set(1.7+rnd()*.4,.6+rnd()*.2,1);h.position.set(-8-i*4.2,0,-1.95);h.rotation.y=rnd()*3;sc.add(h)}
 const gh=W.shadow(new T.Mesh(hg,M.gravel));gh.scale.set(1.6,.9,1.3);gh.position.set(-19.5,0,-7.4);sc.add(gh);
 /* stock de tuyaux, couronnes de gaine, palette, regards */
 const ps=W.pipeStack(sc,M.blue,M.blueD,.2,6,3);ps.position.set(-9,0,-6.3);
 for(let i=0;i<3;i++){const t=W.shadow(new T.Mesh(new T.TorusGeometry(.6,.12,16,40),M.red));t.rotation.x=Math.PI/2;t.position.set(-13,.12+i*.24,-6);sc.add(t)}
 rbox(1.2,.14,1,M.wood,sc,-15,.07,-5,.02);const bagM=new T.MeshStandardMaterial({color:0xd8d2c4,roughness:.95});for(let i=0;i<6;i++)rbox(.55,.18,.42,bagM,sc,-15.3+(i%2)*.6,.23+Math.floor(i/2)*.18,-5.2,.07);
 const reg=cyl(.55,.55,1,M.concrete,32);reg.position.set(-17,.5,-5.6);sc.add(reg);const regTop=cyl(.42,.42,.04,M.dark,32);regTop.position.set(-17,1.01,-5.6);sc.add(regTop);
 /* signalisation */
 for(let x=-30;x<12;x+=3.5)W.cone(sc,x,4.4);
 const stripeC=document.createElement('canvas');stripeC.width=stripeC.height=128;{const g=stripeC.getContext('2d');for(let i=0;i<8;i++){g.fillStyle=i%2?'#ffffff':'#d8261c';g.fillRect(i*16,0,16,128)}}
 const stripeT=new T.CanvasTexture(stripeC);stripeT.colorSpace=T.SRGBColorSpace;const stripeM=new T.MeshPhysicalMaterial({map:stripeT,roughness:.35,clearcoat:.6});
 for(let x=-24;x<10;x+=6){const g=grp(sc,x,0,-1.1);rbox(2,.25,.05,stripeM,g,0,.92,0,.02);rbox(2,.25,.05,stripeM,g,0,.42,0,.02);[-.9,.9].forEach(px=>{box(.06,1.05,.06,M.steel,g,px,.52,0);rbox(.4,.06,.5,M.dark,g,px,.03,0,.02)})}
 const pan=grp(sc,9,0,4.2);box(.08,2.4,.08,M.steel,pan,-1.1,1.2,0);box(.08,2.4,.08,M.steel,pan,1.1,1.2,0);
 const pmesh=W.shadow(new T.Mesh(new T.PlaneGeometry(2.6,1.2),new T.MeshStandardMaterial({map:W.logoTex('MONTASTIER','#0d1b2e','#ff7a1a',512,236),roughness:.45})));pmesh.position.set(0,2.1,.05);pmesh.rotation.y=-.25;pan.add(pmesh);
 /* végétation */
 const leafMs=[0x4d6b3a,0x5f7d41,0x3f5c30,0x6b8a48].map(c=>new T.MeshStandardMaterial({color:c,roughness:.95,flatShading:true})),bark=new T.MeshStandardMaterial({color:0x5a3f2a,roughness:1});
 const trees=[];
 [[-30,-14],[-22,-18],[8,-16],[16,-12],[24,-20],[-38,16],[20,16],[30,14],[-48,-8],[46,-10],[-14,-22],[38,-18],[-62,-14],[60,-8],[0,-28],[-6,18],[52,16]].forEach(([x,z],i)=>{const g=grp(sc,x,0,z);const t=cyl(.16,.26,1.8,bark,10);t.position.y=.9;g.add(t);const s=.85+rnd()*.5;g.scale.setScalar(s);
  if(i%2){[[0,2.6,0,1.5],[.5,3.2,.3,1.1],[-.4,3.4,-.2,1.05],[0,4,0,.9],[.3,2.9,-.5,.9]].forEach(([a,b,c,r])=>{const geo=new T.IcosahedronGeometry(r,2);const p=geo.attributes.position;for(let k=0;k<p.count;k++){const f=1+(rnd()-.5)*.22;p.setXYZ(k,p.getX(k)*f,p.getY(k)*f,p.getZ(k)*f)}geo.computeVertexNormals();const m=W.shadow(new T.Mesh(geo,leafMs[(i+(a>0?1:0))%4]));m.position.set(a,b,c);g.add(m)})}
  else{[0,1,2,3].forEach(k=>{const f=W.shadow(new T.Mesh(new T.ConeGeometry(1.7-k*.38,1.7,11),leafMs[k%2?2:0]));f.position.y=1.9+k*.85;g.add(f)})}trees.push(g)});
 /* engins */
 const ex=W.excavator(sc);ex.g.position.set(3.2,0,-3.6);
 const tk=W.truck(sc);tk.g.position.set(-40,0,9);
 const load=W.shadow(new T.Mesh(hg,M.soil));load.scale.set(1.8,.5,.95);load.position.set(1.9,1.25,0);tk.bed.add(load);
 const tr=W.trencher(sc);tr.g.position.set(-20,0,-10);
 const slot=box(1,.03,.32,new T.MeshStandardMaterial({color:0x3a2818,roughness:1}),sc,0,.015,-10);
 const w1=W.worker(sc,6,-1.4,-Math.PI/2),w2=W.worker(sc,-6,1.4,-Math.PI/2.5),w3=W.worker(sc,-11,-4.6,.4),w4=W.worker(sc,0,1.6,-Math.PI);
 const shovel=grp(w3.aR,0,-.6,.05);box(.03,.9,.03,M.wood,shovel,0,-.2,.1);rbox(.18,.22,.02,M.steel,shovel,0,-.7,.1,.01);
 /* éclairage de chantier nocturne */
 const towers=[];[[-4,-4.5],[-26,-4.2]].forEach(([x,z])=>{const g=grp(sc,x,0,z);rbox(1.4,.8,1,M.yellow,g,0,.6,0,.06);box(.12,5.4,.12,M.steel,g,0,3.4,0);const head=grp(g,0,6.1,0);
  [-.45,.45].forEach(px=>{rbox(.7,.5,.15,M.dark,head,px,0,0,.04);const lm=new T.Mesh(new T.PlaneGeometry(.6,.4),M.lampW);lm.position.set(px,0,.08);head.add(lm);W.lights.push(lm)});head.rotation.x=.5;
  const sl=new T.SpotLight(0xfff1d6,0,36,.75,.55,1.6);sl.position.set(x,6.1,z+.2);sl.target.position.set(x+2,0,z+6);sl.castShadow=quality===2;if(sl.castShadow)sl.shadow.mapSize.set(1024,1024);sc.add(sl,sl.target);towers.push(sl)});
 const beam=[];[0,1].forEach(()=>{const l=new T.PointLight(0xff8a20,0,9,1.6);sc.add(l);beam.push(l)});
 const head=[-1,1].map(s=>{const l=new T.SpotLight(0xfff4e0,0,40,.42,.5,1.4);sc.add(l,l.target);return l});
 /* poussière : particules lumineuses */
 const dustTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.4,'rgba(255,255,255,.4)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t})();
 const dust=[];for(let i=0;i<40;i++){const s=new T.Sprite(new T.SpriteMaterial({map:dustTex,color:0xa48460,transparent:true,opacity:0,depthWrite:false}));s.scale.setScalar(.4);sc.add(s);dust.push({m:s,v:new T.Vector3(),life:0})}
 const motesN=quality?500:160,mg=new T.BufferGeometry(),mp=new Float32Array(motesN*3);for(let i=0;i<motesN;i++){mp[i*3]=(rnd()-.5)*60;mp[i*3+1]=rnd()*8;mp[i*3+2]=(rnd()-.5)*30}
 mg.setAttribute('position',new T.BufferAttribute(mp,3));const motes=new T.Points(mg,new T.PointsMaterial({map:dustTex,size:.09,transparent:true,opacity:.5,depthWrite:false,color:0xffe7c4,blending:T.AdditiveBlending}));sc.add(motes);
 /* post-traitement : bloom, étalonnage, vignette, grain, aberration */
 const comp=new K.EffectComposer(R);comp.addPass(new K.RenderPass(sc,cam));
 const bloom=new K.UnrealBloomPass(new T.Vector2(256,256),.35,.6,.92);if(quality)comp.addPass(bloom);
 const grade=new K.ShaderPass({uniforms:{tDiffuse:{value:null},time:{value:0},vig:{value:.9},grain:{value:.045},ca:{value:quality?.0016:0}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D tDiffuse;uniform float time,vig,grain,ca;varying vec2 vUv;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec2 d=vUv-.5;float r=dot(d,d);vec4 c;c.r=texture2D(tDiffuse,vUv+d*ca*r*8.).r;c.g=texture2D(tDiffuse,vUv).g;c.b=texture2D(tDiffuse,vUv-d*ca*r*8.).b;c.a=1.;
  c.rgb*=mix(1.,smoothstep(.95,.18,r*vig*1.6),.85);
  float l=dot(c.rgb,vec3(.299,.587,.114));c.rgb=mix(c.rgb,c.rgb*vec3(1.04,1.,.94),smoothstep(.45,.9,l));c.rgb=mix(c.rgb,c.rgb*vec3(.92,.98,1.07),1.-smoothstep(.0,.35,l));
  c.rgb+=(h(vUv*vec2(1733.,977.)+time)-.5)*grain;gl_FragColor=c;}`});
 comp.addPass(new K.OutputPass());
 /* l'étalonnage s'applique après la sortie sRGB (sur l'image finale) */
 comp.addPass(grade);
 /* lumière : heure réelle à Montastier (Lot, ~44.5°N) */
 const sunV=new T.Vector3();let night=0,lastEnv=-1;
 function sunAt(d){const doy=Math.floor((d-new Date(d.getFullYear(),0,0))/864e5);const dec=23.44*Math.sin((2*Math.PI/365)*(doy-81))*Math.PI/180;const lat=44.5*Math.PI/180;
  const solar=d.getUTCHours()+d.getUTCMinutes()/60+1.3/15;const H=(solar-12)*15*Math.PI/180;
  const el=Math.asin(Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(H));const az=Math.atan2(-Math.sin(H),Math.tan(dec)*Math.cos(lat)-Math.sin(lat)*Math.cos(H));return{el,az}}
 const mats=new Set();let envBase=1;
 function envI(v){if(!mats.size)sc.traverse(o=>{if(o.material&&o.material.isMeshStandardMaterial){if(o.material.userData.eb==null)o.material.userData.eb=o.material.envMapIntensity;mats.add(o.material)}});if(Math.abs(v-envBase)<.01)return;envBase=v;mats.forEach(m=>m.envMapIntensity=m.userData.eb*v)}
 function setSun(){let el,az;if(mode==='jour'){el=.62;az=-.9}else if(mode==='nuit'){el=-.18;az=2.2}else({el,az}=sunAt(new Date()));
  /* la scène est vue vers le nord-ouest : orientation choisie pour un contre-jour flatteur */
  const elC=Math.max(el,-.25),phi=Math.PI/2-Math.max(elC,.035),theta=az+Math.PI*.85;sunV.setFromSphericalCoords(1,phi,theta);
  su.sunPosition.value.copy(sunV);sky2.material.uniforms.sunPosition.value.copy(sunV);
  night=1-Math.min(1,Math.max(0,(el+.1)/.22));const dayK=1-night;
  const low=Math.min(1,Math.max(0,1-el/.45));
  sun.position.copy(sunV).multiplyScalar(60);sun.intensity=dayK*(3+2.4*(1-low));sun.color.setHSL(.09-.03*low,.55+.35*low,.62+.25*(1-low));
  hemi.intensity=.06+.2*dayK;hemi.color.setHSL(.58,.45,.55+.2*dayK);moon.intensity=night*.6;
  sky.visible=night<.98;su.rayleigh.value=.6+1.6*dayK;su.turbidity.value=4+8*low;
  const fc=new T.Color().setHSL(.6,.3,.72).lerp(new T.Color().setHSL(.07,.5,.66),low*.8).lerp(new T.Color().setHSL(.63,.4,.05),night);sc.fog.color.copy(fc);sc.fog.density=.0042+.0095*night;
  R.toneMappingExposure=.74+.28*night;
  if(night>.98)sc.background=new T.Color(0x070b14);else sc.background=null;
  bloom.strength=.22+.75*night;
  const L=night>.2?1:0;towers.forEach(s=>s.intensity=night*140);W.lights.forEach(m=>m.material.emissiveIntensity=L*3);head.forEach(h=>h.intensity=night*90);winLit.forEach((w,i)=>{w.material.emissive=new T.Color(i%3?0xffc070:0x000000);w.material.emissiveIntensity=night*2.2});
  motes.material.opacity=.15+.55*night;
  /* environnement PMREM recalculé quand le ciel change sensiblement */
  const key=Math.round(el*30)+(night>.5?1000:0);if(key!==lastEnv){lastEnv=key;if(night>.9){sc.environment=roomEnv;envI(.08)}else{const old=envRT;envRT=pm.fromScene(skyScene,0,.1,1000);sc.environment=envRT.texture;old&&old.dispose()}}
  envI(night>.9?.08:.55+.45*dayK);
  if(chip)A.$('#ld3d').textContent=(mode==='auto'?(night>.5?'Chantier de nuit · heure réelle':low>.6?'Lumière rasante · heure réelle':'Lumière du jour · heure réelle'):mode==='jour'?'Plein jour':'Chantier de nuit')+' · touchez pour changer';
 }
 A.hero3dMode=m=>{mode=m;setSun()};setSun();setInterval(()=>{if(running&&mode==='auto')setSun()},60000);
 /* caméra : travelling + parallaxe du pointeur */
 const ptr={x:0,y:0,tx:0,ty:0};
 hero.addEventListener('pointermove',e=>{const r=hero.getBoundingClientRect();ptr.tx=(e.clientX-r.left)/r.width-.5;ptr.ty=(e.clientY-r.top)/r.height-.5},{passive:true});
 hero.addEventListener('pointerleave',()=>{ptr.tx=ptr.ty=0});
 function size(){const w=hero.clientWidth,h=hero.clientHeight;if(!w||!h)return;R.setSize(w,h,false);comp.setSize(w,h);bloom.setSize(w/2,h/2);cam.aspect=w/h;cam.fov=w<600?52:36;cam.updateProjectionMatrix()}
 new ResizeObserver(size).observe(hero);size();
 const K2=[[0,0,-.5,1.0,-.4],[1.4,0,.25,1.6,.3],[2.6,0,.2,2.2,1.2],[3.6,0,-.5,1.4,1.4],[5,-2.2,-.5,1.4,1.3],[5.8,-2.2,-.4,1.2,-.6],[7.2,0,-.5,1.0,-.4]];
 const ease=x=>x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2;
 const clock=new T.Clock();let el=0,frames=0,slow=0,fpsT=0;const tip=new T.Vector3(),tv=new T.Vector3();
 function frame(){
  if(!running)return;requestAnimationFrame(frame);
  const dt=Math.min(clock.getDelta(),.05);el+=dt;
  /* qualité adaptative : réduit la résolution si l'appareil peine */
  frames++;fpsT+=dt;if(fpsT>2){const fps=frames/fpsT;frames=0;fpsT=0;if(fps<32&&R.getPixelRatio()>.75){slow++;R.setPixelRatio(Math.max(.75,R.getPixelRatio()-.25));size()}}
  const ct=el%7.2;let i=0;while(i<K2.length-2&&ct>K2[i+1][0])i++;
  const a=K2[i],b=K2[i+1],p=ease((ct-a[0])/(b[0]-a[0]));const L=j=>a[j]+(b[j]-a[j])*p;
  ex.tur.rotation.y=L(1);ex.boom.rotation.x=L(2);ex.stick.rotation.x=L(3);ex.buck.rotation.x=L(4);
  W.pistons.forEach(pi=>pi.update());
  if((i===4&&p>.3)||(i===1&&p>.7)){ex.buck.getWorldPosition(tip);const d=dust.find(d=>d.life<=0);if(d){d.m.position.copy(tip);d.v.set((Math.random()-.5)*.8,.5+Math.random()*.6,(Math.random()-.5)*.8);d.life=1}}
  dust.forEach(d=>{if(d.life>0){d.life-=dt*.6;d.m.position.addScaledVector(d.v,dt);d.v.y-=dt*.22;d.m.material.opacity=Math.max(0,d.life*.55);d.m.scale.setScalar(.4+(1-d.life)*2.4)}else d.m.material.opacity=0});
  const tc=el%30;tk.g.position.x=-46+tc*3.1;tk.wheels.forEach(w=>w.rotation.z=-tk.g.position.x/.52);tk.g.position.y=Math.sin(el*9)*.008;
  head.forEach((h,k)=>{tk.g.localToWorld(tv.set(3.2,1.2,k?.78:-.78));h.position.copy(tv);tk.g.localToWorld(tv.set(14,0,k?.6:-.6));h.target.position.copy(tv)});
  const tp=(el*.35)%30;tr.g.position.x=-20+tp;tr.tracks.update(el*.35);slot.scale.x=Math.max(.01,tp+.1);slot.position.x=-20+tp/2-1.6;
  tr.teeth.forEach((t,j)=>{const d=((j/tr.teeth.length)*6+el*2.2)%6;t.position.set((d<3?-d:-6+d)+.1,d<3?.17:-.17,0)});
  const s=Math.sin(el*5);w2.g.position.x=-6+Math.sin(el*.4)*3;w2.g.rotation.y=Math.cos(el*.4)>0?Math.PI/2:-Math.PI/2;w2.lL.rotation.x=s*.5;w2.lR.rotation.x=-s*.5;w2.aL.rotation.x=-s*.4;w2.aR.rotation.x=s*.4;
  w1.aR.rotation.z=2.4+Math.sin(el*3)*.4;const dig=Math.sin(el*2.2);w3.aL.rotation.x=-.7+dig*.25;w3.aR.rotation.x=-.7+dig*.25;w3.g.rotation.x=dig*.06;w4.g.rotation.y=-Math.PI+Math.sin(el*.6)*.6;
  W.beacons.forEach((b,k)=>{const f=.5+.5*Math.sin(el*9+k*1.7);b.material.emissiveIntensity=(night>.2?6:2.5)*f;if(beam[k]){b.getWorldPosition(beam[k].position);beam[k].intensity=night*f*6}});
  trees.forEach((t,k)=>{t.rotation.z=Math.sin(el*.9+k)*.012});
  const mpA=mg.attributes.position;for(let k=0;k<motesN;k+=7){mpA.array[k*3+1]+=Math.sin(el+k)*.002;mpA.array[k*3]+=.004}mpA.needsUpdate=true;
  ptr.x+=(ptr.tx-ptr.x)*.04;ptr.y+=(ptr.ty-ptr.y)*.04;
  const authing=document.body.classList.contains('authing');
  const ang=-.55+Math.sin(el*.07)*.3+ptr.x*.18,rad=(cam.aspect<1?27:20.5)+(authing?2:0);
  cam.position.set(Math.sin(ang)*rad-3,4.6+Math.sin(el*.11)*.5-ptr.y*.9,Math.cos(ang)*rad);cam.lookAt(-3+ptr.x*1.5,1.5,-.8);
  grade.uniforms.time.value=el%10;
  comp.render(dt);
  if(!cv.classList.contains('on')){cv.classList.add('on');chip.classList.add('ready')}
 }
 startLoop=()=>{clock.getDelta();frame()};
 A.hero3dSnap=()=>{comp.render(0);return cv.toDataURL('image/jpeg',.9)};
}
})();
