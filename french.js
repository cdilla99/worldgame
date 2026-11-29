/* Presentation catalog. Canonical country records and saved game data stay English. */
(function (root) {
  'use strict';
  const entries = `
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
Every rooftop is a VIP parking spot for the sleigh.|Chaque toit est une place de stationnement VIP pour le traîneau.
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
Quiz|Quiz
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
Unlike the South Pole, the North Pole is on shifting sea ice above an ocean, rather than on a continent.|Contrairement au pôle Sud, le pôle Nord se trouve sur une banquise mouvante au-dessus d’un océan, et non sur un continent.
An exact geographic point at 90°N; it has no land outline.|Un point géographique précis à 90°N, sans contour terrestre.
`;
  root.EarthlingFrench = Object.freeze({ ...Object.fromEntries(entries.trim().split('\n').map(line => {
    const separator = line.indexOf('|');
    return [line.slice(0, separator), line.slice(separator + 1)];
  })), 'Earthling Game | World Geography Game': 'Earthling Game | Jeu de géographie mondiale' });
})(window);
