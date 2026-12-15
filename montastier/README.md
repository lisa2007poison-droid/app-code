# MONTASTIER — gestion de chantier (réseaux · TP · VRD)

Application web installable (PWA) pour suivre les chantiers, le plan des réseaux, le linéaire posé et les fournitures.
**Base de données, authentification, photos, documents et exports : Supabase.**

![Aperçu de la refonte](apercu-refonte.png)

**Aperçus de démonstration :** application https://claude.ai/artifact/LVdwa66uyua3PBXXJRBukc et site vitrine https://claude.ai/artifact/XEhB2j4oCozDCDYDrNHTWk
(privé sur claude.ai tant que vous ne le partagez pas ; Supabase y est simulé avec des données fictives,
les fonds de carte et téléchargements y sont bloqués). Pour les régénérer : `node build.mjs && node tools/apercu.mjs`, puis `node site/build.mjs && node tools/apercu-site.mjs`.

Toutes les commandes ci-dessous se lancent depuis ce dossier `montastier/`.

## Ce qui est dans ce dépôt

| Chemin | Rôle |
|---|---|
| `dist/` | **L'application prête à héberger** (`index.html`, `sw.js`, `manifest.webmanifest`, `icon.svg`) |
| `MONTASTIER-application-complete.html` | Copie de `dist/index.html` (fichier unique) |
| `supabase/schema.sql` | Script à exécuter une fois dans Supabase (tables, droits RLS, temps réel, stockage) |
| `src/` | Sources : styles (`styles.css`, `views.css`, `modules.css`), balisage, modules JavaScript |
| `build.mjs` | Assemble `src/` en un seul fichier HTML : `node build.mjs` |
| `test/` | Tests automatisés avec un faux Supabase (aucun compte requis) |
| `site/` | **Site vitrine** : sources (`site/src/`), visuels (`site/assets/`), réglages (`site/config.js`) |
| `site/dist/` | **Le site prêt à héberger**, avec l'application incluse dans `site/dist/app/` |
| `tools/` | Génération des visuels du site et des aperçus de démonstration |

## Essayer tout de suite, sans Supabase

Ouvrez `MONTASTIER-application-complete.html` dans un navigateur d'ordinateur (Chrome, Edge, Firefox ou Safari)
et cliquez sur **Essayer sans Supabase** : l'application se lance avec des chantiers d'exemple, enregistrés
seulement dans ce navigateur. Pour passer ensuite à la vraie base : **Paramètres → Supabase et mise en ligne →
Quitter la démonstration et connecter Supabase**. Sur téléphone, une pièce jointe HTML ne s'exécute pas :
utilisez l'aperçu en ligne ou l'application hébergée.

## Mise en ligne (15 minutes)

