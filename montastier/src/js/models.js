/* MONTASTIER — bibliothèque 3D : matériaux physiques, textures procédurales, engins et fournitures (Three.js r160) */
(()=>{
const A=APP;
A.kit=()=>A._kit||(A._kit=(async()=>{
 const T=await A.three();
 const [rb,sky,ec,rp,bp,op,sp,re]=await Promise.all([A.addon('geometries/RoundedBoxGeometry.js'),A.addon('objects/Sky.js'),A.addon('postprocessing/EffectComposer.js'),A.addon('postprocessing/RenderPass.js'),A.addon('postprocessing/UnrealBloomPass.js'),A.addon('postprocessing/OutputPass.js'),A.addon('postprocessing/ShaderPass.js'),A.addon('environments/RoomEnvironment.js')]);
 return{T,RoundedBoxGeometry:rb.RoundedBoxGeometry,Sky:sky.Sky,EffectComposer:ec.EffectComposer,RenderPass:rp.RenderPass,UnrealBloomPass:bp.UnrealBloomPass,OutputPass:op.OutputPass,ShaderPass:sp.ShaderPass,RoomEnvironment:re.RoomEnvironment};
})().catch(e=>{A._kit=null;throw e}));

/* atelier : fabrique de matériaux, textures et objets, liée à un moteur de rendu */
A.workshop=(K,R)=>{
 const T=K.T;let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 const aniso=R?Math.min(8,R.capabilities.getMaxAnisotropy()):4;
 /* textures : couleur + relief converti en carte de normales */
 function canvas(size,draw){const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d');draw(g,size);return c}
 function texFrom(c,rep=1,srgb=true){const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rep,rep);t.anisotropy=aniso;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;return t}
 function normalMap(src,strength=2,rep=1){const s=src.width,g=src.getContext('2d').getImageData(0,0,s,s).data;const c=document.createElement('canvas');c.width=c.height=s;const x=c.getContext('2d');const o=x.createImageData(s,s);
  const h=(i,j)=>{i=(i+s)%s;j=(j+s)%s;const k=(j*s+i)*4;return(g[k]+g[k+1]+g[k+2])/765};
  for(let j=0;j<s;j++)for(let i=0;i<s;i++){const dx=(h(i+1,j)-h(i-1,j))*strength,dy=(h(i,j+1)-h(i,j-1))*strength;const l=Math.hypot(dx,dy,1);const k=(j*s+i)*4;o.data[k]=(-dx/l*.5+.5)*255;o.data[k+1]=(dy/l*.5+.5)*255;o.data[k+2]=(1/l*.5+.5)*255;o.data[k+3]=255}
  x.putImageData(o,0,0);return texFrom(c,rep,false)}
 function noise(g,s,base,cols,n,rmin,rmax,alpha=1){g.fillStyle=base;g.fillRect(0,0,s,s);g.globalAlpha=alpha;for(let i=0;i<n;i++){g.fillStyle=cols[(rnd()*cols.length)|0];const r=rmin+rnd()*(rmax-rmin);const x=rnd()*s,y=rnd()*s,rx=r,ry=r*(.5+rnd()*.6),a=rnd()*3;
  for(const ox of [0,-s,s])for(const oy of [0,-s,s]){if(x+ox<-r||x+ox>s+r||y+oy<-r||y+oy>s+r)continue;g.beginPath();g.ellipse(x+ox,y+oy,rx,ry,a,0,7);g.fill()}}g.globalAlpha=1}
 const D={
  grass:g=>{noise(g,512,'#5f7240',['#536636','#718548','#7d8f50','#4a5c2a','#879a58','#6a6638','#5b6e3a'],11000,1,3.4);g.strokeStyle='#40531f';g.globalAlpha=.4;for(let i=0;i<4000;i++){const x=rnd()*512,y=rnd()*512;g.beginPath();g.moveTo(x,y);g.lineTo(x+(rnd()-.5)*4,y-3-rnd()*6);g.stroke()}g.globalAlpha=1},
  soil:g=>{noise(g,512,'#6e5036',['#5f432b','#7f5f3f','#523823','#8b6c48','#684a31','#4a321f'],9000,1.4,5.5);g.globalAlpha=.9;for(let i=0;i<420;i++){g.fillStyle=['#9b9488','#857d70','#b0a898','#6e675d','#a09178'][(rnd()*5)|0];g.beginPath();g.ellipse(rnd()*512,rnd()*512,1.5+rnd()*5,1.2+rnd()*3.5,rnd()*3,0,7);g.fill()}g.globalAlpha=1},
  asph:g=>{noise(g,512,'#383c42',['#30343a','#41454c','#2a2d31','#4b4f56','#35383d','#55595f'],18000,.5,1.7);g.globalAlpha=.3;g.strokeStyle='#202326';g.lineWidth=1.2;for(let i=0;i<18;i++){g.beginPath();let x=rnd()*512,y=rnd()*512;g.moveTo(x,y);for(let k=0;k<7;k++){x+=(rnd()-.5)*40;y+=(rnd()-.5)*40;g.lineTo(x,y)}g.stroke()}g.globalAlpha=1},
  sand:g=>noise(g,256,'#cdb487',['#c0a676','#d9c39a','#b89d6c','#e2cfa8','#c8ad7c'],7000,.5,1.5),
  gravel:g=>{noise(g,256,'#7c828a',['#6b737d','#959ca5','#5a6069','#a9afb7','#858c95'],2600,2,5.5)},
  concrete:g=>{noise(g,256,'#a4a7aa',['#9a9da1','#b0b3b6','#8f9296','#babdc0'],6000,.6,2.2)},
  wood:g=>{g.fillStyle='#a57c4f';g.fillRect(0,0,256,256);g.globalAlpha=.35;for(let i=0;i<70;i++){g.strokeStyle=rnd()>.5?'#7a5530':'#c49a68';g.lineWidth=1+rnd()*2;g.beginPath();const y=rnd()*256;g.moveTo(0,y);for(let x=0;x<=256;x+=16)g.lineTo(x,y+Math.sin(x*.05+i)*3);g.stroke()}g.globalAlpha=1}
 };
 const cache={};
 const tex=(k,rep)=>{const key=k+rep;if(cache[key])return cache[key];const c=canvas(k==='sand'||k==='gravel'||k==='concrete'||k==='wood'?256:512,D[k]);return cache[key]={map:texFrom(c,rep),n:normalMap(c,k==='gravel'?4:k==='asph'?1.5:2.5,rep)}};
 /* matériaux physiques */
 const P=(o)=>new T.MeshPhysicalMaterial(o),S=(o)=>new T.MeshStandardMaterial(o);
 const M={
  paint:P({color:0xf0801c,roughness:.32,metalness:.15,clearcoat:.7,clearcoatRoughness:.18}),
  paintD:P({color:0xc4600c,roughness:.4,metalness:.15,clearcoat:.5,clearcoatRoughness:.25}),
  dark:S({color:0x22252a,roughness:.55,metalness:.55}),
  rubber:S({color:0x141517,roughness:.95,metalness:0}),
  steel:S({color:0x9aa1a9,roughness:.32,metalness:.9}),
  worn:S({color:0x6d6a64,roughness:.6,metalness:.8}),
  chrome:S({color:0xeef2f6,roughness:.06,metalness:1}),
  glass:P({color:0x0b1622,roughness:.03,metalness:.1,transparent:true,opacity:.62,clearcoat:1,clearcoatRoughness:.02,envMapIntensity:1.6}),
  white:P({color:0xf3f5f7,roughness:.3,metalness:.05,clearcoat:.6,clearcoatRoughness:.15}),
  blue:P({color:0x2563d0,roughness:.28,metalness:0,clearcoat:.6,clearcoatRoughness:.2}),
  blueD:S({color:0x10306e,roughness:.5}),
  red:P({color:0xd0372b,roughness:.32,clearcoat:.5,clearcoatRoughness:.2}),
  green:P({color:0x2f8f4e,roughness:.35,clearcoat:.4}),
  yellow:P({color:0xf1c21b,roughness:.35,clearcoat:.5}),
  brown:P({color:0x8a5a33,roughness:.4,clearcoat:.3}),
  purple:P({color:0x7d55d6,roughness:.35,clearcoat:.5}),
  grey:P({color:0x8c939c,roughness:.38,clearcoat:.4}),
  skin:S({color:0xc49372,roughness:.65}),
  vest:S({color:0xff6a10,roughness:.6,emissive:0x2a0e00}),
  refl:S({color:0xdfe6ea,roughness:.2,metalness:.7}),
  pant:S({color:0x1f2b40,roughness:.85}),
  boot:S({color:0x2a2420,roughness:.9}),
  helmet:P({color:0xf7f7f2,roughness:.25,clearcoat:.8}),
  beige:P({color:0xe4dcc8,roughness:.45,clearcoat:.3}),
  lampW:S({color:0xfff6dc,emissive:0xfff1c8,emissiveIntensity:0}),
  lampO:S({color:0xffa020,emissive:0xff7a00,emissiveIntensity:0}),
  cone:P({color:0xff5a10,roughness:.4,clearcoat:.4})
 };
 const ground=k=>{const t=tex(k,1);return S({map:t.map,normalMap:t.n,normalScale:new T.Vector2(.9,.9),roughness:k==='asph'?.88:1,metalness:0})};
 M.soil=ground('soil');M.sand=ground('sand');M.gravel=ground('gravel');M.concrete=ground('concrete');M.wood=ground('wood');M.grass=ground('grass');M.asph=ground('asph');
 M.soilD=M.soil.clone();M.soilD.color=new T.Color(0x9b8571);
 /* primitives */
 const shadow=o=>{o.castShadow=o.receiveShadow=true;return o};
 const mesh=(geo,m,p,x=0,y=0,z=0)=>{const o=shadow(new T.Mesh(geo,m));o.position.set(x,y,z);p&&p.add(o);return o};
 const rbox=(w,h,d,m,p,x,y,z,r)=>mesh(new K.RoundedBoxGeometry(w,h,d,3,r??Math.min(w,h,d)*.12),m,p,x,y,z);
 const box=(w,h,d,m,p,x,y,z)=>mesh(new T.BoxGeometry(w,h,d),m,p,x,y,z);
 const cyl=(r1,r2,h,m,seg=24)=>shadow(new T.Mesh(new T.CylinderGeometry(r1,r2,h,seg),m));
 const grp=(p,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);p&&p.add(g);return g};
 /* profil 2D (z,y) extrudé sur la largeur x, centré */
 const prof=(pts,w,m,p,bev=.03)=>{const s=new T.Shape();pts.forEach(([z,y],i)=>i?s.lineTo(z,y):s.moveTo(z,y));const geo=new T.ExtrudeGeometry(s,{depth:w-bev*2,bevelEnabled:true,bevelThickness:bev,bevelSize:bev,bevelSegments:2,curveSegments:8});geo.rotateY(-Math.PI/2);geo.translate((w-bev*2)/2,0,0);return mesh(geo,m,p)};
 /* vérin hydraulique entre deux pièces articulées */
 const pistons=[];
 function piston(pa,a,pb,b,r=.07){const g=grp(pa,...a);const barrel=cyl(r,r,1,M.dark,14);barrel.rotation.x=Math.PI/2;barrel.position.z=.5;g.add(barrel);const rod=cyl(r*.55,r*.55,1,M.chrome,12);rod.rotation.x=Math.PI/2;g.add(rod);
  const B=new T.Vector3(...b),w=new T.Vector3();const L=.55;barrel.scale.y=L;barrel.position.z=L/2;
  const o={update(){pb.updateWorldMatrix(true,false);w.copy(B);pb.localToWorld(w);g.lookAt(w);const d=g.getWorldPosition(new T.Vector3()).distanceTo(w);rod.scale.y=Math.max(.05,d-L*.6);rod.position.z=L*.6+rod.scale.y/2-.02;barrel.scale.y=Math.min(L,d*.7);barrel.position.z=barrel.scale.y/2}};pistons.push(o);return o}
 /* chenilles animées */
 function tracks(p,len,w,gap,links){const L=[];[-1,1].forEach(s=>{rbox(len,.42,w*.7,M.dark,p,0,.32,s*gap,.08);[-len/2,len/2].forEach(px=>{const wh=cyl(.3,.3,w*.8,M.worn,22);wh.rotation.x=Math.PI/2;wh.position.set(px,.3,s*gap);p.add(wh)});for(let k=1;k<4;k++){const rl=cyl(.12,.12,w*.75,M.steel,14);rl.rotation.x=Math.PI/2;rl.position.set(-len/2+k*len/4,.14,s*gap);p.add(rl)}
   const geo=new K.RoundedBoxGeometry(.19,.075,w*1.06,2,.02);for(let i=0;i<links;i++){L.push(mesh(geo,M.rubber,p,0,0,s*gap))}});
  const per=2*len+.6*Math.PI;
  return{update(off){L.forEach((l,i)=>{let d=((i%links)/links*per+off)%per;if(d<0)d+=per;let x,y,r=0;if(d<len){x=-len/2+d;y=.6}else if(d<len+.3*Math.PI){const a=(d-len)/.3;x=len/2+.3*Math.sin(a);y=.3+.3*Math.cos(a);r=-a}else if(d<2*len+.3*Math.PI){x=len/2-(d-len-.3*Math.PI);y=.03;r=Math.PI}else{const a=(d-2*len-.3*Math.PI)/.3;x=-len/2-.3*Math.sin(a);y=.3-.3*Math.cos(a);r=Math.PI-a}l.position.x=x;l.position.y=y;l.rotation.z=r})}}}
 const logoTex=(txt,bg,fg,w=512,h=128)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.font=`800 ${h*.6}px Archivo,"Arial Narrow",sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(txt,w/2,h/2+3);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
 const logoM=new T.MeshStandardMaterial({map:logoTex('MONTASTIER','#24272c','#ff7a1a'),roughness:.5,metalness:.2});
 const beacons=[],lights=[];

 /* ---------- pelle mécanique ---------- */
 function excavator(p){
  const ex=grp(p);const tr=tracks(ex,3.2,.6,.95,28);tr.update(0);
  const ring=cyl(.8,.8,.25,M.dark,28);ring.position.y=.82;ex.add(ring);
  const tur=grp(ex,0,.95,0);
  rbox(2.2,.85,2.6,M.paint,tur,0,.4,-.2,.1);rbox(2.24,.09,2.64,M.dark,tur,0,.84,-.2,.03);
  const cw=new T.Mesh(new T.CylinderGeometry(1.1,1.1,.82,28,1,false,Math.PI*.5,Math.PI),M.dark);cw.rotation.y=Math.PI;cw.scale.set(1,1,.55);cw.position.set(0,.4,-1.48);shadow(cw);tur.add(cw);
  for(let i=0;i<6;i++)box(.9,.03,.04,M.rubber,tur,-.5,.62+i*.03,-1.5-.01);
  [-1,1].forEach(s=>{const lp=new T.Mesh(new T.PlaneGeometry(1.4,.3),logoM);lp.position.set(s*1.112,.45,-.55);lp.rotation.y=s*Math.PI/2;tur.add(lp)});
  /* cabine vitrée */
  const cab=grp(tur,.55,.85,.45);rbox(.98,1.3,1.12,M.paint,cab,0,.65,0,.06);
  box(.9,.86,1.14,M.glass,cab,.0,.8,.0);box(1.0,.88,.06,M.glass,cab,0,.8,.56);rbox(1.06,.08,1.2,M.dark,cab,0,1.33,0,.03);
  const bc=new T.Mesh(new T.SphereGeometry(.09,14,10),M.lampO.clone());bc.position.set(.2,1.43,-.25);cab.add(bc);beacons.push(bc);
  [[-.3,1.38,.55],[.3,1.38,.55]].forEach(q=>{const l=new T.Mesh(new T.BoxGeometry(.14,.08,.05),M.lampW);l.position.set(...q);cab.add(l);lights.push(l)});
  const ex1=cyl(.055,.055,.6,M.chrome,14);ex1.position.set(-.6,1.2,-.95);tur.add(ex1);
  [[-.9,.9],[.05,.9]].forEach(([x,z])=>box(.04,.42,.04,M.dark,tur,x,1.04,z));box(1,.04,.04,M.dark,tur,-.42,1.24,.9);
  /* flèche galbée, balancier, godet */
  const boom=grp(tur,-.35,.9,.9);
  prof([[-.2,.22],[.6,.52],[1.9,.8],[2.6,.58],[3.55,.18],[3.55,-.2],[2.6,.2],[1.9,.36],[.6,.04],[-.2,-.24]],.36,M.paint,boom);
  const stick=grp(boom,0,0,3.4);prof([[-.3,.24],[.6,.2],[2.45,.1],[2.45,-.12],[.6,-.18],[-.3,-.24]],.3,M.paint,stick);
  const buck=grp(stick,0,0,2.4);
  prof([[-.05,.16],[.2,.22],[.12,-.15],[.38,-.52],[.66,-.46],[.54,-.34],[.32,-.28],[.3,.02]],.74,M.dark,buck,.02);
  for(let i=-1;i<=1;i++)rbox(.1,.08,.22,M.steel,buck,i*.26,-.5,.66,.02).rotation.x=-.5;
  [[-.18],[.18]].forEach(([x])=>{const pv=cyl(.09,.09,.06,M.steel,16);pv.rotation.z=Math.PI/2;pv.position.set(x,0,0);stick.add(pv)});
  piston(tur,[-.35,.62,1.25],boom,[0,-.1,1.6],.085);
  piston(boom,[0,.62,1.9],stick,[0,.2,-.25],.075);
  piston(stick,[0,.22,.5],buck,[0,.2,.05],.06);
  return{g:ex,tracks:tr,tur,boom,stick,buck,cab};
 }
 /* ---------- camion benne ---------- */
 function truck(p){
  const tk=grp(p);rbox(6.2,.3,1.1,M.dark,tk,0,.75,0,.05);
  const cab=grp(tk,2.4,0,0);rbox(1.5,1.55,2.1,M.white,cab,0,1.8,0,.14);box(.05,.72,1.8,M.glass,cab,.75,2.12,0);[-1,1].forEach(s=>box(.9,.6,.04,M.glass,cab,.12,2.14,s*1.05));
  rbox(1.52,.22,2.12,M.paint,cab,0,1.1,0,.06);box(.1,.55,1.9,M.chrome,cab,.78,1.32,0);
  [-1,1].forEach(s=>{const l=new T.Mesh(new T.BoxGeometry(.05,.14,.26),M.lampW);l.position.set(.79,1.18,s*.78);cab.add(l);lights.push(l);box(.05,.3,.05,M.dark,cab,.6,2.45,s*1.16);box(.03,.22,.16,M.chrome,cab,.62,2.25,s*1.2)});
  const bc=new T.Mesh(new T.SphereGeometry(.08,12,8),M.lampO.clone());bc.position.set(-.2,2.63,0);cab.add(bc);beacons.push(bc);
  const dl=new T.Mesh(new T.PlaneGeometry(1,.24),logoM);dl.position.set(-.05,1.78,1.056);cab.add(dl);const dl2=dl.clone();dl2.position.z=-1.056;dl2.rotation.y=Math.PI;cab.add(dl2);
  const bed=grp(tk,-2.3,1.1,0);rbox(4,1.25,2.2,M.paint,bed,1.9,.65,0,.05);for(let i=0;i<5;i++)rbox(.07,1.2,2.26,M.paintD,bed,.2+i*.85,.65,0,.02);
  const wheels=[];[[2.4,1],[2.4,-1],[-.6,1],[-.6,-1],[-1.9,1],[-1.9,-1]].forEach(([x,z])=>{const w=grp(tk,x,.52,z);const ty=shadow(new T.Mesh(new T.TorusGeometry(.37,.16,16,32),M.rubber));w.add(ty);const rim=cyl(.25,.25,.3,M.steel,20);rim.rotation.x=Math.PI/2;w.add(rim);const hub=cyl(.09,.09,.34,M.chrome,12);hub.rotation.x=Math.PI/2;w.add(hub);wheels.push(w)});
  return{g:tk,bed,wheels};
 }
 /* ---------- trancheuse ---------- */
 function trencher(p){
  const t=grp(p);const tr=tracks(t,2.6,.5,.75,22);
  rbox(2.8,.95,1.7,M.paint,t,.1,1.05,0,.1);
  const cab=grp(t,.6,1.6,0);box(1,1.05,1.2,M.glass,cab,0,.5,0);rbox(1.08,.1,1.3,M.paint,cab,0,1.06,0,.04);[[-.45,.55],[-.45,-.55],[.45,.55],[.45,-.55]].forEach(([x,z])=>box(.05,1.05,.05,M.dark,cab,x,.5,z));
  const lg=new T.Mesh(new T.PlaneGeometry(1.3,.3),logoM);lg.position.set(.1,1.1,.856);t.add(lg);
  const bc=new T.Mesh(new T.SphereGeometry(.08,12,8),M.lampO.clone());bc.position.set(.6,2.76,0);t.add(bc);beacons.push(bc);
  const chain=grp(t,-1.4,.9,0);chain.rotation.z=-.85;rbox(2.8,.28,.22,M.dark,chain,-1.4,0,0,.05);const sp=cyl(.2,.2,.3,M.steel,16);sp.rotation.x=Math.PI/2;chain.add(sp);
  const teeth=[];for(let i=0;i<18;i++)teeth.push(rbox(.12,.18,.3,M.steel,chain,0,0,0,.02));
  return{g:t,tracks:tr,chain,teeth};
 }
 /* ---------- ouvrier ---------- */
 function worker(p,x,z,ry){
  const g=grp(p,x,0,z);g.rotation.y=ry;
  const lim=(r,h,m)=>shadow(new T.Mesh(new T.CapsuleGeometry(r,h,6,12),m));
  const lL=grp(g,-.1,.84,0),lR=grp(g,.1,.84,0);[lL,lR].forEach(l=>{const c=lim(.075,.56,M.pant);c.position.y=-.36;l.add(c);rbox(.16,.12,.27,M.boot,l,0,-.77,.04,.04)});
  const torso=lim(.2,.32,M.vest);torso.position.y=1.14;torso.scale.z=.66;g.add(torso);
  [1.03,1.22].forEach(y=>{const s=new T.Mesh(new T.CylinderGeometry(.205,.205,.045,20,1,true),M.refl);s.position.y=y;s.scale.z=.67;g.add(s)});
  const aL=grp(g,-.27,1.4,0),aR=grp(g,.27,1.4,0);[aL,aR].forEach(a=>{const c=lim(.06,.42,M.vest);c.position.y=-.28;a.add(c);const h=new T.Mesh(new T.SphereGeometry(.06,10,8),M.skin);h.position.y=-.58;a.add(h)});
  const h=shadow(new T.Mesh(new T.SphereGeometry(.13,18,14),M.skin));h.position.y=1.62;g.add(h);
  const hm=shadow(new T.Mesh(new T.SphereGeometry(.16,18,12,0,Math.PI*2,0,Math.PI/2),M.helmet));hm.position.y=1.66;g.add(hm);const brim=cyl(.19,.19,.02,M.helmet,20);brim.position.set(0,1.66,.03);g.add(brim);
  return{g,lL,lR,aL,aR};
 }
 /* ---------- signalisation et matériel ---------- */
 function cone(p,x,z){const g=grp(p,x,0,z);const c=cyl(.03,.22,.7,M.cone,20);c.position.y=.37;g.add(c);const b=cyl(.11,.15,.12,M.white,20);b.position.y=.42;g.add(b);rbox(.48,.05,.48,M.rubber,g,0,.025,0,.02);return g}
 function heapGeo(){const g=new T.SphereGeometry(1,40,22,0,Math.PI*2,0,Math.PI/2);const ps=g.attributes.position;const v=new T.Vector3();for(let i=0;i<ps.count;i++){v.fromBufferAttribute(ps,i);const n=1+.12*Math.sin(v.x*7+v.z*5)+.08*Math.sin(v.z*11+v.x*3)+(rnd()-.5)*.07;ps.setXYZ(i,v.x*n,v.y*n*(v.y>0.01?1:1),v.z*n)}g.computeVertexNormals();return g}
 function pipeStack(p,mat,ends,r=.2,len=6,rows=3){const g=grp(p);for(let rw=0;rw<rows;rw++)for(let i=0;i<rows+1-rw;i++){const c=cyl(r,r,len,mat,32);c.rotation.z=Math.PI/2;c.position.set(0,r+.12+rw*r*1.8,i*r*2.1+rw*r*1.05);g.add(c);[1,-1].forEach(s=>{const e=new T.Mesh(new T.RingGeometry(r*.78,r,32),ends);e.rotation.y=s*Math.PI/2;e.position.set(s*(len/2+.001),c.position.y,c.position.z);g.add(e)})}
  [-len/2+.6,len/2-.6].forEach(x=>rbox(.22,.12,(rows+1)*r*2.2,M.wood,g,x,.06,rows*r,.02));return g}
 return{T,M,tex,rnd,mesh,rbox,box,cyl,grp,prof,shadow,excavator,truck,trencher,worker,cone,heapGeo,pipeStack,pistons,beacons,lights,logoTex,logoM};
};
})();
