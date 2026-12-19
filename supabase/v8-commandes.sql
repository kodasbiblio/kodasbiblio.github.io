-- v8 : les commandes de l'app quittent « messages » pour leur propre table « commandes ».
-- « messages » ne garde que ce qui vient de Réserver. Relançable sans risque.

create table if not exists public.commandes (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text check (char_length(name) <= 80),
  phone text check (char_length(phone) <= 30),
  body text not null check (char_length(body) between 1 and 2000),
  data jsonb,                          -- {items[{n,p,q}], total, mode, table, at}
  status text not null default 'new' check (status in ('new','read','done')),
  notified boolean not null default false,
  track uuid,                          -- jeton du téléphone du client pour suivre SA commande
  order_status text not null default 'sent' check (order_status in ('sent','preparing','ready','refused')),
  reply text check (char_length(reply) <= 300)
);
create index if not exists commandes_created_idx on public.commandes(created_at desc);
create unique index if not exists commandes_track_idx on public.commandes(track) where track is not null;

-- reprise des commandes déjà reçues, puis on les retire de messages
insert into public.commandes (id, created_at, name, phone, body, data, status, notified, track, order_status, reply)
  overriding system value
  select id, created_at, name, phone, body, data, status, notified, track, coalesce(order_status,'sent'), reply
  from public.messages where kind = 'commande'
  on conflict (id) do nothing;
delete from public.messages where kind = 'commande';
-- messages n'accepte plus de commande (un vieux téléphone en cache aurait sinon une commande que personne ne voit)
alter table public.messages drop constraint if exists messages_kind_check;
alter table public.messages add constraint messages_kind_check check (kind in ('reservation','message'));
select setval(pg_get_serial_sequence('public.commandes','id'), greatest((select max(id) from public.commandes), 1));

alter table public.commandes enable row level security;
drop policy if exists "client commande" on public.commandes;
create policy "client commande" on public.commandes for insert to anon, authenticated
  with check (status = 'new' and notified = false and order_status = 'sent');
drop policy if exists "équipe gère" on public.commandes;
create policy "équipe gère" on public.commandes for all to authenticated
  using (public.is_staff()) with check (public.is_staff());
grant insert on public.commandes to anon, authenticated;
grant select, update, delete on public.commandes to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

-- anti-spam : 30 commandes max par 10 minutes
create or replace function public.commandes_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.commandes where created_at > now() - interval '10 minutes') >= 30 then
    raise exception 'Trop de commandes, réessaie dans quelques minutes';
  end if;
  return new;
end $$;
drop trigger if exists guard on public.commandes;
create trigger guard before insert on public.commandes for each row execute function public.commandes_guard();

-- notification push : la fonction « notify » reçoit commande_id
create or replace function public.kodas_notify() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform net.http_post(
    url := 'https://aijtfzcvsulmllxejdza.supabase.co/functions/v1/notify',
    body := case tg_table_name
              when 'orders' then jsonb_build_object('order_id', new.id)
              when 'commandes' then jsonb_build_object('commande_id', new.id)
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
drop trigger if exists notify on public.commandes;
create trigger notify after insert on public.commandes for each row execute function public.kodas_notify();

-- temps réel pour l'admin
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='commandes') then
    alter publication supabase_realtime add table public.commandes;
  end if;
end $$;

-- suivi côté client : lit maintenant « commandes »
create or replace function public.suivi_commande(t uuid) returns text
language sql stable security definer set search_path = public as $$
  select order_status from public.commandes where track = t and created_at > now() - interval '24 hours'
$$;
create or replace function public.suivi(t uuid) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('st', order_status, 'msg', reply) from public.commandes
  where track = t and created_at > now() - interval '24 hours'
$$;