1. **Créer un projet** sur [supabase.com](https://supabase.com) (l'offre gratuite suffit pour démarrer).
2. **SQL Editor → New query** : coller tout `supabase/schema.sql`, puis **Run**.
   Le script est rejouable sans risque. Il crée 13 tables, la table `profils`, les fonctions `mt_role()` / `mt_can()`,
   les politiques RLS (droits vérifiés par le serveur), la publication temps réel et 3 compartiments de stockage privés :
   `photos`, `documents`, `exports`.
3. **Authentication → URL Configuration** : mettre l'adresse publique de l'application dans *Site URL* et *Redirect URLs*
   (nécessaire pour les liens magiques et la réinitialisation du mot de passe).
4. **Authentication → Sign In / Providers → Email** : laisser activé. Pour une équipe fermée, désactiver
   *Allow new users to sign up* et inviter chaque personne ; sinon, un nouveau compte sans rôle attribué n'est que « Compagnon ».
5. **Héberger le dossier `site/dist/`** (site vitrine + application sous `app/`), ou seulement `dist/` pour l'application seule, en HTTPS : Netlify (glisser-déposer le dossier), Vercel, Cloudflare Pages ou GitHub Pages.
   HTTPS est obligatoire pour le GPS, l'appareil photo et l'installation sur téléphone.
6. **Premier lancement** : l'écran de configuration demande l'URL du projet et la clé publique *anon*
   (Supabase → Project Settings → API). Le **premier compte créé devient administrateur**.
   Facultatif : renseigner `MT_SUPABASE_URL` et `MT_SUPABASE_ANON_KEY` en tête de `src/js/core.js`,
   puis `node build.mjs`, pour que personne n'ait à saisir la configuration.
   La clé *anon* est publique par nature : la sécurité repose sur les politiques RLS.
7. **Équipe** : Paramètres → Utilisateurs et rôles → inviter l'e-mail d'un collègue avec un rôle.
   Il crée son compte avec la même adresse et reçoit automatiquement ce rôle.

> L'application ne peut pas tourner dans l'aperçu d'artefact de Claude : sa politique de sécurité bloque les connexions
> vers Supabase. Elle doit être hébergée (étape 5) ou ouverte depuis un serveur local.

## Site vitrine

![Aperçu du site vitrine](site/apercu-site.png)

Un site de présentation « Sous la chaussée » : défiler, c'est creuser. Une scène 3D de chantier de nuit
(Three.js) s'ouvre en coupe et révèle les couches du sol et les réseaux, avec les couleurs normalisées des
grillages avertisseurs ; une mire de nivellement donne la profondeur. Suivent les métiers, la méthode en
six étapes (défilement horizontal), le suivi de chantier (captures réelles de l'application) et le contact.
Animations GSAP + ScrollTrigger, défilement doux Lenis, qualité 3D adaptée à l'appareil, mouvements réduits
respectés.

- **Héberger** : déposer tout le dossier `site/dist/` (le site à la racine, l'application sous `app/`).
- **Formulaire de contact** : renseigner `supabaseUrl` et `supabaseAnonKey` dans `site/dist/config.js`
  (même projet que l'application, sans recompiler). Les demandes arrivent dans la table `demandes`
  (créée par `supabase/schema.sql`) : le public peut seulement en déposer ; l'administrateur et le
  conducteur de travaux les traitent dans l'application, **Paramètres → Demandes de contact**.
  Sans Supabase, renseignez `email` : le formulaire ouvre alors la messagerie avec la demande préremplie.
- **Coordonnées** : `email`, `telephone`, `zone`, `ville` dans `config.js` ; elles ne s'affichent que si
  elles sont remplies.
- **Vos photos** : remplacez n'importe quel fichier de `site/assets/` par une photo de même nom
  (même format WebP), puis `node site/build.mjs`. Les visuels fournis sont des rendus 3D générés par
  `tools/site-assets.mjs` et de vraies captures de l'application.

## Ce que fait Supabase ici

- **Base PostgreSQL** : une ligne JSON par enregistrement, horodatage serveur, fusion des conflits d'écriture.
- **Auth** : mot de passe, lien magique, réinitialisation, profils (nom, e-mail, dernière connexion).
- **Droits côté serveur** : 5 profils (Administrateur, Conducteur de travaux, Chef de chantier, Chef d'équipe, Compagnon) ;
  la matrice modifiable dans Paramètres → Droits d'accès est lue par les politiques RLS.
- **Temps réel** : les saisies des collègues apparaissent instantanément.
- **Storage** : photos compressées avant envoi, documents, fonds de plan, logo, photothèque ;
  liens signés temporaires (compartiments privés). Chaque export PDF / Excel / sauvegarde est aussi archivé dans `exports`.
- **Hors connexion** : cache local de la base, file d'attente des écritures et des photos, reprise automatique.

## Visuels

- Accueil : scène 3D temps réel (Three.js) — chantier éclairé selon l'heure réelle du Lot (jour / crépuscule / nuit),
  ombres douces, matériaux physiques, bloom, étalonnage cinéma. Touchez la pastille en haut à droite pour forcer jour ou nuit.
- Illustrations : rendus 3D photoréalistes générés sur l'appareil (engins, tranchées, fournitures, décors d'en-tête),
  mis en cache. Vos propres photos (Paramètres → Photothèque) les remplacent.
- Plan : photos aériennes et Plan IGN (Géoplateforme), OpenStreetMap ; vue 3D des réseaux enterrés posée sur la photo aérienne.
- Linéaire : coupe de tranchée 3D interactive.
- Thèmes nuit / plein soleil / automatique, qualité 3D réglable, animations réductibles (Paramètres → Affichage).

## Développement

```bash
node build.mjs
```

```bash
node test/smoke.mjs /tmp/captures
```

```bash
node test/parcours.mjs /tmp/captures
```

```bash
node test/fichier.mjs /tmp/captures/fichier
```

Site vitrine :

```bash
node build.mjs && node site/build.mjs
```

```bash
node test/site.mjs /tmp/captures
```

`smoke.mjs` parcourt toutes les vues (bureau et mobile) et relève les erreurs ; `parcours.mjs` vérifie les fonctions clés
(saisie, invitation, exports Excel / PDF archivés, sauvegarde, thème, vue 3D, palette de commandes). Les deux utilisent
Playwright et `test/mock-supabase.js`, un faux client Supabase en mémoire.
