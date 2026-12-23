-- v9 : musique de la TV 2, pilotée depuis l'admin (onglet « Musique TV 2 »).
-- À coller dans le SQL Editor de Supabase. Relançable sans risque : ne touche à aucune table existante.

-- ---------- Les playlists ----------
create table if not exists public.music_playlists (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 1 and 60),
  url text not null check (char_length(url) between 1 and 500),   -- lien YouTube (playlist ou vidéo)
  position int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- La télécommande (une seule ligne) : ce que l'admin demande ----------
create table if not exists public.music_player (
  id int primary key default 1 check (id = 1),
  playlist_id bigint references public.music_playlists(id) on delete set null,
  start_seq int not null default 0,     -- +1 à chaque « lancer cette playlist »
  skip int not null default 0,          -- morceaux avancés (+) ou reculés (-) depuis ce lancement
  playing boolean not null default true,
  volume int not null default 80 check (volume between 0 and 100),
  updated_at timestamptz not null default now()
);
insert into public.music_player (id) values (1) on conflict (id) do nothing;

-- ---------- Ce que la TV joue vraiment (une seule ligne) ----------
create table if not exists public.music_status (
  id int primary key default 1 check (id = 1),
  playlist_id bigint,
  title text,
  track int,
  total int,
  state text,                           -- playing, paused, loading, blocked
  updated_at timestamptz not null default to_timestamp(0)
);
insert into public.music_status (id) values (1) on conflict (id) do nothing;

-- ---------- Sécurité ----------
-- playlists et télécommande : la TV (non connectée) lit, seuls les admins écrivent
do $$ declare t text; begin
  foreach t in array array['music_playlists','music_player'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "lecture publique" on public.%I', t);
    execute format('create policy "lecture publique" on public.%I for select to anon, authenticated using (true)', t);
    execute format('drop policy if exists "admins écrivent" on public.%I', t);
    execute format('create policy "admins écrivent" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;
-- état de la TV : aucune règle, donc aucun accès direct ; seulement par les fonctions plus bas
alter table public.music_status enable row level security;
revoke all on public.music_status from anon, authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- ---------- Bouton de l'admin : start (v = playlist), play, pause, next, prev, volume (v = 0 à 100) ----------
create or replace function public.music_command(a text, v bigint default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Réservé aux admins'; end if;
  if a = 'start' then
    if not exists (select 1 from public.music_playlists where id = v) then raise exception 'Playlist introuvable'; end if;
    update public.music_player set playlist_id = v, start_seq = start_seq + 1, skip = 0, playing = true, updated_at = now() where id = 1;
  elsif a in ('play','pause') then
    update public.music_player set playing = (a = 'play'), updated_at = now() where id = 1;
  elsif a in ('next','prev') then
    update public.music_player set skip = skip + case a when 'next' then 1 else -1 end, playing = true, updated_at = now() where id = 1;
  elsif a = 'volume' then
    update public.music_player set volume = greatest(0, least(100, coalesce(v, volume)))::int, updated_at = now() where id = 1;
  else raise exception 'Commande inconnue : %', a;
  end if;
end $$;

-- ---------- Lecture par l'admin : télécommande + état de la TV (age = secondes depuis le dernier signe de vie) ----------
create or replace function public.music_state() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Réservé aux admins'; end if;
  return (select jsonb_build_object('player', to_jsonb(p), 'status', to_jsonb(s),
            'age', least(extract(epoch from now() - s.updated_at), 1000000)::int)
          from public.music_player p, public.music_status s where p.id = 1 and s.id = 1);
end $$;

-- ---------- La TV dit ce qu'elle joue. Elle n'est pas connectée : elle ne peut changer QUE cet affichage ----------
create or replace function public.music_report(p_playlist bigint, p_title text, p_track int, p_total int, p_state text) returns void
language sql security definer set search_path = public as $$
  update public.music_status set playlist_id = p_playlist, title = left(p_title, 200), track = p_track, total = p_total,
    state = case when p_state in ('playing','paused','loading','blocked') then p_state else 'loading' end, updated_at = now() where id = 1;
$$;

revoke all on function public.music_command(text, bigint) from public, anon;
revoke all on function public.music_state() from public, anon;
grant execute on function public.music_command(text, bigint) to authenticated;
grant execute on function public.music_state() to authenticated;
grant execute on function public.music_report(bigint, text, int, int, text) to anon, authenticated;

notify pgrst, 'reload schema';
