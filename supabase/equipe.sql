-- =====================================================================
-- Kodas Biblio : partie ÉQUIPE (commandes, caisse, stock, journée)
-- À lancer UNE fois après schema.sql. Données privées : admins seulement.
-- =====================================================================

-- Commandes (une ligne par table ouverte ou encaissée)
create table if not exists public.orders (
  id text primary key,
  day date not null,
  data jsonb not null,               -- {table, items[{id,name,price,qty}], status, method, note, createdAt, paidAt, by, paidBy}
  updated_at timestamptz not null default now()
);
create index if not exists orders_day_idx on public.orders(day);

-- Stock
create table if not exists public.stock (
  id text primary key,
  data jsonb not null,               -- {name, unit, min, qty}
  updated_at timestamptz not null default now()
);

-- Journée (checklist, notes, fond de caisse, dépenses)
create table if not exists public.days (
  day date primary key,
  data jsonb not null,               -- {tasks[{t,done,by}], notes, fond, dep[{label,amount,by}]}
  updated_at timestamptz not null default now()
);

-- Liens avec le menu et les réglages
alter table public.items add column if not exists stock_id text;           -- baisse ce stock à l'encaissement
alter table public.categories add column if not exists staff_only boolean not null default false; -- visible seulement dans l'équipe
alter table public.settings add column if not exists tables text;          -- une table par ligne

-- updated_at + sécurité : seulement les admins (lecture ET écriture)
do $$ declare t text; begin
  foreach t in array array['orders','stock','days'] loop
    execute format('drop trigger if exists touch on public.%I', t);
    execute format('create trigger touch before update on public.%I for each row execute function public.touch_updated_at()', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "admins seulement" on public.%I', t);
    execute format('create policy "admins seulement" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

-- Temps réel (les téléphones de l'équipe se mettent à jour tout seuls)
do $$ declare t text; begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['orders','stock','days'] loop
      if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=t) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end loop;
  end if;
end $$;

-- Données de départ (si vides)
update public.settings set tables = E'Table 1\nTable 2\nTable 3\nTable 4\nTable 5\nTable 6\nTable 7\nTable 8\nCoworking\nTerrasse\nKodas & Go'
  where id = 1 and tables is null;

insert into public.stock (id, data) values
 ('cookie-lotus','{"name":"Cookie Lotus","unit":"pièces","min":5}'),
 ('cookie-choco-noisette','{"name":"Cookie chocolat noisette","unit":"pièces","min":5}'),
 ('cookie-pistache','{"name":"Cookie pistache","unit":"pièces","min":5}'),
 ('brownie','{"name":"Brownie","unit":"pièces","min":4}'),
 ('croissant','{"name":"Croissants","unit":"pièces","min":6}'),
 ('mlewi','{"name":"Mlewi","unit":"pièces","min":6}'),
 ('cafe','{"name":"Café en grains","unit":"kg","min":1}'),
 ('lait','{"name":"Lait","unit":"L","min":4}'),
 ('choco','{"name":"Hot chocolat (portions)","unit":"portions","min":5}'),
 ('the','{"name":"Thé vert","unit":"paquets","min":2}'),
 ('soda','{"name":"Sodas","unit":"canettes","min":12}'),
 ('eau','{"name":"Eau 0,5 L","unit":"bouteilles","min":12}'),
 ('oeufs','{"name":"Œufs","unit":"pièces","min":12}')
on conflict (id) do nothing;

update public.items set stock_id='choco' where stock_id is null and category_id='coffee' and name in ('Hot chocolate','Hot choco marshmallows');
update public.items set stock_id='croissant' where stock_id is null and category_id='petit-dej' and name in ('Duo classique','Duo fresh');
update public.items set stock_id='mlewi' where stock_id is null and category_id='petit-dej' and name='Duo tunisien';
update public.items set stock_id='cookie-lotus' where stock_id is null and category_id='kodas-go' and name='Café + cookie lotus';
update public.items set stock_id='cookie-pistache' where stock_id is null and category_id='kodas-go' and name='Café + cookie pistache';
update public.items set stock_id='cookie-choco-noisette' where stock_id is null and category_id='kodas-go' and name='Café + cookie chocolat noisette';

insert into public.categories (id, name, note, position, staff_only)
values ('offre-match','Offre match','Seulement pendant les matchs', 999, true)
on conflict (id) do nothing;
insert into public.items (category_id, name, price, description, position, stock_id)
select 'offre-match','Soda offert (match)',0,'Avec un plat, pendant le match',10,'soda'
where not exists (select 1 from public.items where category_id='offre-match');
