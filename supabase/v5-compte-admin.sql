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

-- Changer son identifiant/email sans mail de confirmation (les @kodas.app ne sont pas de vraies boîtes).
-- Réservé aux admins, sur leur propre compte ; la ligne de public.admins suit.
create or replace function public.change_login(new_email text) returns void
language plpgsql security definer set search_path = public, auth as $$
declare old text := lower(auth.jwt() ->> 'email'); ne text := lower(trim(new_email));
begin
  if not public.is_admin() then raise exception 'Réservé aux admins'; end if;
  if ne !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Identifiant invalide'; end if;
  if ne = old then return; end if;
  if exists (select 1 from auth.users where lower(email) = ne) then raise exception 'Identifiant déjà pris'; end if;
  update auth.users set email = ne, email_confirmed_at = now(), updated_at = now() where id = auth.uid();
  update auth.identities set identity_data = identity_data || jsonb_build_object('email', ne) where user_id = auth.uid() and provider = 'email';
  update public.admins set email = ne where lower(email) = old;
end $$;
revoke execute on function public.change_login(text) from public, anon;
grant execute on function public.change_login(text) to authenticated;
