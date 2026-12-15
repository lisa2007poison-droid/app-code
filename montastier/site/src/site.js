/* MONTASTIER — site vitrine : chargement, défilement, descente 3D, interactions, formulaire */
{
const C=window.MONTASTIER_SITE||{};
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE=matchMedia('(hover:hover) and (pointer:fine)').matches;
const mobile=()=>innerWidth<760;
const G=window.gsap,ST=window.ScrollTrigger;
const ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const fmt=d=>(d<=0?'−':'')+Math.abs(d).toFixed(2).replace('.',',')+' m';
$('#year').textContent=new Date().getFullYear();

/* lien vers l'application (espace équipe) */
if(C.appUrl)$$('[data-app]').forEach(a=>a.href=C.appUrl);

/* ---------- chargement : progression réelle ---------- */
const ld={target:0,shown:0,done:false};
const bar=$('#ldBar'),pct=$('#ldPct');
const bump=v=>{ld.target=Math.max(ld.target,v)};
(function tick(){ld.shown+=(ld.target-ld.shown)*.12;pct.textContent=Math.round(ld.shown);bar.style.transform=`scaleX(${ld.shown/100})`;if(!ld.done)requestAnimationFrame(tick)})();
document.fonts&&document.fonts.ready.then(()=>bump(25));
if(!G||!ST){document.body.classList.remove('is-loading');$('#loader').remove();console.error('GSAP indisponible');}
else{
G.registerPlugin(ST);
bump(15);

/* ---------- défilement doux ---------- */
let lenis=null;
if(!RM&&window.Lenis){lenis=new Lenis({lerp:.1,smoothWheel:true,wheelMultiplier:.9});lenis.on('scroll',ST.update);G.ticker.add(t=>lenis.raf(t*1000));G.ticker.lagSmoothing(0);lenis.stop()}
const goTo=(t,o={})=>{const el=typeof t==='string'?$(t):t;if(lenis)lenis.scrollTo(el,{duration:o.d||1.6,offset:o.off||0,easing:x=>1-Math.pow(1-x,4)});else (typeof el==='number'?scrollTo(0,el):el.scrollIntoView())};
$$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{const id=a.getAttribute('href');if(id.length<2)return;const t=$(id);if(!t)return;e.preventDefault();closeMenu();
 if(a.hasAttribute('data-descend')&&stageST){goTo(stageST.start+(stageST.end-stageST.start)*.5,{d:2.6});return}
 if(id==='#haut'){goTo(0,{d:1.8});return}goTo(t)}));

/* ---------- titres : mots qui montent d'une couche ---------- */
$$('.split').forEach(h=>{h.innerHTML=h.textContent.trim().split(/\s+/).map(w=>`<span class="w"><span>${w}</span></span>`).join(' ')});
if(!RM)$$('.split').forEach(h=>G.from($$('.w>span',h),{yPercent:110,duration:1.1,ease:'expo.out',stagger:.045,scrollTrigger:{trigger:h,start:'top 84%',once:true}}));

/* ---------- bords des couches (profils irréguliers, différents à chaque section) ---------- */
let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
$$('.edge').forEach(svg=>{const sec=svg.parentElement;const col=getComputedStyle(sec).backgroundColor;const W=1440,H=90;let d=`M0 ${H} L0 ${40+rnd()*20}`;for(let x=0;x<=W;x+=40+rnd()*50){d+=` L${x.toFixed(0)} ${(26+rnd()*36).toFixed(1)}`}d+=` L${W} ${30+rnd()*24} L${W} ${H} Z`;
 svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.innerHTML=`<path d="${d}" fill="${col}"/>`;
 if(!RM)G.fromTo(svg,{yPercent:30},{yPercent:0,ease:'none',scrollTrigger:{trigger:sec,start:'top bottom',end:'top 40%',scrub:true}})});

