# Kodas Biblio

App client de Kodas Biblio (café, bibliothèque, coworking) : menu, offres et réservation.

En ligne : https://kodasbiblio.github.io/

## Base de données (Supabase)

- `supabase/schema.sql` : tables (catégories, articles, offres, horaires, infos, réglages), sécurité RLS (lecture publique, écriture admins seulement), bucket photos.
- `supabase/seed.sql` : remplit la base avec le menu actuel de l'app.
- `config.js` : adresse du projet Supabase + clé publique (publishable/anon). Vide = l'app garde le menu intégré.
- `admin.html` : backoffice (connexion Supabase Auth) pour modifier menu, prix, photos, offres, horaires, infos, annonce.

Pour ajouter un admin : `insert into public.admins (email) values ('email@exemple.com');` dans le SQL Editor.

## Mode TV (affichage sur télévision)

- Ouvrir `https://kodasbiblio.github.io/?tv=1` (la carte) ou `https://kodasbiblio.github.io/?tv=2` (la vitrine en images), ou `http://localhost:8000/?tv=1` / `?tv=2` en local : l'affichage remplit l'écran, sans le site habituel (rien n'est mémorisé, seul le paramètre `?tv=` dans l'adresse déclenche le mode TV).
- **TV 1 (`?tv=1`)** : diaporama texte de la carte — offres du moment avec le petit-déj mis en avant, catégories découpées en écrans pour tenir sans déborder, puis signatures. Rafraîchi depuis Supabase chaque minute.
- **TV 2 (`?tv=2`)** : vitrine en photos — ouverture sur la salle, offres illustrées du moment, chaque catégorie qui a des photos s'ouvre sur un mur d'images qui défile, puis un écran par plat photographié (fond ambiant flouté, cadre photo, nom, description, prix et estimation des calories à plat), et clôture avec les horaires et l'Instagram. Rafraîchi depuis Supabase chaque minute.
- Télécommande / clavier : ← → ou OK pour changer d'écran, `P` ou Play/Pause pour mettre en pause, `F` pour le plein écran ; clic sur la moitié droite = suivant, moitié gauche = précédent.
- Un QR code dans l'en-tête du mode TV 1 (`?tv=1`), visible sur tous ses écrans, est généré à l'affichage (aucune image à préparer) et ouvre `/#carte` sur le téléphone : l'adresse du site en cours, ou `https://kodasbiblio.github.io/#carte` si la TV est ouverte en local sur `localhost`.

## En local et déploiement

- `./local.sh start | stop | destroy | url` : lance le site sur http://localhost:8000 (+ lien pour un téléphone sur le même wifi).
- `./local.sh deploy` : pousse `main` → GitHub Pages republie le site ; les fonctions Supabase modifiées sont redéployées (CLI `supabase`, connecté avec `supabase login`).
