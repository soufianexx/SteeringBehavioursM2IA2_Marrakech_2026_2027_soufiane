# Phéromia
## le principe
On gère une colonie de fourmis qui cherchent de la nourriture et la ramènent au nid. Quand une fourmi trouve à manger, elle laisse une piste verte que les autres suivent(Phéromone). Si une araignée arrive, elle lance une alerte rouge et les autres fuient. Chaque fourmi décide quoi faire grâce à un petit réseau de neurones qui apprend pendant la partie.

## Lancer le jeu
il y a deuxx modes : **Jouer**, où on dirige la fourmi leader dorée et on doit ramener assez de nourriture avant la nuit (3 vies, et à 5 fourmis on peut tuer une araignée), et **Observer**, où la colonie vit seule et on peut ajouter nourriture, pierres ou araignées. Trois cartes : Prairie, Sous-bois et Dunes.

## commandes principale
-souriis ou flèches pour bouger, clic pour selectionner des fourmis, Espace pour appeler les fourmis proches, -F pour tracer une piste, -G pour l'alerte, -Maj pour courir , -X pour lâcher l'escouade, -N pour voir le cerveau, -P pour la pause et -M pour le son .

## Steering behaviors
J'ai utilisé seek/arrive pour aller vers la nourriture ou le nid, flee/evade pour fuir, pursue pour l'araignée, wander pour explorer, path following pour suivre les pistes, avoid pour les pierres, separate/cohesion/align et followLeader pour le groupe, et boundaries pour rester dans la carte.

## Le réseau de neurones
toute les fourmis partage le même cerveau , codé à la main sans librairie. Il prend 8 infos en entrée (nourriture, piste, alerte, prédateur, distance au nid...) et choisit une action parmi 6 (explorer, suivre une piste, ramasser, rentrer, fuir, se regrouper). Il apprend par renforcement avec un Double DQN : récompense quand la fourmi ramène de la nourriture, pénalité quand ellee meurt. Le réseau decide, et ce sont les steering behaviors qui font bouger la fourmi. En partant de zéro, la colonie s'organise après 2- 3 minutes.

## Ce dont je suis le plus fier
- Une vraie répartition des rôles : l'ia décide quoi faire (explorer,suivre,fuir...) et les steering behaviors décident comment bouger. Ce sont deux idées du cours qui travaillent ensemble.
- Ça se voit à l'écran : avec le cerveau vierge, les fourmis bougent d'abord n'importe comment, puis en 2 à 3 minutes elles s'organisent, tracent des pistes et fuient les araignées. Personne ne leur a programmé ce comportement, elles l'ont appris.

## Ce qui m'a pris beaucoup de temps
 au début, le cerveau entraîné restait bloqué au nid, et il a fallu revoir les récompenses pour qu'il sorte chercher.

## Assistants IA utilisés
(Claude Code, modèle Claude Opus 5.5)
