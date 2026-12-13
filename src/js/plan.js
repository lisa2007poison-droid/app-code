/* MONTASTIER — module Plan : cartographie interactive, tracés, points, couches, vue 3D des réseaux enterrés */
(()=>{
const A=APP,esc=A.esc,num=A.num,ico=A.ico,I=A.I;
const LJS='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js',LCSS='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';
/* fonds de carte : IGN Géoplateforme (France) et OpenStreetMap ; la grille reste dessous en secours hors ligne */
const IGN=(layer,fmt)=>`https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=${layer}&STYLE=normal&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=${fmt}`;
const BASES=[['ortho','Photos aériennes IGN',IGN('ORTHOIMAGERY.ORTHOPHOTOS','image/jpeg'),19,'© IGN-F / Géoplateforme'],['plan','Plan IGN',IGN('GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2','image/png'),19,'© IGN-F / Géoplateforme'],['osm','OpenStreetMap','https://tile.openstreetmap.org/{z}/{x}/{y}.png',19,'© contributeurs OpenStreetMap'],['grille','Grille seule (hors ligne)','',0,'']];

A.PT_TYPES=[['Regard','R'],['Vanne','V'],['Branchement','B'],['Coffret électrique','C'],['Départ de réseau','D'],['Arrivée de réseau','A'],['Raccordement','+'],['Anomalie','!'],['Point de forage','F'],['Intervention particulière','I']];
const ETATS_L=['Projeté','Posé','Remblayé','Contrôlé','Réceptionné'];
const glyph=t=>(A.PT_TYPES.find(x=>x[0]===t)||['','•'])[1];
const ptColor=p=>p.type==='Anomalie'?'#e5484d':p.type==='Intervention particulière'||p.type==='Point de forage'?'#f28c28':A.reseauColor(p.reseau);
const layerOf=x=>x.kind==='note'?'notes':x.kind==='fond'?'fonds':x.kind==='point'&&(x.type==='Anomalie'||x.type==='Intervention particulière'||x.type==='Point de forage')?'inter':/eau/i.test(x.reseau||'')?'eau':/lec/i.test(x.reseau||'')?'elec':'autres';
const LAYERS=[['eau','Eau potable'],['elec','Électricité'],['autres','Autres réseaux'],['inter','Interventions / anomalies'],['notes','Annotations'],['brs','Branchements (fiches)'],['fonds','Fonds de plan importés']];
const hav=(a,b)=>{const R=6371000,t=Math.PI/180,dl=(b[0]-a[0])*t,dn=(b[1]-a[1])*t,x=Math.sin(dl/2)**2+Math.cos(a[0]*t)*Math.cos(b[0]*t)*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(x))};
A.lineLength=c=>{let s=0;for(let i=1;i<(c||[]).length;i++)s+=hav(c[i-1],c[i]);return s};

let baseLayer=null;
function setBase(k){if(!map)return;const b=BASES.find(x=>x[0]===k)||BASES[0];st.base=b[0];try{localStorage.setItem('mt_plan_base',b[0])}catch(e){}
 if(baseLayer){map.removeLayer(baseLayer);baseLayer=null}
 if(b[2]){baseLayer=L.tileLayer(b[2],{maxNativeZoom:b[3],maxZoom:22,attribution:b[4],zIndex:1,crossOrigin:true,className:'basetiles'}).addTo(map)}
 el&&el.classList.toggle('photo',b[0]==='ortho')}
const st={mode:'pan',base:(()=>{try{return localStorage.getItem('mt_plan_base')||'ortho'}catch(e){return'ortho'}})(),ptType:'Regard',chantier:'',vis:Object.fromEntries(LAYERS.map(([k])=>[k,true])),sel:null,draft:[],editing:false,fitted:false};
try{const v=JSON.parse(localStorage.getItem('mt_plan_vis')||'null');if(v)Object.assign(st.vis,v)}catch(e){}
let L,map,grp={},drawLine=null,handles=[],built=false,el;

const F={
 point:()=>[{k:'type',l:'Type de point',t:'select',o:A.PT_TYPES.map(x=>x[0]),req:1,h:1},{k:'reseau',l:'Réseau',t:'select',o:()=>A.RESEAUX().map(r=>r.nom),h:1},
  {k:'chantierId',l:'Chantier',t:'select',o:()=>A.S.chantiers.map(c=>[c.id,c.nom]),h:1},{k:'routeId',l:'Route',t:'select',o:v=>A.S.routes.filter(r=>!v.chantierId||r.chantierId===v.chantierId).map(r=>[r.id,r.nom]),h:1},
  {k:'date',l:'Date',t:'date',h:1,def:A.today()},{k:'resolu',l:'Anomalie résolue',t:'select',o:[['','Non'],['oui','Oui']],blank:false,h:1},
  {k:'lat',l:'Latitude',t:'number',min:-90,max:90,req:1,h:1},{k:'lng',l:'Longitude',t:'number',min:-180,max:180,req:1,h:1},{k:'description',l:'Description',t:'textarea'}],
 line:()=>[{k:'reseau',l:'Réseau',t:'select',o:()=>A.RESEAUX().map(r=>r.nom),req:1,h:1},{k:'etat',l:'État',t:'select',o:ETATS_L,h:1,def:'Projeté'},
  {k:'chantierId',l:'Chantier',t:'select',o:()=>A.S.chantiers.map(c=>[c.id,c.nom]),h:1},{k:'routeId',l:'Route',t:'select',o:v=>A.S.routes.filter(r=>!v.chantierId||r.chantierId===v.chantierId).map(r=>[r.id,r.nom]),h:1},
  {k:'diametre',l:'Diamètre',h:1,ph:'Ø160'},{k:'profondeur',l:'Profondeur de pose',u:'m',t:'number',min:0,max:20,h:1,def:1},{k:'date',l:'Date',t:'date',h:1,def:A.today()},{k:'description',l:'Description',t:'textarea'}],
 note:()=>[{k:'texte',l:"Texte de l'annotation",req:1},{k:'chantierId',l:'Chantier',t:'select',o:()=>A.S.chantiers.map(c=>[c.id,c.nom])}]};

A.views.plan={
 show(e){el=e;if(!built)build();else setTimeout(()=>map&&map.invalidateSize(),50)},
 render(){if(map)draw()},
 goto(lat,lng){const f=()=>{if(map&&isFinite(lat)&&isFinite(lng)){st.fitted=true;map.setView([lat,lng],19)}else setTimeout(f,200)};f()},
 focus(id){const f=()=>{if(!map){setTimeout(f,200);return}const x=A.get('carto',id);if(!x)return;st.fitted=true;select(id);const b=boundsOf(x);if(b)map.fitBounds(b,{maxZoom:19,padding:[60,60]})};f()}
};

function build(){
 built=true;
 el.innerHTML=` <div class="mapwrap"><div id="map"></div>
  <div class="ptools" data-tools></div>
  <div class="pnote" data-note>Chargement de la carte…</div>
  <div class="pright"><select data-ch aria-label="Chantier"></select>
   <button data-k="layers" aria-label="Couches et légende">${ico('<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>')}</button>
   <button data-k="fit" aria-label="Tout afficher">${ico('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>')}</button>
   <button data-k="gps" aria-label="Ma position">${ico('<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>')}</button>
   <button data-k="3d" aria-label="Vue 3D des réseaux enterrés" class="t3d">3D</button>
  </div>
  <div data-panel></div><div data-sheet></div>
 </div>`;
 el.addEventListener('click',onClick);el.addEventListener('change',onChange);
 A.loadCSS(LCSS);
 A.loadScript(LJS).then(init).catch(()=>{A.$('[data-note]',el).textContent='Carte indisponible : la bibliothèque cartographique n\'a pas pu être chargée (connexion requise au premier chargement).'});
}
function tools(){
 const T=[['pan','Déplacer / sélectionner','<path d="M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3M2 12h20M12 2v20"/>'],['point','Placer un point',I.pin],['line','Tracer une ligne (point par point)','<circle cx="5" cy="18" r="2"/><circle cx="12" cy="8" r="2"/><circle cx="19" cy="15" r="2"/><path d="M6.5 16.5l4-7M13.5 9.5l4 4"/>'],['free','Tracer à main levée','<path d="M3 17c3-6 5 2 8-3s4-6 6-2 2 4 4 1"/>'],['note','Annotation','<path d="M4 4h16v12H8l-4 4z"/><path d="M8 9h8M8 12h5"/>'],['fond','Importer un fond de plan (image)',I.img]];
 const can=A.can('carto','c');
 A.$('[data-tools]',el).innerHTML=T.filter(([k])=>k==='pan'||can).map(([k,l,p])=>`<button data-mode="${k}" aria-label="${l}" title="${l}" aria-pressed="${st.mode===k}">${ico(p)}</button>`).join('');
 const notes={pan:'Glissez pour déplacer, touchez un élément pour l\'ouvrir.',point:`Touchez la carte pour placer : ${st.ptType}`,line:'Touchez la carte pour ajouter des sommets, puis « Terminer ».',free:'Tracez avec le doigt ou la souris, relâchez pour terminer.',note:'Touchez la carte à l\'endroit de l\'annotation.',fond:''};
 A.$('[data-note]',el).textContent=notes[st.mode]||'';
}
function init(){
 L=window.L;
 map=L.map(A.$('#map',el),{zoomControl:false,attributionControl:true,maxZoom:22,minZoom:3,doubleClickZoom:false,preferCanvas:false,zoomSnap:.5}).setView([44.45,1.44],12);map.attributionControl.setPrefix(false);
 L.control.zoom({position:'bottomleft'}).addTo(map);L.control.scale({imperial:false,position:'bottomright'}).addTo(map);
 const Grid=L.GridLayer.extend({createTile(c){const t=document.createElement('canvas'),s=this.getTileSize();t.width=s.x;t.height=s.y;const g=t.getContext('2d');
  const dark=matchMedia('(prefers-color-scheme: dark)').matches&&document.documentElement.dataset.theme!=='light'||document.documentElement.dataset.theme==='dark';
  g.fillStyle=dark?'#0c1828':'#f3f6f9';g.fillRect(0,0,s.x,s.y);g.strokeStyle=dark?'#1c2d45':'#dde4ec';g.lineWidth=1;
  for(let i=0;i<=4;i++){g.beginPath();g.moveTo(i*64+.5,0);g.lineTo(i*64+.5,256);g.stroke();g.beginPath();g.moveTo(0,i*64+.5);g.lineTo(256,i*64+.5);g.stroke()}
  g.strokeStyle=dark?'#2b4366':'#b9c6d4';g.lineWidth=1.5;g.strokeRect(.5,.5,255,255);
  const nw=map.unproject([c.x*256,c.y*256],c.z);g.fillStyle=dark?'#5d7698':'#8796a8';g.font='11px Archivo,sans-serif';g.fillText(nw.lat.toFixed(c.z>15?5:3)+'°  '+nw.lng.toFixed(c.z>15?5:3)+'°',5,13);return t}});
 new Grid({maxZoom:22,zIndex:0}).addTo(map);
 setBase(st.base);
 ['fonds','autres','eau','elec','inter','notes','brs','edit'].forEach(k=>grp[k]=L.layerGroup().addTo(map));
 map.on('click',onMapClick);
 freehand();
 tools();draw();
 document.addEventListener('keydown',e=>{if(A.view!=='plan')return;if(e.key==='Escape'){cancelDraft();st.sel=null;st.editing=false;draw()}if(e.key==='Enter'&&st.mode==='line'&&st.draft.length>1)finishLine()});
}

/* ---------- rendu des éléments ---------- */
const visible=x=>(!st.chantier||x.chantierId===st.chantier)&&st.vis[layerOf(x)];
const boundsOf=x=>x.kind==='line'?L.latLngBounds(x.coords):x.kind==='fond'?L.latLngBounds(x.bounds):x.lat!=null?L.latLngBounds([[x.lat,x.lng],[x.lat,x.lng]]):null;
function icon(x,sel){
 if(x.kind==='note')return L.divIcon({className:'',html:`<div class="note ${sel?'sel':''}">${esc(x.texte)}</div>`,iconSize:null,iconAnchor:[0,14]});
 return L.divIcon({className:'',html:`<div class="mk ${sel?'sel':''}" style="background:${esc(ptColor(x))}">${esc(glyph(x.type))}</div>`,iconSize:[28,28],iconAnchor:[14,14]});
}
function draw(){
 if(!map)return;tools();chSelect();
 Object.entries(grp).forEach(([k,g])=>{if(k!=='edit')g.clearLayers()});
 const C=A.S.carto.filter(visible);
 C.filter(x=>x.kind==='fond'&&x.bounds).forEach(x=>{const o=L.imageOverlay(A.photoURL(x),x.bounds,{opacity:x.opacity??.7,interactive:true}).addTo(grp.fonds);o.on('click',e=>{L.DomEvent.stop(e);if(st.mode==='pan')select(x.id)})});
 C.filter(x=>x.kind==='line'&&x.coords&&x.coords.length>1).forEach(x=>{
  const col=A.reseauColor(x.reseau),sel=st.sel===x.id,proj=x.etat==='Projeté'||!x.etat;
  L.polyline(x.coords,{color:'#0d1b2e',weight:sel?11:9,opacity:.25,interactive:false}).addTo(grp[layerOf(x)]);
  const pl=L.polyline(x.coords,{color:col,weight:sel?7:5,opacity:1,className:proj?'dash':(/eau/i.test(x.reseau)?'flow':'flow slow')}).addTo(grp[layerOf(x)]);
  pl.on('click',e=>{if(st.mode!=='pan')return;L.DomEvent.stop(e);select(x.id)});
  if(sel||map.getZoom()>=18){const mid=x.coords[Math.floor(x.coords.length/2)];L.marker(mid,{interactive:false,icon:L.divIcon({className:'',html:`<span class="lenlbl">${num(A.lineLength(x.coords),1)} m${x.diametre?' · '+esc(x.diametre):''}</span>`,iconSize:null,iconAnchor:[-6,10]})}).addTo(grp[layerOf(x)])}
 });
 C.filter(x=>(x.kind==='point'||x.kind==='note')&&x.lat!=null).forEach(x=>{
  const sel=st.sel===x.id;const m=L.marker([x.lat,x.lng],{icon:icon(x,sel),draggable:sel&&st.editing&&A.can('carto','u'),zIndexOffset:sel?1000:0}).addTo(grp[layerOf(x)]);
  m.on('click',e=>{L.DomEvent.stop(e);if(st.mode==='pan')select(x.id)});
  m.on('dragend',async()=>{const p=m.getLatLng();await A.save('carto',x.id,{lat:+p.lat.toFixed(7),lng:+p.lng.toFixed(7)},x);A.toast('Position enregistrée','ok')});
 });
 if(st.vis.brs)A.S.branchements.filter(b=>b.lat!=null&&b.lat!==''&&b.lng!=null&&(!st.chantier||b.chantierId===st.chantier)).forEach(b=>{
  L.marker([+b.lat,+b.lng],{icon:L.divIcon({className:'',html:`<div class="mk br" style="background:${esc(A.reseauColor(b.reseau))}" title="${esc(b.numero)}">B</div>`,iconSize:[18,18],iconAnchor:[9,9]})}).addTo(grp.brs).on('click',e=>{L.DomEvent.stop(e);if(st.mode==='pan')A.openBranchement(b.id)})});
 if(!st.fitted){fit();}
 sheet();
}
function fit(){
 const pts=[];A.S.carto.filter(x=>!st.chantier||x.chantierId===st.chantier).forEach(x=>{const b=boundsOf(x);if(b){pts.push(b.getSouthWest(),b.getNorthEast())}});
 A.S.branchements.filter(b=>b.lat!=null&&b.lat!==''&&(!st.chantier||b.chantierId===st.chantier)).forEach(b=>pts.push(L.latLng(+b.lat,+b.lng)));
 if(pts.length){map.fitBounds(L.latLngBounds(pts),{padding:[60,60],maxZoom:18});st.fitted=true}else if(A.got.carto)st.fitted=true;
}
function chSelect(){const s=A.$('[data-ch]',el);const h=`<option value="">Tous les chantiers</option>${A.S.chantiers.map(c=>`<option value="${esc(c.id)}"${st.chantier===c.id?' selected':''}>${esc(c.nom)}</option>`).join('')}`;if(s.dataset.h!==h){s.innerHTML=h;s.dataset.h=h}}

/* ---------- sélection et édition ---------- */
function select(id){st.sel=id;st.editing=false;clearHandles();draw()}
function clearHandles(){grp.edit&&grp.edit.clearLayers();handles=[]}
function sheet(){
 const box=A.$('[data-sheet]',el);
 if(st.mode==='line'&&st.draft.length){box.innerHTML=`<div class="psheet"><h3>Tracé en cours</h3><p>${st.draft.length} sommet(s) · ${num(A.lineLength(st.draft),1)} m</p><div class="acts"><button class="b d" data-k="undo">Annuler le dernier</button><button class="b d" data-k="cancel">Abandonner</button><button class="b p" data-k="finish" ${st.draft.length<2?'disabled':''}>Terminer</button></div></div>`;return}
 if(st.mode==='point'){box.innerHTML=`<div class="psheet"><h3>Type de point</h3><div class="chips">${A.PT_TYPES.map(([t,g])=>`<button class="chip" data-pt="${esc(t)}" aria-pressed="${st.ptType===t}">${esc(g)} · ${esc(t)}</button>`).join('')}</div><p style="color:var(--mut);margin:10px 0 0">Touchez ensuite la carte.</p></div>`;return}
 const x=st.sel&&A.get('carto',st.sel);
 if(!x){box.innerHTML='';if(st.sel){st.sel=null;clearHandles()}return}
 const ch=A.get('chantiers',x.chantierId),rt=A.get('routes',x.routeId);
 const ph=A.photosFor(p=>p.pointId===x.id);
 const title=x.kind==='line'?`Tracé ${esc(x.reseau||'')}`:x.kind==='note'?'Annotation':x.kind==='fond'?'Fond de plan':esc(x.type);
 const info=x.kind==='line'?`<p><b>${num(A.lineLength(x.coords),1)} m</b> · ${x.coords.length} sommets · ${esc(x.etat||'')}${x.diametre?' · '+esc(x.diametre):''}${x.profondeur!=null?' · prof. '+num(x.profondeur,2)+' m':''}</p>`
  :x.kind==='fond'?`<label class="f"><span>Opacité</span><input type="range" min="0.1" max="1" step="0.05" value="${x.opacity??.7}" data-op ${A.can('carto','u')?'':'disabled'}></label>`
  :x.kind==='point'?`<p>${(+x.lat).toFixed(6)}, ${(+x.lng).toFixed(6)}${x.date?' · '+A.fmtD(x.date):''}${x.type==='Anomalie'?(x.resolu?' · <span class="tag ok">Résolue</span>':' · <span class="tag bad">Non résolue</span>'):''}</p>`:'';
 const editLbl=x.kind==='line'?'Modifier le tracé':x.kind==='fond'?'Ajuster les coins':'Déplacer';
 box.innerHTML=`<div class="psheet"><div style="display:flex;align-items:center;gap:8px"><h3 style="flex:1">${title}</h3><button class="tbtn" style="background:var(--card2);color:var(--ink)" data-k="close" aria-label="Fermer">${ico(I.x)}</button></div>
  ${info}${ch?`<p style="margin:4px 0"><span class="tag">${esc(ch.nom)}</span>${rt?` <span class="tag ${A.reseauCls(rt.reseau)}">${esc(rt.nom)}</span>`:''}</p>`:''}
  ${x.description?`<p>${esc(x.description).replace(/\n/g,'<br>')}</p>`:''}
  ${st.editing?`<p class="tag or" style="white-space:normal">${x.kind==='line'?'Glissez les carrés pour déplacer un sommet, touchez un rond pour en ajouter un, double-cliquez un carré pour le retirer.':x.kind==='fond'?'Glissez les deux coins pour caler l\'image.':'Glissez le point à sa nouvelle position.'}</p>`:''}
  <div class="acts">${A.can('carto','u')&&x.kind!=='note'?`<button class="b d sm" data-k="edit">${ico(I.edit)}Fiche</button>`:''}${A.can('carto','u')&&x.kind==='note'?`<button class="b d sm" data-k="edit">${ico(I.edit)}Texte</button>`:''}
  ${A.can('carto','u')?(st.editing?`<button class="b p sm" data-k="done">${x.kind==='point'||x.kind==='note'?'Terminé':'Enregistrer'}</button><button class="b d sm" data-k="noedit">Annuler</button>`:`<button class="b d sm" data-k="geom">${editLbl}</button>`):''}
  ${x.kind!=='fond'&&x.kind!=='note'&&A.can('photos','c')?`<button class="b d sm" data-k="photo">${ico(I.cam)}Photo</button>`:''}
  ${A.can('carto','d')?`<button class="b x sm" data-k="del">${ico(I.trash)}</button>`:''}</div>
  ${x.kind!=='fond'&&x.kind!=='note'?`<div style="margin-top:12px">${ph.length?A.gallery(ph):''}</div>`:''}</div>`;
}
function startGeom(x){
 st.editing=true;clearHandles();
 if(x.kind==='line'){
  let coords=x.coords.map(c=>c.slice());const line=L.polyline(coords,{color:'#f28c28',weight:4}).addTo(grp.edit);
  const rebuild=()=>{grp.edit.clearLayers();line.setLatLngs(coords);line.addTo(grp.edit);
   coords.forEach((c,i)=>{const h=L.marker(c,{draggable:true,icon:L.divIcon({className:'',html:'<div class="vh"></div>',iconSize:[16,16],iconAnchor:[8,8]})}).addTo(grp.edit);
    h.on('drag',()=>{const p=h.getLatLng();coords[i]=[p.lat,p.lng];line.setLatLngs(coords)});h.on('dragend',rebuild);
    h.on('dblclick contextmenu',e=>{L.DomEvent.stop(e);if(coords.length>2){coords.splice(i,1);rebuild()}else A.toast('Un tracé garde au moins 2 sommets','err')})});
   for(let i=1;i<coords.length;i++){const m=[(coords[i-1][0]+coords[i][0])/2,(coords[i-1][1]+coords[i][1])/2];
    L.marker(m,{icon:L.divIcon({className:'',html:'<div class="vh mid"></div>',iconSize:[12,12],iconAnchor:[6,6]})}).addTo(grp.edit).on('click',e=>{L.DomEvent.stop(e);coords.splice(i,0,m);rebuild()})}};
  rebuild();handles={get:()=>coords};
 }else if(x.kind==='fond'){
  let b=[x.bounds[0].slice(),x.bounds[1].slice()];const r=L.rectangle(b,{color:'#f28c28',weight:2,fill:false}).addTo(grp.edit);
  [0,1].forEach(i=>{const h=L.marker(b[i],{draggable:true,icon:L.divIcon({className:'',html:'<div class="vh"></div>',iconSize:[16,16],iconAnchor:[8,8]})}).addTo(grp.edit);
   h.on('drag',()=>{const p=h.getLatLng();b[i]=[p.lat,p.lng];r.setBounds(b)})});
  handles={get:()=>[[Math.min(b[0][0],b[1][0]),Math.min(b[0][1],b[1][1])],[Math.max(b[0][0],b[1][0]),Math.max(b[0][1],b[1][1])]]};
 }
 draw();
}

/* ---------- dessin ---------- */
function cancelDraft(){st.draft=[];if(drawLine){drawLine.remove();drawLine=null}}
function onMapClick(e){
 const ll=[+e.latlng.lat.toFixed(7),+e.latlng.lng.toFixed(7)];
 if(st.mode==='pan'){if(st.sel&&!st.editing){st.sel=null;draw()}return}
 if(st.mode==='point'){newPoint(ll);return}
 if(st.mode==='note'){A.edit({col:'carto',fields:F.note(),title:'Nouvelle annotation',defaults:{kind:'note',lat:ll[0],lng:ll[1],chantierId:st.chantier},onSaved:id=>{setMode('pan');select(id)}});return}
 if(st.mode==='line'){st.draft.push(ll);if(!drawLine)drawLine=L.polyline(st.draft,{color:'#f28c28',weight:4,dashArray:'8 6'}).addTo(map);drawLine.setLatLngs(st.draft);
  L.circleMarker(ll,{radius:5,color:'#f28c28',fillColor:'#fff',fillOpacity:1,weight:3}).addTo(grp.edit);sheet();}
}
function newPoint(ll){
 const ch=st.chantier;A.edit({col:'carto',fields:F.point(),title:'Nouveau point',defaults:{kind:'point',type:st.ptType,lat:ll[0],lng:ll[1],chantierId:ch,date:A.today(),reseau:st.ptType==='Coffret électrique'?'Électricité':''},onSaved:id=>{setMode('pan');select(id)}});
}
function finishLine(coords){
 coords=coords||st.draft.slice();cancelDraft();grp.edit.clearLayers();
 if(coords.length<2)return;
 A.edit({col:'carto',fields:F.line(),title:`Nouveau tracé (${num(A.lineLength(coords),1)} m)`,defaults:{kind:'line',coords,chantierId:st.chantier,etat:'Projeté',profondeur:1,date:A.today()},
  onSaved:id=>{setMode('pan');select(id)}});
 sheet();
}
function freehand(){
 const c=map.getContainer();let pts=null,line=null;
 c.addEventListener('pointerdown',e=>{if(st.mode!=='free'||e.button>0)return;e.preventDefault();e.stopPropagation();c.setPointerCapture(e.pointerId);pts=[map.mouseEventToLatLng(e)];line=L.polyline(pts,{color:'#f28c28',weight:4}).addTo(map)},true);
 c.addEventListener('pointermove',e=>{if(!pts)return;e.preventDefault();const p=map.mouseEventToLatLng(e);const lp=map.latLngToContainerPoint(pts[pts.length-1]),np=map.latLngToContainerPoint(p);if(lp.distanceTo(np)>4){pts.push(p);line.setLatLngs(pts)}},true);
 const end=e=>{if(!pts)return;const ps=pts.map(p=>map.latLngToContainerPoint(p));const keep=simplify(ps,3);const out=keep.map(i=>[+pts[i].lat.toFixed(7),+pts[i].lng.toFixed(7)]);line.remove();pts=null;if(out.length>=2)finishLine(out)};
 c.addEventListener('pointerup',end,true);c.addEventListener('pointercancel',end,true);
}
function simplify(P,tol){/* Douglas-Peucker : indices conservés */
 if(P.length<3)return P.map((_,i)=>i);const keep=new Set([0,P.length-1]);const st2=[[0,P.length-1]];
 while(st2.length){const [a,b]=st2.pop();let md=0,mi=-1;for(let i=a+1;i<b;i++){const d=L.LineUtil.pointToSegmentDistance(P[i],P[a],P[b]);if(d>md){md=d;mi=i}}if(md>tol){keep.add(mi);st2.push([a,mi],[mi,b])}}
 return [...keep].sort((x,y)=>x-y);
}
function setMode(m){
 cancelDraft();grp.edit&&grp.edit.clearLayers();st.mode=m;st.editing=false;
 if(map){if(m==='free'){map.dragging.disable()}else map.dragging.enable();map.getContainer().style.cursor=m==='pan'?'':'crosshair'}
 if(m==='fond'){st.mode='pan';importFond();}
 draw();
}
function importFond(){
 if(!A.db||!A.online){A.toast('Connexion requise pour envoyer un fond de plan vers Supabase','err');return}
 const inp=document.createElement('input');inp.type='file';inp.accept='image/png,image/jpeg,image/webp';
 inp.onchange=async()=>{const f=inp.files[0];if(!f)return;A.toast('Envoi du fond de plan…');
  try{const r=await A.storage.upload('photos',await A.compress(f),f.name);const b=map.getBounds().pad(-.15);
   const id=await A.save('carto',null,{kind:'fond',nom:f.name,bucket:r.bucket,path:r.path,bounds:[[b.getSouth(),b.getWest()],[b.getNorth(),b.getEast()]],opacity:.7,chantierId:st.chantier});
   if(id){st.vis.fonds=true;select(id);setTimeout(()=>{const x=A.get('carto',id);if(x)startGeom(x)},100);A.toast('Calez l\'image avec les deux coins puis « Enregistrer »','ok')}}
  catch(e){A.toast((e&&e.message)||'Envoi impossible','err')}};
 inp.click();
}

/* ---------- événements de l'interface ---------- */
async function onClick(e){
 const md=e.target.closest('[data-mode]');if(md){setMode(md.dataset.mode);return}
 const pt=e.target.closest('[data-pt]');if(pt){st.ptType=pt.dataset.pt;draw();return}
 const k=e.target.closest('[data-k]')?.dataset.k;if(!k)return;
 const x=st.sel&&A.get('carto',st.sel);
 if(k==='layers'){const p=A.$('[data-panel]',el);p.innerHTML=p.innerHTML?'':panel();return}
 if(k==='fit'){st.fitted=false;fit();return}
 if(k==='gps')return gps();
 if(k==='3d')return view3d();
 if(k==='undo'){st.draft.pop();drawLine&&drawLine.setLatLngs(st.draft);grp.edit.clearLayers();st.draft.forEach(ll=>L.circleMarker(ll,{radius:5,color:'#f28c28',fillColor:'#fff',fillOpacity:1,weight:3}).addTo(grp.edit));sheet();return}
 if(k==='cancel'){cancelDraft();grp.edit.clearLayers();sheet();return}
 if(k==='finish')return finishLine();
 if(k==='close'){st.sel=null;st.editing=false;clearHandles();draw();return}
 if(!x)return;
 if(k==='edit'){const f=x.kind==='line'?F.line():x.kind==='note'?F.note():x.kind==='fond'?[{k:'nom',l:'Nom',req:1},{k:'chantierId',l:'Chantier',t:'select',o:()=>A.S.chantiers.map(c=>[c.id,c.nom])}]:F.point();A.edit({col:'carto',id:x.id,fields:f,title:'Modifier'})}
 if(k==='geom')startGeom(x);
 if(k==='noedit'){st.editing=false;clearHandles();draw()}
 if(k==='done'){if(x.kind==='line'&&handles.get){await A.save('carto',x.id,{coords:handles.get().map(c=>[+c[0].toFixed(7),+c[1].toFixed(7)])},x);A.toast('Tracé enregistré','ok')}
  if(x.kind==='fond'&&handles.get){await A.save('carto',x.id,{bounds:handles.get()},x);A.toast('Fond de plan calé','ok')}
  st.editing=false;clearHandles();draw()}
 if(k==='photo')A.addPhotos({chantierId:x.chantierId||'',routeId:x.routeId||'',pointId:x.id});
 if(k==='del'&&await A.confirm('Supprimer cet élément du plan ?','Supprimer')){await A.remove('carto',x.id,false,x.kind==='fond'&&x.path?{bucket:x.bucket||'photos',path:x.path}:null);st.sel=null;st.editing=false;clearHandles();draw()}
}
function onChange(e){
 if(e.target.matches('[data-ch]')){st.chantier=e.target.value;st.fitted=false;st.sel=null;draw()}
 if(e.target.matches('[data-base]')){setBase(e.target.dataset.base);return}
 if(e.target.matches('[data-lay]')){st.vis[e.target.dataset.lay]=e.target.checked;try{localStorage.setItem('mt_plan_vis',JSON.stringify(st.vis))}catch(x){}draw()}
 if(e.target.matches('[data-op]')){const x=A.get('carto',st.sel);if(x)A.save('carto',x.id,{opacity:+e.target.value},x)}
}
function panel(){
 return `<div class="ppanel"><h3 style="font-size:20px;margin-bottom:6px">Fond de carte</h3>${BASES.map(([k,l])=>`<label><input type="radio" name="base" data-base="${k}" ${st.base===k?'checked':''}>${l}</label>`).join('')}<h3 style="font-size:20px;margin:14px 0 6px">Couches</h3>${LAYERS.map(([k,l])=>`<label><input type="checkbox" data-lay="${k}" ${st.vis[k]?'checked':''}>${l}</label>`).join('')}
 <h3 style="font-size:20px;margin:14px 0 6px">Légende</h3>
 ${A.RESEAUX().map(r=>`<div class="lg"><i style="background:${esc(r.couleur)}"></i>${esc(r.nom)}</div>`).join('')}
 <div class="lg"><i style="background:repeating-linear-gradient(90deg,#6b7787 0 6px,transparent 6px 12px)"></i>Tracé projeté (pointillés)</div>
 <div class="lg"><i style="background:#6b7787"></i>Tracé posé et au-delà (animé)</div>
 ${A.PT_TYPES.map(([t,g])=>`<div class="lg"><b style="background:${t==='Anomalie'?'#e5484d':t==='Intervention particulière'||t==='Point de forage'?'#f28c28':'#6b7787'}">${esc(g)}</b>${esc(t)}</div>`).join('')}
 <p style="font-size:13px;color:var(--mut)">La couleur des points suit leur réseau. Anomalies en rouge, forages et interventions en orange.</p></div>`;
}
function gps(){
 if(!navigator.geolocation){A.toast('Géolocalisation non disponible sur cet appareil','err');return}
 A.toast('Recherche de la position…');
 navigator.geolocation.getCurrentPosition(p=>{const ll=[p.coords.latitude,p.coords.longitude];st.fitted=true;map.setView(ll,18);
  L.circle(ll,{radius:p.coords.accuracy,color:'#2f6fd6',weight:1,fillOpacity:.12}).addTo(grp.edit);L.circleMarker(ll,{radius:8,color:'#fff',weight:3,fillColor:'#2f6fd6',fillOpacity:1}).addTo(grp.edit);
  A.toast(`Position trouvée (précision ${Math.round(p.coords.accuracy)} m)`,'ok')},
  e=>A.toast(e&&e.code===1?'Position refusée : autorisez la localisation pour ce site dans le navigateur.':'Position indisponible (signal GPS faible ou page non sécurisée en HTTPS).','err'),{enableHighAccuracy:true,timeout:10000});
}

/* ---------- vue 3D des réseaux enterrés ---------- */
/* photo aérienne IGN autour d'un point : tuiles WMTS dessinées au fil de l'eau sur une toile 1024 px (half = demi-côté en mètres) */
function aerial(lat,lng,half,onTile){
 const cl=Math.cos(lat*Math.PI/180);let z=Math.round(Math.log2(156543.03*cl*1024/(2*half)));z=Math.max(8,Math.min(19,z));
 const W=256*2**z,gx=ln=>(ln+180)/360*W,gy=la=>{const r=la*Math.PI/180;return(1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*W};
 const dLat=half/110540,dLng=half/(111320*cl);const x0=gx(lng-dLng),x1=gx(lng+dLng),y0=gy(lat+dLat),y1=gy(lat-dLat);
 const tx0=Math.floor(x0/256),tx1=Math.floor(x1/256),ty0=Math.floor(y0/256),ty1=Math.floor(y1/256);
 if((tx1-tx0+1)*(ty1-ty0+1)>49)return null;
 const url=IGN('ORTHOIMAGERY.ORTHOPHOTOS','image/jpeg');const cnv=document.createElement('canvas');cnv.width=cnv.height=1024;const g=cnv.getContext('2d');
 g.fillStyle='#4d5638';g.fillRect(0,0,1024,1024);
 const sx=1024/(x1-x0),sy=1024/(y1-y0);
 /* du centre vers l'extérieur : le cœur du réseau s'affiche en premier */
 const L=[];for(let x=tx0;x<=tx1;x++)for(let y=ty0;y<=ty1;y++)L.push([x,y]);const cx=(tx0+tx1)/2,cy=(ty0+ty1)/2;L.sort((p,q)=>Math.hypot(p[0]-cx,p[1]-cy)-Math.hypot(q[0]-cx,q[1]-cy));
 L.forEach(([x,y])=>{const im=new Image();im.crossOrigin='anonymous';im.decoding='async';im.onload=()=>{g.drawImage(im,(x*256-x0)*sx,(y*256-y0)*sy,256*sx+.6,256*sy+.6);onTile&&onTile()};im.src=url.replace('{z}',z).replace('{x}',x).replace('{y}',y)});
 return cnv;
}
async function view3d(){
 const C=A.S.carto.filter(x=>(!st.chantier||x.chantierId===st.chantier)&&((x.kind==='line'&&x.coords&&x.coords.length>1)||(x.kind==='point'&&x.lat!=null)));
 if(!C.some(x=>x.kind==='line')){A.toast('Aucun tracé à afficher en 3D pour ce filtre','err');return}
 const m=A.modal('Réseaux enterrés — vue 3D',`<div class="v3d"><canvas data-c style="width:100%;height:100%;display:block;touch-action:none"></canvas>
  <div class="v3dh">Glisser : tourner · Molette / pincer : zoomer<br>Profondeurs exagérées ×4 pour la lisibilité</div></div>
  <div style="display:flex;gap:14px;flex-wrap:wrap;margin-top:10px;font-size:14px">${A.RESEAUX().filter(r=>C.some(x=>x.reseau===r.nom)).map(r=>`<span class="lg"><i style="background:${esc(r.couleur)}"></i>${esc(r.nom)}</span>`).join('')}<span class="lg"><b style="background:#e5484d">!</b>Anomalie</span></div>`,{wide:1});
 let K;try{K=await A.kit()}catch(e){A.$('[data-c]',m.el).replaceWith(Object.assign(document.createElement('p'),{textContent:'Bibliothèque 3D indisponible (connexion requise).'}));return}
 const T=K.T,cv=A.$('[data-c]',m.el);
 const R=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true});R.setPixelRatio(Math.min(devicePixelRatio,2));R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.05;
 const sc=new T.Scene(),cam=new T.PerspectiveCamera(45,1,.1,2000);const pmg=new T.PMREMGenerator(R);sc.environment=pmg.fromScene(new K.RoomEnvironment(),.04).texture;
 sc.add(new T.HemisphereLight(0xffffff,0x6b4a2e,1.6));const dl=new T.DirectionalLight(0xfff1dc,2.6);dl.position.set(30,60,20);sc.add(dl);
 let lat0=0,lng0=0,n=0;C.forEach(x=>{(x.kind==='line'?x.coords:[[x.lat,x.lng]]).forEach(c=>{lat0+=c[0];lng0+=c[1];n++})});lat0/=n;lng0/=n;
 const P=(la,ln)=>[(ln-lng0)*Math.cos(lat0*Math.PI/180)*111320,-(la-lat0)*110540];
 let ext=1;C.forEach(x=>(x.kind==='line'?x.coords:[[x.lat,x.lng]]).forEach(c=>{const p=P(c[0],c[1]);ext=Math.max(ext,Math.abs(p[0]),Math.abs(p[1]))}));
 const k=40/ext,VX=4;
 const S=ext*k*2.6;
  const gm=new T.MeshStandardMaterial({color:0x7d8b55,transparent:true,opacity:.35,depthWrite:false,side:T.DoubleSide,roughness:.95});
  const gnd=new T.Mesh(new T.PlaneGeometry(S,S),gm);gnd.rotation.x=-Math.PI/2;sc.add(gnd);
  /* sol photoréaliste : assemblage des photos aériennes IGN autour des réseaux */
  let gtx=null;const cnv=aerial(lat0,lng0,S/2/k,()=>{if(gtx)gtx.needsUpdate=true});
  if(cnv){gtx=new T.CanvasTexture(cnv);gtx.colorSpace=T.SRGBColorSpace;gtx.anisotropy=R.capabilities.getMaxAnisotropy();gm.map=gtx;gm.color.set(0xffffff);gm.opacity=.62;gm.needsUpdate=true}
 const grid=new T.GridHelper(S,24,0x2b2f36,0x4a5a3a);grid.material.transparent=true;grid.material.opacity=cnv?.1:.35;grid.position.y=.01;sc.add(grid);
 const soil=new T.Mesh(new T.BoxGeometry(S,6,S),new T.MeshStandardMaterial({color:0x7a5a3c,transparent:true,opacity:.18,depthWrite:false}));soil.position.y=-3;sc.add(soil);
 const flows=[];
 C.filter(x=>x.kind==='line').forEach(x=>{
  const d=-(+x.profondeur||1)*VX*k*.25-.4;
  const pts=x.coords.map(c=>{const p=P(c[0],c[1]);return new T.Vector3(p[0]*k,d,p[1]*k)});
  const curve=new T.CatmullRomCurve3(pts,false,'catmullrom',0);
  const col=new T.Color(A.reseauColor(x.reseau));
  const tube=new T.Mesh(new T.TubeGeometry(curve,Math.max(20,pts.length*12),/eau/i.test(x.reseau)?.35:.22,10,false),new T.MeshPhysicalMaterial({color:col,emissive:col,emissiveIntensity:.45,roughness:.3,metalness:0,clearcoat:.8,clearcoatRoughness:.2,transparent:x.etat==='Projeté',opacity:x.etat==='Projeté'?.45:1}));sc.add(tube);
  pts.forEach(p=>{const g=new T.BufferGeometry().setFromPoints([new T.Vector3(p.x,0,p.z),p]);sc.add(new T.Line(g,new T.LineDashedMaterial({color:0x2b2f36,dashSize:.3,gapSize:.2})).computeLineDistances())});
  const surf=new T.Line(new T.BufferGeometry().setFromPoints(pts.map(p=>new T.Vector3(p.x,.05,p.z))),new T.LineBasicMaterial({color:col}));sc.add(surf);
  if(x.etat!=='Projeté')for(let i=0;i<5;i++){const s=new T.Mesh(new T.SphereGeometry(.18,8,6),new T.MeshBasicMaterial({color:0xfff4d6}));sc.add(s);flows.push({s,curve,o:i/5})}
 });
 C.filter(x=>x.kind==='point').forEach(x=>{const p=P(x.lat,x.lng);const col=new T.Color(ptColor(x));
  if(x.type==='Regard'){const c=new T.Mesh(new T.CylinderGeometry(.5,.5,2.2,16),new T.MeshStandardMaterial({color:0x8a9099}));c.position.set(p[0]*k,-1.1,p[1]*k);sc.add(c)}
  const s=new T.Mesh(new T.SphereGeometry(.45,14,10),new T.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:.3}));s.position.set(p[0]*k,1.6,p[1]*k);sc.add(s);
  const st2=new T.Mesh(new T.CylinderGeometry(.06,.06,1.6,6),new T.MeshBasicMaterial({color:0x2b2f36}));st2.position.set(p[0]*k,.8,p[1]*k);sc.add(st2)});
 let th=.8,ph=.9,dist=70,run=true;
 const size=()=>{const w=cv.clientWidth,h=cv.clientHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()};new ResizeObserver(size).observe(cv);size();
 const ptr=new Map();let last=0;
 cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY])});
 cv.addEventListener('pointermove',e=>{if(!ptr.has(e.pointerId))return;const [px,py]=ptr.get(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);
  if(ptr.size===2){const [a,b]=[...ptr.values()];const d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(last)dist=Math.max(8,Math.min(300,dist*last/d));last=d}else{th-=(e.clientX-px)*.008;ph=Math.max(.1,Math.min(1.5,ph-(e.clientY-py)*.006))}});
 const up=e=>{ptr.delete(e.pointerId);if(ptr.size<2)last=0};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
 cv.addEventListener('wheel',e=>{e.preventDefault();dist=Math.max(8,Math.min(300,dist*(e.deltaY>0?1.1:.9)))},{passive:false});
 const clock=new T.Clock();
 (function loop(){if(!run||!document.body.contains(cv))return;requestAnimationFrame(loop);const t=clock.getElapsedTime();
  flows.forEach(f=>{f.s.position.copy(f.curve.getPointAt((f.o+t*.08)%1))});
  cam.position.set(Math.sin(th)*Math.cos(ph)*dist,Math.sin(ph)*dist,Math.cos(th)*Math.cos(ph)*dist);cam.lookAt(0,-1,0);R.render(sc,cam)})();
}
})();

