// Connexion Supabase de Kodas Biblio (app client + admin).
// La clé « publishable / anon » est faite pour être publique : la sécurité vient des règles RLS.
// NE JAMAIS mettre ici la clé « secret » ou « service_role ».
window.KODAS_SUPABASE = {
  url: '',   // ex. 'https://abcdefgh.supabase.co'
  key: ''    // ex. 'sb_publishable_...' (ou l'ancienne clé anon 'eyJ...')
};
