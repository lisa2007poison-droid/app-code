/* MONTASTIER — jeu de données de démonstration (marqué demo:true, supprimable en un clic) */
(()=>{
const A=APP;
function build(){
 let s=11;const r=()=>(s=(s*16807)%2147483647)/2147483647;const pick=a=>a[(r()*a.length)|0];
 const day=n=>{const d=new Date();d.setDate(d.getDate()+n);return A.dayStr(d)};
 const now=Date.now(),me=A.me.id,base={demo:true,createdAt:now,createdBy:me,updatedAt:now,updatedBy:me};
 const ops=[];const put=(col,id,d)=>ops.push({k:col+'/'+id,op:'set',data:{...base,...d}});
 const R=A.RESEAUX().map(x=>x.nom);const eau=R.find(x=>/eau/i.test(x))||R[0],elec=R.find(x=>/lec/i.test(x))||R[1]||R[0],ass=R.find(x=>/assain/i.test(x))||R[2]||R[0],tel=R.find(x=>/t[ée]l[ée]com/i.test(x))||R[3]||R[0];
 const equipes=['Équipe Lacoste','Équipe Delmas','Équipe Bouyssou'];
 const CH=[
  {id:'dmo-ch1',nom:'Renforcement AEP — Route de Cahors',commune:'Montastier',adresse:'RD 820, lieu-dit Les Combes',client:'Syndicat des eaux du Quercy',maitreOuvrage:'SIAEP Quercy Blanc',conducteur:'Julien Fabre',chefChantier:'Marc Lacoste',chefEquipe:'Thomas Vidal',statut:'En cours',dateDebut:day(-34),dateFin:day(26),description:'Pose de 1,2 km de canalisation PEHD Ø160 et reprise de 18 branchements particuliers.',reseau:eau,lat:44.4489,lng:1.4412},
  {id:'dmo-ch2',nom:'Enfouissement BT — Hameau de Lalande',commune:'Lalbenque',adresse:'Chemin de Lalande',client:'Territoire d\'énergie Lot',maitreOuvrage:'TE 46',conducteur:'Julien Fabre',chefChantier:'Sophie Delmas',chefEquipe:'Karim Benali',statut:'En cours',dateDebut:day(-20),dateFin:day(-2),description:'Enfouissement du réseau basse tension par trancheuse, 6 coffrets REMBT.',reseau:elec,lat:44.3365,lng:1.5470},
  {id:'dmo-ch3',nom:'Extension EU — ZA du Payrat',commune:'Cahors',adresse:'Zone d\'activités du Payrat',client:'Grand Cahors',maitreOuvrage:'Grand Cahors',conducteur:'Claire Roussel',chefChantier:'Marc Lacoste',chefEquipe:'Thomas Vidal',statut:'En préparation',dateDebut:day(9),dateFin:day(70),description:'Collecteur gravitaire PVC CR8 Ø200, 9 regards de visite.',reseau:ass,lat:44.4721,lng:1.4567},
  {id:'dmo-ch4',nom:'Fibre optique — Bourg de Montastier',commune:'Montastier',adresse:'Place de l\'église',client:'Lot Numérique',maitreOuvrage:'Lot Numérique',conducteur:'Claire Roussel',chefChantier:'Sophie Delmas',chefEquipe:'Karim Benali',statut:'Terminé',dateDebut:day(-90),dateFin:day(-45),description:'Génie civil télécom, fourreaux 3×Ø45.',reseau:tel,lat:44.4532,lng:1.4320}
 ];
 CH.forEach(c=>{const {lat,lng,reseau,...d}=c;put('chantiers',c.id,d)});
 const RT=[];
 const route=(id,cid,nom,lg,reseau,diam,mat,eq)=>{RT.push({id,cid,lg,reseau});put('routes',id,{chantierId:cid,nom,longueur:lg,reseau,diametre:diam,materiau:mat,equipe:eq,dateIntervention:day(-30)})};
 route('dmo-rt1','dmo-ch1','RD 820 — PR 12 à PR 13',720,eau,'Ø160','PEHD PN16',equipes[0]);
 route('dmo-rt2','dmo-ch1','Chemin des Combes',480,eau,'Ø110','PEHD PN16',equipes[0]);
 route('dmo-rt3','dmo-ch2','Chemin de Lalande',640,elec,'Ø160 TPC','Câble NFC 33-210 3×150',equipes[2]);
 route('dmo-rt4','dmo-ch2','Impasse des Vignes',210,elec,'Ø110 TPC','Câble 3×95',equipes[2]);
 route('dmo-rt5','dmo-ch3','Rue de l\'Industrie',560,ass,'Ø200','PVC CR8',equipes[1]);
 route('dmo-rt6','dmo-ch4','Grand-rue',380,tel,'3×Ø45','PEHD',equipes[1]);
 /* saisies journalières : rythme réaliste sur les 30 derniers jours */
 const J=(rt,days,rate,start=0)=>{let cum=0;for(let d=-days;d<=0;d++){const dt=new Date();dt.setDate(dt.getDate()+d);if(dt.getDay()===0||dt.getDay()===6)continue;const m=Math.round(rate*(.55+r()*.8));if(cum+m>rt.lg*.98)break;cum+=m;
   put('journal','dmo-j'+rt.id.slice(-1)+'-'+(d+100),{date:A.dayStr(dt),chantierId:rt.cid,routeId:rt.id,metres:m,etat:'pose',reseau:rt.reseau,equipe:pick(equipes),observations:r()>.8?pick(['Rocher en fond de fouille','Croisement réseau télécom','Reprise enrobé à prévoir','RAS']):''});
   if(d<-4&&r()>.35)put('journal','dmo-jr'+rt.id.slice(-1)+'-'+(d+100),{date:A.dayStr(dt),chantierId:rt.cid,routeId:rt.id,metres:Math.round(m*.9),etat:'remblai',reseau:rt.reseau,equipe:pick(equipes)});
   if(d<-10&&r()>.6)put('journal','dmo-jc'+rt.id.slice(-1)+'-'+(d+100),{date:A.dayStr(dt),chantierId:rt.cid,routeId:rt.id,metres:Math.round(m*.8),etat:'controle',reseau:rt.reseau,equipe:pick(equipes)})}};
 J(RT[0],30,34);J(RT[1],18,26);J(RT[2],20,38);J(RT[3],9,22);
 for(let d=-90;d<=-46;d+=2){put('journal','dmo-jt-'+(d+100),{date:day(d),chantierId:'dmo-ch4',routeId:'dmo-rt6',metres:17,etat:'pose',reseau:tel,equipe:equipes[1]});put('journal','dmo-jtr-'+(d+100),{date:day(d),chantierId:'dmo-ch4',routeId:'dmo-rt6',metres:17,etat:'reception',reseau:tel,equipe:equipes[1]})}
 /* branchements */
 const voies=['Impasse des Chênes','Rue du Lavoir','Chemin de la Fontaine','Route de Cahors','Allée des Tilleuls','Rue des Pruniers'];
 for(let i=1;i<=18;i++){const st=i<9?'Réalisé':i<12?'Contrôlé':i<15?'En cours':'À faire';const rt=i%3?'dmo-rt1':'dmo-rt2';
  put('branchements','dmo-br'+i,{chantierId:'dmo-ch1',routeId:rt,numero:'BR-'+String(i).padStart(3,'0'),adresse:`${(i*7)%60+2} ${pick(voies)}`,type:i===5?'Défense incendie':i===11?'Professionnel':'Particulier',reseau:eau,longueur:+(6+r()*14).toFixed(1),diametre:'Ø25',materiau:'PEHD',profondeur:+(0.9+r()*.3).toFixed(2),date:st==='À faire'?'':day(-30+i),avancement:st,lat:+(44.4489+(r()-.5)*.006).toFixed(6),lng:+(1.4412+(r()-.5)*.009).toFixed(6)})}
 for(let i=1;i<=6;i++)put('branchements','dmo-bre'+i,{chantierId:'dmo-ch2',routeId:'dmo-rt3',numero:'REMBT-'+i,adresse:`Lalande ${i*3}`,type:'Coffret REMBT',reseau:elec,longueur:+(4+r()*8).toFixed(1),avancement:i<4?'Réalisé':'À faire',date:i<4?day(-12+i):''});
 /* travaux spécifiques */
 [['dmo-ch1','Traversée de chaussée','RD 820 — PR 12+350',14,'m','Forage sous chaussée, fourreau acier Ø300',-8],['dmo-ch1','Travaux imprévus','Chemin des Combes n°14',3,'h','Conduite fonte abandonnée non repérée, dépose',-3],['dmo-ch2','Forage dirigé','Passage sous le ruisseau de Lalande',38,'m','Forage dirigé Ø160, sortie conforme',-6],['dmo-ch2','Réfection de chaussée','Chemin de Lalande',220,'m²','Enrobé à chaud 6 cm',-1],['dmo-ch1','Raccordement','Réservoir des Combes',1,'u','Raccordement sur DN150 existant, coupure 2 h',-15],['dmo-ch4','Tranchage','Grand-rue',380,'m','Micro-tranchée',-60]]
  .forEach(([cid,type,loc,q,u,obs,d],i)=>put('interventions','dmo-in'+i,{chantierId:cid,type,date:day(d),localisation:loc,quantite:q,unite:u,personnel:pick(['M. Lacoste, T. Vidal, 2 compagnons','S. Delmas, K. Benali','Équipe forage (3 pers.)']),engins:pick(['Pelle 14 t, camion 6×4','Trancheuse, mini-pelle 5 t','Foreuse dirigée 20 t']),observations:obs}));
 /* plan : tracés, points, annotations */
 const line=(id,cid,rid,reseau,etat,pts,diam)=>put('carto',id,{kind:'line',chantierId:cid,routeId:rid,reseau,etat,diametre:diam,profondeur:1.1,date:day(-10),coords:pts});
 const L1=[[44.4472,1.4361],[44.4480,1.4385],[44.4489,1.4412],[44.4497,1.4441],[44.4504,1.4468]];
 line('dmo-l1','dmo-ch1','dmo-rt1',eau,'Posé',L1,'Ø160');line('dmo-l2','dmo-ch1','dmo-rt1',eau,'Projeté',[[44.4504,1.4468],[44.4511,1.4495],[44.4519,1.4521]],'Ø160');
 line('dmo-l3','dmo-ch1','dmo-rt2',eau,'Remblayé',[[44.4489,1.4412],[44.4468,1.4419],[44.4451,1.4430]],'Ø110');
 line('dmo-l4','dmo-ch4','dmo-rt6',tel,'Réceptionné',[[44.4525,1.4302],[44.4532,1.4320],[44.4540,1.4337]],'3×Ø45');
 const pt=(id,type,lat,lng,extra={})=>put('carto',id,{kind:'point',type,lat,lng,chantierId:'dmo-ch1',reseau:eau,date:day(-7),...extra});
 pt('dmo-p1','Vanne',44.4480,1.4385);pt('dmo-p2','Regard',44.4497,1.4441);pt('dmo-p3','Départ de réseau',44.4472,1.4361);pt('dmo-p4','Raccordement',44.4504,1.4468);
 pt('dmo-p5','Anomalie',44.4492,1.4425,{description:'Câble télécom non repéré à 0,60 m — DICT à compléter'});pt('dmo-p6','Point de forage',44.4500,1.4452,{description:'Traversée RD 820'});
 put('carto','dmo-n1',{kind:'note',texte:'Zone de stockage matériaux',lat:44.4478,lng:1.4400,chantierId:'dmo-ch1'});
 /* fournitures et mouvements */
 const F=[['dmo-f1','Tube PEHD Ø160 PN16','Canalisations','m',1200,900,260,'Frans Bonhomme','dmo-ch1',100],['dmo-f2','Tube PEHD Ø110 PN16','Canalisations','m',480,500,300,'Frans Bonhomme','dmo-ch1',80],['dmo-f3','Gaine TPC rouge Ø160','Gaines électriques','m',850,700,610,'Rexel','dmo-ch2',150],['dmo-f4','Vanne à opercule DN150','Vannes','u',4,4,1,'Saint-Gobain PAM','dmo-ch1',1],['dmo-f5','Collier de prise en charge Ø160/25','Pièces de raccordement','u',20,20,14,'Frans Bonhomme','dmo-ch1',4],['dmo-f6','Sable 0/4 lit de pose','Sable','t',160,140,118,'Carrières du Quercy','dmo-ch1',30],['dmo-f7','Grave 0/31,5','Matériaux de remblai','t',420,300,262,'Carrières du Quercy','dmo-ch1',60],['dmo-f8','Grillage avertisseur bleu','Grillages avertisseurs','m',1300,1000,520,'Rexel','dmo-ch1',100],['dmo-f9','Coffret REMBT','Coffrets','u',6,6,3,'Rexel','dmo-ch2',1],['dmo-f10','Regard béton Ø1000','Regards','u',9,0,0,'Bonna Sabla','dmo-ch3',2],['dmo-f11','Té égal PEHD Ø160','Raccords','u',6,6,5,'Frans Bonhomme','dmo-ch1',2],['dmo-f12','Gravillons 6/10','Graviers','t',40,40,32,'Carrières du Quercy','dmo-ch2',10]];
 F.forEach(([id,des,cat,u,prev,liv,con,four,cid,seuil])=>{put('fournitures',id,{designation:des,categorie:cat,unite:u,qPrevue:prev,qLivree:0,qConsommee:0,seuil,fournisseur:four,chantierId:cid,reference:'REF-'+id.slice(5).padStart(3,'0'),dateCommande:day(-40),dateLivraison:day(-32)});
  if(liv){const n=Math.max(1,Math.min(3,Math.round(liv/300)));for(let k=0;k<n;k++)put('mouvements',`dmo-ml${id.slice(5)}-${k}`,{fournitureId:id,type:'livraison',date:day(-32+k*9),quantite:+(liv/n).toFixed(2),bon:'BL-'+(4800+((r()*900)|0)),fournisseur:four})}
  if(con){const n=Math.max(1,Math.min(6,Math.round(con/80)));for(let k=0;k<n;k++)put('mouvements',`dmo-mc${id.slice(5)}-${k}`,{fournitureId:id,type:'consommation',date:day(-28+k*5),quantite:+(con/n).toFixed(2),chantierId:cid,routeId:RT.find(x=>x.cid===cid)?.id||''})}});
 return ops;
}
A.demo={
 count:()=>A.COLS.reduce((n,c)=>n+A.S[c].filter(x=>x.demo).length,0),
 async load(){
  if(!A.can('chantiers','c')){A.toast('Seul un administrateur ou un conducteur de travaux peut charger la démonstration','err');return}
  if(A.demo.count()&&!await A.confirm('Des données de démonstration existent déjà. Les recharger ?','Recharger'))return;
  const ops=build().sort((a,b)=>A.COLS.indexOf(a.k.split('/')[0])-A.COLS.indexOf(b.k.split('/')[0]));A.bulk(ops,'Chargement des données de démonstration');A.toast(`Démonstration chargée : ${ops.length} éléments synchronisés vers Supabase`,'ok');
 },
 async clear(){
  const ops=[];A.COLS.forEach(c=>A.S[c].filter(x=>x.demo).forEach(x=>ops.push({k:c+'/'+x.id,op:'delete'})));
  if(!ops.length){A.toast('Aucune donnée de démonstration');return}
  if(!await A.confirm(`Supprimer les ${ops.length} éléments de démonstration ? Vos propres données ne sont pas touchées.`,'Supprimer'))return;
  A.bulk(ops,'Suppression des données de démonstration');A.toast('Données de démonstration supprimées','ok');
 },
 build
};
})();
