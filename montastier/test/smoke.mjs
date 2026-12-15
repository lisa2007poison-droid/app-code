// Test de fumée : sert dist/, remplace supabase-js par le faux client, parcourt les vues, capture les erreurs.
// node test/smoke.mjs [dossier_captures]   (Playwright requis)
import {createRequire} from 'node:module';
const req=createRequire(import.meta.url);let pw;try{pw=req('playwright')}catch(e){pw=req(req.resolve('playwright',{paths:(process.env.NODE_PATH||'').split(':').concat(['/opt/node-tools/node_modules'])}))}
const {chromium}=pw;
import http from 'node:http';import {readFileSync,existsSync,mkdirSync} from 'node:fs';import {extname,join} from 'node:path';
const root=new URL('../dist/',import.meta.url).pathname,out=process.argv[2]||'test-shots';mkdirSync(out,{recursive:true});
const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=join(root,p);if(!existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mime[extname(f)]||'application/octet-stream'});r.end(readFileSync(f))}).listen(8765);
const mock=readFileSync(new URL('./mock-supabase.js',import.meta.url),'utf8');
const views=(process.env.VIEWS||'accueil,chantiers,plan,lineaire,fournitures,parametres').split(',');
const sizes=JSON.parse(process.env.SIZES||'[{"n":"desktop","w":1440,"h":900},{"n":"mobile","w":390,"h":844,"m":1}]');
const errors=[];
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist']});
for(const s of sizes){
 const ctx=await browser.newContext({viewport:{width:s.w,height:s.h},deviceScaleFactor:+(process.env.DPR||1),isMobile:!!s.m,hasTouch:!!s.m,colorScheme:'dark'});
 await ctx.route(/supabase-js@.*supabase\.js$/,r=>r.fulfill({contentType:'text/javascript',body:mock}));
 await ctx.addInitScript(({theme,demo})=>{if(!localStorage.getItem('mt_supabase'))localStorage.setItem('mt_supabase',JSON.stringify({url:'https://exemple.supabase.co',key:'cle-anon'}));if(theme)localStorage.setItem('mt_theme',theme)},{theme:process.env.THEME||''});
 const page=await ctx.newPage();
 page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errors.push(`[${s.n}] ${m.type()}: ${m.text()}`)});
 page.on('pageerror',e=>errors.push(`[${s.n}] pageerror: ${e.message}\n${(e.stack||'').split('\n').slice(0,4).join('\n')}`));
 await page.goto('http://localhost:8765/index.html');
 await page.waitForTimeout(2500);
 if(process.env.DEMO!=='0')await page.evaluate(async()=>{if(!APP.S.chantiers.length){await APP.demo.load()}});
 await page.waitForTimeout(+(process.env.WAIT||7000));
 for(const v of views){
  await page.evaluate(v=>{APP.go(v);scrollTo(0,0)},v);await page.waitForTimeout(v==='accueil'?1500:2500);
  await page.screenshot({path:`${out}/${s.n}-${v}.png`});
  if(process.env.FULL)await page.screenshot({path:`${out}/${s.n}-${v}-full.png`,fullPage:true});
 }
 if(process.env.EXTRA){await page.evaluate(process.env.EXTRA).catch(e=>errors.push('[extra] '+e.message.split('\n')[0]));await page.waitForTimeout(+(process.env.EXTRA_WAIT||1500));await page.screenshot({path:`${out}/${s.n}-extra.png`})}
 await ctx.close();
}
await browser.close();srv.close();
console.log(errors.length?errors.join('\n'):'Aucune erreur console');
