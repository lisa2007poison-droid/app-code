// MONTASTIER — compile le site vitrine.
// Usage (depuis montastier/) : node build.mjs && node site/build.mjs
//   → site/dist/  : le site (index.html, config.js, assets/) + l'application dans site/dist/app/
import {readFileSync,writeFileSync,mkdirSync,copyFileSync,existsSync,readdirSync,statSync,unlinkSync} from 'node:fs';
const u=p=>new URL(p,import.meta.url);const r=p=>readFileSync(u(p),'utf8');
const js=['../src/js/models.js','src/scene.js','src/site.js'];
for(const f of js)if(/<\/script/i.test(r(f)))throw new Error('</script> interdit dans '+f);
const shim="window.APP=window.APP||{three:()=>window.APP._t||(window.APP._t=import('three')),addon:p=>import('three/addons/'+p)};";
const scripts=`<script>${shim}</script>\n`+js.map(f=>`<script>\n${r(f)}\n</script>`).join('\n');
const html=r('src/index.html').replace('/*@@CSS@@*/',()=>r('src/site.css')).replace('<!--@@SCRIPTS@@-->',()=>scripts);
const out=u('dist/');mkdirSync(out,{recursive:true});mkdirSync(u('dist/assets/'),{recursive:true});
writeFileSync(u('dist/index.html'),html);
copyFileSync(u('config.js'),u('dist/config.js'));
if(existsSync(u('../public/icon.svg')))copyFileSync(u('../public/icon.svg'),u('dist/icon.svg'));
// seuls les visuels réellement utilisés par la page sont livrés
const used=new Set([...html.matchAll(/assets\/([\w.-]+)/g)].map(m=>m[1]));
for(const f of readdirSync(u('assets/')))if(used.has(f))copyFileSync(u('assets/'+f),u('dist/assets/'+f));
for(const f of used)if(!existsSync(u('assets/'+f)))console.warn('Visuel manquant : assets/'+f);
for(const f of readdirSync(u('dist/assets/')))if(!used.has(f))unlinkSync(u('dist/assets/'+f));
// l'application, servie sous /app/
const copyDir=(a,b)=>{mkdirSync(b,{recursive:true});for(const f of readdirSync(a)){const s=new URL(f,a),d=new URL(f,b);statSync(s).isDirectory()?copyDir(new URL(f+'/',a),new URL(f+'/',b)):copyFileSync(s,d)}};
if(existsSync(u('../dist/index.html')))copyDir(u('../dist/'),u('dist/app/'));else console.warn('Application non compilée : lancez d\'abord « node build.mjs » dans montastier/.');
console.log(`Site : site/dist/index.html (${(html.length/1024).toFixed(0)} Ko) + ${used.size} visuels + app/`);
