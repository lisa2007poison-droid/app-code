/* MONTASTIER — comptes Supabase : connexion, création de compte, lien magique, mot de passe oublié, configuration du projet */
(()=>{
const MT_FIXED=()=>{const c=APP.config();return !!(c&&c.fixed)};
const A=APP,esc=A.esc,ico=A.ico,I=A.I;
A.SQL=/*@@SQL@@*/"";
const logo=`<svg viewBox="0 0 40 40" aria-hidden="true"><use href="#mk"/></svg>`;
const redirect=()=>location.origin+location.pathname;
let root=null,mode='pwd';
function open(html,wide){
 document.body.classList.add('authing');A.go('accueil');
 root=A.$('#authRoot');root.innerHTML=`<div class="auth"><div class="veil"></div><div class="card ${wide?'wide':''}">${html}</div></div>`;
 return A.$('.card',root);
}
function close(){document.body.classList.remove('authing');if(root)root.innerHTML='';A.refresh();requestAnimationFrame(A.movePills)}
const msg=(c,t,cls)=>{const m=A.$('[data-msg]',c);m.hidden=!t;m.className='msg '+(cls||'');m.textContent=t||''};
const head=(t,s)=>`<div class="lg">${logo}<div><b>MONTASTIER</b><small>Réseaux · TP · VRD</small></div></div><h1>${t}</h1><p>${s}</p>`;
const frErr=e=>{const m=(e&&e.message)||'';return /Invalid login/i.test(m)?'E-mail ou mot de passe incorrect.':/Email not confirmed/i.test(m)?'Confirmez d\'abord votre adresse e-mail (lien reçu par e-mail).':/already registered|already exists/i.test(m)?'Un compte existe déjà avec cet e-mail : connectez-vous.':/Password should|at least/i.test(m)?'Mot de passe trop court (8 caractères minimum conseillés).':/rate limit|seconds/i.test(m)?'Trop de tentatives : patientez une minute.':/Signups not allowed/i.test(m)?'Les inscriptions sont fermées : demandez une invitation à votre administrateur.':/fetch|network/i.test(m)?'Supabase injoignable : vérifiez la connexion.':m||'Opération impossible.'};

A.auth={close,
 login(){
  const cfg=A.config()||{};
  const c=open(`${head('Connexion','Le pilotage de vos chantiers, synchronisé sur tous les appareils de l\'équipe.')}
   <div class="seg" role="tablist"><button data-m="pwd">Mot de passe</button><button data-m="link">Lien par e-mail</button><button data-m="new">Créer un compte</button></div>
   <form class="stack2" novalidate>
    <label class="f" data-only="new"><span>Nom et prénom</span><input class="inp" name="nom" autocomplete="name" maxlength="80"></label>
    <label class="f"><span>E-mail professionnel</span><input class="inp" name="email" type="email" autocomplete="email" required></label>
    <label class="f" data-only="pwd new"><span>Mot de passe</span><input class="inp" name="pwd" type="password" autocomplete="current-password" minlength="6"></label>
    <div class="msg" data-msg hidden></div>
    <button class="b p big" type="submit" data-go-btn>Se connecter</button>
   </form>
   ${cfg.demo?'<p class="demo-hint">Démonstration : saisissez n\'importe quel e-mail et mot de passe.</p>':''}<div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:10px"><button class="lnk" data-forgot>Mot de passe oublié ?</button>${cfg.fixed?'':`<button class="lnk" data-cfg style="color:#8d9bb0">Projet : ${esc((cfg.url||'').replace(/^https?:\/\//,'').split('.')[0])} · changer</button>`}</div>`);
  const f=A.$('form',c),btn=A.$('[data-go-btn]',c);
  const setMode=m=>{mode=m;A.$$('[data-m]',c).forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===m));A.$$('[data-only]',c).forEach(x=>x.hidden=!x.dataset.only.split(' ').includes(m));
   btn.textContent=m==='pwd'?'Se connecter':m==='link'?'Recevoir le lien de connexion':'Créer mon compte';A.$('[name=pwd]',c).autocomplete=m==='new'?'new-password':'current-password';msg(c,'')};
  setMode('pwd');
  c.addEventListener('click',e=>{const m=e.target.closest('[data-m]');if(m)setMode(m.dataset.m);
   if(e.target.closest('[data-cfg]'))A.auth.setup();
   if(e.target.closest('[data-forgot]')){const em=A.$('[name=email]',c).value.trim();if(!em){msg(c,'Saisissez votre e-mail, puis touchez « Mot de passe oublié ? ».','err');return}
    A.sb.auth.resetPasswordForEmail(em,{redirectTo:redirect()}).then(r=>msg(c,r.error?frErr(r.error):'E-mail envoyé : suivez le lien pour choisir un nouveau mot de passe.',r.error?'err':'ok'))}});
  f.addEventListener('submit',async e=>{e.preventDefault();
   const em=A.$('[name=email]',c).value.trim(),pw=A.$('[name=pwd]',c).value,nom=A.$('[name=nom]',c).value.trim();
   if(!/^\S+@\S+\.\S+$/.test(em)){msg(c,'Adresse e-mail invalide.','err');return}
   if(mode!=='link'&&pw.length<6){msg(c,'Mot de passe : 6 caractères minimum.','err');return}
   btn.disabled=true;const t=btn.textContent;btn.textContent='Patientez…';
   try{
    if(mode==='pwd'){const r=await A.sb.auth.signInWithPassword({email:em,password:pw});if(r.error)throw r.error;msg(c,'Connexion réussie.','ok')}
    if(mode==='link'){const r=await A.sb.auth.signInWithOtp({email:em,options:{emailRedirectTo:redirect()}});if(r.error)throw r.error;msg(c,'Lien envoyé à '+em+' : ouvrez-le sur cet appareil pour vous connecter.','ok')}
    if(mode==='new'){const r=await A.sb.auth.signUp({email:em,password:pw,options:{data:{nom},emailRedirectTo:redirect()}});if(r.error)throw r.error;
     msg(c,r.data.session?'Compte créé, bienvenue !':'Compte créé : confirmez votre adresse avec le lien reçu par e-mail, puis connectez-vous.','ok')}
   }catch(x){msg(c,frErr(x),'err');A.vibrate([10,40,10])}finally{btn.disabled=false;btn.textContent=t}});
  setTimeout(()=>A.$('[name=email]',c)?.focus(),400);
 },
 recovery(){
  const m=A.modal('Nouveau mot de passe',`<p>Choisissez le nouveau mot de passe de votre compte.</p><input class="inp" type="password" data-p autocomplete="new-password" minlength="8" placeholder="8 caractères minimum">`,{foot:`<button class="b p" data-y>Enregistrer</button>`});
  A.$('[data-y]',m.el).onclick=async()=>{const p=A.$('[data-p]',m.el).value;if(p.length<8){A.toast('8 caractères minimum','err');return}const r=await A.sb.auth.updateUser({password:p});if(r.error)A.toast(frErr(r.error),'err');else{m.close(true);A.toast('Mot de passe modifié','ok')}};
 },
 setup(){
  const cfg=A.config()||{};
  const c=open(`${head('Connecter Supabase','Base de données, photos, documents et exports de MONTASTIER sont hébergés dans votre projet Supabase.')}
   ${MT_FIXED()?'':`<div class="demo-cta"><b>Pas encore de projet Supabase ?</b><p>Lancez l'application tout de suite avec des chantiers d'exemple. Tout reste enregistré dans ce navigateur ; vous pourrez connecter Supabase ensuite.</p><button class="b p big" type="button" data-demo>Essayer sans Supabase</button></div>`}
   <ol><li>Créez un projet gratuit sur <a href="https://supabase.com/dashboard" target="_blank" rel="noopener">supabase.com</a> (région Europe).</li>
   <li>Ouvrez <b>SQL Editor</b>, collez le script ci-dessous et cliquez <b>Run</b> : tables, droits par rôle, temps réel et stockage des fichiers sont créés.</li>
   <li>Dans <b>Project Settings → API</b>, copiez l'<b>URL du projet</b> et la clé publique <b>anon</b>, puis collez-les ici.</li></ol>
   <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:10px"><button class="b d sm" data-copy style="color:#fff">${ico(I.doc)}Copier le script SQL</button><button class="b d sm" data-dl style="color:#fff">${ico(I.dl)}Télécharger schema.sql</button></div>
   <pre data-sql></pre>
   <form class="stack2" novalidate style="margin-top:14px">
    <label class="f"><span>URL du projet Supabase</span><input class="inp" name="url" placeholder="https://abcdefgh.supabase.co" value="${esc(cfg.url||'')}" autocomplete="off"></label>
    <label class="f"><span>Clé publique « anon »</span><input class="inp" name="key" placeholder="eyJhbGciOi…" value="${esc(cfg.key||'')}" autocomplete="off"></label>
    <div class="msg" data-msg hidden></div>
    <button class="b p big" type="submit">Tester et enregistrer</button>
   </form>
   <p style="font-size:13px;margin-top:14px">La clé « anon » est publique par conception : la sécurité est assurée par les règles d'accès créées par le script. Pour éviter cette étape à vos collègues, inscrivez ces deux valeurs en tête du fichier (MT_SUPABASE_URL et MT_SUPABASE_ANON_KEY).</p>`,true);
  A.$('[data-sql]',c).textContent=A.SQL;
  c.addEventListener('click',async e=>{
   if(e.target.closest('[data-demo]')){A.setDemo(true);location.reload();return}
   if(e.target.closest('[data-copy]')){try{await navigator.clipboard.writeText(A.SQL);A.toast('Script SQL copié','ok')}catch(x){A.toast('Copie refusée : sélectionnez le texte du script','err')}}
   if(e.target.closest('[data-dl]')){const u=URL.createObjectURL(new Blob([A.SQL],{type:'text/plain'}));const a=document.createElement('a');a.href=u;a.download='montastier-schema.sql';a.click();setTimeout(()=>URL.revokeObjectURL(u),3000)}});
  A.$('form',c).addEventListener('submit',async e=>{e.preventDefault();
   let url=A.$('[name=url]',c).value.trim().replace(/\/+$/,''),key=A.$('[name=key]',c).value.trim();
   if(/^[a-z0-9]{15,30}$/.test(url))url=`https://${url}.supabase.co`;
   if(!/^https:\/\/.+/.test(url)||key.length<30){msg(c,'Renseignez l\'URL (https://…supabase.co) et la clé anon complète.','err');return}
   msg(c,'Test de la connexion…');
   try{await A.loadScript(A.SB_LIB);const sb=window.supabase.createClient(url,key,{auth:{persistSession:false}});
    const r=await sb.from('parametres').select('id',{count:'exact',head:true});
    if(r.error&&(r.status===401||/JWT|apikey|Invalid API key/i.test(r.error.message||'')))throw new Error('Clé anon refusée par Supabase.');
    const noTables=r.error&&/42P01|PGRST205|does not exist|schema cache/i.test((r.error.code||'')+' '+(r.error.message||''));
    if(r.error&&!noTables&&r.status!==0&&r.status!==403)throw new Error(r.error.message);
    A.setConfig({url,key});
    msg(c,noTables?'Projet joint, mais le script SQL n\'a pas encore été exécuté : lancez-le puis rechargez. Configuration enregistrée.':'Connexion réussie. Redémarrage…','ok');
    if(!noTables)setTimeout(()=>location.reload(),900);
   }catch(x){msg(c,(x&&x.message&&!/fetch/i.test(x.message))?x.message:'Projet injoignable : vérifiez l\'URL et votre connexion.','err')}});
 }
};
})();