/* ---------- mire de nivellement ---------- */
const gEl=$('#gauge'),gCur=$('#gCur'),gVal=$('#gVal'),gLay=$('#gLay'),gRule=$('#gRule');
const MAXD=2.6;
gRule.innerHTML=Array.from({length:6},(_,i)=>`<span style="top:${(i*.5/MAXD*100).toFixed(2)}%">${i?'−':''}${(i*.5).toFixed(1).replace('.',',')}</span>`).join('');
const DP=[[0,0],[.3,0],[.42,-.08],[.5,-.45],[.62,-.6],[.8,-1.1],[1,-1.5]];
const stageDepth=p=>{let i=0;while(i<DP.length-2&&p>DP[i+1][0])i++;const [a,da]=DP[i],[b,db]=DP[i+1];return da+(db-da)*Math.min(1,Math.max(0,(p-a)/(b-a)))};
const layerAt=d=>d>-.08?'Enrobé':d>-.45?'Grave':d>-.62?'Remblai':d>-1.5?'Lit de sable':'';
const secs=[['#reseaux',-1.5,-1.8,'Sable'],['#methode',-1.8,-2.2,'Argile'],['#suivi',-2.2,-2.6,'Nappe']].map(([s,a,b,n])=>({el:$(s),a,b,n}));
let stageST=null;
function gauge(){
 if(!stageST)return;
 let d=stageDepth(stageST.progress),name=layerAt(d),light=false,on=stageST.progress>.02;
 for(const s of secs){const r=s.el.getBoundingClientRect();const p=Math.min(1,Math.max(0,(innerHeight*.5-r.top)/r.height));if(r.top<innerHeight*.5){d=s.a+(s.b-s.a)*p;name=s.n;light=s.el.dataset.ground==='light'}}
 const c=$('#contact').getBoundingClientRect();if(c.top<innerHeight*.6)on=false;if(innerWidth<1024&&$('#reseaux').getBoundingClientRect().top<innerHeight*.5)on=false;
 gEl.classList.toggle('on',on);gEl.classList.toggle('light',light);
 gVal.textContent=fmt(d);gLay.textContent=name;
 if(innerWidth>=1024){const h=gRule.clientHeight;gCur.style.transform=`translate3d(0,${(-d/MAXD*h).toFixed(1)}px,0) translateY(-50%)`}else gCur.style.transform='none';
}
addEventListener('scroll',gauge,{passive:true});addEventListener('resize',gauge);

/* ---------- la descente : scène 3D pilotée par le défilement ---------- */
let stage=null,stageP=0;
const steps=$$('.step'),hero=$('#haut'),cue=$('.cue'),labels={};$$('[data-l]').forEach(e=>labels[e.dataset.l]=e);
const RANGES=[[.33,.5],[.5,.64],[.64,.8],[.8,1.01]];
function stageUI(p){
 stageP=p;const h=1-ss(.015,.075,p);
 hero.style.opacity=h;hero.style.transform=`translate3d(0,${(1-h)*-40}px,0)`;hero.style.visibility=h<.01?'hidden':'visible';if(cue)cue.style.opacity=h;
 steps.forEach((s,i)=>{const [a,b]=RANGES[i];const o=Math.min(ss(a,a+.04,p),1-ss(b-.04,b,p));s.style.opacity=o;s.style.visibility=o<.01?'hidden':'visible';s.style.transform=(mobile()?'':'translateY(-50%) ')+`translate3d(0,${(1-o)*(p<a+.04?24:-24)}px,0)`});
}
stageST=ST.create({trigger:'#descente',start:'top top',end:()=>'+='+Math.round(innerHeight*(mobile()?3.4:4.4)),pin:'#stage',scrub:true,anticipatePin:1,
 onUpdate:s=>{stage&&stage.set(s.progress);stageUI(s.progress);gauge()}});
