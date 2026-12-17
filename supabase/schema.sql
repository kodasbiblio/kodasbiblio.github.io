-- =====================================================================
-- Kodas Biblio : base Supabase de l'app client + backoffice (admin.html)
-- À coller UNE fois dans Supabase > SQL Editor > New query > Run.
-- Lecture : publique (l'app client). Écriture : seulement les admins.
-- =====================================================================

-- ---------- Admins (emails autorisés à modifier) ----------
create table if not exists public.admins (
  email text primary key,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.admins
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
grant execute on function public.is_admin() to anon, authenticated;

drop policy if exists "admins: un admin se voit" on public.admins;
create policy "admins: un admin se voit" on public.admins
  for select to authenticated using (public.is_admin());

-- ---------- Catégories du menu ----------
create table if not exists public.categories (
  id text primary key,                 -- ex. 'coffee'
  name text not null,                  -- ex. 'Coffee'
  note text,                           -- petite phrase sous le titre
  position int not null default 0,
  visible boolean not null default true,
  updated_at timestamptz not null default now()
);

-- ---------- Articles du menu ----------
create table if not exists public.items (
  id bigint generated always as identity primary key,
  category_id text not null references public.categories(id) on update cascade on delete cascade,
  section text,                        -- sous-titre dans la catégorie (ex. 'Tacos ou mlewi')
  name text not null,
  price numeric(6,2) not null check (price >= 0),
  description text,
  photo_url text,                      -- 'img/x.webp' (photo du site) ou URL Supabase Storage
  position int not null default 0,
  visible boolean not null default true,     -- caché = n'apparaît plus dans l'app
  available boolean not null default true,   -- false = affiché « Épuisé »
  signature_position int,              -- rempli = affiché dans « Nos signatures » (accueil)
  signature_title text,                -- titre sur l'accueil (sinon le nom)
  signature_text text,                 -- phrase sur l'accueil
  signature_from boolean not null default false, -- affiche « dès » devant le prix
  updated_at timestamptz not null default now()
);
create index if not exists items_category_idx on public.items(category_id, position);

-- ---------- Offres (carrousel de l'accueil) ----------
create table if not exists public.offers (
  id bigint generated always as identity primary key,
  kicker text,                         -- petite ligne au-dessus (ex. 'Pendant les matchs')
  title text not null,                 -- ex. 'Ton soda offert'
  price_text text,                     -- ex. '9,9 DT' ou 'avec chaque plat'
  subtitle text,
  photo_url text,
  position int not null default 0,
  active boolean not null default true,
  starts_on date,                      -- facultatif : visible à partir de
  ends_on date,                        -- facultatif : visible jusqu'à (inclus)
  updated_at timestamptz not null default now()
);

-- ---------- Horaires (0 = dimanche ... 6 = samedi) ----------
create table if not exists public.hours (
  dow int primary key check (dow between 0 and 6),
  opens time,
  closes time,
  closed boolean not null default false,
  updated_at timestamptz not null default now()
);

-- ---------- Blocs de la page « Infos » ----------
create table if not exists public.infos (
  id bigint generated always as identity primary key,
  title text not null,
  body text,
  position int not null default 0,
  visible boolean not null default true,
  updated_at timestamptz not null default now()
);

-- ---------- Réglages généraux (une seule ligne, id = 1) ----------
create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  announcement text,                   -- bandeau sur l'accueil (vide = rien)
  closed_today boolean not null default false,  -- fermeture exceptionnelle
  closed_message text,                 -- ex. 'Fermé exceptionnellement aujourd''hui'
  hero_title text,                     -- grand titre de l'accueil
  hero_highlight text,                 -- 2e ligne en jaune
  hero_subtitle text,
  hero_photo text,
  instagram text,                      -- sans @, ex. 'kodas_biblio'
  reservation_types text,              -- séparés par des virgules
  fidelity_code text,                  -- code que le serveur tape pour un tampon
  updated_at timestamptz not null default now()
);

-- ---------- updated_at automatique ----------
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
do $$ declare t text; begin
  foreach t in array array['categories','items','offers','hours','infos','settings'] loop
    execute format('drop trigger if exists touch on public.%I', t);
    execute format('create trigger touch before update on public.%I for each row execute function public.touch_updated_at()', t);
  end loop;
end $$;

-- ---------- Sécurité (RLS) : tout le monde lit, seuls les admins écrivent ----------
do $$ declare t text; begin
  foreach t in array array['categories','items','offers','hours','infos','settings'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "lecture publique" on public.%I', t);
    execute format('create policy "lecture publique" on public.%I for select to anon, authenticated using (true)', t);
    execute format('drop policy if exists "admins écrivent" on public.%I', t);
    execute format('create policy "admins écrivent" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;
grant usage, select on all sequences in schema public to authenticated;

-- ---------- Photos : bucket public « photos » ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true;

drop policy if exists "photos: admins ajoutent" on storage.objects;
create policy "photos: admins ajoutent" on storage.objects
  for insert to authenticated with check (bucket_id = 'photos' and public.is_admin());
drop policy if exists "photos: admins modifient" on storage.objects;
create policy "photos: admins modifient" on storage.objects
  for update to authenticated using (bucket_id = 'photos' and public.is_admin());
drop policy if exists "photos: admins suppriment" on storage.objects;
create policy "photos: admins suppriment" on storage.objects
  for delete to authenticated using (bucket_id = 'photos' and public.is_admin());
