/* MONTASTIER — Suivi du linéaire : saisie journalière, 4 états, calculs, graphiques, historique, coupe 3D */
(()=>{
const A=APP,esc=A.esc,num=A.num,ico=A.ico,I=A.I;
const ETATS=[['pose','Posé','#ff7a1a'],['remblai','Remblayé','#a0784f'],['controle','Contrôlé','#2f6fd6'],['reception','Réceptionné','#2e9d6c']];
A.ETATS_LIN=ETATS;
const lab=e=>(ETATS.find(x=>x[0]===e)||[0,e])[1];
const st={ch:'',res:'',from:'',to:'',hRoute:'',hEtat:'',hMax:40};
let built=false,el;

/* ---------- saisie journalière ---------- */
A.saisieLineaire=(pre={},id)=>{
 const base=id?{...A.get('journal',id)}:null;
 if(!A.can('journal',base?'u':'c')){A.toast('Saisie non autorisée pour votre profil','err');return}
 const v={date:A.today(),etat:'pose',...pre,...(base||{})};
 const routesOf=cid=>A.S.routes.filter(r=>!cid||r.chantierId===cid);
 const m=A.modal(base?'Modifier la saisie':'Saisie journalière du linéaire',`<form novalidate><div class="fgrid">
  <label class="f h" data-f="date"><span>Date *</span><input class="inp" type="date" name="date" value="${esc(v.date)}"><em hidden></em></label>
  <label class="f h" data-f="chantierId"><span>Chantier *</span><select class="inp" name="chantierId"><option value="">—</option>${A.S.chantiers.filter(c=>c.statut!=='Terminé'||c.id===v.chantierId).map(c=>`<option value="${esc(c.id)}"${c.id===v.chantierId?' selected':''}>${esc(c.nom)}</option>`).join('')}</select><em hidden></em></label>
  <label class="f" data-f="routeId"><span>Route / réseau *</span><select class="inp" name="routeId"></select><em hidden></em></label>
  <div class="f"><span>État *</span><div class="chips" data-et>${ETATS.map(([k,l,c])=>`<button type="button" class="chip" data-e="${k}" aria-pressed="${v.etat===k}" style="min-height:48px;flex:1 1 120px;${v.etat===k?`background:${c};border-color:${c};color:#fff`:''}">${l}</button>`).join('')}</div></div>
  <label class="f h" data-f="metres"><span>Mètres *</span><input class="inp" name="metres" inputmode="decimal" value="${esc(v.metres??'')}" style="font-size:24px;font-weight:700"><em hidden></em></label>
  <label class="f h" data-f="equipe"><span>Équipe</span><input class="inp" name="equipe" value="${esc(v.equipe||'')}" maxlength="120"><em hidden></em></label>
  <label class="f" data-f="observations"><span>Observations</span><textarea class="inp" name="observations" maxlength="2000">${esc(v.observations||'')}</textarea><em hidden></em></label>
  <div class="f" data-info style="background:var(--card2);border-radius:12px;padding:12px"></div>
 </div></form>`,{foot:`<button class="b d" data-close>Annuler</button><button class="b p" data-save>Enregistrer</button>`});
 let etat=v.etat;const f=A.$('form',m.el),selR=A.$('[name=routeId]',f),selC=A.$('[name=chantierId]',f);
 const fillR=()=>{selR.innerHTML='<option value="">—</option>'+routesOf(selC.value).map(r=>`<option value="${esc(r.id)}"${r.id===v.routeId?' selected':''}>${esc(r.nom)} · ${esc(r.reseau)}</option>`).join('')};
 const cum=(rid,e)=>A.S.journal.filter(j=>j.routeId===rid&&j.etat===e&&j.id!==id).reduce((a,j)=>a+(+j.metres||0),0);
 const info=()=>{const rid=selR.value;const box=A.$('[data-info]',f);if(!rid){box.innerHTML='<span style="color:var(--mut)">Choisissez une route pour voir le cumul.</span>';return}
  const r=A.get('routes',rid);const mv=Number(String(A.$('[name=metres]',f).value).replace(',','.'))||0;
  box.innerHTML=`<b>${esc(r.nom)}</b> — prévu ${num(r.longueur)} m<br>${ETATS.map(([k,l])=>{const c=cum(rid,k)+(k===etat?mv:0);return `${l} : <b>${num(c,1)} m</b>${k===etat&&mv?` (dont ${num(mv,1)} m aujourd'hui)`:''}`}).join(' · ')}<br>Restant à poser après saisie : <b>${num(Math.max(0,(+r.longueur||0)-cum(rid,'pose')-(etat==='pose'?mv:0)),1)} m</b>`};
 fillR();info();
 selC.onchange=()=>{fillR();info()};selR.onchange=()=>{const r=A.get('routes',selR.value);if(r&&!A.$('[name=equipe]',f).value)A.$('[name=equipe]',f).value=r.equipe||'';info()};
 A.$('[name=metres]',f).oninput=info;
 A.$('[data-et]',f).onclick=e=>{const b=e.target.closest('[data-e]');if(!b)return;etat=b.dataset.e;A.$$('[data-e]',f).forEach(x=>{const on=x.dataset.e===etat,c=ETATS.find(z=>z[0]===x.dataset.e)[2];x.setAttribute('aria-pressed',on);x.style.cssText=`min-height:48px;flex:1 1 120px;${on?`background:${c};border-color:${c};color:#fff`:''}`});info()};
 const save=async e=>{e&&e.preventDefault();
  const d=A.readForm(f,[{k:'date',t:'date',req:1},{k:'chantierId',t:'select',req:1},{k:'routeId',t:'select',req:1},{k:'metres',t:'number',req:1,min:0.01,max:100000},{k:'equipe'},{k:'observations',t:'textarea'}]);
  if(!d){A.toast('Corrigez les champs en rouge','err');return}
  if(d.date>A.today()){A.toast('La date ne peut pas être dans le futur','err');return}
  const r=A.get('routes',d.routeId);const order=['pose','remblai','controle','reception'],i=order.indexOf(etat);
  const after=k=>cum(d.routeId,k)+(k===etat?d.metres:0);
  if(i>0&&after(etat)>after(order[i-1])+1e-6){A.toast(`Impossible : ${lab(etat).toLowerCase()} cumulé (${num(after(etat),1)} m) dépasserait le ${lab(order[i-1]).toLowerCase()} (${num(after(order[i-1]),1)} m)`,'err');return}
  if(i<3&&base&&after(etat)<after(order[i+1])-1e-6){A.toast(`Impossible : le ${lab(order[i+1]).toLowerCase()} (${num(after(order[i+1]),1)} m) dépasserait alors le ${lab(etat).toLowerCase()}`,'err');return}
  if(etat==='pose'&&after('pose')>(+r.longueur||0)&&!await A.confirm(`Le posé cumulé (${num(after('pose'),1)} m) dépassera la longueur prévue de la route (${num(r.longueur)} m). Enregistrer quand même ?`,'Enregistrer'))return;
  const nid=await A.save('journal',id,{...d,etat,reseau:r.reseau},base);
  if(nid){m.close(true);A.toast(`${num(d.metres,1)} m ${lab(etat).toLowerCase()}s enregistrés`,'ok')}};
 f.addEventListener('submit',save);A.$('[data-save]',m.el).onclick=save;
};

/* ---------- page ---------- */
A.views.lineaire={show(e){el=e;if(!built)build();else coupe.resume()},render(){if(built)update()}};
function build(){
 built=true;
 el.innerHTML=` <div class="lhead"><div class="tx"><h1>${A.h1('Suivi du linéaire','lineaire')}</h1><p>Posé, remblayé, contrôlé et réceptionné, par route, réseau et chantier.</p>
  ${A.can('journal','c')?`<button class="b p big" data-saisie>${ico(I.plus)}Saisie du jour</button>`:''}
  <div class="gk" data-gk style="margin-top:18px"></div></div>
  <div class="coupe" data-coupe><canvas></canvas><div class="cap">Coupe type de tranchée · rendu 3D temps réel — glisser pour tourner</div></div></div>
 <div class="band">
  <div class="toolbar"><select class="inp" data-f="ch" style="max-width:280px"></select><select class="inp" data-f="res" style="max-width:200px"></select>
   <label style="display:flex;align-items:center;gap:6px;color:var(--mut);font-size:14px">Du <input class="inp" type="date" data-f="from" style="width:auto"></label>
   <label style="display:flex;align-items:center;gap:6px;color:var(--mut);font-size:14px">au <input class="inp" type="date" data-f="to" style="width:auto"></label>
   <button class="b d sm" data-reset>Réinitialiser</button></div>
  <div class="panel lit reveal"><h2>Avancement par route <span data-cnt></span></h2>
   <div class="legend">${ETATS.map(([k,l,c])=>`<span><i style="background:${c}"></i>${l}</span>`).join('')}<span><i style="background:#9aa5b1"></i>Restant</span></div>
   <div data-routes></div></div>
  <div class="grid2" style="margin-top:18px;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:18px">
   <div class="panel lit reveal"><h2>Cumul posé <span data-cs></span></h2><div class="fig" data-chart1><svg></svg></div></div>
   <div class="panel lit reveal"><h2>Mètres par jour <span>30 derniers jours de saisie</span></h2><div class="fig" data-chart2><svg></svg></div></div>
  </div>
  <div class="panel lit reveal" style="margin-top:18px"><h2>Historique détaillé <span data-hc></span></h2>
   <div class="toolbar"><select class="inp" data-h="route" style="max-width:280px"></select><select class="inp" data-h="etat" style="max-width:200px"><option value="">Tous les états</option>${ETATS.map(([k,l])=>`<option value="${k}">${l}</option>`).join('')}</select></div>
   <div data-hist></div></div>
 </div>`;
 el.addEventListener('click',onClick);el.addEventListener('change',onChange);el.addEventListener('input',e=>{if(e.target.matches('input[data-f]'))onChange(e)});
 new ResizeObserver(()=>charts()).observe(A.$('[data-chart1]',el));
 coupe.init(A.$('[data-coupe]',el));
 update();
}
function onChange(e){
 const f=e.target.dataset.f;if(f){st[f]=e.target.value;if(f==='ch')st.hRoute='';update()}
 const h=e.target.dataset.h;if(h){st[h==='route'?'hRoute':'hEtat']=e.target.value;st.hMax=40;update()}
}
async function onClick(e){
 if(e.target.closest('[data-saisie]'))A.saisieLineaire({chantierId:st.ch});
 if(e.target.closest('[data-reset]')){Object.assign(st,{ch:'',res:'',from:'',to:'',hRoute:'',hEtat:''});A.$$('[data-f]',el).forEach(i=>i.value='');update()}
 const r=e.target.closest('[data-rt]');if(r&&!e.target.closest('[data-qs]'))A.openRoute(r.dataset.rt);
 const q=e.target.closest('[data-qs]');if(q){const rt=A.get('routes',q.dataset.qs);A.saisieLineaire({chantierId:rt.chantierId,routeId:rt.id,equipe:rt.equipe||''})}
 const ed=e.target.closest('[data-je]');if(ed)A.saisieLineaire({},ed.dataset.je);
 const dl=e.target.closest('[data-jd]');if(dl){const j=A.get('journal',dl.dataset.jd);if(j&&await A.confirm(`Supprimer la saisie du ${A.fmtD(j.date)} (${num(j.metres,1)} m ${lab(j.etat).toLowerCase()}) ?`,'Supprimer'))A.remove('journal',j.id)}
 if(e.target.closest('[data-more]')){st.hMax+=60;update()}
}
const inPeriod=j=>(!st.from||j.date>=st.from)&&(!st.to||j.date<=st.to);
function routesF(){return A.S.routes.filter(r=>(!st.ch||r.chantierId===st.ch)&&(!st.res||r.reseau===st.res))}
function journalF(){const ids=new Set(routesF().map(r=>r.id));return A.S.journal.filter(j=>ids.has(j.routeId)&&inPeriod(j))}
function selects(){
 const sc=A.$('[data-f=ch]',el),sr=A.$('[data-f=res]',el),sh=A.$('[data-h=route]',el);
 const h1=`<option value="">Tous les chantiers</option>${A.S.chantiers.map(c=>`<option value="${esc(c.id)}"${st.ch===c.id?' selected':''}>${esc(c.nom)}</option>`).join('')}`;if(sc.dataset.c!==h1){sc.innerHTML=h1;sc.dataset.c=h1}
 const h2=`<option value="">Tous les réseaux</option>${A.RESEAUX().map(r=>`<option${st.res===r.nom?' selected':''}>${esc(r.nom)}</option>`).join('')}`;if(sr.dataset.c!==h2){sr.innerHTML=h2;sr.dataset.c=h2}
 const h3=`<option value="">Toutes les routes</option>${routesF().map(r=>`<option value="${esc(r.id)}"${st.hRoute===r.id?' selected':''}>${esc(r.nom)}</option>`).join('')}`;if(sh.dataset.c!==h3){sh.innerHTML=h3;sh.dataset.c=h3}
}
function update(){
 if(!el)return;selects();
 const R=routesF(),J=journalF();
 const tot={prevu:R.reduce((a,r)=>a+(+r.longueur||0),0)};ETATS.forEach(([k])=>tot[k]=J.filter(j=>j.etat===k).reduce((a,j)=>a+(+j.metres||0),0));
 const per=st.from||st.to;
 A.html(A.$('[data-gk]',el),`<div><b>${num(tot.prevu)} m</b><span>Linéaire prévu</span></div>${ETATS.map(([k,l])=>`<div><b>${num(tot[k])} m</b><span>${l}${per?' (période)':''}</span></div>`).join('')}${per?'':`<div><b>${num(Math.max(0,tot.prevu-tot.pose))} m</b><span>Restant à poser</span></div><div><b>${num(tot.prevu?tot.pose/tot.prevu*100:0,1)} %</b><span>Avancement</span></div>`}`);
 A.$('[data-cnt]',el).textContent=`${R.length} route(s)${per?' · calculs sur la période choisie':''}`;
 const box=A.$('[data-routes]',el);
 const bh=R.length?`<div class="scroll"><table class="t stack"><thead><tr><th>Route</th><th>Réseau · Ø · matériau</th><th>Équipe</th><th class="n">Prévu</th><th class="n">Posé</th><th class="n">Remblayé</th><th class="n">Contrôlé</th><th class="n">Réceptionné</th><th class="n">Restant</th><th class="n">%</th><th>Début</th><th>Dernière</th><th></th></tr></thead><tbody>${R.map(r=>{
  const jj=J.filter(j=>j.routeId===r.id);const s={prevu:+r.longueur||0};ETATS.forEach(([k])=>s[k]=jj.filter(j=>j.etat===k).reduce((a,j)=>a+(+j.metres||0),0));
  const all=A.routeStats(r.id);const pct=s.prevu?Math.min(100,s.pose/s.prevu*100):0;const ds=jj.map(j=>j.date).sort();
  const w=k=>s.prevu?Math.min(100,s[k]/s.prevu*100):0;const ch=A.get('chantiers',r.chantierId);
  return `<tr data-rt="${esc(r.id)}" data-open><td style="min-width:200px"><b>${esc(r.nom)}</b><div class="pipe" style="margin:6px 0 4px">${ETATS.map(([k,,c])=>`<i data-w="${w(k)}" style="background-color:${c}"></i>`).join('')}</div><br><small style="color:var(--mut)">${esc(ch?.nom||'')}</small>${r.observations?`<br><small style="color:var(--mut)">${esc(r.observations).slice(0,80)}</small>`:''}</td><td><span class="tag ${A.reseauCls(r.reseau)}">${esc(r.reseau)}</span> ${esc(r.diametre||'')} ${esc(r.materiau||'')}</td><td>${esc(r.equipe||'')}</td>
  <td class="n">${num(s.prevu)} m</td>${ETATS.map(([k])=>`<td class="n">${num(s[k])} m</td>`).join('')}<td class="n">${num(Math.max(0,s.prevu-s.pose))} m</td><td class="n"><b>${num(pct,1)} %</b></td><td>${A.fmtD(ds[0]||all.first)}</td><td>${A.fmtD(ds[ds.length-1]||all.last)}</td>
  <td>${A.can('journal','c')?`<button class="b d sm" data-qs="${esc(r.id)}" aria-label="Saisir sur ${esc(r.nom)}">${ico(I.plus)}Saisir</button>`:''}</td></tr>`}).join('')}</tbody></table></div>`:'<div class="empty">Aucune route pour ce filtre. Les routes se créent dans la fiche chantier.</div>';
 if(A.html(box,bh))
 requestAnimationFrame(()=>requestAnimationFrame(()=>A.$$('.pipe i',box).forEach(i=>i.style.width=i.dataset.w+'%')));
 charts();hist();
}
let chartKey='';
function charts(){
 if(!el)return;{const s1=A.$('[data-chart1] svg',el);const k=[s1.clientWidth,s1.clientHeight,st.ch,st.res,st.from,st.to,routesF().reduce((a,r)=>a+(+r.longueur||0),0),journalF().map(j=>j.id+j.metres+j.etat+j.date).join()].join('|');if(k===chartKey)return;chartKey=k}const J=journalF().filter(j=>j.etat==='pose').sort((a,b)=>a.date.localeCompare(b.date));
 const css=getComputedStyle(document.documentElement);const ink=css.getPropertyValue('--mut')||'#888',line=css.getPropertyValue('--line')||'#ddd';
 /* courbe de cumul */
 const s1=A.$('[data-chart1] svg',el),W=s1.clientWidth,H=s1.clientHeight;if(!W)return;
 const prevu=routesF().reduce((a,r)=>a+(+r.longueur||0),0);
 const byDay={};J.forEach(j=>byDay[j.date]=(byDay[j.date]||0)+(+j.metres||0));const days=Object.keys(byDay).sort();
 A.$('[data-cs]',el).textContent=days.length?`${A.fmtD(days[0])} → ${A.fmtD(days[days.length-1])}`:'';
 if(!days.length){s1.innerHTML=`<text x="${W/2}" y="${H/2}" text-anchor="middle" fill="${ink}" font-size="14">Aucune pose sur la période</text>`}else{
  let c=0;const pts=days.map(d=>[new Date(d+'T12:00').getTime(),c+=byDay[d]]);
  const t0=pts[0][0],t1=Math.max(pts[pts.length-1][0],t0+864e5),ymax=Math.max(prevu,c)*1.08||1;
  const pl=48,pr=12,pt=14,pb=28,X=t=>pl+(t-t0)/(t1-t0)*(W-pl-pr),Y=v=>pt+(1-v/ymax)*(H-pt-pb);
  const ticks=[0,.25,.5,.75,1].map(f=>ymax*f/1.08);
  const path=pts.map((p,i)=>`${i?'L':'M'}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join('');
  s1.innerHTML=`${ticks.map(v=>`<line x1="${pl}" x2="${W-pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="${line}"/><text x="${pl-6}" y="${Y(v)+4}" text-anchor="end" font-size="11" fill="${ink}">${W<520?num(v/1000,1)+'k':num(v)}</text>`).join('')}
   ${prevu?`<line x1="${pl}" x2="${W-pr}" y1="${Y(prevu)}" y2="${Y(prevu)}" stroke="#2e9d6c" stroke-dasharray="6 5" stroke-width="2"/><text x="${W-pr}" y="${Y(prevu)-6}" text-anchor="end" font-size="12" fill="#2e9d6c" font-weight="700">Prévu ${num(prevu)} m</text>`:''}
   <path d="${path}L${X(pts[pts.length-1][0])},${Y(0)}L${X(pts[0][0])},${Y(0)}Z" fill="#ff7a1a" opacity=".15"/>
   <path d="${path}" fill="none" stroke="#ff7a1a" stroke-width="3" stroke-linejoin="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"><animate attributeName="stroke-dashoffset" from="1" to="0" dur="1.2s" fill="freeze"/></path>
   <circle cx="${X(pts[pts.length-1][0])}" cy="${Y(c)}" r="5" fill="#ff7a1a"/><text x="${Math.min(X(pts[pts.length-1][0]),W-pr-4)}" y="${Y(c)-10}" text-anchor="end" font-size="13" font-weight="700" fill="currentColor">${num(c)} m</text>
   <text x="${pl}" y="${H-8}" font-size="11" fill="${ink}">${A.fmtD(days[0])}</text><text x="${W-pr}" y="${H-8}" text-anchor="end" font-size="11" fill="${ink}">${A.fmtD(days[days.length-1])}</text>`}
 /* barres journalières */
 const s2=A.$('[data-chart2] svg',el),W2=s2.clientWidth,H2=s2.clientHeight;
 const AJ=journalF();const dd={};AJ.forEach(j=>{dd[j.date]=dd[j.date]||{};dd[j.date][j.etat]=(dd[j.date][j.etat]||0)+(+j.metres||0)});
 const dk=Object.keys(dd).sort().slice(-30);
 if(!dk.length){s2.innerHTML=`<text x="${W2/2}" y="${H2/2}" text-anchor="middle" fill="${ink}" font-size="14">Aucune saisie</text>`;return}
 const mx=Math.max(...dk.map(d=>Object.values(dd[d]).reduce((a,b)=>a+b,0)))*1.1;
 const pl=40,pb=28,pt=10,bw=(W2-pl-8)/dk.length;
 s2.innerHTML=[0,.5,1].map(f=>`<line x1="${pl}" x2="${W2-8}" y1="${pt+(1-f)*(H2-pt-pb)}" y2="${pt+(1-f)*(H2-pt-pb)}" stroke="${line}"/><text x="${pl-6}" y="${pt+(1-f)*(H2-pt-pb)+4}" text-anchor="end" font-size="11" fill="${ink}">${num(mx*f/1.1)}</text>`).join('')+
  dk.map((d,i)=>{let y=H2-pb;return ETATS.map(([k,l,c])=>{const v=dd[d][k]||0;if(!v)return'';const h=v/mx*(H2-pt-pb);y-=h;return `<rect x="${pl+i*bw+bw*.15}" y="${y}" width="${Math.max(2,bw*.7)}" height="${h}" fill="${c}" rx="2"><title>${A.fmtD(d)} · ${l} : ${num(v,1)} m</title></rect>`}).join('')}).join('')+
  `<text x="${pl}" y="${H2-8}" font-size="11" fill="${ink}">${A.fmtD(dk[0])}</text><text x="${W2-8}" y="${H2-8}" text-anchor="end" font-size="11" fill="${ink}">${A.fmtD(dk[dk.length-1])}</text>`;
}
function hist(){
 const J=journalF().filter(j=>(!st.hRoute||j.routeId===st.hRoute)&&(!st.hEtat||j.etat===st.hEtat)).sort((a,b)=>b.date.localeCompare(a.date)||(b.createdAt||0)-(a.createdAt||0));
 A.$('[data-hc]',el).textContent=`${J.length} saisie(s) · ${num(J.reduce((a,j)=>a+(+j.metres||0),0),1)} m`;
 const shown=J.slice(0,st.hMax);let lastD='';
 A.$('[data-hist]',el).innerHTML=J.length?`<div class="scroll"><table class="t stack"><thead><tr><th>Date</th><th>Chantier</th><th>Route</th><th>Réseau</th><th>État</th><th class="n">Mètres</th><th>Équipe</th><th>Observations</th><th></th></tr></thead><tbody>${shown.map(j=>{const sep=j.date!==lastD;lastD=j.date;const c=(ETATS.find(x=>x[0]===j.etat)||[])[2]||'#888';
  return `<tr${sep?' style="border-top:2px solid var(--line)"':''}><td><b>${A.fmtD(j.date)}</b></td><td>${esc(A.get('chantiers',j.chantierId)?.nom||'')}</td><td>${esc(A.get('routes',j.routeId)?.nom||'(route supprimée)')}</td><td>${esc(j.reseau||'')}</td><td><span class="tag" style="background:${c}22;color:${c}">${lab(j.etat)}</span></td><td class="n"><b>${num(j.metres,1)} m</b></td><td>${esc(j.equipe||'')}</td><td>${esc(j.observations||'')}${j._pending?' <span class="tag or">en attente</span>':''}</td>
  <td style="white-space:nowrap">${A.can('journal','u')?`<button class="b d sm" data-je="${esc(j.id)}" aria-label="Modifier">${ico(I.edit)}</button>`:''} ${A.can('journal','d')?`<button class="b x sm" data-jd="${esc(j.id)}" aria-label="Supprimer">${ico(I.trash)}</button>`:''}</td></tr>`}).join('')}</tbody></table></div>${J.length>st.hMax?`<button class="b d" data-more style="margin-top:12px">Afficher plus (${J.length-st.hMax} restantes)</button>`:''}`:'<div class="empty">Aucune saisie pour ce filtre.</div>';
}

/* ---------- coupe 3D de tranchée ---------- */
const coupe=(()=>{
 let box,run=false,R,sc,cam,parts={},labels=[],t0=0,th=-.55,ph=.32,vis=true,ready=false;
 const LAYERS=[['terrain','Terrain naturel'],['tranchee','Tranchée'],['lit','Lit de pose (sable)'],['eau','Canalisation eau potable'],['elec','Gaines électriques'],['grillage','Grillages avertisseurs'],['remblai','Remblaiement']];
 function init(b){box=b;
  try{if(localStorage.getItem('mt_no3d')==='1'){box.innerHTML='<p style="padding:20px;color:#c3cfdd">Coupe 3D désactivée dans les paramètres.</p>';return}}catch(e){}
  A.kit().then(build3).catch(()=>{box.innerHTML='<p style="padding:20px;color:#c3cfdd">Coupe 3D indisponible (bibliothèque non chargée).</p>'})}
 function build3(K){
  const T=K.T,cv=A.$('canvas',box);
  R=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true});R.setPixelRatio(Math.min(devicePixelRatio,2));R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
  sc=new T.Scene();cam=new T.PerspectiveCamera(34,1,.1,100);const pmg=new T.PMREMGenerator(R);sc.environment=pmg.fromScene(new K.RoomEnvironment(),.04).texture;
  sc.add(new T.HemisphereLight(0xdfe9f3,0x4a3a2a,1.2));const sun=new T.DirectionalLight(0xfff0d8,3.4);sun.position.set(3,6,4);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.02;Object.assign(sun.shadow.camera,{left:-4,right:4,top:4,bottom:-4});sc.add(sun);
  const rim=new T.DirectionalLight(0xffb070,1.6);rim.position.set(-4,2,-5);sc.add(rim);
  const WS=A.workshop(K,R),WM=WS.M;
  const TX={0x7a5a3c:WM.soil,0x4f3a26:WM.soilD,0x6f8f45:WM.grass,0x6b4e33:WM.soilD,0x5c4029:WM.soilD,0xd9c08f:WM.sand,0x2f6fd6:WM.blue,0xd33b2f:WM.red};
  const M=(c,o={})=>{if(TX[c]&&!o.t)return TX[c];if(c===0x9a7b55){const g=WM.gravel.clone();g.transparent=true;g.opacity=o.t??1;return g}return new T.MeshPhysicalMaterial({color:c,roughness:o.r??.9,metalness:o.m??0,transparent:!!o.t,opacity:o.t??1,clearcoat:o.r!=null&&o.r<.6?.6:0})};
  const Lz=3.2,W=.8,D=1.2,side=1.3;
  const g=k=>{const x=new T.Group();sc.add(x);parts[k]=x;return x};
  const bx=(gr,w,h,d,m,x,y,z)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;gr.add(o);return o};
  /* sol en couches (terre végétale + sol) */
  const ter=g('terrain');
  [[-1,1],[1,1]].forEach(([s])=>{const cx=s*(W/2+side/2);bx(ter,side,D+.4,Lz,M(0x7a5a3c),cx,-(D+.4)/2,0);bx(ter,side,.18,Lz,M(0x4f3a26),cx,-.09+.001,0).scale.y=1.01;bx(ter,side,.04,Lz,M(0x6f8f45),cx,.02,0)});
  bx(ter,W+side*2,.4,Lz,M(0x6b4e33),0,-D-.2,0);
  /* tranchée : parois sombres */
  const tr=g('tranchee');bx(tr,.01,D,Lz,M(0x5c4029),-W/2+.006,-D/2,0);bx(tr,.01,D,Lz,M(0x5c4029),W/2-.006,-D/2,0);
  const lit=g('lit');bx(lit,W-.02,.15,Lz,M(0xd9c08f),0,-D+.075,0);
  const enrob=bx(lit,W-.02,.25,Lz,M(0xe3cfa3,{t:.55}),0,-D+.15+.125,0);
  const eau=g('eau');const p=new T.Mesh(new T.CylinderGeometry(.08,.08,Lz,28),M(0x2f6fd6,{r:.35}));p.rotation.x=Math.PI/2;p.position.set(-.15,-D+.15+.08,0);p.castShadow=true;eau.add(p);
  const pin=new T.Mesh(new T.CylinderGeometry(.068,.068,Lz+.01,24),M(0x0a1f45));pin.rotation.x=Math.PI/2;pin.position.copy(p.position);eau.add(pin);pin.scale.set(1,1,1);
  const elec=g('elec');[.12,.26].forEach(x=>{const c=new T.Mesh(new T.CylinderGeometry(.055,.055,Lz,20),M(0xd33b2f,{r:.5}));c.rotation.x=Math.PI/2;c.position.set(x,-D+.15+.055,0);c.castShadow=true;elec.add(c)});
  const gr=g('grillage');
  const tex=(col)=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.strokeStyle=col;x.lineWidth=5;for(let i=-64;i<128;i+=16){x.beginPath();x.moveTo(i,0);x.lineTo(i+64,64);x.stroke();x.beginPath();x.moveTo(i+64,0);x.lineTo(i,64);x.stroke()}const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(3,12);return t};
  const gm=(c)=>new T.MeshStandardMaterial({map:tex(c),transparent:true,alphaTest:.4,side:T.DoubleSide,roughness:.6});
  const g1=new T.Mesh(new T.PlaneGeometry(.3,Lz),gm('#2f6fd6'));g1.rotation.x=-Math.PI/2;g1.position.set(-.15,-D+.55,0);gr.add(g1);
  const g2=new T.Mesh(new T.PlaneGeometry(.3,Lz),gm('#d33b2f'));g2.rotation.x=-Math.PI/2;g2.position.set(.2,-D+.55,0);gr.add(g2);
  const rem=g('remblai');const rb=bx(rem,W-.02,D-.4,Lz,M(0x9a7b55,{t:.8}),0,-D+.4+(D-.4)/2,0);
  parts.enrob=enrob;parts.rb=rb;
  /* cotes */
  const lm=new T.LineBasicMaterial({color:0xffffff});const ln=(a,b)=>{const ge=new T.BufferGeometry().setFromPoints([new T.Vector3(...a),new T.Vector3(...b)]);sc.add(new T.Line(ge,lm))};
  ln([-W/2,.06,Lz/2+.05],[W/2,.06,Lz/2+.05]);ln([W/2+.08,0,Lz/2+.05],[W/2+.08,-D,Lz/2+.05]);
  /* étiquettes HTML */
  const pos={terrain:[-W/2-side*.7,-.3,Lz/2],tranchee:[-W/2,-.2,Lz/2],lit:[-.1,-D+.07,Lz/2],eau:[-.15,-D+.23,Lz/2],elec:[.19,-D+.2,Lz/2],grillage:[-.15,-D+.55,Lz/2],remblai:[0,-.35,Lz/2]};
  labels=LAYERS.map(([k,l])=>{const d=document.createElement('div');d.className='lbl';d.textContent=l;box.appendChild(d);return{k,d,p:new T.Vector3(...pos[k])}});
  const cot=[['0,80 m',[0,.14,Lz/2+.05]],['1,20 m',[W/2+.2,-D/2,Lz/2+.05]]].map(([t,p])=>{const d=document.createElement('div');d.className='lbl';d.style.transform='translate(-50%,-50%)';d.textContent=t;box.appendChild(d);return{d,p:new T.Vector3(...p),cote:1}});
  labels.push(...cot);
  const size=()=>{const w=box.clientWidth,h=box.clientHeight;if(!w)return;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()};new ResizeObserver(size).observe(box);size();
  let drag=null;cv.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY]});addEventListener('pointerup',()=>drag=null);
  cv.addEventListener('pointermove',e=>{if(!drag)return;th-=(e.clientX-drag[0])*.008;ph=Math.max(.05,Math.min(1.2,ph+(e.clientY-drag[1])*.005));drag=[e.clientX,e.clientY]});
  new IntersectionObserver(e=>{vis=e[0].isIntersecting;resume()}).observe(box);document.addEventListener('visibilitychange',resume);
  ready=true;resume();
 }
 const clamp=x=>Math.max(0,Math.min(1,x));
 function frame(t){
  if(!run)return;requestAnimationFrame(frame);
  const c=((t-t0)/1000)%14;
  /* séquence de chantier : lit → pose → enrobage → grillages → remblai → pause */
  parts.lit.scale.y=Math.max(.001,clamp(c/1.2));parts.lit.position.y=0;
  parts.eau.position.z=(1-clamp((c-1.2)/1.6))*-4;parts.eau.visible=c>1.2;
  parts.elec.position.z=(1-clamp((c-2.6)/1.4))*4;parts.elec.visible=c>2.6;
  parts.enrob.visible=c>4;parts.enrob.material.opacity=.55*clamp((c-4)/.8);
  parts.grillage.visible=c>5;parts.grillage.position.y=(1-clamp((c-5)/.8))*.4;
  const rr=clamp((c-6.2)/2);parts.rb.visible=rr>0;parts.rb.scale.y=Math.max(.001,rr);parts.rb.position.y=-1.2+.4+(1.2-.4)*rr/2;
  const vis={terrain:1,tranchee:1,lit:c>.4,eau:c>1.8,elec:c>3.2,grillage:c>5.4,remblai:c>7};
  const r=4.6*Math.max(1,Math.min(2.1,1.75/(cam.aspect||1.75)));cam.position.set(Math.sin(th)*Math.cos(ph)*r,Math.sin(ph)*r-.2,Math.cos(th)*Math.cos(ph)*r);cam.lookAt(0,-.55,.4);
  R.render(sc,cam);
  const w=box.clientWidth,h=box.clientHeight,small=w<480;
  labels.forEach(l=>{const v=l.p.clone().project(cam);l.d.style.left=((v.x+1)/2*w-(l.cote?0:22))+'px';l.d.style.top=((1-v.y)/2*h)+'px';l.d.style.opacity=l.cote?1:(vis[l.k]?1:0);l.d.style.fontSize=small?'11px':''});
 }
 function resume(){if(!ready)return;const on=A.view==='lineaire'&&vis&&!document.hidden;if(on&&!run){run=true;if(!t0)t0=performance.now();requestAnimationFrame(frame)}else if(!on)run=false}
 A.onRefresh(resume);
 return{init,resume};
})();
})();

