// Parcours interactif : vérifie que les fonctions clés marchent réellement (avec le faux Supabase de test).
// node test/parcours.mjs [dossier_captures]
import {createRequire} from 'node:module';
const req=createRequire(import.meta.url);let pw;try{pw=req('playwright')}catch(e){pw=req(req.resolve('playwright',{paths:(process.env.NODE_PATH||'').split(':').concat(['/opt/node-tools/node_modules'])}))}
const {chromium}=pw;
import http from 'node:http';import {readFileSync,existsSync,mkdirSync} from 'node:fs';import {extname,join} from 'node:path';
const root=new URL('../dist/',import.meta.url).pathname,out=process.argv[2]||'test-shots';mkdirSync(out,{recursive:true});
const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=join(root,p);if(!existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mime[extname(f)]||'application/octet-stream'});r.end(readFileSync(f))}).listen(8766);
const mock=readFileSync(new URL('./mock-supabase.js',import.meta.url),'utf8');
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist']});
const ctx=await browser.newContext({viewport:{width:1440,height:900},colorScheme:'dark',acceptDownloads:true});
await ctx.route(/supabase-js@.*supabase\.js$/,r=>r.fulfill({contentType:'text/javascript',body:mock}));
await ctx.addInitScript(()=>{if(!localStorage.getItem('mt_supabase'))localStorage.setItem('mt_supabase',JSON.stringify({url:'https://exemple.supabase.co',key:'cle-anon'}))});
const page=await ctx.newPage();const errors=[],results=[];
page.on('console',m=>{if(m.type()==='error'&&!/GPU stall/.test(m.text()))errors.push('console: '+m.text())});
page.on('pageerror',e=>errors.push('pageerror: '+e.message+'\n'+(e.stack||'').split('\n').slice(1,3).join('\n')));
const wait=ms=>page.waitForTimeout(ms);
const ok=(name,cond,info='')=>{results.push(`${cond?'OK  ':'ÉCHEC'} ${name}${info?' — '+info:''}`)};
const shot=n=>page.screenshot({path:`${out}/parcours-${n}.png`});
await page.goto('http://localhost:8766/index.html');await wait(2500);
await page.evaluate(async()=>{if(!APP.S.chantiers.length)await APP.demo.load()});await wait(4000);
ok('Données de démo chargées',await page.evaluate(()=>APP.S.chantiers.length>=4&&APP.S.journal.length>20),await page.evaluate(()=>APP.S.chantiers.length+' chantiers, '+APP.S.journal.length+' saisies'));

// Fiche chantier + onglets
const cid=await page.evaluate(()=>{const c=APP.S.chantiers.find(x=>x.statut==='En cours');APP.openChantier(c.id);return c.id});await wait(2500);await shot('fiche');
for(const t of await page.$$eval('#v-chantiers [data-tab]',b=>b.map(x=>x.dataset.tab))){await page.click(`#v-chantiers [data-tab="${t}"]`);await wait(600)}
ok('Fiche chantier et onglets',await page.evaluate(()=>!!document.querySelector('#v-chantiers [data-tab]')));

// Saisie du linéaire (modale) puis enregistrement
const n0=await page.evaluate(()=>APP.S.journal.length);
await page.evaluate(()=>APP.saisieLineaire({}));await wait(1200);await shot('saisie');
const filled=await page.evaluate(()=>{const m=document.querySelector('#modals .modal:last-child, #modals [role=dialog]:last-child')||document.querySelector('#modals');const sel=[...m.querySelectorAll('select')];sel.forEach(s=>{const o=[...s.options].find(o=>o.value);if(o&&!s.value){s.value=o.value;s.dispatchEvent(new Event('change',{bubbles:true}))}});const n=m.querySelector('input[type=number],input[inputmode=decimal]');if(n){n.value='12';n.dispatchEvent(new Event('input',{bubbles:true}))}return !!n});
await wait(300);
if(filled){await page.evaluate(()=>{const m=document.querySelector('#modals');const b=m.querySelector('[data-save]');b&&b.click()});await wait(1500)}
ok('Saisie du linéaire enregistrée',await page.evaluate(n0=>APP.S.journal.length===n0+1,n0),`${n0} → ${await page.evaluate(()=>APP.S.journal.length)}`);
await page.keyboard.press('Escape');await wait(400);

