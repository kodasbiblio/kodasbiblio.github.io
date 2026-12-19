-- v5 : compte « admin » (identifiant admin, mot de passe admin26 : à changer après la 1re connexion,
-- menu du compte > Modifier). Un identifiant sans « @ » = <identifiant>@kodas.app à la connexion.
-- À coller une fois dans Supabase > SQL Editor > Run. Relançable sans risque.
create extension if not exists pgcrypto;
do $$
declare uid uuid := gen_random_uuid();
begin
  if not exists (select 1 from auth.users where email = 'admin@kodas.app') then
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change)
    values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', 'admin@kodas.app',
      crypt('admin26', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), uid, uid::text, jsonb_build_object('sub', uid::text, 'email', 'admin@kodas.app', 'email_verified', true),
      'email', now(), now(), now());
  end if;
end $$;
insert into public.admins (email) values ('admin@kodas.app') on conflict do nothing;
