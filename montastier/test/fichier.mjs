import {createRequire} from 'node:module';const req=createRequire(import.meta.url);let pw;try{pw=req('playwright')}catch(e){pw=req(req.resolve('playwright',{paths:['/opt/node-tools/node_modules']}))}
// Ouvre le fichier unique depuis le disque (sans serveur ni Supabase) et lance le mode démonstration.
// node test/fichier.mjs [préfixe des captures] [largeur] [hauteur] [mobile]
const file=new URL('../MONTASTIER-application-complete.html',import.meta.url).pathname;const [out='test-shots/fichier',w,h,mob]=process.argv.slice(2);
const b=await pw.chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist']});
const p=await (await b.newContext({viewport:{width:+w||1280,height:+h||800},isMobile:!!mob,hasTouch:!!mob})).newPage();const errs=[];
p.on('console',m=>{if(m.type()==='error'&&!/GPU stall|sw\.js/.test(m.text()))errs.push(m.text().slice(0,200))});p.on('pageerror',e=>errs.push('pageerror '+e.message));
await p.goto('file://'+file);await p.waitForTimeout(5000);
await p.screenshot({path:out+'-1-setup.png'});
await p.click('[data-demo]');await p.waitForTimeout(12000);
const st=await p.evaluate(()=>({ready:APP.ready,me:APP.me&&APP.me.name,role:APP.me&&APP.me.role,ch:APP.S.chantiers.length,journal:APP.S.journal.length,sync:document.querySelector('#syncSide span')?.textContent,demo:APP.config().demo}));
await p.screenshot({path:out+'-2-app.png'});
await p.evaluate(()=>APP.go('chantiers'));await p.waitForTimeout(2500);await p.screenshot({path:out+'-3-chantiers.png'});
await p.reload();await p.waitForTimeout(8000);
const st2=await p.evaluate(()=>({ready:APP.ready,ch:APP.S.chantiers.length}));
const ok=st.ready&&st.ch===4&&st.demo&&st2.ch===4;console.log(ok?'OK   fichier ouvert depuis le disque → mode démonstration lancé':'ÉCHEC mode démonstration');console.log('après clic :',JSON.stringify(st));console.log('après rechargement :',JSON.stringify(st2));
console.log(errs.length?errs.join('\n'):'aucune erreur');await b.close();