stageUI(0);
const q=+(new URLSearchParams(location.search).get('q')??(mobile()?0:(navigator.hardwareConcurrency||4)>=8?2:1));
const stageReady=(async()=>{
 try{if(!window.MTStage)throw new Error('scène absente');
  stage=await window.MTStage($('#scene'),{quality:q,labels,onStep:k=>bump(k==='kit'?70:95)});
  stage.set(stageST.progress);bump(100);
  new IntersectionObserver(([e])=>stage.visible(e.isIntersecting),{rootMargin:'120px'}).observe($('#descente'));
  addEventListener('pointermove',e=>stage.pointer(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight*2-1)),{passive:true});
  document.addEventListener('visibilitychange',()=>stage.visible(!document.hidden));
 }catch(e){console.error(e);$('#scene').hidden=true;$('#fallback').hidden=false;bump(100)}
})();

/* ---------- méthode : la tranchée avance à l'horizontale ---------- */
const mm=G.matchMedia();
mm.add('(min-width:900px)',()=>{const track=$('#track');
 const dist=()=>Math.max(0,track.scrollWidth-innerWidth);
 const tw=G.to(track,{x:()=>-dist(),ease:'none',scrollTrigger:{trigger:'.meth-pin',start:'center center',end:()=>'+='+dist(),pin:true,scrub:.6,invalidateOnRefresh:true,
  onUpdate:s=>{$('#tape').style.transform=`scaleX(${s.progress})`;gauge()}}});
 return()=>tw.scrollTrigger&&tw.scrollTrigger.kill();
});

/* ---------- suivi : profondeur entre l'écran et le téléphone ---------- */
if(!RM){G.fromTo('.screen',{yPercent:8},{yPercent:-6,ease:'none',scrollTrigger:{trigger:'#suivi',start:'top bottom',end:'bottom top',scrub:true}});
 G.fromTo('.phone',{yPercent:34},{yPercent:-22,ease:'none',scrollTrigger:{trigger:'#suivi',start:'top bottom',end:'bottom top',scrub:true}});
 if(FINE){const dv=$('#devices');dv.addEventListener('pointermove',e=>{const r=dv.getBoundingClientRect();const px=(e.clientX-r.left)/r.width-.5,py=(e.clientY-r.top)/r.height-.5;G.to('.screen',{rotateY:px*5,rotateX:-py*4,duration:.8,ease:'power3.out'});G.to('.phone',{rotateY:px*9,rotateX:-py*7,x:px*14,duration:.8,ease:'power3.out'})});
  dv.addEventListener('pointerleave',()=>G.to('.screen,.phone',{rotateY:0,rotateX:0,x:0,duration:1,ease:'expo.out'}))}}

/* révélation : le trait laser, puis la chaussée s'ouvre en deux */
const reveal=()=>{if(ld.done)return;ld.done=true;pct.textContent='100';bar.style.transform='scaleX(1)';
 const tl=G.timeline({onComplete:()=>{$('#loader').remove();document.body.classList.remove('is-loading');lenis&&lenis.start()}});
 if(RM){tl.to('#loader',{opacity:0,duration:.3});return}
 tl.to('.ld-mark,.ld-pct',{opacity:0,duration:.35,ease:'power2.in'})
  .to('.ld-laser',{width:'100vw',duration:.55,ease:'expo.inOut'},'<.1')
  .to('.ld-laser',{opacity:0,duration:.2})
  .to('.ld-top',{yPercent:-101,duration:1.25,ease:'expo.inOut'},'<')
  .to('.ld-bot',{yPercent:101,duration:1.25,ease:'expo.inOut'},'<')
  .from('.hero-t .ln>span',{yPercent:110,duration:1.2,ease:'expo.out',stagger:.09},'-=.55')
  .from('.hero-p,.hero-a,.nav,.cue',{opacity:0,y:18,duration:.9,ease:'power3.out',stagger:.08},'-=.8');
};
Promise.race([stageReady,new Promise(r=>setTimeout(r,9000))]).then(()=>setTimeout(reveal,350));



