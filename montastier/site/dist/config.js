/* MONTASTIER — réglages du site vitrine.
   Modifiez ce fichier directement sur l'hébergement : aucune recompilation n'est nécessaire.
   Les coordonnées ne s'affichent que si elles sont renseignées. */
window.MONTASTIER_SITE = {
  // Même projet Supabase que l'application (Project Settings → API).
  // Les demandes du formulaire arrivent dans la table « demandes » (Paramètres → Demandes de contact).
  supabaseUrl: '',
  supabaseAnonKey: '',

  // Adresse de l'application (espace équipe). Par défaut, le dossier app/ livré avec le site.
  appUrl: 'app/',

  // Coordonnées affichées dans la section Contact.
  email: '',
  telephone: '',
  zone: '',      // ex. « Lot et départements voisins »
  ville: ''      // ex. « Montastier » (sans numéro de rue)
};
