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

- Ouvrir `https://kodasbiblio.github.io/?tv=1` (la carte) ou `https://kodasbiblio.github.io/?tv=2` (la vitrine en images), ou `http://localhost:8000/?tv=1` / `?tv=2` en local : l'affichage remplit l'écran, sans le site habituel (seul le paramètre `?tv=` dans l'adresse déclenche le mode TV ; sur TV 1, l'écran figé est mémorisé dans le navigateur de la TV).
- **TV 1 (`?tv=1`)** : diaporama texte de la carte — offres du moment avec le petit-déj mis en avant, catégories découpées en écrans pour tenir sans déborder (le petit-déj réunit les duos et les extras sur un seul écran), puis signatures. Rafraîchi depuis Supabase chaque minute.
- **TV 2 (`?tv=2`)** : vitrine en photos — ouverture sur le mur peint et la citation arabe « هنا الفن حتى لا تقتلنا الحقيقة », offres illustrées du moment, puis un écran par plat photographié (fond ambiant flouté, cadre photo, nom, description, prix et estimation des calories à plat) ; le diaporama se termine sur le dernier plat photographié. Transitions : fondu enchaîné avec léger zoom continu ; un flou bref (focus pull) sur la photo aux passages de chapitre (ouverture → offres, offres → premier plat, retour à l'ouverture en boucle), sans flou entre deux plats ni sur le texte. Rafraîchi depuis Supabase chaque minute. Un lecteur musique YouTube ou SoundCloud peut être incrusté en haut à gauche pour écouter de la musique pendant que les slides tournent ; le lien se change directement sur TV2 (touche `M` ou 5 clics rapides sur le logo), mémorisé dans le navigateur de la TV.
- **Musique de la TV 2** : se règle dans l'admin, onglet « Musique TV 2 » (playlists YouTube nommées, lancer, pause, suivant, précédent, volume). À la fin d'une playlist, la suivante démarre, puis on revient à la première. La TV lit les ordres toutes les 5 s (`musique.js`, tables dans `supabase/v9-musique.sql`). Dès qu'une playlist a été lancée depuis l'admin, le lien réglé sur la TV (touche `M`) n'est plus utilisé. Touche `V` ou bouton œil : masque / affiche la vidéo, la musique continue.
- Télécommande / clavier : ← → ou OK pour changer d'écran, `P` ou Play/Pause pour mettre en pause, `F` pour le plein écran ; clic sur la moitié droite = suivant, moitié gauche = précédent.
- **TV 1, figer un écran ou boucle** : `P` / Play-Pause (ou le bouton du pied de page) fige l'écran affiché au lieu de laisser tourner le diaporama ; les flèches ou les tuiles permettent de choisir un autre écran à figer. Le choix est mémorisé dans le navigateur de la TV (il survit à un rechargement ou à une coupure) ; un nouvel appui sur `P` / Play-Pause relance la boucle. Les boutons du pied de page s'effacent après quelques secondes sans activité (même en pause) et reviennent au premier geste ; quand ils sont masqués, la citation arabe « هنا الفن حتى لا تقتلنا الحقيقة », alignée à gauche dans le pied avec un léger dévoilement de droite à gauche, et l'invitation « Scanne pour voir le menu sur ton téléphone » avec une main pointant vers le QR code ; la tuile de l'écran en cours se remplit progressivement pour indiquer le temps restant avant le changement d'écran.
- Un QR code dans l'en-tête du mode TV 1 (`?tv=1`), visible sur tous ses écrans, est généré à l'affichage (aucune image à préparer) et ouvre `/#carte` sur le téléphone : l'adresse du site en cours, ou `https://kodasbiblio.github.io/#carte` si la TV est ouverte en local sur `localhost`.

## En local et déploiement

- `./local.sh start | stop | destroy | url` : lance le site sur http://localhost:8000 (+ lien pour un téléphone sur le même wifi).
- `./local.sh deploy` : pousse `main` → GitHub Pages republie le site ; les fonctions Supabase modifiées sont redéployées (CLI `supabase`, connecté avec `supabase login`).