/* ---------- navigation : masquée en descendant, claire sur fond clair ---------- */
const nav=$('#nav');let lastY=0;
addEventListener('scroll',()=>{const y=scrollY;nav.classList.toggle('solid',y>innerHeight*.6);if(!document.body.classList.contains('menu-open'))nav.classList.toggle('hide',y>lastY&&y>200);lastY=y},{passive:true});
$$('[data-ground="light"]').forEach(s=>ST.create({trigger:s,start:'top 60px',end:'bottom 60px',onToggle:e=>nav.classList.toggle('light',e.isActive)}));
['descente','reseaux','methode','suivi','contact'].forEach(id=>ST.create({trigger:'#'+id,start:'top center',end:'bottom center',onToggle:e=>{if(e.isActive)$$('.links a').forEach(a=>a.setAttribute('aria-current',a.getAttribute('href')==='#'+id))}}));

/* menu mobile : il s'ouvre comme une tranchée */
const burger=$('#burger'),menu=$('#menu');
function openMenu(){menu.hidden=false;burger.setAttribute('aria-expanded','true');document.body.classList.add('menu-open');lenis&&lenis.stop();if(!RM)G.fromTo(menu,{clipPath:'inset(0 0 100% 0)'},{clipPath:'inset(0 0 0% 0)',duration:.8,ease:'expo.inOut'});if(!RM)G.from($$('a',menu),{yPercent:60,opacity:0,stagger:.05,duration:.7,ease:'expo.out',delay:.25});$('a',menu).focus()}
function closeMenu(){if(menu.hidden)return;burger.setAttribute('aria-expanded','false');document.body.classList.remove('menu-open');lenis&&lenis.start();if(RM){menu.hidden=true;return}G.to(menu,{clipPath:'inset(100% 0 0 0)',duration:.6,ease:'expo.inOut',onComplete:()=>{menu.hidden=true}})}
burger.addEventListener('click',()=>menu.hidden?openMenu():closeMenu());
addEventListener('keydown',e=>{if(e.key==='Escape'){closeMenu()}});

/* ---------- réseaux : le matériel suit le pointeur ---------- */
const nets=$('#nets'),follow=$('#follow'),fImgs=$$('img',follow);
if(FINE&&follow){let cur=0,tx=0,ty=0,x=0,y=0,vx=0,shown=false,src='';
 const set=s=>{if(s===src)return;src=s;cur=1-cur;fImgs[cur].src=s;fImgs[cur].style.opacity=1;fImgs[1-cur].style.opacity=0};
 nets.addEventListener('pointermove',e=>{tx=e.clientX;ty=e.clientY;if(!shown){shown=true;x=tx;y=ty;G.to(follow,{opacity:1,scale:1,duration:.5,ease:'expo.out'})}});
 nets.addEventListener('pointerleave',()=>{shown=false;G.to(follow,{opacity:0,scale:.85,duration:.4,ease:'power2.out'})});
 $$('.net',nets).forEach(li=>li.addEventListener('pointerenter',()=>set(li.dataset.img)));
 G.ticker.add(()=>{const nx=x+(tx-x)*.14,ny=y+(ty-y)*.14;vx=nx-x;x=nx;y=ny;G.set(follow,{x:x+250,y,rotation:Math.max(-8,Math.min(8,vx*.4))})});
 G.set(follow,{xPercent:-50,yPercent:-50,x:-999,y:-999,scale:.85});
}

/* retour à la surface */
$('#surface').addEventListener('click',()=>goTo(0,{d:2.6}));
addEventListener('load',()=>ST.refresh());
window.__mt={get stage(){return stageST},lenis,get ready(){return ld.done}};
}

