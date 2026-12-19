-- =====================================================================
-- Kodas Biblio : suivi des commandes envoyées depuis l'app (Envoyée → En préparation → Prête, ou Refusée)
-- À lancer après messages.sql. Sans danger à relancer.
-- =====================================================================

-- track : jeton tiré au hasard par le téléphone du client, seul moyen de lire l'état de SA commande
alter table public.messages add column if not exists track uuid;
alter table public.messages add column if not exists order_status text
  check (order_status in ('sent','preparing','ready','refused'));
create unique index if not exists messages_track_idx on public.messages(track) where track is not null;

-- le client envoie, mais ne peut pas se donner un autre état que « envoyée »
drop policy if exists "client envoie" on public.messages;
create policy "client envoie" on public.messages for insert to anon, authenticated
  with check (status = 'new' and notified = false and (order_status is null or order_status = 'sent'));

-- le client lit l'état de sa commande avec son jeton (rien d'autre, et seulement le jour même)
create or replace function public.suivi_commande(t uuid) returns text
language sql stable security definer set search_path = public as $$
  select order_status from public.messages
  where track = t and kind = 'commande' and created_at > now() - interval '24 hours'
$$;
revoke all on function public.suivi_commande(uuid) from public;
grant execute on function public.suivi_commande(uuid) to anon, authenticated;

-- refus avec un mot de l'équipe pour le client
alter table public.messages add column if not exists reply text check (char_length(reply) <= 300);
create or replace function public.suivi(t uuid) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('st', order_status, 'msg', reply) from public.messages
  where track = t and kind = 'commande' and created_at > now() - interval '24 hours'
$$;
revoke all on function public.suivi(uuid) from public;
grant execute on function public.suivi(uuid) to anon, authenticated;
