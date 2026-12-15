// MONTASTIER — prépare les visuels du site vitrine :
//  - rendus 3D haute définition du studio de l'application (engins, réseaux, décors) ;
//  - captures réelles de l'application (avec le faux Supabase et les données de démonstration).
// Usage : node build.mjs && node tools/site-assets.mjs   →   site/assets/*.webp|jpg
// Vos propres photos peuvent remplacer n'importe quel fichier (même nom, même format).
import {createRequire} from 'node:module';
import http from 'node:http';import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';import {extname,join} from 'node:path';
const req=createRequire(import.meta.url);let pw;try{pw=req('playwright')}catch(e){pw=req(req.resolve('playwright',{paths:(process.env.NODE_PATH||'').split(':').concat(['/opt/node-tools/node_modules'])}))}
const root=new URL('../dist/',import.meta.url).pathname,out=new URL('../site/assets/',import.meta.url).pathname;mkdirSync(out,{recursive:true});
const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=join(root,p);if(!existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mime[extname(f)]||'application/octet-stream'});r.end(readFileSync(f))}).listen(8771);
const mock=readFileSync(new URL('../test/mock-supabase.js',import.meta.url),'utf8');
const browser=await pw.chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist']});
const only=(process.env.ONLY||'').split(',').filter(Boolean);
const want=k=>!only.length||only.includes(k);
async function open(w,h,dpr,mobile,theme){
 const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:dpr,isMobile:!!mobile,hasTouch:!!mobile,colorScheme:'dark'});
 await ctx.route(/supabase-js@.*supabase\.js$/,r=>r.fulfill({contentType:'text/javascript',body:mock}));
 await ctx.addInitScript(t=>{localStorage.setItem('mt_supabase',JSON.stringify({url:'https://exemple.supabase.co',key:'cle-anon'}));localStorage.setItem('mt_q3d','2');if(t)localStorage.setItem('mt_theme',t)},theme||'');
 const p=await ctx.newPage();p.on('pageerror',e=>console.error('pageerror',e.message));
 await p.goto('http://localhost:8771/index.html');await p.waitForTimeout(2500);
 await p.evaluate(async()=>{if(!APP.S.chantiers.length)await APP.demo.load()});await p.waitForTimeout(6000);
 return {ctx,p};
}
const save=(name,dataUrl)=>{const b=Buffer.from(dataUrl.split(',')[1],'base64');writeFileSync(out+name,b);console.log('écrit',name,(b.length/1024|0)+' Ko')};

/* 1. rendus du studio, à l'échelle 2 */
const RENDERS=['pelle','trancheuse','camion','forage','tranchee','pose','branchement','canalisations','gaines','regards','coffrets','grillages','vannes','bg:chantiers','bg:lineaire','bg:plan','bg:fournitures'];
{const {ctx,p}=await open(1200,800,1);
 for(const k of RENDERS){if(!want(k))continue;const url=await p.evaluate(async k=>APP.studio.render(k,2),k);if(!url){console.error('rendu vide',k);continue}
  const ext=url.startsWith('data:image/jpeg')?'jpg':url.startsWith('data:image/webp')?'webp':'png';save(`r-${k.replace('bg:','scene-')}.${ext}`,url)}
 await ctx.close()}

/* 2. captures réelles de l'application */
if(want('app')){
 const {ctx,p}=await open(1440,900,2);
 await p.evaluate(()=>{APP.hero3dMode&&APP.hero3dMode('nuit');APP.go('accueil');scrollTo(0,0)});await p.waitForTimeout(4000);
 save('app-accueil.png','data:image/png;base64,'+(await p.screenshot({type:'png'})).toString('base64'));
 await p.evaluate(()=>{APP.go('lineaire');scrollTo(0,0)});await p.waitForTimeout(4000);
 save('app-lineaire.png','data:image/png;base64,'+(await p.screenshot({type:'png'})).toString('base64'));
 await p.evaluate(()=>{APP.go('chantiers');scrollTo(0,0)});await p.waitForTimeout(3000);
 save('app-chantiers.png','data:image/png;base64,'+(await p.screenshot({type:'png'})).toString('base64'));
 await ctx.close();
 const m=await open(390,844,3,true);
 await m.p.evaluate(()=>{APP.go('lineaire');scrollTo(0,0)});await m.p.waitForTimeout(4000);
 save('app-mobile.png','data:image/png;base64,'+(await m.p.screenshot({type:'png'})).toString('base64'));
 await m.ctx.close();
}
await browser.close();srv.close();