/* ---------- coordonnées configurées ---------- */
{const dl=$('#coords');const rows=[];const e=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 if(C.zone)rows.push(['Zone d\'intervention',e(C.zone)]);if(C.ville)rows.push(['Siège',e(C.ville)]);
 if(C.telephone)rows.push(['Téléphone',`<a href="tel:${e(C.telephone.replace(/[^\d+]/g,''))}">${e(C.telephone)}</a>`]);
 if(C.email)rows.push(['E-mail',`<a href="mailto:${e(C.email)}">${e(C.email)}</a>`]);
 dl.innerHTML=rows.map(([t,d])=>`<div><dt>${t}</dt><dd>${d}</dd></div>`).join('');dl.hidden=!rows.length}

/* ---------- formulaire de contact → Supabase (table « demandes ») ---------- */
{const f=$('#form'),st=$('#status'),send=$('#send');
 $$('#chips button').forEach(b=>b.addEventListener('click',()=>b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true')));
 const say=(m,k)=>{st.textContent=m;st.className='status '+(k||'')};
 f.addEventListener('submit',async e=>{e.preventDefault();
  const v=n=>f.elements[n].value.trim();
  const data={nom:v('nom'),organisme:v('organisme')||null,email:v('email'),telephone:v('telephone')||null,commune:v('commune')||null,message:v('message'),travaux:$$('#chips [aria-pressed=true]').map(b=>b.textContent)};
  $$('[aria-invalid]',f).forEach(x=>x.removeAttribute('aria-invalid'));
  const bad=[];if(data.nom.length<2)bad.push(['nom','votre nom']);if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email))bad.push(['email','une adresse e-mail valide']);if(data.message.length<10)bad.push(['message','quelques mots sur le projet (10 caractères au moins)']);
  if(bad.length){bad.forEach(([n])=>f.elements[n].setAttribute('aria-invalid','true'));f.elements[bad[0][0]].focus();say('Il manque '+bad.map(b=>b[1]).join(', ')+'.','err');return}
  if(v('site')){f.reset();return}
  if(C.apercu){say('Aperçu : l\'envoi est désactivé ici. Sur le site hébergé, cette demande part directement dans Supabase.','err');return}
  send.disabled=true;say('Envoi en cours…');
  try{
   if(C.supabaseUrl&&C.supabaseAnonKey){
    const r=await fetch(C.supabaseUrl.replace(/\/+$/,'')+'/rest/v1/demandes',{method:'POST',headers:{apikey:C.supabaseAnonKey,Authorization:'Bearer '+C.supabaseAnonKey,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify(data)});
    if(!r.ok){const t=await r.text().catch(()=>'');throw new Error(r.status===404?'la table « demandes » n\'existe pas encore dans Supabase (exécutez supabase/schema.sql)':'le serveur a répondu '+r.status+(t?' : '+t.slice(0,140):''))}
    say('Demande envoyée. Elle est arrivée dans l\'espace équipe de MONTASTIER ; nous vous répondons à '+data.email+'.','ok');f.reset();$$('#chips button').forEach(b=>b.setAttribute('aria-pressed','false'));
   }else if(C.email){
    const body=`${data.message}\n\nNom : ${data.nom}${data.organisme?'\nOrganisme : '+data.organisme:''}${data.telephone?'\nTéléphone : '+data.telephone:''}${data.commune?'\nCommune : '+data.commune:''}${data.travaux.length?'\nTravaux : '+data.travaux.join(', '):''}`;
    location.href=`mailto:${C.email}?subject=${encodeURIComponent('Demande de devis — '+(data.commune||data.nom))}&body=${encodeURIComponent(body)}`;
    say('Votre messagerie s\'ouvre avec la demande préremplie : il reste à l\'envoyer.','ok');
   }else throw new Error('le formulaire n\'est pas encore relié : renseignez Supabase ou une adresse e-mail dans config.js');
  }catch(err){say('Envoi impossible : '+(err.message==='Failed to fetch'?'pas de connexion au serveur, réessayez dans un instant':err.message)+'.','err')}
  finally{send.disabled=false}
 });
}
}
