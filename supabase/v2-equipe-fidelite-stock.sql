-- =====================================================================
-- Kodas Biblio : comptes équipe, code fidélité du jour, stock → épuisé auto
-- À lancer UNE fois après messages.sql.
-- =====================================================================

-- ---------- 1. Comptes équipe (Tables, Caisse, Stock, Journée, Messages ; PAS Gestion) ----------
create table if not exists public.staff (
  email text primary key,
  name text,
  created_at timestamptz not null default now()
);
alter table public.staff enable row level security;
revoke all on public.staff from anon;
grant select, insert, update, delete on public.staff to authenticated;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (
    select 1 from public.staff
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
grant execute on function public.is_staff() to anon, authenticated;

drop policy if exists "admins gèrent l'équipe" on public.staff;
create policy "admins gèrent l'équipe" on public.staff for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- L'équipe travaille sur les commandes, le stock, la journée, les messages et ses notifications
do $$ declare t text; begin
  foreach t in array array['orders','stock','days','push_subscriptions'] loop
    execute format('drop policy if exists "admins seulement" on public.%I', t);
    execute format('drop policy if exists "équipe" on public.%I', t);
    execute format('create policy "équipe" on public.%I for all to authenticated using (public.is_staff()) with check (public.is_staff())', t);
  end loop;
end $$;
drop policy if exists "admins gèrent" on public.messages;
drop policy if exists "équipe gère" on public.messages;
create policy "équipe gère" on public.messages for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- ---------- 2. Fidélité : un code de 4 chiffres qui change chaque jour ----------
create table if not exists public.fidelite_secret (
  id int primary key default 1 check (id = 1),
  secret text not null default md5(random()::text || clock_timestamp()::text)
);
alter table public.fidelite_secret enable row level security;
revoke all on public.fidelite_secret from anon, authenticated;
insert into public.fidelite_secret (id) values (1) on conflict (id) do nothing;

create table if not exists public.fidelite_essais (at timestamptz not null default now());
alter table public.fidelite_essais enable row level security;
revoke all on public.fidelite_essais from anon, authenticated;

create or replace function public.fidelite_code_pour(d date) returns text
language sql stable security definer set search_path = public as $$
  select lpad((abs(('x' || substr(md5(secret || d::text), 1, 8))::bit(32)::int) % 10000)::text, 4, '0')
  from public.fidelite_secret where id = 1;
$$;
revoke execute on function public.fidelite_code_pour(date) from public, anon, authenticated;

-- Le code du jour (heure de Tunis), visible seulement par l'équipe dans l'admin
create or replace function public.code_du_jour() returns text
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'interdit'; end if;
  return public.fidelite_code_pour((now() at time zone 'Africa/Tunis')::date);
end $$;
revoke execute on function public.code_du_jour() from public, anon;
grant execute on function public.code_du_jour() to authenticated;

-- Vérification depuis l'app client (20 essais max par minute, tous clients confondus)
create or replace function public.verifier_code_fidelite(code text) returns boolean
language plpgsql volatile security definer set search_path = public as $$
begin
  if (select count(*) from public.fidelite_essais where at > now() - interval '1 minute') >= 20 then
    return false;
  end if;
  insert into public.fidelite_essais default values;
  delete from public.fidelite_essais where at < now() - interval '1 hour';
  return trim(coalesce(code, '')) = public.fidelite_code_pour((now() at time zone 'Africa/Tunis')::date);
end $$;
revoke execute on function public.verifier_code_fidelite(text) from public;
grant execute on function public.verifier_code_fidelite(text) to anon, authenticated;

-- L'ancien code fixe n'est plus lisible publiquement
update public.settings set fidelity_code = null;

-- ---------- 3. Stock à zéro → article « Épuisé » dans l'app (et de retour quand on remet du stock) ----------
create or replace function public.stock_epuise() returns trigger
language plpgsql security definer set search_path = public as $$
declare q numeric; oq numeric;
begin
  if jsonb_typeof(new.data -> 'qty') <> 'number' then return new; end if;
  q := (new.data ->> 'qty')::numeric;
  if tg_op = 'UPDATE' and jsonb_typeof(old.data -> 'qty') = 'number' then oq := (old.data ->> 'qty')::numeric; end if;
  if q <= 0 and (oq is null or oq > 0) then
    update public.items set available = false where stock_id = new.id and available;
  elsif q > 0 and oq is not null and oq <= 0 then
    update public.items set available = true where stock_id = new.id and not available;
  end if;
  return new;
end $$;
drop trigger if exists epuise on public.stock;
create trigger epuise after insert or update on public.stock for each row execute function public.stock_epuise();

-- ---------- 4. Textes : on réserve dans l'app, plus en DM ----------
update public.offers set subtitle = replace(subtitle, 'Réserve ta table en DM.', 'Réserve ta table dans l''app.') where subtitle like '%en DM%';
update public.infos set body = replace(body, 'Réserve ta table en DM.', 'Réserve ta table dans l''app.') where body like '%en DM%';
