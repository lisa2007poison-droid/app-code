/* MONTASTIER — effets : profondeur 3D des cartes, reflets, lumière au pointeur, apparitions, titres animés */
(()=>{
const A=APP;
const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.classList.contains('noanim');
/* titres découpés lettre par lettre (animés une seule fois par clé) */
const seen=new Set();
A.anim=k=>{if(seen.has(k))return false;seen.add(k);return true};
A.h1=(text,key)=>{const t=String(text??'');if(reduce())return A.esc(t);let n=0;
 return t.split(/(\s+)/).map(w=>/^\s+$/.test(w)?w:`<span style="display:inline-block;white-space:nowrap">${[...w].map(c=>`<span class="ch" style="animation-delay:${(n++)*28}ms">${A.esc(c)}</span>`).join('')}</span>`).join('')};

/* écriture différentielle : ne touche au DOM que si le contenu change (pas de clignotement, animations préservées) */
A.html=(node,h)=>{if(node&&node._h!==h){node._h=h;node.innerHTML=h;return true}return false};
/* visuel d'en-tête de page : photo de fond (photothèque, sinon rendu 3D) + objet 3D détouré */
A.pageArt=(ph,bgKey,objKey,photo)=>{if(!ph)return;A.headBg(ph,bgKey,photo||A.artURL('bg:'+bgKey));let a=ph.querySelector(':scope>.art');const h=A.art(objKey);const k=objKey+'|'+(A.illus(objKey)||A.studio.url(objKey));if(a&&a.dataset.k===k){a.style.display=ph.dataset.bg?'none':'';return}const t=document.createElement('div');t.innerHTML=h;const n=t.firstElementChild;n.dataset.k=k;n.style.display=ph.dataset.bg?'none':'';if(a)a.replaceWith(n);else ph.prepend(n)};

/* carte en profondeur : inclinaison, reflet spéculaire, parallaxe de l'image */
let raf=0,last=null;
document.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse')return;last=e;if(raf)return;
 raf=requestAnimationFrame(()=>{raf=0;const ev=last;const t=ev.target;if(!t||!t.closest)return;
  const lit=t.closest('.lit,.card3,.li,.fc,.kpi');
  if(lit){const r=lit.getBoundingClientRect();lit.style.setProperty('--mx',(ev.clientX-r.left)+'px');lit.style.setProperty('--my',(ev.clientY-r.top)+'px')}
  const c=t.closest('.card3,.fc');if(c&&!reduce()){const r=c.getBoundingClientRect();const px=(ev.clientX-r.left)/r.width,py=(ev.clientY-r.top)/r.height;
   c.style.setProperty('--ry',((px-.5)*12).toFixed(2)+'deg');c.style.setProperty('--rx',(-(py-.5)*9).toFixed(2)+'deg');c.style.setProperty('--gx',(px*100).toFixed(1)+'%');c.style.setProperty('--gy',(py*100).toFixed(1)+'%')}
  const mg=t.closest('.mag');if(mg&&!reduce()){const r=mg.getBoundingClientRect();mg.style.transform=`translate(${((ev.clientX-r.left)/r.width-.5)*10}px,${((ev.clientY-r.top)/r.height-.5)*8}px)`}
 });
});
document.addEventListener('pointerout',e=>{const t=e.target;if(!t.closest)return;
 const c=t.closest('.card3,.fc');if(c&&!c.contains(e.relatedTarget)){['--rx','--ry'].forEach(p=>c.style.removeProperty(p))}
 const mg=t.closest('.mag');if(mg&&!mg.contains(e.relatedTarget))mg.style.transform=''});
/* ondulation au toucher */
document.addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('.b,.chip,.kpi,.tabs button');if(!b||reduce())return;const r=b.getBoundingClientRect();const s=Math.max(r.width,r.height);
 const i=document.createElement('span');i.className='ripple';i.style.cssText=`width:${s}px;height:${s}px;left:${e.clientX-r.left-s/2}px;top:${e.clientY-r.top-s/2}px`;
 if(getComputedStyle(b).position==='static')b.style.position='relative';b.style.overflow='hidden';b.appendChild(i);setTimeout(()=>i.remove(),700)},{passive:true});
/* apparition au défilement */
const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}}),{rootMargin:'0px 0px -8% 0px'});
const scan=()=>A.$$('.reveal:not(.obs)').forEach(e=>{e.classList.add('obs');if(reduce())e.classList.add('in');else io.observe(e)});
A.onRefresh(scan);document.addEventListener('DOMContentLoaded',scan);setTimeout(scan,0);
/* défilement : l'accueil s'efface en profondeur */
addEventListener('scroll',()=>{const h=A.$('#hero');if(!h||A.view!=='accueil'||reduce())return;const y=scrollY,H=h.clientHeight;if(y>H)return;
 const ov=A.$('.ov',h);if(ov){ov.style.transform=`translateY(${y*.35}px)`;ov.style.opacity=String(Math.max(0,1-y/(H*.6)))}},{passive:true});
/* compteur animé */
const done={};
A.countUp=(el,to,d=0)=>{if(!el)return;const from=parseFloat(el.dataset.v||0);if(done[el.id]===to)return;done[el.id]=to;el.dataset.v=to;if(reduce()){el.textContent=A.num(to,d);return}const t0=performance.now(),D=1400;
 const f=t=>{const p=Math.min(1,(t-t0)/D),e=1-Math.pow(1-p,4);el.textContent=A.num(from+(to-from)*e,d);if(p<1)requestAnimationFrame(f)};requestAnimationFrame(f)};
})();
