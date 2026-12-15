// MONTASTIER — aperçu du site vitrine, publiable comme artefact claude.ai.
// Identique à site/dist/, avec un config.js d'aperçu (formulaire désactivé, lien vers l'aperçu de l'application).
// Usage (depuis montastier/) : node build.mjs && node site/build.mjs && node tools/apercu-site.mjs
import {readFileSync,writeFileSync,mkdirSync,copyFileSync,readdirSync,unlinkSync} from 'node:fs';
const u=p=>new URL('../'+p,import.meta.url);
let h=readFileSync(u('site/dist/index.html'),'utf8');
h=h.replace(/<title>[^<]*<\/title>/,m=>m+'\n<meta name="claude:search" content="Site vitrine d\'une entreprise de réseaux enterrés, terrassement et voirie, en version d\'aperçu. Une scène 3D de chantier de nuit s\'ouvre en coupe au défilement pour montrer les couches du sol et les réseaux, puis viennent les métiers, la méthode, le suivi de chantier et un formulaire de contact. Ambiance nocturne, couleurs de terre et orange de signalisation.">');
mkdirSync(u('site/apercu/assets/'),{recursive:true});
writeFileSync(u('site/apercu/index.html'),h);
writeFileSync(u('site/apercu/config.js'),"window.MONTASTIER_SITE={apercu:true,appUrl:'https://claude.ai/artifact/LVdwa66uyua3PBXXJRBukc',zone:'',email:''};\n");
copyFileSync(u('site/dist/icon.svg'),u('site/apercu/icon.svg'));
const keep=new Set(readdirSync(u('site/dist/assets/')));for(const f of readdirSync(u('site/apercu/assets/')))if(!keep.has(f))unlinkSync(u('site/apercu/assets/'+f));
for(const f of readdirSync(u('site/dist/assets/')))copyFileSync(u('site/dist/assets/'+f),u('site/apercu/assets/'+f));
console.log('Aperçu du site : site/apercu/ ('+readdirSync(u('site/apercu/assets/')).length+' visuels)');
