-- =====================================================================
-- Kodas Biblio : messages des clients (réservations, messages) + notifications push
-- À lancer UNE fois après schema.sql et equipe.sql.
-- =====================================================================

create table if not exists public.messages (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  kind text not null default 'message' check (kind in ('reservation','message','commande')),
  name text check (char_length(name) <= 80),
  phone text check (char_length(phone) <= 30),
  body text not null check (char_length(body) between 1 and 2000),
  data jsonb,                          -- détails (jour, heure, personnes…)
  status text not null default 'new' check (status in ('new','read','done')),
  notified boolean not null default false
);
create index if not exists messages_created_idx on public.messages(created_at desc);

alter table public.messages enable row level security;
drop policy if exists "client envoie" on public.messages;
create policy "client envoie" on public.messages for insert to anon, authenticated
  with check (status = 'new' and notified = false);
drop policy if exists "admins gèrent" on public.messages;
create policy "admins gèrent" on public.messages for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant insert on public.messages to anon, authenticated;
grant select, update, delete on public.messages to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

-- Anti-spam : 30 messages max par 10 minutes (tous clients confondus)
create or replace function public.messages_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.messages where created_at > now() - interval '10 minutes') >= 30 then
    raise exception 'Trop de messages, réessaie dans quelques minutes';
  end if;
  return new;
end $$;
drop trigger if exists guard on public.messages;
create trigger guard before insert on public.messages for each row execute function public.messages_guard();

-- Abonnements push (téléphones/PC de l'admin)
create table if not exists public.push_subscriptions (
  endpoint text primary key,
  data jsonb not null,
  email text,
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
drop policy if exists "admins seulement" on public.push_subscriptions;
create policy "admins seulement" on public.push_subscriptions for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
revoke all on public.push_subscriptions from anon;
grant select, insert, update, delete on public.push_subscriptions to authenticated;

-- Clés VAPID (créées par la fonction « notify », lisibles par elle seule)
create table if not exists public.push_config (
  id int primary key default 1 check (id = 1),
  public_key text not null,
  private_key text not null
);
alter table public.push_config enable row level security;
revoke all on public.push_config from anon, authenticated;

-- Temps réel pour la boîte de messages
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='messages') then
    alter publication supabase_realtime add table public.messages;
  end if;
end $$;

-- Secret partagé entre la base et la fonction « notify » (personne d'autre ne le lit)
create table if not exists public.push_hook (
  id int primary key default 1 check (id = 1),
  secret text not null default replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')
);
alter table public.push_hook enable row level security;
revoke all on public.push_hook from anon, authenticated;
insert into public.push_hook (id) values (1) on conflict (id) do nothing;

-- Chaque nouveau message client OU nouvelle commande caisse appelle « notify » (notification push)
create extension if not exists pg_net with schema extensions;
create or replace function public.kodas_notify() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform net.http_post(
    url := 'https://aijtfzcvsulmllxejdza.supabase.co/functions/v1/notify',
    body := case when tg_table_name = 'orders'
                 then jsonb_build_object('order_id', new.id)
                 else jsonb_build_object('message_id', new.id) end,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', 'sb_publishable_o_Wr2MWFxXXE0KJyZjiItQ_HVx2gMp3',
      'x-kodas-hook', (select secret from public.push_hook where id = 1))
  );
  return new;
exception when others then
  return new;  -- une notification ratée ne doit jamais bloquer un message ou une commande
end $$;
drop function if exists public.messages_notify() cascade;
drop trigger if exists notify on public.messages;
create trigger notify after insert on public.messages for each row execute function public.kodas_notify();
drop trigger if exists notify on public.orders;
create trigger notify after insert on public.orders for each row execute function public.kodas_notify();
