-- v7 : plus de types de réservation (le formulaire « Réserver » envoie juste un message).
-- Relançable sans risque.
alter table public.settings drop column if exists reservation_types;
