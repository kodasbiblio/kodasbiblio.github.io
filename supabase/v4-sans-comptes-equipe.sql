-- v4 : plus de comptes employés ; seuls les admins utilisent l'admin.
-- is_staff() reste (les règles d'accès l'utilisent) mais ne vaut plus que pour les admins.
create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin();
$$;
drop table if exists public.staff;
