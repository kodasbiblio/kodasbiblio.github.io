// Connexion Supabase de Kodas Biblio (app client + admin).
// La clé « publishable / anon » est faite pour être publique : la sécurité vient des règles RLS.
// NE JAMAIS mettre ici la clé « secret » ou « service_role ».
window.KODAS_SUPABASE = {
  url: 'https://aijtfzcvsulmllxejdza.supabase.co',   // ex. 'https://abcdefgh.supabase.co'
  key: 'sb_publishable_o_Wr2MWFxXXE0KJyZjiItQ_HVx2gMp3'    // ex. 'sb_publishable_...' (ou l'ancienne clé anon 'eyJ...')
};
