// Test du site vitrine : sert site/dist/, fait défiler chaque section, capture, relève les erreurs.
// node test/site.mjs [dossier]   (Playwright requis) — SIZES, Q (qualité 3D) en option
import {createRequire} from 'node:module';
const req=createRequire(import.meta.url);let pw;try{pw=req('playwright')}catch(e){pw=req(req.resolve('playwright',{paths:(process.env.NODE_PATH||'').split(':').concat(['/opt/node-tools/node_modules'])}))}
import http from 'node:http';import {readFileSync,existsSync,mkdirSync} from 'node:fs';import {extname,join} from 'node:path';
const root=new URL('../site/dist/',import.meta.url).pathname,out=process.argv[2]||'test-shots';mkdirSync(out,{recursive:true});
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/manifest+json'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=join(root,p);if(!existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mime[extname(f)]||'application/octet-stream'});r.end(readFileSync(f))}).listen(8773);
const sizes=JSON.parse(process.env.SIZES||'[{"n":"d","w":1440,"h":900},{"n":"m","w":390,"h":844,"m":1}]');
const b=await pw.chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist']});
const errs=[];
for(const s of sizes){
 const ctx=await b.newContext({viewport:{width:s.w,height:s.h},isMobile:!!s.m,hasTouch:!!s.m,deviceScaleFactor:+(process.env.DPR||1)});const p=await ctx.newPage();
 p.on('console',m=>{if((m.type()==='error'||m.type()==='warning')&&!/GPU stall|ReadPixels/.test(m.text()))errs.push(`[${s.n}] ${m.type()}: ${m.text().slice(0,240)}`)});p.on('pageerror',e=>errs.push(`[${s.n}] pageerror: ${e.message}`));
 await p.goto('http://localhost:8773/'+(process.env.Q?'?q='+process.env.Q:''));await p.waitForTimeout(900);await p.screenshot({path:`${out}/${s.n}-00-loader.png`});
 await p.waitForFunction(()=>window.__mt&&__mt.ready,null,{timeout:60000}).catch(()=>errs.push(`[${s.n}] chargement > 60 s`));await p.waitForTimeout(3200);
 await p.screenshot({path:`${out}/${s.n}-01-hero.png`});
 const shot=async(name,y,w=2600)=>{await p.evaluate(y=>{if(__mt.lenis)__mt.lenis.scrollTo(y,{immediate:true});else scrollTo(0,y)},y);await p.waitForTimeout(w);await p.screenshot({path:`${out}/${s.n}-${name}.png`})};
 const st=await p.evaluate(()=>({a:__mt.stage.start,b:__mt.stage.end}));
 for(const v of (process.env.P||'.2,.4,.56,.72,.92').split(','))await shot('02-p'+v,st.a+(st.b-st.a)*+v,3400);
 const top=sel=>p.evaluate(sel=>{const e=document.querySelector(sel);return e.getBoundingClientRect().top+scrollY},sel);
 await shot('03-reseaux',await top('#reseaux')+40);
 if(!s.m){await p.mouse.move(s.w*.4,s.h*.55);await p.waitForTimeout(700);await p.mouse.move(s.w*.45,s.h*.6);await p.waitForTimeout(900);await p.screenshot({path:`${out}/${s.n}-03b-reseaux-hover.png`})}
 const m0=await top('#methode');await shot('04-methode',m0+40);
 const pinM=await p.evaluate(()=>{const t=ScrollTrigger.getAll().find(t=>t.pin&&t.pin.classList&&t.pin.classList.contains('meth-pin'));return t?{a:t.start,b:t.end}:null});
 if(pinM)await shot('04b-methode-mid',(pinM.a+pinM.b)/2);
 await shot('05-suivi',await top('#suivi')+60);
 await shot('06-contact',await top('#contact')-20);
 await shot('07-footer',await p.evaluate(()=>document.documentElement.scrollHeight));
 if(!s.m&&!process.env.NOFORM){ // formulaire → faux Supabase (API REST)
  const got=[];await ctx.route('**/fake-sb/rest/v1/demandes',r=>{got.push({h:r.request().headers(),b:r.request().postDataJSON()});r.fulfill({status:201,body:''})});
  await ctx.route('**/config.js',r=>r.fulfill({contentType:'text/javascript',body:"window.MONTASTIER_SITE={supabaseUrl:'http://localhost:8773/fake-sb',supabaseAnonKey:'cle-anon',appUrl:'app/',email:'contact@montastier.example',zone:'Zone à renseigner'}"}));
  await p.reload();await p.waitForFunction(()=>window.__mt&&__mt.ready,null,{timeout:60000});await p.waitForTimeout(1500);
  const y=await p.evaluate(()=>document.querySelector('#contact').getBoundingClientRect().top+scrollY);await p.evaluate(y=>__mt.lenis?__mt.lenis.scrollTo(y,{immediate:true}):scrollTo(0,y),y);await p.waitForTimeout(1500);
  await p.click('#send');await p.waitForTimeout(400);const e1=await p.textContent('#status');
  await p.fill('[name=nom]','Mairie de Test');await p.fill('[name=email]','mairie@test.example');await p.fill('[name=commune]','Testville');await p.fill('[name=message]','Renouvellement de conduite rue des Écoles');
  await p.click('#chips button:first-of-type');await p.click('#send');await p.waitForTimeout(1200);const e2=await p.textContent('#status');
  await p.screenshot({path:`${out}/${s.n}-08-form.png`});
  const ok=got.length===1&&got[0].b.nom==='Mairie de Test'&&got[0].b.travaux[0]==='Eau potable'&&got[0].h.apikey==='cle-anon'&&/return=minimal/.test(got[0].h.prefer||'');
  console.log('Formulaire vide :',e1);console.log('Envoi :',e2);console.log(ok?'OK   formulaire → Supabase (POST /rest/v1/demandes reçu, en-têtes et corps corrects)':'ÉCHEC formulaire → Supabase '+JSON.stringify(got));
 }
 await ctx.close();
}
console.log(errs.length?errs.join('\n'):'Aucune erreur console');await b.close();srv.close();
