-- v6 : profil admin (prénom, nom, identifiant) ; connexion par email OU identifiant.
-- Relançable sans risque.
alter table public.admins add column if not exists first_name text, add column if not exists last_name text,
  add column if not exists username text;
create unique index if not exists admins_username_key on public.admins (lower(username));
update public.admins set username = 'admin' where email = 'admin@kodas.app' and username is null;

-- connexion : identifiant -> email (null si inconnu)
create or replace function public.login_email(u text) returns text
language sql stable security definer set search_path = public as $$
  select email from public.admins where lower(username) = lower(trim(u)) limit 1;
$$;
grant execute on function public.login_email(text) to anon, authenticated;

-- l'admin connecté change son profil ; email changé sans mail de confirmation
create or replace function public.update_profile(p_first text, p_last text, p_username text, p_email text) returns void
language plpgsql security definer set search_path = public, auth as $$
declare old text := lower(auth.jwt() ->> 'email'); ne text := lower(trim(p_email)); un text := nullif(lower(trim(p_username)), '');
begin
  if not public.is_admin() then raise exception 'Réservé aux admins'; end if;
  if ne !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Email invalide'; end if;
  if un is not null and un !~ '^[a-z0-9._-]{2,30}$' then raise exception 'Identifiant : lettres, chiffres, . _ - (2 à 30)'; end if;
  if un is not null and exists (select 1 from public.admins where lower(username) = un and lower(email) <> old) then raise exception 'Identifiant déjà pris'; end if;
  if ne <> old then
    if exists (select 1 from auth.users where lower(email) = ne) then raise exception 'Email déjà utilisé'; end if;
    update auth.users set email = ne, email_confirmed_at = now(), updated_at = now() where id = auth.uid();
    update auth.identities set identity_data = identity_data || jsonb_build_object('email', ne) where user_id = auth.uid() and provider = 'email';
  end if;
  update public.admins set email = ne, username = un, first_name = nullif(trim(p_first), ''), last_name = nullif(trim(p_last), '')
    where lower(email) = old;
end $$;
revoke execute on function public.update_profile(text, text, text, text) from public, anon;
grant execute on function public.update_profile(text, text, text, text) to authenticated;
drop function if exists public.change_login(text);
