# Kodas Biblio

App client de Kodas Biblio (café, bibliothèque, coworking) : menu, offres, réservation et carte fidélité.

En ligne : https://kodasbiblio.github.io/

## Base de données (Supabase)

- `supabase/schema.sql` : tables (catégories, articles, offres, horaires, infos, réglages), sécurité RLS (lecture publique, écriture admins seulement), bucket photos.
- `supabase/seed.sql` : remplit la base avec le menu actuel de l'app.
- `config.js` : adresse du projet Supabase + clé publique (publishable/anon). Vide = l'app garde le menu intégré.
- `admin.html` : backoffice (connexion Supabase Auth) pour modifier menu, prix, photos, offres, horaires, infos, annonce.

Pour ajouter un admin : `insert into public.admins (email) values ('email@exemple.com');` dans le SQL Editor.

## En local et déploiement

- `./local.sh start | stop | destroy | url` : lance le site sur http://localhost:8000 (+ lien pour un téléphone sur le même wifi).
- `./local.sh deploy` : pousse `main` → GitHub Pages republie le site ; les fonctions Supabase modifiées sont redéployées (CLI `supabase`, connecté avec `supabase login`).
