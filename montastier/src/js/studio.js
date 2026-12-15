/* MONTASTIER — studio : aperçus 3D photoréalistes (rendu physique hors écran, mis en cache sur l'appareil) */
(()=>{
const A=APP,V='s4';
const mem=new Map(),queue=[],wanted=new Set();let busy=false,ctx=null,refreshT=0;
const off=()=>{try{return localStorage.getItem('mt_no3d')==='1'}catch(e){return false}};
const SVG={pelle:'sv-exc',camion:'sv-truck',trancheuse:'sv-tr',forage:'sv-drill',tranchee:'sv-pipe',pose:'sv-pipe',branchement:'sv-pipe'};
/* types de rendu : objet détouré (fond transparent) ou scène complète (fond photographique) */
const KINDS={
 pelle:{w:900,h:620},camion:{w:900,h:620},trancheuse:{w:900,h:620},forage:{w:900,h:620},tranchee:{w:900,h:620},pose:{w:900,h:620},branchement:{w:900,h:620},
 canalisations:{w:640,h:440},gaines:{w:640,h:440},raccords:{w:640,h:440},vannes:{w:640,h:440},regards:{w:640,h:440},coffrets:{w:640,h:440},grillages:{w:640,h:440},sable:{w:640,h:440},graviers:{w:640,h:440},remblai:{w:640,h:440},pieces:{w:640,h:440},divers:{w:640,h:440},
 'bg:chantiers':{w:1600,h:640,bg:1},'bg:fournitures':{w:1600,h:640,bg:1},'bg:lineaire':{w:1600,h:640,bg:1},'bg:plan':{w:1600,h:640,bg:1},'bg:parametres':{w:1600,h:640,bg:1}
};
A.CAT_ART={'Canalisations':'canalisations','Gaines électriques':'gaines','Raccords':'raccords','Vannes':'vannes','Regards':'regards','Coffrets':'coffrets','Grillages avertisseurs':'grillages','Sable':'sable','Graviers':'graviers','Matériaux de remblai':'remblai','Pièces de raccordement':'pieces','Fournitures diverses':'divers'};
function bump(){clearTimeout(refreshT);refreshT=setTimeout(()=>A.refresh(),120)}
async function setup(){
 const K=await A.kit(),T=K.T;
 const cv=document.createElement('canvas');
 const R=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true,preserveDrawingBuffer:true});
 R.setPixelRatio(1);R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.9;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
 const pm=new T.PMREMGenerator(R);const env=pm.fromScene(new K.RoomEnvironment(),.04).texture;
 return{K,T,R,env,pm};
}
/* composition d'une scène de studio */
function stage(c,kind,big){
 const {K,T,R}=c,W=A.workshop(K,R),{M,grp,rbox,box,cyl,mesh}=W;
 const sc=new T.Scene();sc.environment=c.env;
 const key=new T.DirectionalLight(0xfff0dc,3.2);key.position.set(-6,9,7);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:1,far:40});key.shadow.bias=-.0003;key.shadow.normalBias=.02;sc.add(key);
 const rim=new T.DirectionalLight(0xbcd4ff,2.2);rim.position.set(6,5,-8);sc.add(rim);
 const g=grp(sc);let cam=[7,4.2,8.5],look=[0,1,0],fov=30;
 const catcher=new T.Mesh(new T.PlaneGeometry(60,60),new T.ShadowMaterial({opacity:.38}));catcher.rotation.x=-Math.PI/2;catcher.receiveShadow=true;sc.add(catcher);
 const pipeMat={eau:M.blue,elec:M.red,assain:M.brown,telecom:M.green,gaz:M.yellow};
 const trench=(len,w,dep,pipes)=>{const t=grp(g);
  /* bloc de terrain en coupe avec tranchée */
  const side=(z,width)=>{const b=box(len,1.4,width,M.soil,t,0,-.7,z);return b};
  side(-(w/2+1.2),2.4);side(w/2+1.2,2.4);box(len,1.4-dep,w,M.soil,t,0,-.7-dep/2,0);
  const top=(z,width)=>{const o=box(len,.06,width,M.grass,t,0,.03,z);return o};top(-(w/2+1.6),1.6);top(w/2+1.6,1.6);
  box(len,.1,w*.9,M.sand,t,0,-dep+.05,0);
  pipes.forEach(([m,r,z],i)=>{const p=cyl(r,r,len+.4,m,40);p.rotation.z=Math.PI/2;p.position.set(.2,-dep+.1+r,z);t.add(p)});
  return t};
 switch(kind){
  case 'pelle':{const e=W.excavator(g);e.tur.rotation.y=-.35;e.boom.rotation.x=-.25;e.stick.rotation.x=1.25;e.buck.rotation.x=.9;W.pistons.forEach(p=>p.update());g.rotation.y=-.9;cam=[8.5,4.6,9.5];look=[0,1.6,.6];fov=34;const h=mesh(W.heapGeo(),M.soil,sc);h.scale.set(1.5,.7,1.2);h.position.set(-3.4,0,3.4);break}
  case 'camion':{const t=W.truck(g);const l=mesh(W.heapGeo(),M.soil,t.bed);l.scale.set(1.8,.5,.95);l.position.set(1.9,1.25,0);g.rotation.y=-.6;cam=[9,3.6,10];look=[0,1.3,0];fov=32;break}
  case 'trancheuse':{const t=W.trencher(g);t.tracks.update(0);t.teeth.forEach((x,j)=>{const d=(j/t.teeth.length)*6;x.position.set((d<3?-d:-6+d)+.1,d<3?.17:-.17,0)});g.rotation.y=-.5;cam=[7,3.8,8];look=[-.6,1.1,0];fov=32;break}
  case 'forage':{const tr=grp(g);const tk=(()=>{const L=[];[-1,1].forEach(s=>{rbox(3.2,.5,.5,M.dark,tr,0,.3,s*.75,.1)});return L})();
   rbox(3,.6,1.6,M.paint,tr,0,.85,0,.08);const mast=grp(tr,-.4,1.15,0);mast.rotation.z=.32;rbox(4.6,.28,.4,M.paintD,mast,1.8,0,0,.04);
   const rod=cyl(.06,.06,4.2,M.steel,16);rod.rotation.z=Math.PI/2;rod.position.set(1.9,.26,0);mast.add(rod);rbox(.6,.5,.6,M.dark,mast,.8,.3,0,.06);
   rbox(1,1.1,1.2,M.paint,tr,-1.1,1.4,-.1,.08);for(let i=0;i<5;i++){const r=cyl(.06,.06,2.6,M.worn,14);r.rotation.z=Math.PI/2;r.position.set(.2,1.25+i*.14,.95);tr.add(r)}
   g.rotation.y=-.8;cam=[7,3.4,8];look=[0,1.2,0];fov=32;break}
  case 'tranchee':case 'pose':{trench(7,1.2,1.1,[[M.blue,.18,-.2],[M.red,.09,.32]]);const w=W.worker(g,1.6,1.4,-2.3);g.rotation.y=-.55;cam=[7.5,5.2,7.5];look=[0,-.3,0];fov=34;break}
  case 'branchement':{trench(6,1.2,1,[[M.blue,.16,-.1]]);const r=cyl(.55,.55,1.2,M.concrete,40);r.position.set(-1.5,-.4,0);g.add(r);const lid=cyl(.48,.48,.05,M.dark,40);lid.position.set(-1.5,.22,0);g.add(lid);const p=cyl(.07,.07,2.4,M.blue,20);p.rotation.x=Math.PI/2;p.position.set(1.2,-.75,1.2);g.add(p);g.rotation.y=-.6;cam=[7,5,7];look=[0,-.3,0];fov=34;break}
  case 'canalisations':{const s=W.pipeStack(g,M.blue,M.blueD,.28,4,3);s.position.z=-1;g.rotation.y=-.7;cam=[5.4,2.9,5.6];look=[0,.6,0];fov=30;break}
  case 'gaines':{[[0,0,M.red],[1.5,.2,M.green],[-1.4,-.3,M.blue]].forEach(([x,z,m],k)=>{for(let i=0;i<4;i++){const t=mesh(new T.TorusGeometry(.62,.1,18,64),m,g,x,.1+i*.19,z);t.rotation.x=Math.PI/2}});cam=[4.6,3.3,5];look=[0,.4,0];fov=32;break}
  case 'raccords':case 'pieces':{const mk=(x,z,m)=>{const t=grp(g,x,.3,z);const a=cyl(.22,.22,1.2,m,36);a.rotation.z=Math.PI/2;t.add(a);const b=cyl(.22,.22,.6,m,36);b.position.y=.3;t.add(b);[[.6,0,0,1],[-.6,0,0,1],[0,.6,0,0]].forEach(([px,py,pz,h])=>{const c=cyl(.27,.27,.14,m===M.blue?M.blueD:M.dark,36);if(h)c.rotation.z=Math.PI/2;c.position.set(px,py,pz);t.add(c)});return t};
   const m=kind==='pieces'?M.grey:M.blue;mk(0,0,m).rotation.y=.4;mk(1.4,.6,kind==='pieces'?M.steel:M.green).rotation.y=-.5;const e=cyl(.2,.2,.8,m,36);e.rotation.x=Math.PI/2;e.position.set(-1.3,.2,.7);g.add(e);cam=[4.2,3,4.6];look=[0,.4,.2];fov=32;break}
  case 'vannes':{const v=grp(g,0,0,0);const b=cyl(.28,.32,.8,M.blue,36);b.rotation.z=Math.PI/2;b.position.y=.45;v.add(b);[-1,1].forEach(s=>{const f=cyl(.46,.46,.08,M.blue,36);f.rotation.z=Math.PI/2;f.position.set(s*.42,.45,0);v.add(f);for(let k=0;k<8;k++){const bo=cyl(.03,.03,.14,M.steel,8);bo.rotation.z=Math.PI/2;const a=k/8*Math.PI*2;bo.position.set(s*.42,.45+Math.cos(a)*.38,Math.sin(a)*.38);v.add(bo)}});
   const st=cyl(.12,.16,.7,M.blue,24);st.position.y=1;v.add(st);const sm=cyl(.04,.04,.4,M.chrome,12);sm.position.y=1.5;v.add(sm);const wh=mesh(new T.TorusGeometry(.38,.04,14,48),M.red,v,0,1.68,0);wh.rotation.x=Math.PI/2;[0,1,2].forEach(k=>{const sp=box(.76,.04,.04,M.red,v,0,1.68,0);sp.rotation.y=k*Math.PI/3});
   g.rotation.y=-.5;cam=[3.6,2.8,3.8];look=[0,.8,0];fov=32;break}
  case 'regards':{[[0,0,0],[1.4,0,.5],[-1.2,0,.9]].forEach(([x,y,z],k)=>{const r=new T.Mesh(new T.CylinderGeometry(.6,.6,.7,48,1,true),M.concrete);r.material=M.concrete.clone();r.material.side=T.DoubleSide;r.position.set(x,.35+(k===0?.7:0),z);W.shadow(r);g.add(r);const rr=mesh(new T.RingGeometry(.5,.6,48),M.concrete,g,x,.7+(k===0?.7:0)+.001,z);rr.rotation.x=-Math.PI/2;if(k===0){const r2=r.clone();r2.position.y=.35;g.add(r2)}});
   const lid=cyl(.5,.5,.06,M.dark,48);lid.position.set(1.4,.73,.5);g.add(lid);cam=[4.6,3.6,5];look=[0,.5,.3];fov=32;break}
  case 'coffrets':{const c=grp(g);rbox(.9,1.3,.45,M.beige,c,0,.85,0,.05);rbox(.84,1.2,.02,M.beige,c,0,.85,.235,.01);box(.06,.2,.03,M.dark,c,.3,.85,.25);box(.9,.2,.45,M.concrete,c,0,.1,0);
   const s2=rbox(.6,.9,.4,M.grey,g,1.1,.45,-.3,.04);cam=[3.4,2.2,3.8];look=[.3,.7,0];fov=32;break}
  case 'grillages':{const cols=[0x2f6fd6,0xd0372b,0xf1c21b,0x2f8f4e];cols.forEach((col,k)=>{const cv2=document.createElement('canvas');cv2.width=cv2.height=64;const x=cv2.getContext('2d');x.fillStyle='#'+col.toString(16).padStart(6,'0');x.fillRect(0,0,64,64);x.globalAlpha=.35;x.fillStyle='#000';for(let i=0;i<64;i+=8)x.fillRect(i,0,3,64);
    const tx=new T.CanvasTexture(cv2);tx.colorSpace=T.SRGBColorSpace;tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.repeat.set(8,4);const m=new T.MeshStandardMaterial({map:tx,roughness:.55});const r=cyl(.32,.32,.6,m,40);r.rotation.x=Math.PI/2;r.position.set((k%2)*.8-.4,.32+Math.floor(k/2)*.64,-.2+(k%2)*.05);g.add(r)});
   g.rotation.y=-.6;cam=[3.4,2.4,3.8];look=[0,.5,0];fov=32;break}
  case 'sable':case 'graviers':case 'remblai':{const m=kind==='sable'?M.sand:kind==='graviers'?M.gravel:M.soil;const h=mesh(W.heapGeo(),m,g);h.scale.set(2,1.2,1.7);if(kind==='graviers'){const pm=new T.InstancedMesh(new T.DodecahedronGeometry(.06,0),M.grey,300);const d=new T.Object3D();for(let i=0;i<300;i++){const a=Math.random()*6.28,r=Math.random()*1.9;d.position.set(Math.cos(a)*r,Math.max(0,1.15*(1-r*r/4))+.02,Math.sin(a)*r*.85);d.rotation.set(Math.random()*3,Math.random()*3,0);d.scale.setScalar(.6+Math.random()*.9);d.updateMatrix();pm.setMatrixAt(i,d.matrix)}pm.castShadow=true;g.add(pm)}
   const sh=W.cone(g,2.2,1);cam=[4.8,3,5.4];look=[0,.6,0];fov=32;break}
  default:{W.cone(g,-.8,0);W.cone(g,.2,.6);rbox(.9,.6,.6,M.paint,g,1.2,.3,-.3,.06);const s=W.pipeStack(g,M.green,M.dark,.12,2,2);s.position.set(-1.6,0,-1);cam=[4,2.8,4.6];look=[0,.4,0];fov=32}
 }
 if(big){/* scène photographique : sol texturé, ciel physique, brume */
  catcher.visible=false;const sky=new K.Sky();sky.scale.setScalar(900);sc.add(sky);const u=sky.material.uniforms;u.turbidity.value=7;u.rayleigh.value=1.4;u.mieCoefficient.value=.005;u.mieDirectionalG.value=.86;
  const sunV=new T.Vector3().setFromSphericalCoords(1,Math.PI/2-.2,-2.3);u.sunPosition.value.copy(sunV);key.position.copy(sunV).multiplyScalar(20);key.color.setHSL(.08,.8,.7);key.intensity=3.4;
  const skyS=new T.Scene();const s2=new K.Sky();s2.scale.setScalar(450);s2.material.uniforms.sunPosition.value.copy(sunV);skyS.add(s2);sc.environment=c.pm.fromScene(skyS,0,.1,1000).texture;
  sc.fog=new T.FogExp2(0xc8b8a4,.03);
  const gr=new T.PlaneGeometry(200,200);const uv=gr.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*50,uv.getY(i)*50);const gm=new T.Mesh(gr,M.soil);gm.rotation.x=-Math.PI/2;gm.receiveShadow=true;sc.add(gm);
  for(let i=0;i<5;i++){const h=mesh(W.heapGeo(),M.soil,sc);h.scale.set(1.5+Math.random(),.6+Math.random()*.5,1.3);h.position.set(-6-i*3.5,0,-4-Math.random()*4)}
  for(let x=-10;x<12;x+=2.2)W.cone(sc,x,3.6);
 }
 return{sc,cam,look,fov,W};
}
async function renderOne(kind,scale=1){
 const spec0=KINDS[kind];if(!spec0)return'';const spec={...spec0,w:Math.round(spec0.w*scale),h:Math.round(spec0.h*scale)};
 if(!ctx)ctx=await setup();const {T,R}=ctx;const big=!!spec.bg;
 const sub=big?kind.slice(3):kind;const map={chantiers:'pelle',fournitures:'canalisations',lineaire:'trancheuse',plan:'tranchee',parametres:'camion'};
 const st=stage(ctx,big?map[sub]||'pelle':kind,big);
 R.setSize(spec.w,spec.h,false);R.setClearColor(0x000000,0);
 const cam=new T.PerspectiveCamera(st.fov,spec.w/spec.h,.1,2000);cam.position.set(...st.cam);cam.lookAt(...st.look);
 if(big){cam.position.set(st.cam[0]*1.25,st.cam[1]*.55,st.cam[2]*1.25);cam.fov=38;cam.updateProjectionMatrix();const v=new T.Vector3(...st.look);v.x-=2.2;cam.lookAt(v)}
 R.render(st.sc,cam);
 /* finition photo : grain fin, vignette légère */
 const out=document.createElement('canvas');out.width=spec.w;out.height=spec.h;const g=out.getContext('2d');g.drawImage(R.domElement,0,0);
 if(big){const v=g.createRadialGradient(spec.w*.6,spec.h*.5,spec.h*.2,spec.w*.5,spec.h*.5,spec.w*.75);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.45)');g.fillStyle=v;g.fillRect(0,0,spec.w,spec.h)}
 const id=g.getImageData(0,0,spec.w,spec.h),d=id.data;for(let i=0;i<d.length;i+=4){if(d[i+3]===0)continue;const n=(Math.random()-.5)*10;d[i]+=n;d[i+1]+=n;d[i+2]+=n}g.putImageData(id,0,0);
 st.sc.traverse(o=>{o.geometry&&o.geometry.dispose()});
 let url=out.toDataURL(big?'image/jpeg':'image/webp',.88);if(!big&&!url.startsWith('data:image/webp'))url=out.toDataURL('image/png');
 return url;
}
async function pump(){
 if(busy||!queue.length)return;busy=true;
 try{while(queue.length){const k=queue.shift();if(mem.has(k))continue;
  await new Promise(r=>(window.requestIdleCallback||setTimeout)(r,{timeout:400}));
  try{const url=await renderOne(k);if(url){mem.set(k,url);A.idb.put({id:V+':'+k,url},'studio').catch(()=>{});bump()}}catch(e){console.warn('studio',k,e);mem.set(k,'');}}}
 finally{busy=false}
}
let loaded=false;
const ready=A.idb.all('studio').then(l=>{l.forEach(x=>{if(String(x.id).startsWith(V+':'))mem.set(x.id.slice(V.length+1),x.url)});loaded=true;if(wanted.size){wanted.forEach(k=>{if(!mem.has(k))queue.push(k)});pump()}bump()}).catch(()=>{loaded=true});
A.studio={
 url(k){if(off()||!KINDS[k])return'';const u=mem.get(k);if(u!=null)return u;if(!wanted.has(k)){wanted.add(k);if(loaded){queue.push(k);setTimeout(pump,300)}}return''},
 clear:async()=>{mem.clear();try{for(const x of await A.idb.all('studio'))await A.idb.del(x.id,'studio')}catch(e){}A.refresh()},
 render:renderOne
};
/* visuel d'en-tête : photo de la photothèque, sinon rendu 3D, sinon dessin vectoriel */
A.art=(k,cls='art')=>{const u=A.illus(k)||A.studio.url(k);if(u)return`<img class="${cls}" alt="" src="${A.esc(u)}">`;const s=SVG[k]||(A.CAT_ART[k.replace('cat:','')]?'sv-pipe':'sv-exc');return`<svg class="${cls}" viewBox="0 0 260 150" aria-hidden="true"><use href="#${s}"/></svg>`};
A.artURL=k=>A.illus(k)||A.studio.url(k)||'';
})();
