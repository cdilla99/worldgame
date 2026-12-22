/* Presentation catalog. Canonical country records and saved game data stay English. */
(function (root) {
  'use strict';
  const entries = `
Updated December 18, 2026|Mis à jour le 18 décembre 2026
Delete account|Supprimer le compte
Delete your account|Supprimer votre compte
This permanently deletes your Earthling account, synced progress, leaderboard entries, and saved Santa lists. This cannot be undone.|Cette action supprime définitivement votre compte Earthling, votre progression synchronisée, vos classements et vos listes du père Noël. Cette action est irréversible.
Type your account email to confirm|Saisissez l’adresse e-mail de votre compte pour confirmer
Permanently delete account|Supprimer définitivement le compte
Delete your Earthling account|Supprimer votre compte Earthling
Sign in to verify ownership, then confirm deletion with your account email.|Connectez-vous pour vérifier que le compte vous appartient, puis confirmez la suppression avec son adresse e-mail.
Continue to account deletion|Continuer vers la suppression du compte
Account-linked profiles saved in this browser are removed. Copies cached on other devices may remain until you clear those devices.|Les profils liés au compte enregistrés dans ce navigateur sont supprimés. Les copies en cache sur d’autres appareils peuvent subsister jusqu’à leur effacement sur ces appareils.
Anonymous usage totals and provider backups or security logs follow their retention policies.|Les totaux d’utilisation anonymes ainsi que les sauvegardes et journaux de sécurité des prestataires suivent leurs politiques de conservation.
If you cannot sign in, request account deletion at|Si vous ne pouvez pas vous connecter, demandez la suppression du compte à
. We verify account ownership before deleting data.|. Nous vérifions que le compte vous appartient avant de supprimer les données.
Delete your account from the player account menu or the|Supprimez votre compte depuis le menu du joueur ou la
account deletion page|page de suppression du compte
. Deletion removes your account, synced progress, leaderboard entries, and saved Santa lists. Account-linked profiles in the browser completing deletion are removed; copies cached on other devices may remain until cleared. Anonymous usage totals and provider backups or security logs follow their retention policies.|. La suppression efface votre compte, votre progression synchronisée, vos classements et vos listes du père Noël. Les profils liés au compte dans le navigateur effectuant la suppression sont effacés ; les copies en cache sur d’autres appareils peuvent subsister jusqu’à leur effacement. Les totaux d’utilisation anonymes ainsi que les sauvegardes et journaux de sécurité des prestataires suivent leurs politiques de conservation.
Deleting account…|Suppression du compte…
Account deleted. Clear this browser’s site data to remove cached progress.|Compte supprimé. Effacez les données du site dans ce navigateur pour supprimer la progression en cache.
Your account and associated data have been deleted.|Votre compte et les données associées ont été supprimés.
Enter your account email to confirm deletion.|Saisissez l’adresse e-mail de votre compte pour confirmer la suppression.
The selected player changed. Close this dialog and try again.|Le joueur sélectionné a changé. Fermez cette fenêtre et réessayez.
Sign in again to delete your account.|Reconnectez-vous pour supprimer votre compte.
Could not delete your account. Please retry or contact support.|Impossible de supprimer votre compte. Réessayez ou contactez l’assistance.
Close account dialog|Fermer la fenêtre du compte
Create a free account or sign in with email or Google.|Créez un compte gratuit ou connectez-vous par e-mail ou avec Google.
Connect to the internet to sign in.|Connectez-vous à Internet pour accéder à votre compte.
Create free account|Créer un compte gratuit
Sign up|S’inscrire
Your account|Votre compte
Save progress and join leaderboards.|Sauvegardez votre progression et rejoignez les classements.
Show continent|Afficher le continent
Hints used|Indices utilisés
Unknown hint.|Indice inconnu.
Reveal the continent first.|Affichez d’abord le continent.
Could not save your hint. Please retry.|Impossible d’enregistrer l’indice. Réessayez.
Starts easy and adapts as you play.|Commence en facile et s’adapte pendant le jeu.
Medium: 5+ correct in 60s|Moyen : 5 bonnes réponses ou plus en 60 s
Auto: 5+ Medium-or-harder correct, 80% accuracy in 60s|Auto : 5 bonnes réponses de niveau Moyen ou supérieur, 80 % de réussite en 60 s
Auto: 5+ Hard-or-harder correct, 80% accuracy in 60s|Auto : 5 bonnes réponses de niveau Difficile ou supérieur, 80 % de réussite en 60 s
points if correct|points si correct
Scoring · hints are free|Points · indices gratuits
Each country star is worth 1 base point.|Chaque étoile du pays vaut 1 point de base.
Exact typed answer: 3× base points.|Nom exact saisi : 3× les points de base.
Close spelling: 2× base points.|Orthographe approchante : 2× les points de base.
Switch from typing to options: 2× base points.|Passer de la saisie aux choix : 2× les points de base.
Choose options directly: 1× base points.|Choisir directement les options : 1× les points de base.
Flag and region hints do not reduce points.|Les indices de drapeau et de région ne réduisent pas les points.
Wrong answers, skips and reveals: 0 points.|Erreur, pays passé ou réponse révélée : 0 point.
Edit nickname|Modifier le pseudonyme
Try another|En proposer un autre
Other players see this name on the leaderboard.|Les autres joueurs voient ce nom dans le classement.
Earthling Game|Earthling Game
Privacy - Earthling Game|Confidentialité - Earthling Game
Play Earthling Game (earthlinggame). Explore 197 countries, find places on a 3D globe, and test your geography in country and shape quizzes.|Jouez à Earthling Game (earthlinggame). Explorez 197 pays, trouvez des lieux sur un globe 3D et testez votre géographie avec des quiz de pays et de silhouettes.
Learn about Earthling Game (earthlinggame), a free geography game built for curious children and families to explore the world.|Découvrez Earthling Game (earthlinggame), un jeu de géographie gratuit conçu pour les enfants curieux et les familles qui souhaitent explorer le monde.
Privacy information for Earthling Game (earthlinggame): sign-in, saved progress, leaderboards and account data.|Informations de confidentialité d’Earthling Game (earthlinggame) : connexion, progression enregistrée, classements et données du compte.
Earthling Game — orange globe logo on a dark green background|Earthling Game — logo de globe orange sur fond vert foncé
I built Earthling Game (earthlinggame) in Toronto for my curious children. They were really interested in geography, the globe and learning more about the world, so I made an app we could explore together.|J’ai créé Earthling Game (earthlinggame) à Toronto pour mes enfants curieux. Ils s’intéressaient beaucoup à la géographie, au globe et au monde, alors j’ai conçu une application que nous pourrions explorer ensemble.
Hard unlocked!|Niveau Difficile débloqué !
Expert unlocked!|Niveau Expert débloqué !
Play Hard|Jouer en Difficile
Play Expert|Jouer en Expert
Play Medium to unlock Hard.|Jouez en Moyen pour débloquer Difficile.
Unlock Hard: {count}/3 games|Débloquer Difficile : {count}/3 parties
Unlock Expert: {count}/3 games|Débloquer Expert : {count}/3 parties
Medium: 4+ countries in 60s|Moyen : 4 pays ou plus en 60 s
Medium: 20+ points in 60s|Moyen : 20 points ou plus en 60 s
Hard: 5+ countries in 60s|Difficile : 5 pays ou plus en 60 s
Hard: 25+ points in 60s|Difficile : 25 points ou plus en 60 s
Sign in free|Se connecter gratuitement
Sign in free to play Medium and Auto.|Connectez-vous gratuitement pour jouer en Moyen et Auto.
Your account is free. Save your progress across devices.|Votre compte est gratuit. Enregistrez votre progression sur tous vos appareils.
Earned difficulties are saved privately to your account and kept until your account is deleted. Qualifying game results sync across devices.|Les niveaux débloqués sont enregistrés de manière privée dans votre compte et conservés jusqu’à sa suppression. Les résultats répondant aux critères sont synchronisés entre vos appareils.
Earn this difficulty through completed games.|Débloquez ce niveau en terminant des parties.
Sign in for free to play Medium and Auto. Earn Hard and Expert as you play.|Connectez-vous gratuitement pour jouer en Moyen et Auto. Débloquez Difficile et Expert en jouant.
Starts fresh each run and adjusts as you play.|Repart de zéro à chaque partie et s’adapte pendant le jeu.
Novice|Débutant
Navigator|Navigateur
Cartographer|Cartographe
Qualify in three completed games to earn the next difficulty.|Réussissez trois parties répondant aux critères pour débloquer le niveau suivant.
Hard: {count}/3 qualifying Medium games.|Difficile : {count}/3 parties Moyen réussies.
Expert: {count}/3 qualifying Hard games.|Expert : {count}/3 parties Difficile réussies.
All levels unlocked.|Tous les niveaux sont débloqués.
Find 4+ countries in a completed 60-second Medium Hunt.|Trouvez au moins 4 pays dans une chasse Moyen de 60 secondes terminée.
Score 20+ in a completed 60-second Medium Quiz.|Marquez au moins 20 points dans un quiz Moyen de 60 secondes terminé.
Find 5+ countries in a completed 60-second Hard Hunt.|Trouvez au moins 5 pays dans une chasse Difficile de 60 secondes terminée.
Score 25+ in a completed 60-second Hard Quiz.|Marquez au moins 25 points dans un quiz Difficile de 60 secondes terminé.
Progress sync unavailable. Retry sync.|Synchronisation indisponible. Réessayez.
Loading saved achievements…|Chargement des réussites enregistrées…
Retry sync|Réessayer la synchronisation
Edit Naughty List|Modifier la liste des enfants coquins
Names for Santa's Naughty List|Noms pour la liste des enfants coquins du père Noël
Names saved.|Noms enregistrés.
Santa's Nice List and optional Naughty List save first names or nicknames privately to your account in Supabase. They appear at the North Pole for anyone using your signed-in account. Other accounts cannot see them. You can edit or remove them in the player account menu. The surrounding names are fictional entries drawn from popular first names, not other players' records.|La liste des enfants sages du père Noël et la liste facultative des enfants coquins enregistrent des prénoms ou des surnoms de manière privée dans votre compte Supabase. Ils apparaissent au pôle Nord pour toute personne utilisant votre compte connecté. Les autres comptes ne peuvent pas les voir. Vous pouvez les modifier ou les supprimer dans le menu du compte joueur. Les noms qui les entourent sont des exemples fictifs tirés de prénoms populaires, et non les données d'autres joueurs.
Sign in to unlock Medium, Hard, Expert, and Auto.|Connectez-vous pour débloquer les niveaux Moyen, Difficile, Expert et Auto.
Sign in to unlock|Se connecter pour débloquer
Sign in to unlock this difficulty.|Connectez-vous pour débloquer ce niveau.
Answers|Réponses
Mode|Mode
Accuracy|Précision
Other|Autre
Completed|Terminées
Wins|Victoires
Population size:|Taille de la population :
Invalid login credentials|Identifiants de connexion non valides
Email not confirmed|Adresse courriel non confirmée
Email rate limit exceeded|Limite d’envoi de courriels dépassée
User already registered|Utilisateur déjà inscrit
about 300,000 people|environ 300,000 personnes
about 300,000|environ 300,000
~300,000 people|~300,000 personnes
around 83,500 square kilometers|environ 83,500 kilomètres carrés
~83,500 square kilometers|~83,500 km²
~83,500 km²|~83,500 km²
about 380,000 people|environ 380,000 personnes
about 380,000|environ 380,000
~380,000 people|~380,000 personnes
around 1,630 square kilometers|environ 1,630 kilomètres carrés
~1,630 square kilometers|~1,630 km²
~1,630 km²|~1,630 km²
about 350,000 people|environ 350,000 personnes
about 350,000|environ 350,000
~350,000 people|~350,000 personnes
around 1,130 square kilometers|environ 1,130 kilomètres carrés
~1,130 square kilometers|~1,130 km²
~1,130 km²|~1,130 km²
about 880,000 people|environ 880,000 personnes
about 880,000|environ 880,000
~880,000 people|~880,000 personnes
around 2,510 square kilometers|environ 2,510 kilomètres carrés
~2,510 square kilometers|~2,510 km²
~2,510 km²|~2,510 km²
about 320,000 people|environ 320,000 personnes
about 320,000|environ 320,000
~320,000 people|~320,000 personnes
around 374 square kilometers|environ 374 kilomètres carrés
~374 square kilometers|~374 km²
~374 km²|~374 km²
27,611 people (1 January 2026)|27,611 personnes (1er janvier 2026)
27,611 (1 January 2026)|27,611 (1er janvier 2026)
around 288 square kilometers|environ 288 kilomètres carrés
~288 square kilometers|~288 km²
~288 km²|~288 km²
3,348 people (1 January 2026)|3,348 personnes (1er janvier 2026)
3,348 (1 January 2026)|3,348 (1er janvier 2026)
around 21 square kilometers|environ 21 kilomètres carrés
~21 square kilometers|~21 km²
~21 km²|~21 km²
2,270 people (1 January 2026)|2,270 personnes (1er janvier 2026)
2,270 (1 January 2026)|2,270 (1er janvier 2026)
around 13 square kilometers|environ 13 kilomètres carrés
~13 square kilometers|~13 km²
~13 km²|~13 km²
about 1,700 people|environ 1,700 personnes
about 1,700|environ 1,700
~1,700 people|~1,700 personnes
around 135 square kilometers|environ 135 kilomètres carrés
~135 square kilometers|~135 km²
~135 km²|~135 km²
about 600 people|environ 600 personnes
about 600|environ 600
~600 people|~600 personnes
around 14 square kilometers|environ 14 kilomètres carrés
~14 square kilometers|~14 km²
~14 km²|~14 km²
about 2,500 residents|environ 2,500 résidents
~2,500 residents|~2,500 résidents
around 61,000 square kilometers|environ 61,000 kilomètres carrés
~61,000 square kilometers|~61,000 km²
~61,000 km²|~61,000 km²
a rotating staff of about 20 people|une équipe en rotation d’environ 20 personnes
a rotating staff of about 20|une équipe en rotation d’environ 20
a rotating staff of ~20 people|une équipe en rotation d’~20 personnes
around 377 square kilometers|environ 377 kilomètres carrés
~377 square kilometers|~377 km²
~377 km²|~377 km²
about 600,000 people|environ 600,000 personnes
about 600,000|environ 600,000
~600,000 people|~600,000 personnes
around 266,000 square kilometers|environ 266,000 kilomètres carrés
~266,000 square kilometers|~266,000 km²
~266,000 km²|~266,000 km²
about 57,000 people|environ 57,000 personnes
about 57,000|environ 57,000
~57,000 people|~57,000 personnes
around 2,166,000 square kilometers|environ 2,166,000 kilomètres carrés
~2,166,000 square kilometers|~2,166,000 km²
~2,166,000 km²|~2,166,000 km²
47,329 people (2020 census)|47,329 personnes (2020 recensement)
47,329 (2020 census)|47,329 (2020 recensement)
457 square kilometers|457 kilomètres carrés
457 km²|457 km²
87,146 people (2020 census)|87,146 personnes (2020 recensement)
87,146 (2020 census)|87,146 (2020 recensement)
347 square kilometers|347 kilomètres carrés
347 km²|347 km²
153,836 people (2020 census)|153,836 personnes (2020 recensement)
153,836 (2020 census)|153,836 (2020 recensement)
541 square kilometers|541 kilomètres carrés
541 km²|541 km²
49,710 people (2020 census)|49,710 personnes (2020 recensement)
49,710 (2020 census)|49,710 (2020 recensement)
199 square kilometers|199 kilomètres carrés
199 km²|199 km²
3,285,874 people (2020 census)|3,285,874 personnes (2020 recensement)
3,285,874 (2020 census)|3,285,874 (2020 recensement)
8,868 square kilometers|8,868 kilomètres carrés
8,868 km²|8,868 km²
No permanent population; research and government staff are present|Aucune population permanente; du personnel de recherche et des administrations est présent
about 3,800 square kilometers|environ 3,800 kilomètres carrés
~3,800 square kilometers|~3,800 km²
~3,800 km²|~3,800 km²
No permanent civilian population; base personnel and contractors are present|Aucune population civile permanente; du personnel de la base et des sous-traitants sont présents
60 square kilometers of land|60 kilomètres carrés de terres
60 km² of land|60 km² de terres
about 5,100 people (combined 2025 island estimates)|environ 5,100 personnes (combined 2025 island estimations)
about 5,100 (combined 2025 island estimates)|environ 5,100 (combined 2025 island estimations)
~5,100 people (combined 2025 island estimates)|~5,100 personnes (combined 2025 island estimations)
394 square kilometers (including outlying islands)|394 kilomètres carrés (including outlying islands)
394 km² (including outlying islands)|394 km² (including outlying islands)
40 people (2021, inhabited Pitcairn Island)|40 personnes (2021, inhabited Pitcairn Island)
40 (2021, inhabited Pitcairn Island)|40 (2021, inhabited Pitcairn Island)
47 square kilometers (four-island group)|47 kilomètres carrés (four-island group)
47 km² (four-island group)|47 km² (four-island group)
about 16,000 people (2024 estimate)|environ 16,000 personnes (2024 estimation)
about 16,000 (2024 estimate)|environ 16,000 (2024 estimation)
~16,000 people (2024 estimate)|~16,000 personnes (2024 estimation)
91 square kilometers|91 kilomètres carrés
91 km²|91 km²
about 3,700 people (2021 estimated usual residents)|environ 3,700 personnes (2021 estimationd usual résidents)
about 3,700 (2021 estimated usual residents)|environ 3,700 (2021 estimationd usual résidents)
~3,700 people (2021 estimated usual residents)|~3,700 personnes (2021 estimationd usual résidents)
12,173 square kilometers|12,173 kilomètres carrés
12,173 km²|12,173 km²
about 88,000 people (2024 estimate)|environ 88,000 personnes (2024 estimation)
about 88,000 (2024 estimate)|environ 88,000 (2024 estimation)
~88,000 people (2024 estimate)|~88,000 personnes (2024 estimation)
264 square kilometers|264 kilomètres carrés
264 km²|264 km²
about 64,000 people (2024 estimate)|environ 64,000 personnes (2024 estimation)
about 64,000 (2024 estimate)|environ 64,000 (2024 estimation)
~64,000 people (2024 estimate)|~64,000 personnes (2024 estimation)
54 square kilometers|54 kilomètres carrés
54 km²|54 km²
about 37,000 people (2020 estimate)|environ 37,000 personnes (2020 estimation)
about 37,000 (2020 estimate)|environ 37,000 (2020 estimation)
~37,000 people (2020 estimate)|~37,000 personnes (2020 estimation)
151 square kilometers|151 kilomètres carrés
151 km²|151 km²
about 51,000 people (2024 estimate)|environ 51,000 personnes (2024 estimation)
about 51,000 (2024 estimate)|environ 51,000 (2024 estimation)
~51,000 people (2024 estimate)|~51,000 personnes (2024 estimation)
948 square kilometers (territorial surface area)|948 kilomètres carrés (superficie territoriale)
948 km² (territorial surface area)|948 km² (superficie territoriale)
about 4,000 people (2024 estimate)|environ 4,000 personnes (2024 estimation)
about 4,000 (2024 estimate)|environ 4,000 (2024 estimation)
~4,000 people (2024 estimate)|~4,000 personnes (2024 estimation)
103 square kilometers|103 kilomètres carrés
103 km²|103 km²
103,267 people (2021 census)|103,267 personnes (2021 recensement)
103,267 (2021 census)|103,267 (2021 recensement)
116 square kilometers|116 kilomètres carrés
116 km²|116 km²
Guernsey and Herm: 64,421 (June 2023; Alderney and Sark counted separately)|Guernesey et Herm : 64,421 (juin 2023; Aurigny et Sercq comptées séparément)
64 square kilometers (Guernsey and nearby islets; excludes Alderney and Sark)|64 kilomètres carrés (Guernesey et îlots voisins; hors Aurigny et Sercq)
64 km² (Guernsey and nearby islets; excludes Alderney and Sark)|64 km² (Guernesey et îlots voisins; hors Aurigny et Sercq)
84,069 people (2021 census)|84,069 personnes (2021 recensement)
84,069 (2021 census)|84,069 (2021 recensement)
572 square kilometers|572 kilomètres carrés
572 km²|572 km²
1,681 people (2022 census)|1,681 personnes (2022 recensement)
1,681 (2022 census)|1,681 (2022 recensement)
260 square kilometers|260 kilomètres carrés
260 km²|260 km²
1,499 people (2016 usual-resident census)|1,499 personnes (2016 recensement de la population résidente habituelle)
1,499 (2016 usual-resident census)|1,499 (2016 recensement de la population résidente habituelle)
12 square kilometers of land|12 kilomètres carrés de terres
12 km² of land|12 km² de terres
15,040 people (2021 census)|15,040 personnes (2021 recensement)
15,040 (2021 census)|15,040 (2021 recensement)
236 square kilometers|236 kilomètres carrés
236 km²|236 km²
about 108,000 people (2024 estimate)|environ 108,000 personnes (2024 estimation)
about 108,000 (2024 estimate)|environ 108,000 (2024 estimation)
~108,000 people (2024 estimate)|~108,000 personnes (2024 estimation)
180 square kilometers|180 kilomètres carrés
180 km²|180 km²
155,826 people (2023 census)|155,826 personnes (2023 recensement)
155,826 (2023 census)|155,826 (2023 recensement)
444 square kilometers|444 kilomètres carrés
444 km²|444 km²
5,873 people (2021 census)|5,873 personnes (2021 recensement)
5,873 (2021 census)|5,873 (2021 recensement)
242 square kilometers|242 kilomètres carrés
242 km²|242 km²
11,151 people (2023 census)|11,151 personnes (2023 recensement)
11,151 (2023 census)|11,151 (2023 recensement)
142 square kilometers|142 kilomètres carrés
142 km²|142 km²
31,477 people (2021 census)|31,477 personnes (2021 recensement)
31,477 (2021 census)|31,477 (2021 recensement)
53 square kilometers|53 kilomètres carrés
53 km²|53 km²
10,464 people (2021 census)|10,464 personnes (2021 recensement)
10,464 (2021 census)|10,464 (2021 recensement)
22 square kilometers|22 kilomètres carrés
22 km²|22 km²
278,786 people (2022 census)|278,786 personnes (2022 recensement)
278,786 (2022 census)|278,786 (2022 recensement)
3,687 square kilometers of land|3,687 kilomètres carrés de terres
3,687 km² of land|3,687 km² de terres
264,596 people (2025 census)|264,596 personnes (2025 recensement)
264,596 (2025 census)|264,596 (2025 recensement)
18,576 square kilometers|18,576 kilomètres carrés
18,576 km²|18,576 km²
No permanent population; rotating research and support staff|Aucune population permanente; équipes de recherche et de soutien en rotation
about 7,700 square kilometers (excludes Antarctic claim)|environ 7,700 kilomètres carrés (hors revendication antarctique)
~7,700 square kilometers (excludes Antarctic claim)|~7,700 km² (hors revendication antarctique)
~7,700 km² (excludes Antarctic claim)|~7,700 km² (hors revendication antarctique)
30,836 people (end of 2025)|30,836 personnes (fin 2025)
30,836 (end of 2025)|30,836 (fin 2025)
1,556 square kilometers of land (2026)|1,556 kilomètres carrés de terres (2026)
1,556 km² of land (2026)|1,556 km² de terres (2026)
54,684 people (1 January 2025)|54,684 personnes (1er janvier 2025)
54,684 (1 January 2025)|54,684 (1er janvier 2025)
1,393 square kilometers|1,393 kilomètres carrés
1,393 km²|1,393 km²
688,300 people (end of 2024)|688,300 personnes (fin 2024)
688,300 (end of 2024)|688,300 (fin 2024)
33.3 square kilometers of land (2024)|33.3 kilomètres carrés de terres (2024)
33.3 km² of land (2024)|33.3 km² de terres (2024)
7,510,800 people (end of 2025 provisional estimate)|7,510,800 personnes (fin 2025 estimation provisoire)
7,510,800 (end of 2025 provisional estimate)|7,510,800 (fin 2025 estimation provisoire)
about 1,115 square kilometers of land (2025)|environ 1,115 kilomètres carrés de terres (2025)
~1,115 square kilometers of land (2025)|~1,115 km² de terres (2025)
~1,115 km² of land (2025)|~1,115 km² de terres (2025)
No permanent population; occasional expedition visits|Aucune population permanente; visites occasionnelles d’expéditions
about 371 square kilometers (island areas change with volcanic activity)|environ 371 kilomètres carrés (la superficie des îles varie avec l’activité volcanique)
~371 square kilometers (island areas change with volcanic activity)|~371 km² (la superficie des îles varie avec l’activité volcanique)
~371 km² (island areas change with volcanic activity)|~371 km² (la superficie des îles varie avec l’activité volcanique)
2,188 people (2021 census)|2,188 personnes (2021 recensement)
2,188 (2021 census)|2,188 (2021 recensement)
36 square kilometers|36 kilomètres carrés
36 km²|36 km²
42,449 people (1 January 2025 estimate)|42,449 personnes (1er janvier 2025 estimation)
42,449 (1 January 2025 estimate)|42,449 (1er janvier 2025 estimation)
34 square kilometers|34 kilomètres carrés
34 km²|34 km²
37,936 people (2022 usual-resident census)|37,936 personnes (2022 recensement de la population résidente habituelle)
37,936 (2022 usual-resident census)|37,936 (2022 recensement de la population résidente habituelle)
6.8 square kilometers (2026)|6.8 kilomètres carrés (2026)
6.8 km² (2026)|6.8 km² (2026)
49 square kilometers|49 kilomètres carrés
49 km²|49 km²
No permanent civilian population; temporary personnel on some islands|Aucune population civile permanente; personnel temporaire sur certaines îles
Guadeloupean Creole|Créole guadeloupéen
Martinican Creole|Créole martiniquais
Réunion Creole|Créole réunionnais
Cocos Malay|Malais des îles Cocos
Hassaniya Arabic|Arabe hassaniyya
Greenlandic (Kalaallisut)|Groenlandais (kalaallisut)
Carolinian|Carolinien
Manx|Mannois
Niuean|Niuéen
Tokelauan|Tokelauien
Cook Islands Māori|Maori des îles Cook
Wallisian|Wallisien
Futunan|Futunien
Tahitian|Tahitien
Kanak languages|Langues kanak
Faroese|Féroïen
Privacy · Earthling|Confidentialité · Earthling
Difficulty:|Niveau :
Manage player|Gérer le joueur
Player menu for|Menu du joueur pour
Sign in and player preferences for|Connexion et préférences du joueur pour
Round|Manche
Streak|Série
Page|Page
Last|Derniers
Updated|Mis à jour
Sessions|Sessions
Starts|Débuts
Submitted|Envoyés
Eligible|Admissibles
Learners|Apprenants
Connected to|Lié à
Chichen Itza pyramid|Pyramide de Chichén Itzá
Christ the Redeemer|Christ Rédempteur
Christ the Redeemer (statue)|Christ Rédempteur (statue)
Meroe pyramids|Pyramides de Méroé
Pyramids of Meroë|Pyramides de Méroé
Tigris and Euphrates marshes|Marais du Tigre et de l’Euphrate
Mesopotamian Marshes|Marais de Mésopotamie
Leptis Magna Roman ruins|Ruines romaines de Leptis Magna
Sahara oases|Oasis du Sahara
Sahara dunes of the Tenere|Dunes sahariennes du Ténéré
Serengeti plains|Plaines du Serengeti
Białowieża bison reserve|Réserve de bisons de Białowieża
Białowieża Forest|Forêt de Białowieża
A South American territory that is also an outermost region of the European Union|Un territoire sud-américain qui est aussi une région ultrapériphérique de l’Union européenne
Guiana Space Centre|Centre spatial guyanais
La Soufrière volcano|Volcan de la Soufrière
Its butterfly-shaped main islands sit in the Lesser Antilles|Ses principales îles, en forme de papillon, se trouvent dans les Petites Antilles
Territorial collectivity of France|Collectivité territoriale française
Martinique’s territorial flag is shown.|Le drapeau territorial de la Martinique est affiché.
Mount Pelée|Montagne Pelée
Mount Pelée rises above an island shaped by volcanic activity|La montagne Pelée domine une île façonnée par l’activité volcanique
One of the world’s most active volcanoes rises from this Indian Ocean island|L’un des volcans les plus actifs au monde s’élève sur cette île de l’océan Indien
Local emblem shown. The French tricolour is the official national flag.|L’emblème local est affiché. Le drapeau tricolore français est le drapeau national officiel.
Mount Choungui|Mont Choungui
A vast coral lagoon surrounds much of the island group|Un vaste lagon corallien entoure une grande partie de l’archipel
Caribbean public body of the Netherlands|Collectivité publique caribéenne des Pays-Bas
A shared Caribbean Netherlands flag asset is shown; Bonaire also has a distinct island flag.|Un drapeau commun aux Pays-Bas caribéens est affiché; Bonaire possède aussi son propre drapeau.
A shared Caribbean Netherlands flag asset is shown; Sint Eustatius also has a distinct island flag.|Un drapeau commun aux Pays-Bas caribéens est affiché; Saint-Eustache possède aussi son propre drapeau.
A shared Caribbean Netherlands flag asset is shown; Saba also has a distinct island flag.|Un drapeau commun aux Pays-Bas caribéens est affiché; Saba possède aussi son propre drapeau.
Washington Slagbaai National Park|Parc national Washington Slagbaai
Protected reefs make the island a renowned shore-diving destination|Ses récifs protégés font de l’île une destination réputée pour la plongée depuis le rivage
The Quill volcano|Volcan The Quill
The island was once one of the Caribbean’s busiest trading ports|L’île était autrefois l’un des ports commerciaux les plus fréquentés des Caraïbes
Mount Scenery|Mont Scenery
Mount Scenery is the highest point in the Kingdom of the Netherlands.|Le mont Scenery est le point culminant du Royaume des Pays-Bas.
External territory of Australia|Territoire extérieur de l’Australie
Christmas Island’s territory flag is shown.|Le drapeau territorial de l’île Christmas est affiché.
Christmas Island National Park|Parc national de l’île Christmas
Millions of red crabs migrate from the forest to the sea each year|Chaque année, des millions de crabes rouges migrent de la forêt vers la mer
Australian dollar|Dollar australien
The Cocos (Keeling) Islands territory flag is shown.|Le drapeau territorial des îles Cocos (Keeling) est affiché.
Direction Island lagoon|Lagon de l’île Direction
Two coral atolls contain 27 islands, but only two are inhabited|Deux atolls coralliens comptent 27 îles, dont seulement deux sont habitées
Norwegian Arctic archipelago under the Svalbard Treaty|Archipel arctique norvégien régi par le traité du Svalbard
Svalbard uses the Norwegian flag.|Le Svalbard utilise le drapeau norvégien.
Svalbard Global Seed Vault|Réserve mondiale de semences du Svalbard
Polar night and midnight sun divide the year at this High Arctic archipelago|La nuit polaire et le soleil de minuit rythment l’année dans cet archipel du Haut-Arctique
Norwegian krone|Couronne norvégienne
Norwegian volcanic island in the Arctic Ocean|Île volcanique norvégienne de l’océan Arctique
Jan Mayen uses the Norwegian flag.|Jan Mayen utilise le drapeau norvégien.
Beerenberg volcano|Volcan Beerenberg
The world’s northernmost active volcano dominates this remote island|Le volcan actif le plus septentrional du monde domine cette île isolée
Disputed, UN-listed Non-Self-Governing Territory|Territoire contesté inscrit par l’ONU sur la liste des territoires non autonomes
The Sahrawi flag is shown; sovereignty remains disputed.|Le drapeau sahraoui est affiché; la souveraineté demeure contestée.
El Aaiún / Laayoune (disputed)|El-Ayoun / Laâyoune (contestée)
Atlantic Sahara coast|Côte atlantique du Sahara
A long sand berm crosses much of this disputed desert territory|Un long mur de sable traverse une grande partie de ce territoire désertique contesté
Moroccan dirham and Sahrawi peseta|Dirham marocain et peseta sahraouie
Self-governing territory within the Kingdom of Denmark|Territoire autonome au sein du Royaume du Danemark
Greenland’s own flag is shown.|Le drapeau du Groenland est affiché.
Ilulissat Icefjord|Fjord glacé d’Ilulissat
Greenland ice sheet|Calotte glaciaire du Groenland
The world’s largest island, with most of its surface covered by an ice sheet|La plus grande île du monde, dont la majeure partie est recouverte d’une calotte glaciaire
Danish krone|Couronne danoise
Commonwealth in political union with the United States|Commonwealth en union politique avec les États-Unis
American Memorial Park|Parc commémoratif américain
American Memorial Park on Saipan commemorates the people affected by the World War II Marianas campaign.|Le parc commémoratif américain de Saipan rend hommage aux personnes touchées par la campagne des Mariannes pendant la Seconde Guerre mondiale.
US territory in the Caribbean|Territoire américain des Caraïbes
Trunk Bay lies within Virgin Islands National Park on the island of Saint John.|Trunk Bay se trouve dans le parc national des îles Vierges, sur l’île de Saint John.
US territory in Micronesia|Territoire américain de Micronésie
War in the Pacific National Historical Park|Parc historique national de la Guerre du Pacifique
The Asan Beach unit preserves a coastal landscape associated with the 1944 Battle of Guam.|Le secteur d’Asan Beach préserve un paysage côtier associé à la bataille de Guam de 1944.
US territory in Polynesia|Territoire américain de Polynésie
National Park of American Samoa|Parc national des Samoa américaines
Its national park protects areas on three islands: Tutuila, Taʻu and Ofu.|Son parc national protège des zones sur trois îles : Tutuila, Taʻu et Ofu.
El Morro overlooks the entrance to San Juan Bay.|El Morro domine l’entrée de la baie de San Juan.
UK-administered territory claimed by Argentina|Territoire administré par le Royaume-Uni et revendiqué par l’Argentine
King Edward Point (administrative station)|King Edward Point (station administrative)
Grytviken is a former whaling station preserved for its heritage value.|Grytviken est une ancienne station baleinière préservée pour sa valeur patrimoniale.
English (administration)|Anglais (administration)
Chagos Archipelago, administered by the UK and claimed by Mauritius; sovereignty arrangements remain contested|Archipel des Chagos, administré par le Royaume-Uni et revendiqué par Maurice; les modalités de souveraineté restent contestées
No permanent civilian capital|Aucune capitale civile permanente
Diego Garcia is the largest island in the Chagos Archipelago.|Diego Garcia est la plus grande île de l’archipel des Chagos.
No permanent civilian economy|Aucune économie civile permanente
British Overseas Territory in the South Atlantic|Territoire britannique d’outre-mer de l’Atlantique Sud
Jacob’s Ladder (Saint Helena)|Échelle de Jacob (Sainte-Hélène)
Saint Helena, Ascension and Tristan da Cunha are three widely separated island groups in the South Atlantic.|Sainte-Hélène, Ascension et Tristan da Cunha sont trois groupes d’îles très éloignés les uns des autres dans l’Atlantique Sud.
Saint Helena pound and pound sterling|Livre de Sainte-Hélène et livre sterling
British Overseas Territory in the Pacific|Territoire britannique d’outre-mer du Pacifique
Henderson Island|Île Henderson
Henderson Island is a UNESCO World Heritage site and one of the four Pitcairn Islands.|L’île Henderson est inscrite au patrimoine mondial de l’UNESCO et fait partie des quatre îles Pitcairn.
New Zealand dollar|Dollar néo-zélandais
British Overseas Territory in the Caribbean|Territoire britannique d’outre-mer des Caraïbes
Shoal Bay East is one of Anguilla’s white-sand beaches.|Shoal Bay East est l’une des plages de sable blanc d’Anguilla.
East Caribbean dollar|Dollar des Caraïbes orientales
UK-administered islands claimed by Argentina|Îles administrées par le Royaume-Uni et revendiquées par l’Argentine
Gypsy Cove is a coastal wildlife site near Stanley.|Gypsy Cove est un site côtier d’observation de la faune près de Stanley.
Falkland Islands pound|Livre des îles Malouines
Queen Elizabeth II Botanic Park|Parc botanique de la reine Elizabeth II
The botanic park on Grand Cayman supports conservation of the island’s blue iguanas.|Le parc botanique de Grand Cayman contribue à la conservation des iguanes bleus de l’île.
Cayman Islands dollar|Dollar des îles Caïmans
British Overseas Territory in the North Atlantic|Territoire britannique d’outre-mer de l’Atlantique Nord
The historic town of St. George and its fortifications are a UNESCO World Heritage site.|La ville historique de Saint George et ses fortifications sont inscrites au patrimoine mondial de l’UNESCO.
Bermudian dollar|Dollar bermudien
The Baths on Virgin Gorda are known for their large granite boulders and sheltered pools.|Les Baths de Virgin Gorda sont connus pour leurs gros blocs de granite et leurs bassins abrités.
Chalk Sound National Park|Parc national de Chalk Sound
Chalk Sound National Park is on the island of Providenciales.|Le parc national de Chalk Sound se trouve sur l’île de Providenciales.
Plymouth (Brades is the seat of government)|Plymouth (le siège du gouvernement est à Brades)
Soufrière Hills volcano|Volcan de la Soufrière Hills
Soufrière Hills is Montserrat’s active volcanic centre.|La Soufrière Hills est le centre volcanique actif de Montserrat.
Self-governing British Crown Dependency|Dépendance autonome de la Couronne britannique
Mont Orgueil Castle|Château de Mont-Orgueil
Mont Orgueil is a medieval castle whose present construction began in 1204.|Mont-Orgueil est un château médiéval dont la construction actuelle a commencé en 1204.
Pound sterling and Jersey pound|Livre sterling et livre de Jersey
Castle Cornet|Château Cornet
Castle Cornet stands beside the harbour of Saint Peter Port.|Le château Cornet se dresse près du port de Saint-Pierre-Port.
Pound sterling and Guernsey pound|Livre sterling et livre de Guernesey
Castle Rushen|Château Rushen
Castle Rushen stands in Castletown, the island’s ancient capital.|Le château Rushen se trouve à Castletown, l’ancienne capitale de l’île.
Pound sterling and Manx pound|Livre sterling et livre de l’île de Man
Self-governing state in free association with New Zealand|État autonome en libre association avec la Nouvelle-Zélande
Talava Arches|Arches de Talava
Niue’s coastal limestone scenery includes the natural Talava Arches.|Le paysage calcaire côtier de Niue comprend les arches naturelles de Talava.
Non-Self-Governing Territory administered by New Zealand|Territoire non autonome administré par la Nouvelle-Zélande
No single capital; government rotates among the atolls|Pas de capitale unique; le gouvernement siège à tour de rôle dans les atolls
Fakaofo atoll|Atoll de Fakaofo
Tokelau consists of three atolls: Atafu, Nukunonu and Fakaofo.|Les Tokelau sont composées de trois atolls : Atafu, Nukunonu et Fakaofo.
Te Rua Manga, also called the Needle, rises in the mountainous interior of Rarotonga.|Te Rua Manga, aussi appelé l’Aiguille, s’élève dans l’intérieur montagneux de Rarotonga.
Constituent country within the Kingdom of the Netherlands|Pays constitutif du Royaume des Pays-Bas
Arikok National Park|Parc national Arikok
Arikok National Park protects roughly one-fifth of Aruba’s land area.|Le parc national Arikok protège environ un cinquième de la superficie terrestre d’Aruba.
Aruban florin|Florin arubais
Historic area of Willemstad|Quartiers historiques de Willemstad
Willemstad’s historic districts developed around a natural harbour and are a UNESCO World Heritage site.|Les quartiers historiques de Willemstad se sont développés autour d’un port naturel et sont inscrits au patrimoine mondial de l’UNESCO.
Caribbean guilder|Florin caribéen
Overseas collectivity of France|Collectivité française d’outre-mer
L’Arche Museum and Archives|Musée et Archives de L’Arche
L’Arche in Saint-Pierre combines a museum with the territory’s archives.|L’Arche, à Saint-Pierre, réunit un musée et les archives du territoire.
Mata-Utu Cathedral|Cathédrale de Mata-Utu
The cathedral of Notre-Dame-de-l’Assomption stands in Mata Utu on Wallis.|La cathédrale Notre-Dame-de-l’Assomption se trouve à Mata Utu, sur Wallis.
CFP franc|Franc CFP
French overseas collectivity on the northern part of Saint Martin island|Collectivité française d’outre-mer dans la partie nord de l’île de Saint-Martin
The French flag is shown.|Le drapeau français est affiché.
Fort Louis (Saint Martin)|Fort Louis (Saint-Martin)
Fort Louis overlooks Marigot on the French part of the island shared with Sint Maarten.|Le fort Louis domine Marigot, dans la partie française de l’île partagée avec Sint Maarten.
Gustavia harbour|Port de Gustavia
The name Gustavia reflects the island’s period under Swedish rule.|Le nom Gustavia rappelle la période pendant laquelle l’île était sous domination suédoise.
Taputapuātea on Raiatea is a Polynesian ceremonial landscape recognised by UNESCO.|Taputapuātea, sur Raiatea, est un paysage cérémoniel polynésien reconnu par l’UNESCO.
French Pacific territory with a special constitutional status|Territoire français du Pacifique doté d’un statut constitutionnel particulier
Lagoons of New Caledonia|Lagons de Nouvelle-Calédonie
Six marine areas form the UNESCO-listed Lagoons of New Caledonia.|Six zones marines constituent les lagons de Nouvelle-Calédonie inscrits au patrimoine mondial de l’UNESCO.
French Southern and Antarctic Lands; Antarctic claims are subject to the Antarctic Treaty System|Terres australes et antarctiques françaises; les revendications antarctiques sont soumises au système du Traité sur l’Antarctique
Saint-Pierre, Réunion (administrative headquarters)|Saint-Pierre, La Réunion (siège administratif)
Kerguelen Islands|Îles Kerguelen
The territory has no permanent population and includes several widely separated island districts.|Le territoire n’a pas de population permanente et comprend plusieurs districts insulaires très éloignés les uns des autres.
French (administration)|Français (administration)
Autonomous region of Finland|Région autonome de Finlande
Kastelholm Castle|Château de Kastelholm
Kastelholm Castle is one of Åland’s principal medieval historic buildings.|Le château de Kastelholm est l’un des principaux édifices médiévaux historiques d’Åland.
Tinganes is the historic waterfront government quarter of Tórshavn.|Tinganes est le quartier gouvernemental historique du front de mer de Tórshavn.
Special Administrative Region of China|Région administrative spéciale de Chine
No separate capital|Pas de capitale distincte
Historic Centre of Macao|Centre historique de Macao
Macao’s historic centre reflects centuries of Chinese and Portuguese cultural exchange.|Le centre historique de Macao témoigne de siècles d’échanges culturels entre la Chine et le Portugal.
Macanese pataca|Pataca de Macao
Victoria Peak|Pic Victoria
Victoria Peak overlooks Victoria Harbour and the surrounding city.|Le pic Victoria domine le port Victoria et la ville environnante.
Hong Kong dollar|Dollar de Hong Kong
Uninhabited Australian external territory in the southern Indian Ocean|Territoire extérieur australien inhabité du sud de l’océan Indien
Big Ben (Heard Island)|Big Ben (île Heard)
Big Ben is an active volcano capped by Mawson Peak on Heard Island.|Big Ben est un volcan actif surmonté du pic Mawson sur l’île Heard.
No permanent resident community|Aucune communauté résidente permanente
Australian external territory in the Pacific|Territoire extérieur australien du Pacifique
Kingston and Arthur’s Vale Historic Area|Zone historique de Kingston et d’Arthur’s Vale
Kingston and Arthur’s Vale is part of the UNESCO-listed Australian Convict Sites.|Kingston et Arthur’s Vale font partie des sites de bagnes australiens inscrits au patrimoine mondial de l’UNESCO.
Constituent country within the Kingdom of the Netherlands on the southern part of Saint Martin island|Pays constitutif du Royaume des Pays-Bas dans la partie sud de l’île de Saint-Martin
Fort Amsterdam (Sint Maarten)|Fort Amsterdam (Sint Maarten)
Sint Maarten shares its island with the French collectivity of Saint Martin.|Sint Maarten partage son île avec la collectivité française de Saint-Martin.
British Overseas Territory claimed by Spain|Territoire britannique d’outre-mer revendiqué par l’Espagne
Rock of Gibraltar|Rocher de Gibraltar
The Rock of Gibraltar overlooks the strait linking the Atlantic Ocean and the Mediterranean Sea.|Le rocher de Gibraltar domine le détroit qui relie l’océan Atlantique à la mer Méditerranée.
Gibraltar pound|Livre de Gibraltar
Uninhabited Norwegian dependency in the South Atlantic|Dépendance norvégienne inhabitée de l’Atlantique Sud
This isolated volcanic island is largely covered by glaciers and protected as a nature reserve.|Cette île volcanique isolée est en grande partie couverte de glaciers et protégée comme réserve naturelle.
Dispersed US islands in the Pacific and Caribbean|Îles américaines dispersées dans le Pacifique et les Caraïbes
No single capital (dispersed islands)|Pas de capitale unique (îles dispersées)
Palmyra Atoll|Atoll de Palmyra
This statistical grouping comprises nine widely separated US island areas in the Pacific and Caribbean.|Ce regroupement statistique comprend neuf territoires insulaires américains très éloignés les uns des autres dans le Pacifique et les Caraïbes.
Representative point at Palmyra Atoll; the islands are dispersed across the Pacific and Caribbean.|Point représentatif sur l’atoll de Palmyra; les îles sont dispersées dans le Pacifique et les Caraïbes.
Combined land area not verified; islands reported separately|Superficie terrestre totale non vérifiée; îles présentées séparément
Owner dashboard · EARTHLING|Tableau de bord propriétaire · EARTHLING
EARTHLING home|Accueil EARTHLING
Owner dashboard|Tableau de bord propriétaire
Sign out|Se déconnecter
Overview|Vue d’ensemble
Checking access…|Vérification de l’accès…
Continue with your authorized Google account.|Continuez avec votre compte Google autorisé.
Period · UTC|Période · UTC
Today|Aujourd’hui
Last 7 days|7 derniers jours
Last 30 days|30 derniers jours
Last 90 days|90 derniers jours
Refresh|Actualiser
Export CSV|Exporter en CSV
Activity report|Rapport d’activité
Summary metrics and chart selection|Indicateurs récapitulatifs et choix des graphiques
Usage totals count actions, not unique people.|Les totaux d’utilisation comptent les actions, pas les personnes distinctes.
Daily activity|Activité quotidienne
UTC dates|Dates UTC
Daily trends are unavailable. Summary totals are shown above.|Les tendances quotidiennes sont indisponibles. Les totaux récapitulatifs figurent ci-dessus.
No activity recorded in this period.|Aucune activité enregistrée pendant cette période.
View daily totals|Voir les totaux quotidiens
Daily activity totals|Totaux d’activité quotidienne
Daily activity by UTC date|Activité quotidienne par date UTC
Date · UTC|Date · UTC
Page loads|Chargements de page
Games started|Parties commencées
Games completed|Parties terminées
Verified signups|Inscriptions vérifiées
Player and gameplay reports are unavailable. Refresh to retry.|Les rapports sur les joueurs et les parties sont indisponibles. Actualisez pour réessayer.
Players|Joueurs
Selected UTC period|Période UTC sélectionnée
Verified accounts with saved quiz sessions or recorded online runs. Guests and unsynced play are excluded.|Comptes vérifiés ayant des quiz enregistrés ou des parties en ligne consignées. Les invités et les parties non synchronisées sont exclus.
View player directory|Voir le répertoire des joueurs
Gameplay|Parties
Synced account records|Données de compte synchronisées
Quiz results|Résultats des quiz
Selected period by upload date. Legacy aggregate imports are excluded.|Période sélectionnée selon la date de transfert. Les anciennes importations agrégées sont exclues.
Quiz difficulties|Niveaux des quiz
Selected game regions|Régions de jeu sélectionnées
Online run starts in the selected period. These are game choices, not visitor locations.|Débuts de parties en ligne pendant la période sélectionnée. Il s’agit de choix de jeu, pas de la localisation des visiteurs.
Online runs & leaderboard|Parties en ligne et classement
Runs started in the selected period, including unfinished runs. Timed quizzes can also appear in quiz history; these totals are separate.|Parties commencées pendant la période sélectionnée, y compris celles non terminées. Les quiz chronométrés peuvent aussi apparaître dans l’historique des quiz; ces totaux sont distincts.
Selected puzzle dates from synced saves. Win rate uses completed puzzles; average guesses uses wins.|Dates des énigmes sélectionnées dans les sauvegardes synchronisées. Le taux de réussite porte sur les énigmes terminées; la moyenne des essais porte sur les réussites.
Learning progress|Progression de l’apprentissage
All-time current synced progress. Each country record belongs to one player.|Progression synchronisée actuelle, toutes périodes confondues. Chaque fiche de pays appartient à un joueur.
About these numbers|À propos de ces chiffres
Reloads and repeat games count again. Completion rate divides completed games by starts in this period; games can span dates, so this ratio can exceed 100%. Registered players are current verified accounts, including those created before this period.|Les rechargements et les parties répétées sont comptés à nouveau. Le taux d’achèvement divise les parties terminées par celles commencées pendant la période; une partie peut couvrir plusieurs dates, donc ce taux peut dépasser 100 %. Les joueurs inscrits sont les comptes vérifiés actuels, y compris ceux créés avant cette période.
Charts show stored counts. Activity from before usage measurement began cannot be reconstructed.|Les graphiques montrent les comptes enregistrés. L’activité antérieure au début des mesures ne peut pas être reconstituée.
Unique visitors, live visitors, device breakdowns, and traffic sources are not measured.|Les visiteurs uniques, les visiteurs en direct, les types d’appareils et les sources de trafic ne sont pas mesurés.
Active game players count each account once across quiz uploads and online run starts. Played on 2+ dates means two distinct UTC dates with those records. Offline quiz uploads use the date received, not the original play date. Daily activity and learning-only activity are not included in these player counts.|Le nombre de joueurs actifs compte chaque compte une seule fois parmi les quiz transférés et les débuts de parties en ligne. « Jeu sur 2 dates ou plus » désigne deux dates UTC distinctes avec de telles données. Les quiz hors ligne utilisent la date de réception, pas celle de la partie. L’activité quotidienne et celle limitée à l’apprentissage sont exclues de ces comptes de joueurs.
Leaderboard profiles are current totals across all time. Rank-eligible results use the eligibility flag saved with a submitted run; current public board visibility can differ. Scores are shown separately by game mode.|Les profils de classement sont les totaux actuels de toutes les périodes. Les résultats admissibles utilisent l’indicateur enregistré lors de l’envoi de la partie; leur visibilité publique actuelle peut différer. Les scores sont présentés séparément par mode.
Player directory|Répertoire des joueurs
Verified accounts · All time|Comptes vérifiés · Toutes périodes
Owner access only. Joined dates show account verification. Game activity covers quiz uploads and online runs; their counts are separate.|Accès réservé au propriétaire. Les dates d’inscription indiquent la vérification du compte. L’activité comprend les transferts de quiz et les parties en ligne; leurs comptes sont distincts.
Find a player|Trouver un joueur
Search players by name, email, or leaderboard alias|Rechercher par nom, courriel ou pseudonyme de classement
Name, email, or leaderboard alias|Nom, courriel ou pseudonyme de classement
Clear|Effacer
Player directory pages|Pages du répertoire des joueurs
Previous|Précédent
Couldn't load the leaderboard.|Impossible de charger le classement.
Loading players…|Chargement des joueurs…
Player directory unavailable. Use Search to retry.|Répertoire des joueurs indisponible. Utilisez la recherche pour réessayer.
Verified player accounts, all time|Comptes de joueurs vérifiés, toutes périodes
Leaderboard alias|Pseudonyme de classement
Joined · UTC|Inscription · UTC
Last recorded game · UTC|Dernière partie enregistrée · UTC
Quiz sessions|Sessions de quiz
Online starts|Débuts de parties en ligne
No players match this search.|Aucun joueur ne correspond à cette recherche.
No verified player accounts yet.|Aucun compte de joueur vérifié pour le moment.
No matching players.|Aucun joueur correspondant.
No verified players.|Aucun joueur vérifié.
Practice quiz|Quiz d’entraînement
Timed quiz|Quiz chronométré
Globe Hunt|Chasse sur le globe
Not recorded|Non enregistré
Other / legacy|Autre / ancien
Active game players|Joueurs actifs
Played on 2+ dates|Jeu sur 2 dates ou plus
Quiz players|Joueurs de quiz
Quiz sessions / player|Sessions de quiz par joueur
Saved quiz sessions|Sessions de quiz enregistrées
Answer accuracy|Précision des réponses
Best quiz streak|Meilleure série de quiz
Saved quiz results by mode|Résultats de quiz enregistrés par mode
Average score|Score moyen
Average duration|Durée moyenne
No saved quiz sessions in this period.|Aucune session de quiz enregistrée pendant cette période.
Saved quiz sessions by difficulty|Sessions de quiz enregistrées par niveau
No saved quiz difficulties in this period.|Aucun niveau de quiz enregistré pendant cette période.
Online run starts by selected game region|Débuts de parties en ligne par région sélectionnée
Game region|Région de jeu
All countries|Tous les pays
No online run starts in this period.|Aucun début de partie en ligne pendant cette période.
Leaderboard profiles|Profils de classement
All time · current|Toutes périodes · Actuel
Online players|Joueurs en ligne
Recorded starts|Débuts enregistrés
Submitted results|Résultats envoyés
Rank-eligible results|Résultats admissibles au classement
Online runs by mode|Parties en ligne par mode
No online runs started in this period.|Aucune partie en ligne commencée pendant cette période.
Saved attempts|Tentatives enregistrées
Win rate|Taux de réussite
Average winning guesses|Moyenne des essais gagnants
Country records|Fiches de pays
Mastered records|Fiches maîtrisées
Review answers|Réponses de révision
Correct review answers|Bonnes réponses de révision
Review accuracy|Précision des révisions
Daily count|Compte quotidien
Completion rate|Taux d’achèvement
No starts recorded|Aucun début enregistré
Completed ÷ started|Terminées ÷ commencées
Registered players|Joueurs inscrits
Total unavailable|Total indisponible
Loading activity…|Chargement de l’activité…
Request failed. Please refresh.|Échec de la demande. Actualisez la page.
Invalid report response. Please refresh.|Réponse de rapport non valide. Actualisez la page.
Sign in with your owner account to continue.|Connectez-vous avec votre compte propriétaire pour continuer.
This account is not authorized for owner access.|Ce compte n’est pas autorisé à accéder à l’espace propriétaire.
Request failed. Please retry.|Échec de la demande. Réessayez.
Checking Google sign-in…|Vérification de la connexion Google…
Could not verify access. Please reload.|Impossible de vérifier l’accès. Rechargez la page.
Use up to 120 characters to search.|Utilisez au maximum 120 caractères pour la recherche.
Google sign-in did not complete. Your device progress is safe. Please try again.|La connexion Google n’a pas abouti. Votre progression sur cet appareil est conservée. Réessayez.
Could not save this game. Check browser storage.|Impossible d’enregistrer cette partie. Vérifiez le stockage du navigateur.
Saved on this device. Cloud sync will retry when available.|Enregistré sur cet appareil. La synchronisation en ligne sera réessayée dès que possible.
Google sign-in is already being checked. Please wait.|Une vérification de connexion Google est déjà en cours. Veuillez patienter.
Use the Google sign-in button to choose an account.|Utilisez le bouton de connexion Google pour choisir un compte.
Connect to the internet to sign in with Google. Device profiles still work offline.|Connectez-vous à Internet pour utiliser Google. Les profils locaux fonctionnent toujours hors ligne.
The selected player changed. Choose your player and try Google sign-in again.|Le joueur sélectionné a changé. Choisissez votre joueur et réessayez la connexion Google.
Google sign-in did not complete. Your device profile is safe. Please try again.|La connexion Google n’a pas abouti. Votre profil sur cet appareil est conservé. Réessayez.
The selected player changed. Your device progress is safe. Please sign in again.|Le joueur sélectionné a changé. Votre progression locale est conservée. Reconnectez-vous.
Could not finish Google sign-in. Your device profile is safe. Please try again.|Impossible de terminer la connexion Google. Votre profil local est conservé. Réessayez.
Cannot reach the player service. Check your connection and retry.|Impossible de joindre le service des joueurs. Vérifiez votre connexion et réessayez.
Enter an email address.|Entrez une adresse courriel.
Sign-in link sent. Open it to switch to that player’s saved record.|Lien de connexion envoyé. Ouvrez-le pour accéder aux données enregistrées de ce joueur.
Unable to send the magic link.|Impossible d’envoyer le lien de connexion.
Not connected to server|Pas de connexion au serveur
Check your email for a confirmation link!|Consultez vos courriels pour trouver le lien de confirmation!
Connect to the internet to load the leaderboard.|Connectez-vous à Internet pour charger le classement.
Sign in to join the leaderboard.|Connectez-vous pour participer au classement.
Player changed. Reopen the leaderboard.|Le joueur a changé. Rouvrez le classement.
Account changed. Reopen Santa’s Nice List.|Le compte a changé. Rouvrez la liste des enfants sages du père Noël.
Could not connect to Santa's Nice List. Please retry.|Impossible d’accéder à la liste des enfants sages du père Noël. Réessayez.
Analytics service unavailable.|Service de statistiques indisponible.
Analytics service unavailable. Please retry.|Service de statistiques indisponible. Réessayez.
Sign-in service unavailable.|Service de connexion indisponible.
Could not sign out. Please retry.|Impossible de vous déconnecter. Réessayez.
All activities. Explore the globe, learn shapes, or start a game.|Toutes les activités. Explorez le globe, découvrez les silhouettes ou commencez une partie.
Changing this starts a new game.|Cette modification lance une nouvelle partie.
Close game setup|Fermer la configuration de la partie
No countries. Change difficulty or region.|Aucun pays. Changez le niveau ou la région.
Ranked challenge|Défi classé
Finish this run to submit your score. Connection checked when you start.|Terminez cette partie pour envoyer votre score. La connexion est vérifiée au départ.
Checking leaderboard connection...|Vérification de la connexion au classement…
Name the country from the shape.|Nommez le pays à partir de sa silhouette.
Effects off|Effets désactivés
Effects on|Effets activés
Enable sound effects|Activer les effets sonores
Border Outline preview.|Aperçu du contour frontalier.
Current round:|Manche actuelle :
Current score:|Score actuel :
Current streak:|Série actuelle :
Flag hidden until the answer is revealed.|Drapeau masqué jusqu’à la révélation de la réponse.
Answer revealed|Réponse révélée
Answer:|Réponse :
Landmark:|Site remarquable :
Fact:|Fait :
Flag revealed|Drapeau révélé
Region revealed|Région révélée
Connect to the internet to use email sign-in. Device profiles work offline.|Connectez-vous à Internet pour vous connecter par courriel. Les profils locaux fonctionnent hors ligne.
Player profiles are unavailable while offline.|Les profils de joueurs sont indisponibles hors ligne.
Run ended. Returning to the home screen.|Partie terminée. Retour à l’accueil.
The country shape could not be loaded.|Impossible de charger la silhouette du pays.
Flag unavailable|Drapeau indisponible
The country name and answer result are still available.|Le nom du pays et le résultat de la réponse restent disponibles.
Preview paused.|Aperçu en pause.
Choose a country.|Choisissez un pays.
Loading border…|Chargement de la frontière…
Border outline unavailable.|Contour frontalier indisponible.
No official capital|Aucune capitale officielle
Area unavailable|Superficie indisponible
Studying|En cours d’étude
Switching to Explore will end your current Country Hunt.|Passer à Explorer mettra fin à votre chasse aux pays actuelle.
Switching to Shapes will end your current Country Hunt.|Passer aux silhouettes mettra fin à votre chasse aux pays actuelle.
Opening the Daily Puzzle will end your current Country Hunt.|Ouvrir l’énigme du jour mettra fin à votre chasse aux pays actuelle.
Returning to all activities will end your current Country Hunt.|Revenir aux activités mettra fin à votre chasse aux pays actuelle.
End Country Hunt before switching views.|Terminez la chasse aux pays avant de changer de vue.
Explore mode. Shapes view.|Mode exploration. Vue des silhouettes.
Explore mode. Globe view.|Mode exploration. Vue du globe.
Country shapes view.|Vue des silhouettes de pays.
Interactive globe view.|Vue du globe interactif.
Country Hunt in progress.|Chasse aux pays en cours.
Challenge mode. Choose Country Hunt or Shape Quiz.|Mode défi. Choisissez la chasse aux pays ou le quiz des silhouettes.
Country Hunt is unavailable.|La chasse aux pays est indisponible.
Daily Puzzle. Identify the mystery country.|Énigme du jour. Identifiez le pays mystère.
Daily Puzzle is unavailable.|L’énigme du jour est indisponible.
Back to Challenge.|Retour au défi.
Back to Explore.|Retour à l’exploration.
Explore mode. Browse country shapes at your pace.|Mode exploration. Découvrez les silhouettes des pays à votre rythme.
Got it.|Trouvé!
Easy money.|Facile!
There it is.|Le voilà!
Knew it.|Je le savais!
That's the one.|C’est le bon!
Play previews|Lancer les aperçus
Pause previews|Mettre les aperçus en pause
Exact match|Correspondance exacte
Invalid guess|Réponse non valide
No target available|Aucune cible disponible
Geographic guidance is unavailable. Please try again.|Les indications géographiques sont indisponibles. Réessayez.
Could not save your guess. Check your browser storage settings and try again.|Impossible d’enregistrer votre réponse. Vérifiez les paramètres de stockage du navigateur et réessayez.
Switch to light mode|Passer au mode clair
Switch to dark mode|Passer au mode sombre
Start with familiar countries, multiple-choice answers and helpful clues.|Commencez avec des pays connus, des choix de réponses et des indices utiles.
Timed challenge available|Défi chronométré disponible
Optional visual hint|Indice visuel facultatif
Pick the country|Choisissez le pays
Explore more of the world with fewer clues.|Explorez davantage le monde avec moins d’indices.
Reduced hints|Moins d’indices
No labels. Name the country from its shape.|Aucune étiquette. Nommez le pays à partir de sa silhouette.
Typed answer or current advanced mechanic|Réponse saisie ou mécanisme avancé actuel
Limited hints|Indices limités
Hard countries. No clues. One mistake can end the run.|Pays difficiles. Aucun indice. Une erreur peut mettre fin à la partie.
Typed answer only|Réponse saisie uniquement
No visual hints|Aucun indice visuel
Type your answer|Saisissez votre réponse
North Pole, 90 degrees north. Open Santa's workshop|Pôle Nord, 90 degrés nord. Ouvrir l’atelier du père Noël
Select a territory or region|Sélectionnez un territoire ou une région
Select a place|Sélectionnez un lieu
Zoom to North Pole|Zoomer sur le pôle Nord
Zoom to continent|Zoomer sur le continent
Zoom to territory|Zoomer sur le territoire
Use arrow keys to rotate, plus or minus to zoom, and Enter to select.|Utilisez les flèches pour tourner, plus ou moins pour zoomer et Entrée pour sélectionner.
Interactive world globe. Use arrow keys to rotate and find matching places, plus or minus to zoom, and Enter to select.|Globe interactif. Utilisez les flèches pour tourner et trouver des lieux, plus ou moins pour zoomer et Entrée pour sélectionner.
You appear to be offline. Reconnect, then try again.|Vous semblez hors ligne. Reconnectez-vous et réessayez.
Country Hunt is waiting for the map. Retry when you are ready.|La chasse aux pays attend la carte. Réessayez quand vous êtes prêt.
The interactive globe is unavailable. You can retry or use country search.|Le globe interactif est indisponible. Réessayez ou utilisez la recherche de pays.
Country globe ready. Territory outlines are temporarily unavailable.|Globe des pays prêt. Les contours des territoires sont temporairement indisponibles.
Find as many countries as you can.|Trouvez le plus de pays possible.
Drag, zoom, or search the world.|Faites glisser, zoomez ou recherchez dans le monde.
Country Hunt resumed.|Chasse aux pays reprise.
Loading your first country…|Chargement de votre premier pays…
Drag to explore. Select a country or territory to learn more.|Faites glisser pour explorer. Sélectionnez un pays ou un territoire pour en savoir plus.
Turn haptics off|Désactiver les vibrations
The map is unavailable. Search for any country or territory to view its facts.|La carte est indisponible. Recherchez un pays ou un territoire pour consulter ses informations.
Connection restored. Try loading the map again.|Connexion rétablie. Réessayez de charger la carte.
Drag to rotate, or use the rotation arrows.|Faites glisser pour tourner ou utilisez les flèches de rotation.
Use arrow keys to explore.|Utilisez les flèches pour explorer.
Google sign-in timed out.|Le délai de connexion Google a expiré.
Google sign-in could not load.|Impossible de charger la connexion Google.
Google sign-in failed. Retry. Your device profile is safe.|Échec de la connexion Google. Réessayez. Votre profil local est conservé.
Player service unavailable.|Service des joueurs indisponible.
Google sign-in could not load. Check your connection or browser settings, then retry. Your device profile is safe.|Impossible de charger la connexion Google. Vérifiez votre connexion ou les paramètres du navigateur et réessayez. Votre profil local est conservé.
Your browser could not save the language preference.|Le navigateur n’a pas pu enregistrer la langue choisie.
Use arrow keys to rotate and press Enter to choose it.|Utilisez les flèches pour tourner et Entrée pour sélectionner.
Worldwide selected.|Monde entier sélectionné.
Drag to rotate. Select a continent.|Faites glisser pour tourner. Sélectionnez un continent.
Select a continent on the globe.|Sélectionnez un continent sur le globe.
Choose a difficulty to rank.|Choisissez un niveau pour participer au classement.
Can't connect. Try again or play for a personal score.|Connexion impossible. Réessayez ou jouez pour un score personnel.
Sign in to rank.|Connectez-vous pour participer au classement.
Choose a public nickname in Leaderboard to rank, or play for a personal score.|Choisissez un pseudonyme public dans Classement ou jouez pour un score personnel.
Can't start a ranked run. Try again or play for a personal score.|Impossible de lancer une partie classée. Réessayez ou jouez pour un score personnel.
No scores yet.|Aucun score pour le moment.
Close search|Fermer la recherche
Dismiss place details|Fermer les détails du lieu
Daily, identify the mystery country|Énigme du jour, identifiez le pays mystère
Daily Puzzle, identify the mystery country|Énigme du jour, identifiez le pays mystère
Privacy unavailable|Politique de confidentialité indisponible
Open privacy page|Ouvrir la politique de confidentialité
Country border outline|Contour frontalier du pays
Geographic guidance is unavailable.|Les indications géographiques sont indisponibles.
Could not load geographic guidance. Try submitting your guess again.|Impossible de charger les indications géographiques. Envoyez à nouveau votre réponse.
Already guessed!|Déjà proposé!
Clipboard unavailable|Presse-papiers indisponible
Santa is here|Le père Noël est là
Don't show again|Ne plus afficher
Close Santa introduction|Fermer la présentation du père Noël
Saving your choice…|Enregistrement de votre choix…
Could not save your choice. Please retry.|Impossible d’enregistrer votre choix. Réessayez.
Your choice to hide the Santa sign-in introduction is saved privately to your account. This tab also remembers when it has shown the introduction during your current sign-in.|Votre choix de masquer la présentation du père Noël après la connexion est enregistré de façon privée dans votre compte. Cet onglet mémorise aussi si la présentation a déjà été affichée pendant votre connexion actuelle.
Santa's Nice List|La liste des enfants sages du père Noël
Show more names|Afficher plus de prénoms
Santa's Naughty List|La liste des enfants pas sages du père Noël
Open Santa's Naughty List|Ouvrir la liste des enfants pas sages du père Noël
Open Santa's Nice List|Ouvrir la liste des enfants sages du père Noël
Tell Santa the names of your kids|Dites au père Noël comment s’appellent vos enfants
These names will appear on Santa's Nice List at the North Pole.|Ces prénoms apparaîtront sur la liste des enfants sages du père Noël au pôle Nord.
Visit North Pole|Visiter le pôle Nord
Sign in to save names to your account.|Connectez-vous pour enregistrer des prénoms dans votre compte.
First names or nicknames only. Up to 12 names, visible to anyone using your signed-in account.|Prénoms ou surnoms seulement. Jusqu’à 12 noms, visibles par toute personne utilisant votre compte connecté.
Names for Santa's Nice List|Prénoms pour la liste des enfants sages du père Noël
Names on Santa's Nice List|Prénoms sur la liste des enfants sages du père Noël
First name or nickname|Prénom ou surnom
Add name|Ajouter un prénom
Save names|Enregistrer les prénoms
Remove|Retirer
Loading names…|Chargement des prénoms…
Saving names…|Enregistrement des prénoms…
Could not load names. Please retry.|Impossible de charger les prénoms. Réessayez.
Could not save names. Please retry.|Impossible d’enregistrer les prénoms. Réessayez.
Names saved. Find them at the North Pole.|Prénoms enregistrés. Retrouvez-les au pôle Nord.
Use up to 12 names.|Ajoutez au maximum 12 prénoms.
Use first names or nicknames without special symbols.|Utilisez des prénoms ou des surnoms sans symboles spéciaux.
Each name must be between 1 and 40 characters.|Chaque prénom doit contenir entre 1 et 40 caractères.
Each name only needs to be added once.|Chaque prénom ne doit être ajouté qu’une fois.
Updated December 1, 2026|Mise à jour le 1er décembre 2026
Santa's Nice List optionally saves first names or nicknames privately to your account in Supabase. They appear at the North Pole for anyone using your signed-in account. Other accounts cannot see them. You can edit or remove them in the player account menu. The surrounding names are fictional entries drawn from popular first names, not other players' records.|La liste des enfants sages du père Noël permet d’enregistrer des prénoms ou des surnoms de façon privée dans votre compte Supabase. Ils apparaissent au pôle Nord pour toute personne utilisant votre compte connecté. Les autres comptes ne peuvent pas les voir. Vous pouvez les modifier ou les retirer dans le menu du compte joueur. Les prénoms qui les entourent sont des entrées fictives tirées de prénoms populaires et ne proviennent pas des données d’autres joueurs.
Settings|Paramètres
Language|Langue
Changing language returns you home.|Changer de langue vous ramène à l’accueil.
Audio|Audio
Sound effects|Effets sonores
Music|Musique
Sound|Son
Preferences|Préférences
Globe search & selection|Recherche et sélection sur le globe
Globe search and selection|Recherche et sélection sur le globe
Countries|Pays
Territories & regions|Territoires et régions
All places|Tous les lieux
Explore|Explorer
Play|Jouer
Daily|Défi du jour
Leaderboard|Classement
Sign in|Se connecter
Log out|Se déconnecter
Player|Joueur
Guest|Invité
Your best scores|Vos meilleurs scores
Choose icon|Choisir une icône
Player icons|Icônes de joueur
Player account|Compte du joueur
Player statistics|Statistiques du joueur
Your player|Votre profil
Your nickname|Votre pseudonyme
Nickname|Pseudonyme
Public nickname|Pseudonyme public
Public nickname preview|Aperçu du pseudonyme public
Choose your nickname|Choisissez votre pseudonyme
Generate a name|Générer un nom
Join leaderboard|Rejoindre le classement
Turn off leaderboard|Quitter le classement
Save nickname|Enregistrer le pseudonyme
Use this name|Utiliser ce nom
Choose a public nickname. Your scores stay personal until you confirm.|Choisissez un pseudonyme public. Vos scores restent privés jusqu’à votre confirmation.
Use 3–20 letters, numbers or underscores.|Utilisez de 3 à 20 lettres, chiffres ou traits de soulignement.
3–20 letters, numbers or underscores. Unique, ignoring case.|De 3 à 20 lettres, chiffres ou traits de soulignement. Unique, sans distinction de majuscules.
After signing in, choose your public nickname or generate one. Confirm it to join the leaderboard.|Après la connexion, choisissez ou générez un pseudonyme public. Confirmez-le pour rejoindre le classement.
Only new completed games can rank. Changing your public nickname updates existing ranking rows. Leaving removes you from public rankings. Personal progress stays saved.|Seules les nouvelles parties terminées peuvent être classées. Changer de pseudonyme met à jour vos résultats existants. Quitter vous retire du classement public. Votre progression reste enregistrée.
Public nickname saved. New completed runs can appear on the leaderboard.|Pseudonyme public enregistré. Les prochaines parties terminées pourront apparaître au classement.
Report a player|Signaler un joueur
Player to report|Joueur à signaler
Reason|Motif
Offensive nickname|Pseudonyme offensant
Suspicious score|Score suspect
Impersonation|Usurpation d’identité
Send report|Envoyer le signalement
Cancel report|Annuler le signalement
Reports are private. Reporting does not automatically remove a player.|Les signalements sont privés. Un signalement ne retire pas automatiquement un joueur.
Close leaderboard|Fermer le classement
Close ranking information|Fermer les renseignements sur le classement
How ranking works|Fonctionnement du classement
Ranking filters|Filtres du classement
Public rankings for the selected game settings|Classement public selon les paramètres sélectionnés
All difficulties|Toutes les difficultés
All time|Depuis le début
Month|Mois
Period|Période
Game|Jeu
Difficulty|Difficulté
Score|Score
Rank|Rang
Max Streak|Meilleure série
Best streak|Meilleure série
Current streak|Série actuelle
Your best completed 60-second score ranks within the selected game, period and difficulty. Tied scores share a rank. Choose a difficulty to compare matching levels.|Votre meilleur score sur une partie de 60 secondes est classé selon le jeu, la période et la difficulté. Les égalités partagent le même rang. Choisissez une difficulté pour comparer des niveaux équivalents.
Find countries on the|Trouvez les pays sur le
globe.|globe.
Identify countries by|Reconnaissez les pays par leur
shape.|forme.
Learn|Apprendre
Globe|Globe
Shapes|Silhouettes
Country Hunt|Chasse aux pays
Shape Quiz|Quiz des silhouettes
Daily Puzzle|Défi du jour
Daily Worldle|Worldle du jour
Daily challenge|Défi quotidien
Learn shapes|Apprendre les silhouettes
Explore the world.|Explorez le monde.
Explore the world|Explorer le monde
Explore places or find countries on the globe.|Explorez des lieux ou trouvez des pays sur le globe.
Select a country, territory or region to explore.|Sélectionnez un pays, un territoire ou une région à explorer.
Drag to explore. Select a country to learn more.|Faites glisser pour explorer. Sélectionnez un pays pour en savoir plus.
Drag to rotate. Select a place.|Faites glisser pour tourner. Sélectionnez un lieu.
Mouse wheel to zoom. Drag to rotate; use two fingers to tilt or zoom.|Zoomez avec la molette. Faites glisser pour tourner; utilisez deux doigts pour incliner ou zoomer.
Zoom with the buttons, pinch, or Ctrl/Cmd + scroll.|Zoomez avec les boutons, un pincement ou Ctrl/Cmd + défilement.
Search all places|Rechercher un lieu
Country name|Nom du pays
Country guess|Pays proposé
Country matches|Pays correspondants
Country suggestions|Suggestions de pays
Place search results|Résultats de recherche de lieux
No countries found.|Aucun pays trouvé.
No territories or regions found.|Aucun territoire ni région trouvé.
No places found.|Aucun lieu trouvé.
Select a country|Sélectionner un pays
Select a country or territory|Sélectionner un pays ou un territoire
Country selected|Pays sélectionné
Selected country details|Détails du pays sélectionné
Place information|Renseignements sur le lieu
View place details|Voir les détails du lieu
Country facts|Renseignements sur le pays
Capital|Capitale
Population|Population
Area|Superficie
Languages|Langues
Currency|Devise
Landmark|Site remarquable
Landmarks|Sites remarquables
Neighbors|Pays voisins
Land borders|Frontières terrestres
Economy|Économie
Economy, landmarks & facts|Économie, sites et faits
Annual salary · USD|Salaire annuel · USD
Avg annual gross salary|Salaire annuel brut moyen
Coca-Cola · 330 ml|Coca-Cola · 330 ml
Cola · 330 ml|Cola · 330 ml
Data unavailable|Données non disponibles
No McDonald's|Aucun McDonald’s
North Pole|Pôle Nord
Geographic North Pole · Santa|Pôle Nord géographique · Père Noël
Santa's workshop|Atelier du père Noël
Santa Claus · Wikipedia|Père Noël · Wikipédia
Workshop facts|Anecdotes de l’atelier
Christmas-story estimates|Estimations imaginaires de Noël
Estimated elf crew|Nombre estimé de lutins
Free|Gratuit
Santa Claus waving beside a toy house and Christmas decorations|Le père Noël saluant près d’une maison miniature et de décorations de Noël
The gift-wrapping department measures ribbon in reindeer-lengths.|Le service d’emballage mesure les rubans en longueurs de renne.
Elf lunch breaks come with unlimited hot chocolate.|Les lutins ont droit à du chocolat chaud à volonté pendant leur pause-repas.
Eight reindeer pull the sleigh. Rudolph makes nine when his bright nose is needed.|Huit rennes tirent le traîneau. Avec Rudolph et son nez lumineux, ils sont neuf.
St. Nicholas was a bishop in Myra, in present-day Turkey, during the fourth century.|Saint Nicolas était évêque de Myre, dans l’actuelle Turquie, au quatrième siècle.
Photo:|Photo :
· Public domain|· Domaine public
Wikipedia|Wikipédia
Loading photo…|Chargement de la photo…
Loading the world…|Chargement du monde…
The map couldn’t load|La carte n’a pas pu être chargée
Check your connection, then try again.|Vérifiez votre connexion, puis réessayez.
Try again|Réessayer
Retry|Réessayer
Close settings|Fermer les paramètres
Close player panel|Fermer le panneau du joueur
Close player chooser|Fermer le choix du joueur
Dismiss player menu|Fermer le menu du joueur
Close summary|Fermer le résumé
Close difficulty settings|Fermer les paramètres de difficulté
Back|Retour
Back to Play|Retour aux jeux
Back to globe|Retour au globe
← All activities|← Toutes les activités
Home|Accueil
Return home|Retour à l’accueil
About Earthling Game|À propos d’Earthling Game
About EARTHLING|À propos d’EARTHLING
Privacy|Confidentialité
Back to the game|Retour au jeu
Earthling Game home|Accueil d’Earthling Game
Earthling Game links|Liens d’Earthling Game
Return to the EARTHLING home page|Retour à l’accueil d’EARTHLING
Return to the Earthling Game home page|Retour à l’accueil d’Earthling Game
I built Earthling for my curious children. They were really interested in geography, the globe and learning more about the world, so I made an app we could explore together.|J’ai créé Earthling pour mes enfants curieux. Ils s’intéressaient beaucoup à la géographie, au globe et au monde; j’ai donc créé une application que nous pouvions explorer ensemble.
Created by|Créé par
Quiz|Questionnaire
Daily Quiz|Quiz du jour
Back to Quiz|Retour aux questionnaires
Quiz, Country Hunt and Shape Quiz|Questionnaires de géographie, pays et silhouettes
Daily Quiz, today's country|Quiz du jour, le pays d’aujourd’hui
Explore the globe|Explorer le globe
Learn country shapes|Apprendre les silhouettes des pays
Country Hunt quiz|Questionnaire de localisation des pays
Shape quiz|Questionnaire sur les silhouettes
Practice|Entraînement
Practise|S’entraîner
Challenge|Défi
Sprint|Sprint
Sprint run|Partie chronométrée
Practice session|Séance d’entraînement
Game mode|Mode de jeu
Game details|Détails du jeu
Games|Parties
Played|Parties jouées
Current|Actuel
Correct|Bonnes réponses
Correct!|Bonne réponse!
Wrong|Mauvaise réponse
Answer|Réponse
Your guess|Votre réponse
Your guesses|Vos réponses
Guess|Proposer
Guesses|Essais
Guess this country|Devinez ce pays
Name this country|Nommez ce pays
Name the country|Nommez le pays
Know the outline?|Reconnaissez-vous la silhouette?
Name it from the outline|Nommez-le à partir de sa silhouette
Country outline|Silhouette du pays
Country shape|Silhouette du pays
Country shapes|Silhouettes des pays
Country shape unavailable|Silhouette non disponible
Shape unavailable|Silhouette non disponible
Mystery country outline|Silhouette du pays mystère
Explore a country outline|Explorer une silhouette de pays
Choose a country outline|Choisir une silhouette de pays
Browse country shapes|Parcourir les silhouettes
Identify countries by their outlines.|Reconnaissez les pays à leur silhouette.
Border Outline|Silhouette des frontières
Advanced|Avancé
Just the outline, no coastline context. Name it.|Nommez le pays à partir de sa silhouette, sans contexte côtier.
We name a country, you find it on the globe.|Nous nommons un pays, vous le trouvez sur le globe.
Two ways to check what actually stuck.|Deux façons de tester ce que vous avez retenu.
Now find them without the labels|Trouvez-les maintenant sans les noms
Your discovery will appear here|Votre découverte apparaîtra ici
Select a country on the globe to see its details.|Sélectionnez un pays sur le globe pour voir ses détails.
Open Explorer|Ouvrir l’explorateur
Explore globe|Explorer le globe
Explore answer|Explorer la réponse
Start|Commencer
Start Quiz|Commencer le quiz
Start sprint|Commencer le sprint
Play again|Rejouer
Play Country Hunt|Jouer à la chasse aux pays
Play Shape Quiz|Jouer au quiz des silhouettes
Play for a personal score|Jouer pour un score personnel
Play settings|Paramètres de jeu
Difficulty & region|Difficulté et région
Difficulty: Auto|Difficulté : Auto
Change quiz difficulty and region|Modifier la difficulté et la région du quiz
Next game difficulty|Difficulté de la prochaine partie
Easy|Facile
Medium|Moyen
Hard|Difficile
Expert|Expert
Cadet|Cadet
Explorer|Explorateur
Auto|Auto
Adjusts as you play.|S’adapte pendant le jeu.
Region|Région
All regions|Toutes les régions
Best game|Meilleure partie
Total points|Total des points
Total countries found|Total des pays trouvés
Scoring method|Mode de classement
Your highest score from one completed 60-second game.|Votre meilleur score sur une partie complète de 60 secondes.
The sum of your completed 60-second scores in the selected period.|La somme de vos scores sur les parties complètes de 60 secondes pendant la période sélectionnée.
Games played|Parties jouées
Best game uses your highest completed 60-second score. Total points adds your completed 60-second scores. Both use the selected game, period, difficulty and region. Tied scores share a rank.|Meilleure partie utilise votre meilleur score sur une partie complète de 60 secondes. Total des points additionne vos scores sur les parties complètes de 60 secondes. Les deux utilisent le jeu, la période, la difficulté et la région sélectionnés. Les scores égaux partagent le même rang.
Your best completed 60-second score ranks within the selected game, period, difficulty and region. Tied scores share a rank. Choose a difficulty and region to compare matching settings.|Votre meilleur score sur une partie complète de 60 secondes est classé selon le jeu, la période, la difficulté et la région sélectionnés. Les scores égaux partagent le même rang. Choisissez une difficulté et une région pour comparer les mêmes paramètres.
Regions|Régions
Worldwide|Monde entier
Africa|Afrique
Americas|Amériques
North America|Amérique du Nord
South America|Amérique du Sud
Asia|Asie
Europe|Europe
Oceania|Océanie
Antarctica|Antarctique
Northern America|Amérique septentrionale
Central America|Amérique centrale
Caribbean|Caraïbes
Northern Europe|Europe du Nord
Southern Europe|Europe du Sud
Eastern Europe|Europe de l’Est
Western Europe|Europe de l’Ouest
Northern Africa|Afrique du Nord
Eastern Africa|Afrique de l’Est
Western Africa|Afrique de l’Ouest
Middle Africa|Afrique centrale
Southern Africa|Afrique australe
Western Asia|Asie occidentale
Eastern Asia|Asie de l’Est
Southern Asia|Asie du Sud
South-Eastern Asia|Asie du Sud-Est
Central Asia|Asie centrale
Australia and New Zealand|Australie et Nouvelle-Zélande
Melanesia|Mélanésie
Micronesia|Micronésie
Polynesia|Polynésie
Hints|Indices
Hint|Indice
Region clue|Indice de région
Show region|Afficher la région
Show flag|Afficher le drapeau
Flag hidden. Use Show flag to reveal it.|Drapeau masqué. Utilisez Afficher le drapeau pour le révéler.
Show options|Afficher les choix
Show options (2×)|Afficher les choix (2×)
Type 3× · Options 1×|Saisie 3× · Choix 1×
Type answer|Saisir la réponse
Typed answer|Réponse saisie
Multiple-choice answers|Choix de réponses
Choose your answer|Choisissez votre réponse
Reveal answer|Révéler la réponse
Skip country|Passer ce pays
Next country|Pays suivant
Previous country|Pays précédent
Next actions|Actions suivantes
Next challenge tomorrow.|Prochain défi demain.
Next|Suivant
Submit|Valider
Cancel|Annuler
Not now|Pas maintenant
Done|Terminé
Done.|Terminé.
Complete.|Terminé.
Keep playing|Continuer à jouer
End run|Terminer la partie
End this run?|Terminer cette partie?
Quit|Quitter
End hunt|Terminer la chasse
End Country Hunt?|Terminer la chasse aux pays?
Switching views will end your current Country Hunt.|Changer de vue terminera votre chasse aux pays en cours.
This round will not be scored.|Cette manche ne comptera pas.
Country Hunt complete|Chasse aux pays terminée
Round result|Résultat de la manche
Round status|État de la manche
Round information|Renseignements sur la manche
Round feedback|Retour sur la manche
Current round|Manche actuelle
Current score|Score actuel
Summary|Résumé
Results|Résultats
View result|Voir le résultat
View results|Voir les résultats
Result to copy|Résultat à copier
Share|Partager
Copy|Copier
Copied!|Copié!
Found|Trouvés
found|trouvés
points|points
of|sur
sec|s
No timer|Sans chronomètre
Timed challenge|Défi chronométré
Your pace|À votre rythme
no pressure|sans pression
Race the clock or take your time. Choose your mode and start.|Contre la montre ou à votre rythme. Choisissez un mode et commencez.
Ready?|Prêt?
Tap a country|Touchez un pays
Tap a country on the globe.|Touchez un pays sur le globe.
Tap to continue|Touchez pour continuer
Find|Trouvez
You selected|Vous avez sélectionné
Selected|Sélectionné
Target country|Pays cible
Closest|Le plus proche
Your next bearing|Votre prochaine direction
Direction to the target|Direction vers la cible
Approximate center-to-center distance|Distance approximative entre les centres
Each guess shows distance and direction.|Chaque essai indique la distance et la direction.
Arrows point toward the answer.|Les flèches indiquent la direction de la réponse.
6 guesses left|6 essais restants
Today's challenge complete|Défi du jour terminé
Completed answers are saved.|Les réponses terminées sont enregistrées.
View daily statistics|Voir les statistiques quotidiennes
How to play|Comment jouer
How it works|Fonctionnement
See a sample round|Voir un exemple
Sample round|Exemple de manche
Preview playing.|Aperçu en cours.
Progress|Progression
Stats|Statistiques
Stats synced|Statistiques synchronisées
No games yet.|Aucune partie pour le moment.
No progress yet.|Aucune progression pour le moment.
Countries explored|Pays explorés
Countries learned|Pays appris
Currently learning|En cours d’apprentissage
Due for review today|À revoir aujourd’hui
due today|à revoir aujourd’hui
learned|appris
in progress|en cours
Mastery by region|Maîtrise par région
Start today's review|Commencer la révision du jour
Learn at your pace|Apprendre à votre rythme
Best score|Meilleur score
Win %|Taux de victoire
Save progress|Enregistrer la progression
Save across devices|Enregistrer sur plusieurs appareils
Save across devices / Sign in|Enregistrer sur plusieurs appareils / Se connecter
Saved on this device.|Enregistré sur cet appareil.
On this device|Sur cet appareil
Progress stays on this device.|La progression reste sur cet appareil.
Keep stats|Conserver les statistiques
Use my guest progress|Utiliser ma progression d’invité
Email|Courriel
Your email|Votre courriel
Send sign-in code|Envoyer un code de connexion
Send sign-in link|Envoyer un lien de connexion
Retry Google sign-in|Réessayer la connexion Google
Google sign-in|Connexion Google
Legacy email sign-in.|Connexion par courriel classique.
Verification|Vérification
Reset stats|Réinitialiser les statistiques
Reset guest stats?|Réinitialiser les statistiques d’invité?
Clears guest stats on this device.|Efface les statistiques d’invité sur cet appareil.
Reset this device|Réinitialiser cet appareil
Switch player|Changer de joueur
Players on this device|Joueurs sur cet appareil
Choose a saved player or create one.|Choisissez un joueur enregistré ou créez-en un.
Create player|Créer un joueur
+ Add a device player|+ Ajouter un joueur sur cet appareil
Edit|Modifier
Icon saved.|Icône enregistrée.
Could not save your icon. Please retry.|Impossible d’enregistrer votre icône. Réessayez.
Icon saved on this device. Cloud sync unavailable; sync will retry when connected.|Icône enregistrée sur cet appareil. La synchronisation reprendra une fois la connexion rétablie.
Zoom in|Zoom avant
Zoom out|Zoom arrière
Reset globe|Réinitialiser le globe
Rotate left|Tourner à gauche
Rotate right|Tourner à droite
Rotate globe left|Tourner le globe à gauche
Rotate globe right|Tourner le globe à droite
Zoom to country|Zoomer sur le pays
Use country search|Rechercher un pays
Turn haptics on|Activer les vibrations
Haptics off|Vibrations désactivées
Mute sound effects|Couper les effets sonores
Interactive world atlas|Atlas mondial interactif
Interactive world globe. Use arrow keys to rotate, plus or minus to zoom, and Enter to select.|Globe interactif. Utilisez les flèches pour tourner, plus ou moins pour zoomer et Entrée pour sélectionner.
English|Anglais
French|Français
Spanish|Espagnol
Portuguese|Portugais
Arabic|Arabe
German|Allemand
Italian|Italien
Russian|Russe
Mandarin Chinese|Mandarin
Chinese|Chinois
Hindi|Hindi
Japanese|Japonais
Korean|Coréen
Dutch|Néerlandais
Greek|Grec
Turkish|Turc
Persian|Persan
Swahili|Swahili
Euro|Euro
US dollar|Dollar américain
Canadian dollar|Dollar canadien
Pound sterling|Livre sterling
coastal|côtier
landlocked|sans accès à la mer
island nation|pays insulaire
Northern and Western Hemisphere|Hémisphères nord et ouest
Northern and Eastern Hemisphere|Hémisphères nord et est
Southern and Western Hemisphere|Hémisphères sud et ouest
Southern and Eastern Hemisphere|Hémisphères sud et est
Northern Hemisphere|Hémisphère nord
Southern Hemisphere|Hémisphère sud
Country|Pays
Round 1|Manche 1
Border Outline preview. Identify a country from its outline.|Aperçu des silhouettes. Reconnaissez un pays à sa silhouette.
Daily Puzzle, today's Worldle|Défi du jour, le Worldle d’aujourd’hui
Play, Country Hunt and Shape Quiz|Jouer, chasse aux pays et quiz des silhouettes
Explore, globe and shapes|Explorer, globe et silhouettes
Atlas modes|Modes de l’atlas
Explore views|Vues d’exploration
Explorer highlights|Points forts de l’explorateur
Game utilities|Outils de jeu
Game utility and HUD region|Zone des outils et indicateurs de jeu
Answer interaction region|Zone de saisie de réponse
Prompt stage region|Zone de la question
Answer path|Mode de réponse
Feedback actions|Actions après réponse
Country Hunt selection feedback|Retour sur la sélection de pays
Country Hunt time remaining|Temps restant pour la chasse aux pays
Globe controls|Commandes du globe
Globe, spin and search|Globe, rotation et recherche
Globe, Country Hunt leaderboard|Globe, classement de la chasse aux pays
Shape, Shape Quiz leaderboard|Silhouettes, classement du quiz
Shapes, Learn outlines|Silhouettes, apprendre les contours
Shapes mode|Mode silhouettes
World Explorer mode|Mode exploration du monde
World Explorer globe|Globe de l’explorateur
Animated preview of the World Explorer globe.|Aperçu animé du globe de l’explorateur.
Sprint timer|Chronomètre du sprint
quiz countries|pays du quiz
to explore|à explorer
Level|Niveau
Attempt|Essai
No games yet|Aucune partie pour le moment
Synced|Synchronisé
Signed in|Connecté
Sending…|Envoi…
Signing in…|Connexion…
Loading Google sign-in…|Chargement de la connexion Google…
Google sign-in failed. Retry.|La connexion Google a échoué. Réessayez.
Google sign-in could not load. Check your connection and retry.|La connexion Google n’a pas pu être chargée. Vérifiez votre connexion et réessayez.
Could not log out. Please retry.|Impossible de vous déconnecter. Réessayez.
Enter a nickname.|Saisissez un pseudonyme.
Unknown country name|Nom de pays inconnu
Hints unavailable. Retry.|Indices non disponibles. Réessayez.
Copy result|Copier le résultat
Result copied. Paste it into a message.|Résultat copié. Collez-le dans un message.
Couldn't share. Tap Copy result.|Impossible de partager. Touchez Copier le résultat.
Couldn't copy automatically. Select and copy your result below.|Impossible de copier automatiquement. Sélectionnez et copiez votre résultat ci-dessous.
Practice complete.|Entraînement terminé.
Challenge complete.|Défi terminé.
Timed run complete.|Partie chronométrée terminée.
Updated November 20, 2026|Mise à jour le 20 novembre 2026
Close privacy and return to Earthling|Fermer la page de confidentialité et revenir à Earthling
Earthling home|Accueil d’Earthling
Return to Earthling|Retour à Earthling
Sign in with Google to save your progress. We use your Google profile details, email, and game progress for your account. Our hosting, sign-in, storage, and content providers use relevant information, including connection details, to deliver these features.|Connectez-vous avec Google pour enregistrer votre progression. Nous utilisons les renseignements de votre profil Google, votre courriel et votre progression pour votre compte. Nos fournisseurs d’hébergement, de connexion, de stockage et de contenu utilisent les renseignements pertinents, y compris les détails de connexion, pour offrir ces fonctionnalités.
We keep account data until you ask us to delete it. Provider backups and security logs follow their retention policies.|Nous conservons les données de votre compte jusqu’à ce que vous en demandiez la suppression. Les sauvegardes et les journaux de sécurité des fournisseurs suivent leurs politiques de conservation.
We count page loads and games started and completed to improve the game. Only daily totals are stored, without visitor identifiers, individual activity records, or links to your account. Our infrastructure providers process connection details to deliver requests. Counts are kept for 90 days. We respect Do Not Track and Global Privacy Control.|Nous comptons les chargements de page et les parties commencées et terminées pour améliorer le jeu. Seuls les totaux quotidiens sont enregistrés, sans identifiants de visiteurs, historique d’activité individuelle ni lien avec votre compte. Nos fournisseurs d’infrastructure traitent les détails de connexion pour répondre aux demandes. Les totaux sont conservés pendant 90 jours. Nous respectons les signaux Do Not Track et Global Privacy Control.
Turn off usage counts|Désactiver les statistiques d’utilisation
or|ou
turn them on|les activer
; only your choice is saved in this browser. Earlier optional analytics records remain private and expire after 90 days.|; seul votre choix est enregistré dans ce navigateur. Les anciens enregistrements analytiques facultatifs restent privés et expirent après 90 jours.
Signed-in players participate in leaderboards by default using a generated public nickname. Other players can see your nickname, rank, and eligible completed scores for each game, difficulty, region, and period. Your Google name, email, and account details are not shown in rankings. You can change your nickname or turn off participation from Leaderboard. Turning it off removes your public rankings and saves your choice to your account without deleting personal progress. Turning it back on only makes new games eligible. Guests stay local.|Les joueurs connectés participent par défaut aux classements avec un pseudonyme public généré. Les autres joueurs peuvent voir votre pseudonyme, votre rang et vos scores admissibles pour chaque jeu, difficulté, région et période. Votre nom Google, votre courriel et les détails de votre compte ne sont pas affichés dans les classements. Vous pouvez modifier votre pseudonyme ou désactiver votre participation depuis le classement. La désactivation retire vos résultats publics et enregistre votre choix sans supprimer votre progression personnelle. La réactivation rend seulement les nouvelles parties admissibles. Les invités restent sur leur appareil.
If you report a leaderboard player, we store your account identifier, the reported account and nickname, the selected reason, and the report time for moderation. Reports are private and are not shown to other players. Reporting does not automatically remove someone.|Si vous signalez un joueur du classement, nous enregistrons votre identifiant de compte, le compte et le pseudonyme signalés, le motif choisi et l’heure du signalement pour la modération. Les signalements sont privés et ne sont pas affichés aux autres joueurs. Un signalement ne retire pas automatiquement une personne.
For privacy questions, concerns, or requests to view, correct, or delete your data, contact|Pour toute question ou préoccupation concernant la confidentialité, ou pour consulter, corriger ou supprimer vos données, écrivez à
Loading shape. Round not scored.|Chargement de la silhouette. Cette manche ne comptera pas.
Hide|Masquer
Start practice|Commencer l’entraînement
Daily done today|Défi du jour terminé
Your device stats could not be reset. Try again.|Impossible de réinitialiser les statistiques de cet appareil. Réessayez.
Your device stats have been reset.|Les statistiques de cet appareil ont été réinitialisées.
Streak 0|Série 0
Continent|Continent
Explore more countries|Explorer d’autres pays
Review complete.|Révision terminée.
Daily challenge complete.|Défi quotidien terminé.
country|pays
countries|pays
Add a device player|Ajouter un joueur sur cet appareil
Solved|Résolu
Complete|Terminé
Puzzle complete|Défi terminé
Next puzzle tomorrow.|Prochain défi demain.
Getting warmer|Vous vous rapprochez
A different direction|Une autre direction
Closer|Plus près
Farther|Plus loin
Direction|Direction
Loading outline...|Chargement de la silhouette…
Outline unavailable.|Silhouette non disponible.
STATISTICS|STATISTIQUES
VICTORY|VICTOIRE
NICE TRY|BIEN ESSAYÉ
Statistics|Statistiques
Not solved|Non résolu
Mystery country|Pays mystère
Finish the puzzle to reveal the answer.|Terminez le défi pour révéler la réponse.
South Pole · 90°S|Pôle Sud · 90°S
Loading…|Chargement…
The map could not load|La carte n’a pas pu être chargée
Retry Country Hunt|Réessayer la chasse aux pays
Map unavailable|Carte non disponible
Photo unavailable · Wikipedia|Photo non disponible · Wikipédia
Correct country|Bon pays
Not the target|Ce n’est pas la cible
+1 found|+1 trouvé
Next target loading|Chargement de la prochaine cible
Keep looking|Continuez à chercher
Geographic point selected|Point géographique sélectionné
Continent selected|Continent sélectionné
Territory selected|Territoire sélectionné
See more|Voir plus
See less|Voir moins
Get ready…|Préparez-vous…
guess|essai
guesses|essais
Haptics on|Vibrations activées
You|Vous
Loading leaderboard…|Chargement du classement…
run waiting|partie en attente
runs waiting|parties en attente
Countries found|Pays trouvés
Points|Points
Player changed. Refresh the leaderboard.|Le joueur a changé. Actualisez le classement.
Leaderboard settings unavailable.|Paramètres du classement non disponibles.
Turn on leaderboard|Participer au classement
Public nickname settings could not be loaded.|Impossible de charger les paramètres du pseudonyme public.
Player changed. Refresh before reporting.|Le joueur a changé. Actualisez avant de signaler.
Report recorded for review. The player has not been automatically removed.|Signalement enregistré pour examen. Le joueur n’a pas été retiré automatiquement.
Player changed. Refresh before joining.|Le joueur a changé. Actualisez avant de participer.
Player changed. Refresh before leaving.|Le joueur a changé. Actualisez avant de quitter.
Leaderboard off. Your personal progress is unchanged.|Participation au classement désactivée. Votre progression personnelle est conservée.
Search|Rechercher
Close|Fermer
Choose a region|Choisir une région
Timed|Chronométré
North|Nord
South|Sud
East|Est
West|Ouest
Northeast|Nord-est
Northwest|Nord-ouest
Southeast|Sud-est
Southwest|Sud-ouest
north|nord
south|sud
east|est
west|ouest
northeast|nord-est
northwest|nord-ouest
southeast|sud-est
southwest|sud-ouest
Very close|Très près
Close by|À proximité
Far away|Loin
Very far|Très loin
Southern Ocean|Océan Austral
No permanent population|Aucune population permanente
None (uninhabited)|Aucune (inhabité)
Location shown as a point.|Lieu représenté par un point.
The territory or regional flag is shown.|Le drapeau du territoire ou de la région est affiché.
The Norwegian flag is shown.|Le drapeau norvégien est affiché.
The US flag is shown.|Le drapeau américain est affiché.
Regional flag shown. The French tricolour is the official national flag.|Le drapeau régional est affiché. Le drapeau tricolore français est le drapeau national officiel.
Local flag shown. The French tricolour is the official national flag.|Le drapeau local est affiché. Le drapeau tricolore français est le drapeau national officiel.
Overseas department and region of France|Département et région d’outre-mer de la France
London|Londres
Rome|Rome
Vienna|Vienne
Athens|Athènes
Lisbon|Lisbonne
Warsaw|Varsovie
Prague|Prague
Moscow|Moscou
Beijing|Pékin
New Delhi|New Delhi
Cairo|Le Caire
Algiers|Alger
Tunis|Tunis
Riyadh|Riyad
Baghdad|Bagdad
Damascus|Damas
Beirut|Beyrouth
Jerusalem|Jérusalem
Tehran|Téhéran
Kabul|Kaboul
Kathmandu|Katmandou
Thimphu|Thimphou
Dhaka|Dacca
Hanoi|Hanoï
Manila|Manille
Vientiane|Vientiane
Ulaanbaatar|Oulan-Bator
Kyiv|Kyiv
Copenhagen|Copenhague
Brussels|Bruxelles
Luxembourg City|Luxembourg
Mexico City|Mexico
Panama City|Panama
Guatemala City|Guatemala
Havana|La Havane
Santo Domingo|Saint-Domingue
Port-au-Prince|Port-au-Prince
San Jose|San José
Saint George's|Saint-Georges
Saint John's|Saint John’s
N'Djamena|N’Djamena
Khartoum|Khartoum
Addis Ababa|Addis-Abeba
Mogadishu|Mogadiscio
Cape Town|Le Cap
Nouakchott|Nouakchott
Abu Dhabi|Abou Dhabi
Muscat|Mascate
Sanaa|Sanaa
Pyongyang|Pyongyang
Seoul|Séoul
Tokyo|Tokyo
Polish|Polonais
Ukrainian|Ukrainien
Romanian|Roumain
Hungarian|Hongrois
Czech|Tchèque
Slovak|Slovaque
Slovenian|Slovène
Croatian|Croate
Serbian|Serbe
Bulgarian|Bulgare
Albanian|Albanais
Macedonian|Macédonien
Bosnian|Bosnien
Montenegrin|Monténégrin
Finnish|Finnois
Swedish|Suédois
Norwegian|Norvégien
Danish|Danois
Icelandic|Islandais
Irish|Irlandais
Maltese|Maltais
Estonian|Estonien
Latvian|Letton
Lithuanian|Lituanien
Belarusian|Biélorusse
Armenian|Arménien
Georgian|Géorgien
Azerbaijani|Azéri
Kazakh|Kazakh
Uzbek|Ouzbek
Kyrgyz|Kirghize
Tajik|Tadjik
Turkmen|Turkmène
Mongolian|Mongol
Bengali|Bengali
Urdu|Ourdou
Nepali|Népalais
Sinhala|Singhalais
Tamil|Tamoul
Dzongkha|Dzongkha
Burmese|Birman
Thai|Thaï
Lao|Lao
Khmer|Khmer
Vietnamese|Vietnamien
Malay|Malais
Indonesian|Indonésien
Filipino|Filipino
Hebrew|Hébreu
Amharic|Amharique
Somali|Somali
Hausa|Haoussa
Yoruba|Yoruba
Zulu|Zoulou
Afrikaans|Afrikaans
Swati|Swati
Sesotho|Sesotho
Tswana|Tswana
Malagasy|Malgache
Haitian Creole|Créole haïtien
French Guianese Creole|Créole guyanais
Luxembourgish|Luxembourgeois
Romansh|Romanche
Quechua|Quechua
Guarani|Guarani
Maori|Maori
Samoan|Samoan
Tongan|Tongien
Fijian|Fidjien
(optional)|(facultatif)
Activities|Activités
Playable Atlas|Atlas interactif
No land borders|Aucune frontière terrestre
Try another country|Essayez un autre pays
Southern polar region|Région polaire australe
Arctic|Arctique
Arctic Ocean|Océan Arctique
Geographic North Pole|Pôle Nord géographique
Geographic North Pole · 90°N|Pôle Nord géographique · 90°N
Geographic South Pole · 90°S|Pôle Sud géographique · 90°S
A continent governed through the Antarctic Treaty System.|Un continent régi par le système du Traité sur l’Antarctique.
Antarctica has no national flag.|L’Antarctique n’a pas de drapeau national.
A continent governed through the Antarctic Treaty System. Antarctica has no national flag.|Un continent régi par le système du Traité sur l’Antarctique. L’Antarctique n’a pas de drapeau national.
The geographic South Pole is where every line of longitude meets in the Southern Hemisphere.|Le pôle Sud géographique est le point où tous les méridiens se rejoignent dans l’hémisphère sud.
The geographic North Pole is at 90°N, in the Arctic Ocean. In Christmas stories, Santa's workshop is here.|Le pôle Nord géographique se trouve à 90°N, dans l’océan Arctique. Dans les histoires de Noël, l’atelier du père Noël se trouve ici.
The geographic North Pole is at 90°N, in the Arctic Ocean. In Christmas stories, Santa's workshop is here. The North Pole is a geographic point, not a country.|Le pôle Nord géographique se trouve à 90°N, dans l’océan Arctique. Dans les histoires de Noël, l’atelier du père Noël se trouve ici. C’est un point géographique, pas un pays.
The North Pole is a geographic point, not a country.|Le pôle Nord est un point géographique, pas un pays.
An exact geographic point at 90°N; it has no land outline.|Un point géographique précis à 90°N, sans contour terrestre.
Continue with email|Continuer avec une adresse e-mail
Enter the six-digit code sent to your email.|Saisissez le code à six chiffres envoyé par e-mail.
Sign-in code|Code de connexion
Verify and sign in|Vérifier et se connecter
Resend code|Renvoyer le code
Use a different email|Utiliser une autre adresse e-mail
Enter a valid email address.|Saisissez une adresse e-mail valide.
Connect to the internet and try again.|Connectez-vous à Internet et réessayez.
Sign-in is already in progress. Please wait.|Connexion en cours. Veuillez patienter.
The selected player changed. Request a new code.|Le joueur sélectionné a changé. Demandez un nouveau code.
Too many attempts. Wait a minute and try again.|Trop de tentatives. Attendez une minute et réessayez.
Could not send the code. Check your email address and try again.|Impossible d’envoyer le code. Vérifiez votre adresse e-mail et réessayez.
The code is incorrect or expired. Try again or request a new code.|Le code est incorrect ou a expiré. Réessayez ou demandez un nouveau code.
Could not finish signing in. Check your connection and try again.|Impossible de terminer la connexion. Vérifiez votre connexion et réessayez.
Code sent. Check your inbox and spam folder.|Code envoyé. Consultez votre boîte de réception et les courriers indésirables.
Sign in with Google or an email code to save your progress. We use your email, game progress, and Google profile details if you choose Google sign-in for your account. Our hosting, sign-in, storage, email delivery, and content providers use relevant information, including connection details, to deliver these features.|Connectez-vous avec Google ou un code envoyé par e-mail pour sauvegarder votre progression. Nous utilisons votre adresse e-mail, votre progression et, si vous choisissez Google, les informations de votre profil Google pour votre compte. Nos prestataires d’hébergement, de connexion, de stockage, d’envoi d’e-mails et de contenu utilisent les informations nécessaires, y compris les données de connexion, pour fournir ces fonctionnalités.
Check your email|Consultez vos e-mails
Password|Mot de passe
Sign in with password|Se connecter avec un mot de passe
Use an email code instead|Utiliser plutôt un code par e-mail
Incorrect email or password.|Adresse e-mail ou mot de passe incorrect.
`;
  root.EarthlingFrench = Object.freeze({ ...Object.fromEntries(entries.trim().split('\n').map(line => {
    const separator = line.indexOf('|');
    return [line.slice(0, separator), line.slice(separator + 1)];
  })), 'Earthling Game | World Geography Game': 'Earthling Game | Jeu de géographie mondiale' });
})(window);
