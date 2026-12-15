// MONTASTIER — version d'aperçu (démonstration) publiable comme artefact claude.ai.
// Le cadre des artefacts bloque toute connexion vers Supabase et toute image distante :
// cette version embarque le faux client Supabase des tests (base, fichiers et connexion simulés
// dans le navigateur) et charge les données de démonstration. Ne jamais l'utiliser en production.
// Usage : node build.mjs && node tools/apercu.mjs   →   apercu/index.html
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const r=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
let h=r('dist/index.html');
const mock=r('test/mock-supabase.js');
if(/<\/script/i.test(mock))throw new Error('</script> interdit dans le faux client');
const rep=(a,b)=>{if(!h.includes(a))throw new Error('Motif introuvable : '+a.slice(0,60));h=h.replace(a,()=>b)};
rep("const MT_SUPABASE_URL='';","const MT_SUPABASE_URL='https://demo.supabase.co';");
rep("const MT_SUPABASE_ANON_KEY='';","const MT_SUPABASE_ANON_KEY='demo';");
rep('<link rel="manifest" href="manifest.webmanifest">','');
rep("if('serviceWorker' in navigator&&","if(false&&");
h=h.replace(/<title>[^<]*<\/title>/,()=>`<title>MONTASTIER – aperçu de démonstration</title>
<meta name="claude:search" content="Application de gestion de chantier pour les réseaux, travaux publics et VRD, en version de démonstration. On y suit des chantiers, un plan des réseaux, le linéaire posé et les fournitures, avec des données fictives. Interface sombre à effet de verre, accents orange de signalisation, scènes et rendus 3D.">`);
rep('</head>',`<style>
.demoRibbon{position:fixed;right:14px;bottom:14px;z-index:9990;pointer-events:none;font:650 11.5px/1.3 var(--f);color:#ffd2b0;background:rgba(10,15,24,.72);border:1px solid rgba(255,106,19,.4);padding:6px 11px;border-radius:999px;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}
@media(max-width:860px){.demoRibbon{right:auto;left:50%;transform:translateX(-50%);bottom:calc(96px + env(safe-area-inset-bottom));white-space:nowrap}}
</style>
<script>
try{if(!localStorage.getItem('mt_plan_base'))localStorage.setItem('mt_plan_base','grille')}catch(e){}
${mock}
</script>
</head>`);
rep('<script>APP.start();</script>',`<script>APP.start();
{const A=APP;const b=document.createElement('div');b.className='demoRibbon';b.textContent='Aperçu · Supabase simulé · données fictives';document.body.appendChild(b);
 setTimeout(()=>A.toast("Aperçu de démonstration : Supabase est simulé dans votre navigateur. Les fonds de carte et les téléchargements sont bloqués par le cadre de l'aperçu."),3000);
 let n=0;const f=()=>{if(++n>120)return;if(!A.ready||!A.me||!A.me.id||!A.can('chantiers','c'))return setTimeout(f,500);if(!A.S.chantiers.length&&!A.demo.count())A.demo.load();A.db.from('demandes').select('id').then(r=>{if(r.data&&!r.data.length)A.db.from('demandes').insert([{id:'d1',created_at:new Date(Date.now()-36e5*5).toISOString(),nom:'Mairie de Saint-Exemple',organisme:'Service technique',email:'technique@saint-exemple.example',commune:'Saint-Exemple',travaux:['Eau potable','Terrassement et voirie'],message:'Renouvellement de la conduite d’eau potable rue des Écoles, environ 320 m, avec reprise de 14 branchements. Travaux souhaités avant l’été.',statut:'nouvelle'},{id:'d2',created_at:new Date(Date.now()-864e5*2).toISOString(),nom:'Claire D.',email:'claire@exemple.example',commune:'Lalbenque',travaux:['Branchement particulier'],message:'Raccordement d’une maison neuve au réseau d’assainissement collectif.',statut:'en cours'}]).then(()=>{})})};setTimeout(f,800)}
</script>`);
// garde-fou : chaque script de la page doit être syntaxiquement valide
{const re=/<script(?![^>]*type="importmap")[^>]*>([\s\S]*?)<\/script>/g;let m,i=0;while((m=re.exec(h))){i++;try{new Function(m[1])}catch(e){throw new Error(`Script n°${i} invalide dans l'aperçu : ${e.message}`)}}}
mkdirSync(new URL('../apercu/',import.meta.url),{recursive:true});
writeFileSync(new URL('../apercu/index.html',import.meta.url),h);
console.log(`Aperçu : apercu/index.html (${(h.length/1024).toFixed(0)} Ko)`);
