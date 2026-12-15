// MONTASTIER — assemble les sources de src/ en une seule page autonome.
// Usage : node build.mjs   →   MONTASTIER-application-complete.html (+ dist/index.html pour l'hébergement)
import {readFileSync,writeFileSync,mkdirSync,copyFileSync,existsSync} from 'node:fs';
const r=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const SCRIPTS=['core','fx','auth','models','studio','accueil','chantiers','plan','lineaire','fournitures','parametres','demo'];
const skip=(process.env.MT_SKIP||'').split(',').filter(Boolean);
const css=['styles.css','views.css','modules.css'].filter(f=>existsSync(new URL('src/'+f,import.meta.url))).map(f=>r('src/'+f)).join('\n');
const sql=JSON.stringify(r('supabase/schema.sql')).replace(/<\//g,'<\\/');
let js='';
for(const s of SCRIPTS){if(skip.includes(s)||!existsSync(new URL(`src/js/${s}.js`,import.meta.url)))continue;
 let code=r(`src/js/${s}.js`);if(s==='auth')code=code.replace('/*@@SQL@@*/""',()=>sql);
 if(/<\/script/i.test(code))throw new Error(`</script> interdit dans ${s}.js`);
 js+=`<script>\n${code}\n</script>\n`;
 if(s==='core'){const mock=r('test/mock-supabase.js');if(/<\/script/i.test(mock))throw new Error('</script> interdit dans le client simulé');js+=`<script>\n/* client Supabase simulé : mode démonstration (données dans le navigateur) */\nAPP.mockSupabase=function(){\n${mock}\n};\n</script>\n`}}
const html=r('src/head.html').replace('/*@@CSS@@*/',()=>css)+'\n'+r('src/body.html').replace('<!--@@SVGDEFS@@-->',()=>r('src/svgdefs.html'))+js+'<script>APP.start();</script>\n</body>\n</html>\n';
writeFileSync(new URL('MONTASTIER-application-complete.html',import.meta.url),html);
mkdirSync(new URL('dist/',import.meta.url),{recursive:true});
writeFileSync(new URL('dist/index.html',import.meta.url),html);
for(const f of ['sw.js','manifest.webmanifest','icon.svg'])if(existsSync(new URL('public/'+f,import.meta.url)))copyFileSync(new URL('public/'+f,import.meta.url),new URL('dist/'+f,import.meta.url));
console.log(`OK — ${(html.length/1024).toFixed(0)} Ko`);
