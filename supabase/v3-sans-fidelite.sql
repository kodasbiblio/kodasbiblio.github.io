-- v3 : plus de carte fidélité (code du jour), plus de fermeture exceptionnelle ni d'annonce réglables dans l'admin
drop function if exists public.code_du_jour();
drop function if exists public.verifier_code_fidelite(text);
drop function if exists public.fidelite_code_pour(date);
drop table if exists public.fidelite_secret;
drop table if exists public.fidelite_essais;
alter table public.settings drop column if exists fidelity_code;
update public.settings set closed_today = false, announcement = null, closed_message = null;
