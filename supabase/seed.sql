-- =====================================================================
-- Kodas Biblio : données de départ (menu, offres, horaires actuels de l'app)
-- À lancer UNE fois après schema.sql. Ne fait rien si le menu existe déjà.
-- =====================================================================
do $seed$ begin
if exists (select 1 from public.items) then
  raise notice 'Menu déjà rempli : rien à faire.';
  return;
end if;

-- Horaires : 9h30 - 22h00, lundi fermé
insert into public.hours (dow, opens, closes, closed) values
 (0,'09:30','22:00',false),(1,null,null,true),(2,'09:30','22:00',false),(3,'09:30','22:00',false),
 (4,'09:30','22:00',false),(5,'09:30','22:00',false),(6,'09:30','22:00',false)
on conflict (dow) do nothing;

insert into public.settings (id, hero_title, hero_highlight, hero_subtitle, hero_photo, instagram, reservation_types, fidelity_code) values
 (1, 'Café, livres', '& coworking', 'Ton coin pour lire, bosser et bien manger.', 'img/hero.webp', 'kodas_biblio',
  'Une table, Un match, Du coworking, Un anniversaire', '2027')
on conflict (id) do nothing;

insert into public.infos (title, body, position) values
 ('Petit-déjeuner', 'De 9h30 à 14h00 : choisis ton duo dès 4,5 DT, puis ajoute tes extras.', 10),
 ('Coworking', 'Prends une table, branche ton PC. Pendant les vacances scolaires, le coworking est gratuit avec une consommation.', 20),
 ('Matchs en direct', 'Les grands matchs passent sur l''écran. Pendant le match, ton soda est offert avec chaque plat. Réserve ta table dans l''app.', 30);

-- Catégories
insert into public.categories (id,name,note,position) values ('petit-dej','Petit-déj','Compose ton petit-déj, de 9h30 à 14h00',10);
insert into public.categories (id,name,note,position) values ('kodas-go','Kodas & Go','Offre de lancement, à emporter : un café + un cookie au choix',20);
insert into public.categories (id,name,note,position) values ('coffee','Coffee',null,30);
insert into public.categories (id,name,note,position) values ('tea','Tea',null,40);
insert into public.categories (id,name,note,position) values ('macchiato','Macchiato','Hot coffee',50);
insert into public.categories (id,name,note,position) values ('frappuccino','Frappuccino','Iced coffee',60);
insert into public.categories (id,name,note,position) values ('iced-coffee','Iced coffee','Classique',70);
insert into public.categories (id,name,note,position) values ('jus-smoothies','Jus & smoothies',null,80);
insert into public.categories (id,name,note,position) values ('milk-shake','Milk-shake',null,90);
insert into public.categories (id,name,note,position) values ('mojito','Mojito',null,100);
insert into public.categories (id,name,note,position) values ('sucre','Sucré','Pancakes, gaufres, crêpes',110);
insert into public.categories (id,name,note,position) values ('sale','Salé',null,120);

-- Articles
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('petit-dej','1. Choisis ton duo','Duo classique',4.5,'Café + viennoiserie','img/duo-classique.webp',10,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('petit-dej','1. Choisis ton duo','Duo tunisien',5.5,'Café + mlewi. Sucré : chocolat ou beurre & chamia. Salé : fromage harissa','img/mlewi.webp',20,30,'Café + mlewi, de 9h30 à 14h');
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('petit-dej','1. Choisis ton duo','Duo fresh',6,'Jus + viennoiserie',null,30,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('petit-dej','1. Choisis ton duo','Duo healthy',6.5,'Bowl granola + café',null,40,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('petit-dej','1. Choisis ton duo','Duo gourmand',10,'Café + omelette toast club, jambon ou thon, petite salade','img/omelette.webp',50,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('petit-dej','1. Choisis ton duo','Duo parisien',10,'Café + crêpe salée ou chocolat',null,60,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('petit-dej','2. Ajoute tes extras','عظمتين في الزبدة',6,'Signature. Fromage triangle, harissa, huile d''olive, olives','img/nebli.webp',70,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('petit-dej','2. Ajoute tes extras','Ojja',6,'Signature','img/ojja.webp',80,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('petit-dej','2. Ajoute tes extras','Plat Nébli',6.5,'2 œufs à la coque, harissa, fromage, olives, huile d''olive. Mlewi ou 2 toasts offerts','img/nebli-plat.webp',90,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('petit-dej','2. Ajoute tes extras','Plat Hlou',6.5,'2 œufs à la coque, zibda, dattes, maajoun, chamia. Mlewi ou 2 toasts offerts','img/hlou.webp',100,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('petit-dej','2. Ajoute tes extras','Omelette',4,null,null,110,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('petit-dej','2. Ajoute tes extras','Mini salade tunisienne',3,null,null,120,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('petit-dej','2. Ajoute tes extras','Bsiisa',3.5,null,null,130,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('petit-dej','2. Ajoute tes extras','Grain d''Or',3.5,null,null,140,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('petit-dej','2. Ajoute tes extras','Thon ou jambon',2,null,null,150,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('petit-dej','Suppléments','Mlewi, œuf, fromage ou huile d''olive',1,null,null,160,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('kodas-go',null,'Café + cookie lotus',9.9,null,'img/cookie.webp',10,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('kodas-go',null,'Café + cookie pistache',9.9,null,'img/cookie-pistache.webp',20,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('kodas-go',null,'Café + cookie chocolat noisette',9.9,null,'img/cookie-choco.webp',30,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('coffee',null,'Express',2.8,null,null,10,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('coffee',null,'Express macchiato',3.2,null,null,20,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('coffee',null,'Nescafé',3.2,null,null,30,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('coffee',null,'Chocolat au lait',3.2,null,null,40,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('coffee',null,'Americano',3.2,null,null,50,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('coffee',null,'Direct latté',3.5,null,'img/direct.webp',60,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('coffee',null,'Americano double',4,null,null,70,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('coffee',null,'Café turc',4,null,null,80,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('coffee',null,'Cappuccino',4,null,null,90,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('coffee',null,'Hot chocolate',5,null,'img/hotchoc.webp',100,20,'Chaud, onctueux, gourmand');
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('coffee',null,'Hot choco marshmallows',7,null,null,110,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('tea',null,'Thé vert',3,null,'img/the-vert.webp',10,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('tea',null,'Thé noir',3,null,null,20,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('tea',null,'Thé au jasmin',3,null,null,30,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('tea',null,'Vert miel',4,null,null,40,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('tea',null,'Vert fruits secs',4.5,null,null,50,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('tea',null,'Infusion tea',4.5,null,null,60,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('tea',null,'Iced green nature',5,null,null,70,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('tea',null,'Iced yellow citron',7,null,null,80,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('tea',null,'Iced bleu turquoise',7,null,null,90,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('tea',null,'Iced red pinky',7,null,null,100,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('macchiato','Arôme','Caramel',6,null,null,10,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('macchiato','Arôme','Noisette',6,null,null,20,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('macchiato','Arôme','Vanille',6,null,null,30,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('macchiato','Arôme','Bleu latte',6,null,null,40,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('macchiato','Crème','Chocolat',6,null,null,50,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('macchiato','Crème','Oreo',7,null,null,60,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('macchiato','Crème','Spèculoos',7,null,null,70,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('macchiato','Crème','Bueno',7,null,null,80,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('macchiato','Crème','Pistachio',7.5,null,null,90,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('frappuccino',null,'Healthy americano',6.5,null,null,10,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('frappuccino',null,'Caramel',7.5,null,null,20,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('frappuccino',null,'Noisette',7.5,null,null,30,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('frappuccino',null,'Vanille',7.5,null,null,40,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('frappuccino',null,'Bleu ice latte',7.5,null,null,50,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('frappuccino',null,'Chocolat',8.5,null,null,60,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('frappuccino',null,'Bueno',9.5,null,null,70,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('frappuccino',null,'Oreo',9.5,null,null,80,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('frappuccino',null,'Spèculoos',9.5,null,null,90,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('frappuccino',null,'Pistache',9.5,null,null,100,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('iced-coffee',null,'Latte',5,null,null,10,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('iced-coffee',null,'Americano',5,null,null,20,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('iced-coffee',null,'Chocolat',6.5,null,null,30,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('iced-coffee',null,'Bleu latte',6.5,null,null,40,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('iced-coffee',null,'Caramel',6.5,null,null,50,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('iced-coffee',null,'Noisette',6.5,null,null,60,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('iced-coffee',null,'Vanille',6.5,null,null,70,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('jus-smoothies',null,'Citron',4,null,null,10,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('jus-smoothies',null,'Orange',4,null,null,20,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('jus-smoothies',null,'Banane',6,null,null,30,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('jus-smoothies',null,'Fraise',6,null,null,40,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('jus-smoothies',null,'Orange banane',6.5,null,null,50,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('jus-smoothies',null,'Énergétique',7.5,null,null,60,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('jus-smoothies',null,'Detox',7.5,null,null,70,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('jus-smoothies',null,'Winter detox',9.5,null,null,80,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('jus-smoothies',null,'Power green boost',9.5,null,null,90,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('jus-smoothies',null,'Black énergétique',9.5,null,null,100,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('milk-shake',null,'Banane',7,null,null,10,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('milk-shake',null,'Chocolat',7,null,null,20,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('milk-shake',null,'Banane chocolat',9,null,null,30,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('milk-shake',null,'Banane vanille',9,null,null,40,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('milk-shake',null,'Oreo vanille',9,null,null,50,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('milk-shake',null,'Fruits rouges',9,null,null,60,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('milk-shake',null,'Fraise vanille',9.5,null,null,70,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('milk-shake',null,'Framboise fraise',9.5,null,null,80,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('milk-shake',null,'Pistache black choco',10,null,null,90,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('mojito',null,'Virgin',7,null,null,10,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('mojito',null,'Bleu sky',8.5,null,null,20,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('mojito',null,'Red bloody',8.5,null,null,30,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('mojito',null,'Piña colada',8.5,null,null,40,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('mojito',null,'Water-melon',8.5,null,null,50,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('mojito',null,'Melon',8.5,null,null,60,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('mojito',null,'Power-bull',12,null,null,70,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('sucre',null,'Black',8,'Chocolat',null,10,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('sucre',null,'Benna',10,'Chocolat, banane ou fruits de saison',null,20,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('sucre',null,'Soft healthy',12,'Fruits de saison, miel, beurre de cacahuètes',null,30,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('sucre',null,'Spechoco',12.5,'Chocolat, spéculoos, fruits de saison',null,40,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('sucre',null,'Buenochoco',13.5,'Chocolat, bueno, fruits de saison',null,50,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('sucre',null,'Pinky',14,'Chocolat, framboise, fruits de saison','img/pinky.webp',60,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('sucre',null,'Trendy caramel pancakes',14,'Caramel, chocolat, fruits de saison',null,70,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('sucre',null,'Trendy noisette pancakes',14,'Noisette, chocolat, fruits de saison',null,80,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text,signature_title,signature_from) values ('sale','Omelette toasts club','Basic',8,null,'img/omelette.webp',10,10,'Notre plat signature','Omelette toasts club',true);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('sale','Omelette toasts club','Jambon',10,null,null,20,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('sale','Omelette toasts club','Pepperoni',10,null,null,30,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('sale','Omelette toasts club','Thon',10,null,null,40,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('sale','Omelette toasts club','Escalope',13,null,null,50,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('sale','Omelette toasts club','Cordon bleu',14,null,null,60,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('sale','Ciabatta ou toasts','Jambon',6,null,null,70,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('sale','Ciabatta ou toasts','Thon',7,null,null,80,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('sale','Ciabatta ou toasts','Pepperoni',7,null,null,90,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('sale','Ciabatta ou toasts','Escalope',8,null,null,100,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('sale','Ciabatta ou toasts','Cordon bleu',9.5,null,null,110,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('sale','Tacos ou mlewi','Jambon',6.5,null,'img/tacos-jambon.webp',120,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('sale','Tacos ou mlewi','Thon',7,null,'img/tacos-thon.webp',130,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('sale','Tacos ou mlewi','Pepperoni',7,null,null,140,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('sale','Tacos ou mlewi','Escalope',8,null,'img/tacos-escalope.webp',150,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('sale','Tacos ou mlewi','Cordon bleu',9.5,null,null,160,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('sale','Crêpes ou gaufres','Jambon',10,null,null,170,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('sale','Crêpes ou gaufres','Thon',10,null,null,180,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('sale','Crêpes ou gaufres','Tunisienne',12,null,null,190,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('sale','Crêpes ou gaufres','Escalope',13,null,null,200,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('sale','Crêpes ou gaufres','Pizza',12,null,null,210,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('sale','Crêpes ou gaufres','French',12,null,null,220,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('sale','Healthy','Pizza healthy',15,'Pâte aux flocons d''avoine','img/pizza-healthy.webp',230,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('sale','Suppléments','Frites',2,null,null,240,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('sale','Suppléments','Cheddar',2.5,null,null,250,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('sale','Suppléments','Thon',3,null,null,260,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('sale','Suppléments','Jambon',3,null,null,270,null,null);
insert into public.items (category_id,section,name,price,description,photo_url,position,signature_position,signature_text) values ('sale','Suppléments','Double',2.5,null,null,280,null,null);

-- Offres
insert into public.offers (kicker,title,price_text,subtitle,photo_url,position) values ('Kodas & Go, offre de lancement','Un café + un cookie','9,9 DT','Cookie au choix : lotus, pistache ou chocolat noisette.','img/cookie.webp',10);
insert into public.offers (kicker,title,price_text,subtitle,photo_url,position) values ('Pendant les matchs','Ton soda offert','avec chaque plat','Valable pendant le match. Réserve ta table dans l''app.','img/match.webp',20);
insert into public.offers (kicker,title,price_text,subtitle,photo_url,position) values ('Vacances scolaires','Coworking gratuit','avec une conso','Mode révisions activé.','img/cowork.webp',30);

end $seed$;