// Paramètres : toutes les sections
await page.evaluate(()=>APP.go('parametres'));await wait(1500);
for(const s of await page.$$eval('#v-parametres [data-sec]',b=>b.map(x=>x.dataset.sec))){await page.click(`#v-parametres [data-sec="${s}"]`);await wait(700);if(['utilisateurs','phototheque','droits','production','affichage'].includes(s))await shot('param-'+s)}
ok('Sections Paramètres sans erreur',!errors.length);

// Invitation d'un collègue
await page.click('#v-parametres [data-sec="utilisateurs"]');await wait(500);
await page.fill('[data-form=invite] [name=email]','chef.equipe@exemple.fr');await page.selectOption('[data-form=invite] [name=role]',"Chef d'équipe");
await page.click('[data-k=invite]').catch(()=>{});await wait(1200);
ok('Invitation enregistrée (table membres)',await page.evaluate(()=>APP.S.membres.some(m=>m.email==='chef.equipe@exemple.fr'&&m.role==="Chef d'équipe")));

// Demandes de contact du site vitrine
await page.evaluate(()=>APP.db.from('demandes').insert({id:'t1',created_at:new Date().toISOString(),nom:'Mairie test',email:'m@test.example',message:'Extension du réseau rue des Écoles',travaux:['Eau potable'],statut:'nouvelle'}));
await page.click('#v-parametres [data-sec="demandes"]');await wait(1200);await shot('param-demandes');
const nDem=await page.$$eval('.dem',x=>x.length);
await page.selectOption('[data-dst="t1"]','traitée');await wait(800);
ok('Demandes de contact : lecture et changement de statut',nDem===1&&await page.evaluate(async()=>{const r=await APP.db.from('demandes').select('*').eq('id','t1');return r.data[0].statut==='traitée'}),nDem+' demande(s)');

// Export Excel → téléchargement + archive Supabase Storage « exports »
await page.click('#v-parametres [data-sec="exports"]');await wait(800);
const dl1=page.waitForEvent('download',{timeout:60000}).catch(()=>null);
await page.click('[data-k=xlsx]');const d1=await dl1;await wait(1500);
ok('Export Excel téléchargé',!!d1,d1?d1.suggestedFilename():'aucun téléchargement (CDN xlsx inaccessible ?)');
const dl2=page.waitForEvent('download',{timeout:60000}).catch(()=>null);
await page.click('[data-k=pdf]');const d2=await dl2;await wait(1500);
ok('Rapport PDF téléchargé',!!d2,d2?d2.suggestedFilename():'aucun téléchargement (CDN jsPDF inaccessible ?)');
await page.click('[data-k=refreshExp]');await wait(1500);await shot('exports');
const arch=await page.evaluate(async()=>(await APP.storage.list('exports')).map(f=>f.name));
ok('Exports archivés dans Supabase Storage',arch.length>=1,arch.join(', '));

// Sauvegarde JSON
await page.click('#v-parametres [data-sec="sauvegardes"]');await wait(500);
const dl3=page.waitForEvent('download',{timeout:20000}).catch(()=>null);await page.click('[data-k=backup]');const d3=await dl3;
ok('Sauvegarde complète téléchargée',!!d3,d3?d3.suggestedFilename():'');

// Thème clair puis retour
await page.click('#v-parametres [data-sec="affichage"]');await wait(400);await page.click('[data-th=light]');await wait(800);
ok('Thème clair appliqué',await page.evaluate(()=>document.documentElement.dataset.theme==='light'));
await page.click('[data-th=dark]');await wait(400);

// Plan : vue 3D des réseaux enterrés
await page.evaluate(()=>APP.go('plan'));await wait(3000);
await page.click('#v-plan [data-k="3d"]');await wait(5000);await shot('plan3d');
ok('Vue 3D du plan ouverte',await page.evaluate(()=>!!document.querySelector('.v3d canvas')));
await page.keyboard.press('Escape');await wait(500);

// Recherche / palette de commandes
await page.keyboard.press('Control+k');await wait(700);await page.keyboard.type('lal');await wait(600);await shot('palette');
ok('Palette de commandes',await page.evaluate(()=>!!document.querySelector('.cmd')));
await page.keyboard.press('Escape');

// File d'attente : tout est parti vers Supabase
await wait(2500);
ok('File d\'attente vidée (tout est envoyé à Supabase)',await page.evaluate(()=>APP.queueInfo().n===0),'en attente : '+await page.evaluate(()=>APP.queueInfo().n));

console.log(results.join('\n'));
console.log(errors.length?'\nErreurs :\n'+errors.join('\n'):'\nAucune erreur JavaScript');
await browser.close();srv.close();
