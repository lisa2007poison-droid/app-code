/* MONTASTIER — site vitrine : la descente.
   Une rue de nuit en chantier ; au défilement, la chaussée devant nous s'effondre et révèle
   la coupe du sol : enrobé, grave, remblai, grillages avertisseurs, lit de sable et réseaux.
   Three.js r160 via APP.kit() / APP.workshop() (bibliothèque 3D partagée avec l'application). */
window.MTStage=async function(canvas,{quality=1,labels={},onStep=()=>{}}={}){
 const A=window.APP;const K=await A.kit();onStep('kit');
 const T=K.T,PI=Math.PI;
 const R=new T.WebGLRenderer({canvas,antialias:quality>0,powerPreference:'high-performance'});
 const DPR=Math.min(devicePixelRatio||1,quality>1?2:quality>0?1.5:1.25);R.setPixelRatio(DPR);
 R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.05;
 R.shadowMap.enabled=quality>0;R.shadowMap.type=T.PCFSoftShadowMap;
 const W=A.workshop(K,R),M=W.M,{grp,mesh,box,cyl}=W;
 const sc=new T.Scene();sc.background=new T.Color(0x05080d);sc.fog=new T.FogExp2(0x080c13,.03);
 const cam=new T.PerspectiveCamera(40,1,.05,600);

 /* ---------- éclairage d'ambiance nocturne (reflets) ---------- */
 {const envS=new T.Scene();envS.add(new T.Mesh(new T.SphereGeometry(50,24,12),new T.MeshBasicMaterial({color:0x0b1320,side:T.BackSide})));
  const em=(c,i)=>new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide});
  [[-8,22,-14,16,5,em(0xfff1d6,5)],[-30,9,6,7,3,em(0xffa64a,4)],[30,9,-12,7,3,em(0xffa64a,4)],[0,4,40,30,6,em(0x1c2740,1)]].forEach(([x,y,z,w,h,m])=>{const p=new T.Mesh(new T.PlaneGeometry(w,h),m);p.position.set(x,y,z);p.lookAt(0,0,0);envS.add(p)});
  const pm=new T.PMREMGenerator(R);sc.environment=pm.fromScene(envS,.04).texture;pm.dispose()}

 /* ---------- ciel ---------- */
 const sky=new T.Mesh(new T.SphereGeometry(420,32,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,
  vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 vP;void main(){float h=clamp(vP.y,-.2,1.);vec3 top=vec3(.006,.011,.026);vec3 hor=vec3(.05,.058,.085);vec3 c=mix(hor,top,smoothstep(-.02,.45,h));c+=vec3(.42,.2,.07)*exp(-max(h+.02,0.)*16.)*.32;gl_FragColor=vec4(c,1.);}'}));
 sky.renderOrder=-2;sc.add(sky);
 {const n=1400,p=new Float32Array(n*3);for(let i=0;i<n;i++){const u=Math.random()*2*PI,v=Math.acos(1-Math.random()*.95);p.set([Math.sin(v)*Math.cos(u)*400,Math.cos(v)*400,Math.sin(v)*Math.sin(u)*400],i*3)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));const st=new T.Points(g,new T.PointsMaterial({color:0xc9d6ff,size:1.3,sizeAttenuation:false,transparent:true,opacity:.75,fog:false,depthWrite:false}));st.renderOrder=-1;sky.add(st)}

 /* ---------- matériaux du sol (UV à l'échelle du monde) ---------- */
 const tint=(m,c)=>{const n=m.clone();n.color=new T.Color(c);return n};
 const MAT={
  asph:M.asph,patch:tint(M.asph,0x6d6f73),grave:M.gravel,remblai:tint(M.gravel,0xb59a7c),sable:M.sand,
  terre:M.soil,argile:tint(M.soil,0x8a6450),beton:M.concrete,herbe:tint(M.grass,0x5f6f52)
 };
 const TILE={asph:2.6,patch:2.6,grave:.7,remblai:.8,sable:.55,terre:1.4,argile:1.8,beton:1.2,herbe:2};
 let uvSeed=1;
 function slab(x0,x1,y0,y1,z0,z1,k,parent){
  const w=x1-x0,h=y1-y0,d=z1-z0,g=new T.BoxGeometry(w,h,d),uv=g.attributes.uv,t=TILE[k]||1;
  const dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];const ox=(uvSeed=(uvSeed*9301+49297)%233280)/233280,oy=((uvSeed*7)%1000)/1000;
  for(let f=0;f<6;f++)for(let i=0;i<4;i++){const j=f*4+i;uv.setXY(j,uv.getX(j)*dims[f][0]/t+ox,uv.getY(j)*dims[f][1]/t+oy)}
  const m=mesh(g,MAT[k],parent||sc,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2);m.castShadow=false;return m;
 }
 /* coupe type (m) : enrobé 8 cm, grave jusqu'à 45 cm, terrain naturel, argile au-delà de 3,2 m */
 const TX=1.2,Y={enrobe:-.08,grave:-.45,remblai:-.62,sable:-1.5,terre:-3.2,fond:-7};
 const ZC=0,ZOPEN0=-6,ZOPEN1=-16,ZFAR=-70;
 function street(z0,z1,parent,trench){
  // chaussée et trottoirs
  [[-14,-TX],[TX,14]].forEach(([a,b])=>{
   const cut=(x0,x1,k,y0,y1)=>{const l=Math.max(a,x0),r=Math.min(b,x1);if(r>l)slab(l,r,y0,y1,z0,z1,k,parent)};
   cut(-7,7,'asph',Y.enrobe,0);cut(-10,-7,'beton',Y.enrobe,.14);cut(7,10,'beton',Y.enrobe,.14);cut(-14,-10,'herbe',Y.grave,.1);cut(10,14,'herbe',Y.grave,.1);
   cut(-10,10,'grave',Y.grave,Y.enrobe);slab(a,b,Y.terre,Y.grave,z0,z1,'terre',parent);slab(a,b,Y.fond,Y.terre,z0,z1,'argile',parent);
  });
  if(trench==='solid'){slab(-TX,TX,Y.enrobe,0,z0,z1,'asph',parent);slab(-TX,TX,Y.grave,Y.enrobe,z0,z1,'grave',parent);slab(-TX,TX,Y.terre,Y.grave,z0,z1,'terre',parent);slab(-TX,TX,Y.fond,Y.terre,z0,z1,'argile',parent)}
  if(trench==='filled'){slab(-TX,TX,Y.enrobe,0,z0,z1,'patch',parent);slab(-TX,TX,Y.grave,Y.enrobe,z0,z1,'grave',parent);slab(-TX,TX,Y.remblai,Y.grave,z0,z1,'remblai',parent);slab(-TX,TX,Y.sable,Y.remblai,z0,z1,'sable',parent);slab(-TX,TX,Y.terre,Y.sable,z0,z1,'terre',parent);slab(-TX,TX,Y.fond,Y.terre,z0,z1,'argile',parent)}
  if(trench==='open'){slab(-TX,TX,Y.sable,-1.2,z0,z1,'sable',parent);slab(-TX,TX,Y.terre,Y.sable,z0,z1,'terre',parent);slab(-TX,TX,Y.fond,Y.terre,z0,z1,'argile',parent)}
  // bordures
  [-7,7].forEach(x=>{const b=box(.16,.2,z1-z0,MAT.beton,parent||sc,x+Math.sign(x)*.08,.05,(z0+z1)/2);b.castShadow=false});
 }
 street(ZOPEN0,ZC,null,'filled');street(ZOPEN1,ZOPEN0,null,'open');street(ZFAR,ZOPEN1,null,'solid');
 // la chaussée devant nous : elle s'effondre au défilement
 const front=grp(sc);street(0,30,front,'filled');

 /* marquages : ligne de rive, axe, piquetage à la bombe */
 const paint=new T.MeshStandardMaterial({color:0xe9e6dc,roughness:.75,polygonOffset:true,polygonOffsetFactor:-2});
 const spray=new T.MeshStandardMaterial({color:0xff6a13,roughness:.9,polygonOffset:true,polygonOffsetFactor:-2,emissive:0x3a1200});
 const sprayB=new T.MeshStandardMaterial({color:0x2f7be0,roughness:.9,polygonOffset:true,polygonOffsetFactor:-2,emissive:0x061430});
 const decal=(w,d,m,x,z,par)=>{const p=new T.Mesh(new T.PlaneGeometry(w,d),m);p.rotation.x=-PI/2;p.position.set(x,.003,z);p.receiveShadow=true;(par||sc).add(p);return p};
 [-6.6,6.6].forEach(x=>{decal(.15,ZC-ZFAR,paint,x,(ZC+ZFAR)/2);decal(.15,30,paint,x,15,front)});
 for(let z=ZOPEN1-2;z>ZFAR;z-=6)decal(.14,3,paint,-2.2,z);for(let z=2;z<30;z+=6)decal(.14,3,paint,-2.2,z,front);
 for(let z=ZOPEN1-.6;z>ZOPEN1-30;z-=1.1){decal(.08,.6,spray,-TX,z);decal(.08,.6,spray,TX,z)}
 for(let z=ZOPEN1-1.2;z>ZOPEN1-30;z-=2.4)decal(.06,.9,sprayB,.25,z);

 /* ---------- réseaux ---------- */
 const NET=[
  {k:'eu',x:-.62,y:-1.27,r:.16,c:0xb8642e,label:'assainissement'},
  {k:'eau',x:-.08,y:-1.06,r:.08,c:0x1f6fe0,label:'eau'},
  {k:'elec',x:.36,y:-.92,r:.055,c:0xd42a2a,n:3,dx:.14,label:'elec'},
  {k:'tel',x:.86,y:-.84,r:.045,c:0x1f9a4b,n:2,dx:.12,label:'tel'}
 ];
 const pipeM={};
 const disc=(mode)=>new T.ShaderMaterial({uniforms:{t:{value:0},mode:{value:mode}},fog:false,
  vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float t;uniform float mode;varying vec2 vU;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  void main(){vec2 p=vU*2.-1.;float r=length(p);vec3 c=vec3(.025,.028,.032);
   if(mode<.5){ /* eau sous pression : pleine, reflets mouvants */
    float w=sin(p.x*7.+t*1.7)*.5+sin(p.y*9.-t*1.3)*.5;c=mix(vec3(.02,.12,.38),vec3(.12,.5,.95),.35+.25*w-.3*r);c+=vec3(.5,.8,1.)*pow(max(0.,1.-length(p-vec2(-.3,.35))*2.2),3.)*.6;}
   else if(mode<1.5){ /* eaux usées : écoulement gravitaire, remplissage partiel */
    float lvl=-.25+.04*sin(p.x*6.+t*2.);if(p.y<lvl){c=mix(vec3(.16,.1,.05),vec3(.32,.22,.1),.5+.5*sin(p.x*10.+t*1.2));}else{c=vec3(.02,.018,.016)+vec3(.05,.035,.02)*(1.-r);}}
   else if(mode<2.5){ /* gaine TPC : câble cuivre */
    c=vec3(.02,.02,.022);float d=length(p-vec2(.05,-.1));if(d<.55){c=vec3(.05);float k=0.;for(int i=0;i<3;i++){float a=float(i)*2.094+.4;k=max(k,1.-smoothstep(.14,.17,length(p-vec2(.05,-.1)-vec2(cos(a),sin(a))*.24)));}c=mix(c,vec3(.95,.48,.18)*(1.1+.25*sin(t*3.)),k);}}
   else { /* fourreau fibre : brins lumineux */
    c=vec3(.015,.02,.018);for(int i=0;i<10;i++){vec2 q=vec2(h(vec2(float(i),1.))-.5,h(vec2(float(i),7.))-.5)*1.1;float tw=.5+.5*sin(t*(2.+h(vec2(float(i)))*5.)+float(i));c+=vec3(.35,1.,.55)*(1.-smoothstep(.0,.09,length(p-q)))*(.4+1.4*tw);}}
   gl_FragColor=vec4(c,1.);}`});
 const DISC={eu:disc(1),eau:disc(0),elec:disc(2),tel:disc(3)};
 const flows=[];
 NET.forEach(n=>{
  const m=new T.MeshPhysicalMaterial({color:n.c,roughness:.32,clearcoat:.6,clearcoatRoughness:.25,envMapIntensity:.8});pipeM[n.k]=m;
  for(let i=0;i<(n.n||1);i++){
   const x=n.x+i*(n.dx||0);
   const tube=mesh(new T.CylinderGeometry(n.r,n.r,ZC-ZOPEN1,32,1,true),m,sc,x,n.y,(ZC+ZOPEN1)/2);tube.rotation.x=PI/2;
   // extrémités : anneau de paroi + intérieur animé, à la face de coupe (et sur la chaussée avant)
   [ZC+.004].forEach(z=>{const ring=new T.Mesh(new T.RingGeometry(n.r*.84,n.r,40),m);ring.position.set(x,n.y,z+.001);sc.add(ring);
    const d=new T.Mesh(new T.CircleGeometry(n.r*.84,40),DISC[n.k]);d.position.set(x,n.y,z);sc.add(d)});
   n.top=n.y+n.r;
   for(let j=0;j<(n.k==='tel'?6:n.k==='elec'?4:3);j++)flows.push({n,x,o:j/(n.k==='tel'?6:n.k==='elec'?4:3)});
  }
 });
 // le tronçon de la chaussée avant porte aussi les réseaux (même coupe, il s'effondre avec elle)
 NET.forEach(n=>{for(let i=0;i<(n.n||1);i++){const x=n.x+i*(n.dx||0);const tube=mesh(new T.CylinderGeometry(n.r,n.r,30,24,1,true),pipeM[n.k],front,x,n.y,15);tube.rotation.x=PI/2}});
 // grillages avertisseurs (couleur normalisée) au-dessus de chaque réseau
 const netTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.strokeStyle='#fff';g.lineWidth=7;g.beginPath();g.moveTo(0,0);g.lineTo(64,64);g.moveTo(64,0);g.lineTo(0,64);g.stroke();const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(5,40);return t})();
 const GR=[['eu',-.62,.42],['eau',-.08,.34],['elec',.5,.44],['tel',.92,.3]];
 const grillages=[];
 GR.forEach(([k,x,w])=>{const c=NET.find(n=>n.k===k).c;const m=new T.MeshStandardMaterial({color:c,alphaMap:netTex,transparent:true,alphaTest:.3,side:T.DoubleSide,roughness:.7,emissive:c,emissiveIntensity:.08});
  const g=new T.Mesh(new T.PlaneGeometry(w,ZC-ZOPEN0+.05),m);g.rotation.x=-PI/2;g.position.set(x,Y.remblai+.004,(ZC+ZOPEN0)/2);sc.add(g);
  const g2=g.clone();g2.position.z=(ZOPEN0-2.5);g2.scale.y=4/(ZC-ZOPEN0);g2.position.y=-1.19;sc.add(g2);
  const edge=new T.Mesh(new T.BoxGeometry(w,.012,.03),new T.MeshStandardMaterial({color:c,roughness:.6,emissive:c,emissiveIntensity:.15}));edge.position.set(x,Y.remblai+.004,ZC+.012);sc.add(edge);grillages.push(edge)});

 /* ombrage de la coupe : plus sombre sous la chaussée et en profondeur */
 {const c=document.createElement('canvas');c.width=4;c.height=256;const g=c.getContext('2d');const gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,'rgba(0,0,0,.55)');gr.addColorStop(.06,'rgba(0,0,0,.12)');gr.addColorStop(.5,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,.7)');g.fillStyle=gr;g.fillRect(0,0,4,256);
  const t=new T.CanvasTexture(c);const m=new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,fog:false});const ao=new T.Mesh(new T.PlaneGeometry(28,7),m);ao.position.set(0,-3.5,ZC+.0015);ao.renderOrder=2;sc.add(ao)}
 /* bords de la tranchée : ombre portée des parois sur la coupe */
 {const c=document.createElement('canvas');c.width=128;c.height=4;const g=c.getContext('2d');const gr=g.createLinearGradient(0,0,128,0);gr.addColorStop(0,'rgba(0,0,0,.55)');gr.addColorStop(.18,'rgba(0,0,0,.08)');gr.addColorStop(.82,'rgba(0,0,0,.08)');gr.addColorStop(1,'rgba(0,0,0,.55)');g.fillStyle=gr;g.fillRect(0,0,128,4);
  const t=new T.CanvasTexture(c);const sh=new T.Mesh(new T.PlaneGeometry(TX*2,Y.enrobe-Y.sable),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,fog:false}));sh.position.set(0,(Y.enrobe+Y.sable)/2,ZC+.0018);sh.renderOrder=3;sc.add(sh)}
 /* ---------- trait laser à la face de coupe ---------- */
 const laserM=new T.MeshBasicMaterial({color:new T.Color(0xff7a22).multiplyScalar(3),transparent:true,opacity:0,fog:false});
 const laser=new T.Mesh(new T.BoxGeometry(28,.012,.012),laserM);laser.position.set(0,.006,ZC+.01);sc.add(laser);

 /* ---------- chantier : engins, éclairage, signalisation ---------- */
 const ex=W.excavator(sc);ex.g.position.set(-3.4,0,-17.6);ex.g.rotation.y=PI/2;
 const tk=W.truck(sc);tk.g.position.set(4.6,0,-27);tk.g.rotation.y=-PI/2;
 const heap=mesh(W.heapGeo(),MAT.terre,sc,3.3,0,-12);heap.scale.set(1.5,.95,2.6);
 const stack=W.pipeStack(sc,M.blue,M.blueD,.16,5,3);stack.position.set(5.6,0,-5.5);stack.rotation.y=PI/2;
 const w1=W.worker(sc,.35,-9.2,PI*.85);w1.g.position.y=-1.2;const w2=W.worker(sc,2.3,-6.4,-PI*.7);
 const w3=W.worker(sc,-1.9,-14.2,PI*.25);
 for(let z=-5.2;z>-16;z-=2.2){W.cone(sc,1.85,z);W.cone(sc,-1.85,z)}
 for(let z=2;z<12;z+=2.5)W.cone(front,1.9,z);
 // barrières rouge et blanc
 const stripe=(()=>{const c=document.createElement('canvas');c.width=256;c.height=32;const g=c.getContext('2d');g.fillStyle='#f2f2ee';g.fillRect(0,0,256,32);g.fillStyle='#d3262b';for(let i=-2;i<12;i++){g.beginPath();g.moveTo(i*32,32);g.lineTo(i*32+16,0);g.lineTo(i*32+32,0);g.lineTo(i*32+16,32);g.fill()}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t})();
 const barM=new T.MeshStandardMaterial({map:stripe,roughness:.45,metalness:.1});
 [[-1.6,-6.6],[-1.6,-9.4],[-1.6,-12.2],[1.6,-13.6]].forEach(([x,z])=>{const g=grp(sc,x,0,z);box(.04,1,.04,M.steel,g,0,.5,-1.2);box(.04,1,.04,M.steel,g,0,.5,1.2);const b=box(.03,.22,2.5,barM,g,0,.82,0);b.material=barM;box(.03,.22,2.5,barM,g,0,.42,0)});

 // mât d'éclairage de chantier
 const tower=grp(sc,-5.6,0,-9.5);
 {const p=cyl(.07,.09,6.2,M.steel);p.position.y=3.1;tower.add(p);W.rbox(1.6,.5,1.2,M.paint,tower,0,.25,0,.05);
  const head=grp(tower,0,6.3,0);head.rotation.y=-.6;const lamp=new T.MeshStandardMaterial({color:0xffffff,emissive:0xfff3dc,emissiveIntensity:2.6});
  [[-.45,.25],[.45,.25],[-.45,-.25],[.45,-.25]].forEach(([x,y])=>{box(.8,.42,.12,M.dark,head,x,y,0);const f=new T.Mesh(new T.PlaneGeometry(.7,.34),lamp);f.position.set(x,y,.065);head.add(f)})}
 const spot=new T.SpotLight(0xfff0d8,420,40,.62,.55,1.6);spot.position.set(-5.6,6.4,-9.3);spot.target.position.set(.2,-.6,-11.5);sc.add(spot,spot.target);
 spot.castShadow=quality>0;spot.shadow.mapSize.set(quality>1?2048:1024,quality>1?2048:1024);spot.shadow.bias=-.0004;spot.shadow.normalBias=.02;spot.shadow.camera.near=1;spot.shadow.camera.far=40;

 // lampadaires (sodium) et façades
 const sodium=new T.MeshStandardMaterial({color:0xffe2b0,emissive:0xffb35e,emissiveIntensity:5});
 const poles=[];
 function lamp(x,z,par){const g=grp(par||sc,x,0,z);const p=cyl(.06,.09,7,M.dark);p.position.y=3.5;g.add(p);const arm=box(1.6,.07,.07,M.dark,g,-Math.sign(x)*.8,6.95,0);const h=new T.Mesh(new T.BoxGeometry(.6,.12,.28),M.dark);h.position.set(-Math.sign(x)*1.5,6.9,0);g.add(h);const bulb=new T.Mesh(new T.PlaneGeometry(.5,.2),sodium);bulb.rotation.x=PI/2;bulb.position.set(-Math.sign(x)*1.5,6.83,0);g.add(bulb);poles.push(g);return g}
 [-46,-28,-10].forEach(z=>lamp(9.4,z));[-37,-19].forEach(z=>lamp(-9.4,z));lamp(9.4,10,front);lamp(-9.4,20,front);
 const sodL=[];[[8,6.7,-10],[-8,6.7,-19],[8,6.7,-28]].forEach(p=>{const l=new T.PointLight(0xffa654,28,22,1.8);l.position.set(...p);sc.add(l);sodL.push(l)});
 const fl=new T.PointLight(0xffa654,24,20,1.8);fl.position.set(8,6.7,10);front.add(fl);
 {const facade=new T.MeshStandardMaterial({color:0x20232a,roughness:.85});const win=new T.MeshStandardMaterial({color:0xffd9a0,emissive:0xffb766,emissiveIntensity:1.6});
  const winGeo=new T.PlaneGeometry(.7,1);let n=0;const inst=new T.InstancedMesh(winGeo,win,420);const o=new T.Object3D();
  const rows=[[-17,1],[17,-1]];rows.forEach(([x,s])=>{for(let z=-80;z<34;){const w=6+Math.random()*6,h=6+Math.random()*7;const b=new T.Mesh(new T.BoxGeometry(6,h,w-.4),facade);b.position.set(x+s*-1+Math.sign(x)*2,h/2,z+w/2);b.receiveShadow=true;(z>=0?front:sc).add(b);
    for(let fy=1.6;fy<h-1;fy+=2.6)for(let fz=z+1;fz<z+w-1;fz+=1.9){if(Math.random()<.3&&n<420){o.position.set(x+s*-1+Math.sign(x)*2-Math.sign(x)*3.01,fy,fz);o.rotation.set(0,-Math.sign(x)*PI/2,0);o.updateMatrix();inst.setMatrixAt(n++,o.matrix)}}
    z+=w}});inst.count=n;sc.add(inst)}

 /* lumières de la lune et du ciel */
 const hemi=new T.HemisphereLight(0x2a3d63,0x120c08,.55);sc.add(hemi);
 const moon=new T.DirectionalLight(0x9db4ff,.32);moon.position.set(-30,40,-20);sc.add(moon);
 // gyrophares
 const beac=new T.PointLight(0xff7a00,0,9,2);beac.position.set(-3.4,3,-17.6);sc.add(beac);
 // lampe de travail qui accompagne la caméra sous terre
 const work=new T.SpotLight(0xffe9cf,0,14,.9,.9,1.6);sc.add(work,work.target);

 /* ---------- particules : poussière dans le faisceau, grains qui tombent de la coupe ---------- */
 const dust=(()=>{const n=quality>0?700:300,p=new Float32Array(n*3),v=new Float32Array(n);for(let i=0;i<n;i++){p.set([-3+Math.random()*6,Math.random()*5,-15+Math.random()*9],i*3);v[i]=.05+Math.random()*.15}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));const s=new T.Points(g,new T.PointsMaterial({color:0xffe7c4,size:.028,transparent:true,opacity:.55,depthWrite:false,blending:T.AdditiveBlending}));sc.add(s);return{s,p,v,n}})();
 const grains=(()=>{const n=quality>0?260:120,p=new Float32Array(n*3),v=new Float32Array(n);for(let i=0;i<n;i++){p.set([-1.4+Math.random()*2.8,-Math.random()*1.4,ZC+.03+Math.random()*.08],i*3);v[i]=Math.random()}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));const s=new T.Points(g,new T.PointsMaterial({color:0xd8c39a,size:.012,transparent:true,opacity:0,depthWrite:false}));sc.add(s);return{s,p,v,n}})();
 // impulsions le long des réseaux dans la tranchée ouverte
 const pulseTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.3,'rgba(255,255,255,.5)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
 flows.forEach(f=>{const col={eu:0xffa860,eau:0x6fb6ff,elec:0xff5a4a,tel:0x6dff9e}[f.n.k];f.sp=new T.Sprite(new T.SpriteMaterial({map:pulseTex,color:col,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.9}));const s=f.n.r*2.6;f.sp.scale.set(s,s,s);sc.add(f.sp);f.speed={eu:.5,eau:1.1,elec:3.2,tel:5.5}[f.n.k]});

 /* ---------- post-traitement ---------- */
 const comp=new K.EffectComposer(R);comp.addPass(new K.RenderPass(sc,cam));
 const bloom=new K.UnrealBloomPass(new T.Vector2(512,512),quality>0?.7:.5,.55,.82);comp.addPass(bloom);comp.addPass(new K.OutputPass());
 const grade=new K.ShaderPass({uniforms:{tDiffuse:{value:null},t:{value:0},v:{value:.9}},vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform sampler2D tDiffuse;uniform float t;uniform float v;varying vec2 vU;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){vec2 d=vU-.5;float r=dot(d,d);vec3 c;c.r=texture2D(tDiffuse,vU+d*.0018).r;c.g=texture2D(tDiffuse,vU).g;c.b=texture2D(tDiffuse,vU-d*.0018).b;c*=1.-r*v;c+=(h(vU*vec2(913.,577.)+t)-.5)*.035;gl_FragColor=vec4(c,1.);}'});
 comp.addPass(grade);

 /* ---------- trajectoire de caméra, pilotée par le défilement ---------- */
 const V=(x,y,z)=>new T.Vector3(x,y,z);
 const KEYS=[ // [p, position, cible]
  [0,  V(3.3,1.8,7.2),  V(-1.2,.7,-13)],
  [.14,V(5.4,4.3,6.8),V(0,0,-5)],
  [.3, V(3.6,1.4,6.6), V(.2,-.55,-1)],
  [.42,V(1.6,.05,3.3), V(.1,-.25,0)],
  [.56,V(1.25,-.38,2.45),V(.25,-.55,0)],
  [.72,V(.55,-.86,2.05),V(.22,-1.0,0)],
  [.86,V(-.4,-.92,2.0),V(.15,-1.02,-.2)],
  [1,  V(-1.7,-.62,2.9),V(.1,-.95,-.8)]
 ];
 const ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
 const camAt=(p,pos,look)=>{let i=0;while(i<KEYS.length-2&&p>KEYS[i+1][0])i++;const a=KEYS[i],b=KEYS[i+1];const u=ss(a[0],b[0],p);pos.lerpVectors(a[1],b[1],u);look.lerpVectors(a[2],b[2],u)};
 const LBL=[ // repères affichés à l'écran, avec la plage de progression où ils sont visibles
  ['enrobe',V(2.2,-.04,ZC),.36,.5],['grave',V(2.7,-.26,ZC),.36,.56],['grillage',V(1.07,Y.remblai,ZC+.02),.5,.7],
  ['sable',V(1.12,-1.4,ZC),.6,1.01],['eu',V(-.62,-1.27,ZC),.7,1.01],['eau',V(-.08,-1.06,ZC),.7,1.01],['elec',V(.5,-.92,ZC),.7,1.01],['tel',V(.92,-.84,ZC),.7,1.01]
 ].filter(l=>labels[l[0]]);

 /* ---------- boucle ---------- */
 let target=0,prog=0,run=true,visible=true,last=performance.now(),el=0,frames=0,fpsT=0;
 const ptr=new T.Vector2(),ptrS=new T.Vector2();const pos=new T.Vector3(),look=new T.Vector3(),tmp=new T.Vector3();
 const K2=[[0,0,-.5,1.0,-.4],[1.4,0,.25,1.6,.3],[2.6,0,.2,2.2,1.2],[3.6,0,-.5,1.4,1.4],[5,-1.9,-.5,1.4,1.3],[5.8,-1.9,-.4,1.2,-.6],[7.2,0,-.5,1.0,-.4]];
 const ease=x=>x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2;
 function size(){const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight;R.setSize(w,h,false);comp.setSize(w,h);cam.aspect=w/h;cam.fov=w/h<.8?56:w/h<1.2?48:40;if(w/h>1.2)cam.setViewOffset(w,h,-w*.16,0,w,h);else cam.clearViewOffset();cam.updateProjectionMatrix()}
 new ResizeObserver(size).observe(canvas);size();
 function frame(now){
  if(!run)return;requestAnimationFrame(frame);if(!visible)return;
  const dt=Math.min((now-last)/1000,.05);last=now;el+=dt;
  frames++;fpsT+=dt;if(fpsT>2){const fps=frames/fpsT;frames=fpsT=0;if(fps<34&&R.getPixelRatio()>.8){R.setPixelRatio(Math.max(.8,R.getPixelRatio()-.25));size()}}
  prog+=(target-prog)*Math.min(1,dt*5);const p=prog;
  const u=ss(.24,.42,p),drop=ss(.06,.3,p);
  // la chaussée avant s'effondre
  front.position.set(0,-drop*drop*11,drop*2.5);front.visible=drop<.999;
  laserM.opacity=ss(.16,.3,p)*(1-ss(.5,.7,p)*.6)*(.85+.15*Math.sin(el*9));
  // caméra
  camAt(p,pos,look);ptrS.lerp(ptr,Math.min(1,dt*3));const k=1-u*.75;
  pos.x+=ptrS.x*.55*k;pos.y+=ptrS.y*.3*k+Math.sin(el*.6)*.04*(1-u);cam.position.copy(pos);cam.lookAt(look);
  sc.fog.density=.03*(1-u)+.006*u;hemi.intensity=.55*(1-u*.4);
  work.intensity=u*10;hemi.groundColor.setHex(u>.5?0x2a2018:0x120c08);R.toneMappingExposure=1.05-u*.18;work.position.copy(pos).add(tmp.set(.5,.55,.3));work.target.position.copy(look);
  // pelle : cycle de creusement
  const ct=el%7.2;let i=0;while(i<K2.length-2&&ct>K2[i+1][0])i++;const a=K2[i],b=K2[i+1],q=ease((ct-a[0])/(b[0]-a[0]));const L=j=>a[j]+(b[j]-a[j])*q;
  ex.tur.rotation.y=L(1);ex.boom.rotation.x=L(2);ex.stick.rotation.x=L(3);ex.buck.rotation.x=L(4);W.pistons.forEach(pi=>pi.update());
  w2.aR.rotation.x=-.4+Math.sin(el*1.3)*.25;w1.aL.rotation.x=-.9+Math.sin(el*2.1)*.3;w1.aR.rotation.x=-.9+Math.sin(el*2.1+1)*.3;
  // gyrophares
  const bl=(Math.sin(el*7)>0?1:0)*(.6+.4*Math.sin(el*21));W.beacons.forEach(b=>b.material.emissiveIntensity=2+bl*6);beac.intensity=bl*6*(1-u);
  W.lights.forEach(l=>l.material.emissiveIntensity=3);
  // poussière
  const dp=dust.p;for(let j=0;j<dust.n;j++){dp[j*3+1]+=dust.v[j]*dt*.4;dp[j*3]+=Math.sin(el*.3+j)*dt*.03;if(dp[j*3+1]>5)dp[j*3+1]=0}dust.s.geometry.attributes.position.needsUpdate=true;dust.s.material.opacity=.55*(1-u);
  // grains qui tombent de la coupe
  const gp=grains.p,go=ss(.3,.45,p);grains.s.material.opacity=go*.8;if(go>0){for(let j=0;j<grains.n;j++){grains.v[j]+=dt*.6;gp[j*3+1]-=grains.v[j]*dt;if(gp[j*3+1]<-1.5){gp[j*3+1]=-Math.random()*.1;grains.v[j]=Math.random()*.3;gp[j*3]=-1.4+Math.random()*2.8}}grains.s.geometry.attributes.position.needsUpdate=true}
  // impulsions
  flows.forEach(f=>{const span=ZOPEN0-ZOPEN1-.4;const z=ZOPEN1+.2+((f.o*span+el*f.speed)%span);f.sp.position.set(f.x,f.n.top+.01,z);f.sp.material.opacity=.9*(1-u*.7)});
  Object.values(DISC).forEach(d=>d.uniforms.t.value=el);grade.uniforms.t.value=el%10;grade.uniforms.v.value=.9+u*.25;
  sky.position.copy(cam.position);
  comp.render();
  // repères HTML
  const w=canvas.clientWidth,h=canvas.clientHeight;
  for(const [id,v,p0,p1] of LBL){const e=labels[id];const on=p>=p0&&p<=p1;tmp.copy(v).project(cam);const vis=on&&tmp.z<1&&Math.abs(tmp.x)<1.1&&Math.abs(tmp.y)<1.1;
   e.style.opacity=vis?1:0;if(vis)e.style.transform=`translate3d(${((tmp.x+1)/2*w).toFixed(1)}px,${((1-tmp.y)/2*h).toFixed(1)}px,0)`}
 }
 requestAnimationFrame(t=>{last=t;frame(t)});onStep('scene');
 return{
  set(p){target=Math.max(0,Math.min(1,p))},
  pointer(x,y){ptr.set(x,y)},
  visible(v){visible=v;if(v)last=performance.now()},
  get progress(){return prog},
  dispose(){run=false;R.dispose()}
 };
};
