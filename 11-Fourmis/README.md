# Phéromia : fourmis, phéromones et apprentissage par renforcement

Mini-projet du cours de steering behaviors. Une colonie de fourmis sort du nid, cherche de la nourriture, trace des
pistes de phéromones vertes et fuit les phéromones rouges. Un réseau de neurones (Double DQN) choisit l'action de
chaque fourmi ; les steering behaviors de Craig Reynolds l'exécutent. La spécification complète est dans
[PROMPT.md](PROMPT.md).

## Lancer

Ouvrir `index.html` dans le navigateur (double-clic, ou Live Server). Aucune installation ni connexion n'est
nécessaire : les sons sont synthétisés et le réseau de neurones est écrit à la main.

## Deux modes

- **Jouer** : tu es la fourmi leader dorée. Elle suit la souris (ou les flèches). Forme une escouade (clic, rectangle,
  ou Espace pour rallier les fourmis proches) et rapporte l'objectif au nid avant la nuit, sans te faire dévorer.
- **Observer** : la colonie vit seule. Pose de la nourriture, des pierres ou des araignées (outils 1 à 5) et clique
  sur une fourmi pour voir son cerveau en direct. Avec le cerveau **vierge**, on voit la colonie apprendre en
  quelques minutes (courbe de récompense en bas à droite).

## Commandes

| Touche | Action |
|---|---|
| Souris / flèches | déplacer la leader |
| Clic, glisser | choisir des fourmis à guider |
| Espace | rallier les fourmis proches |
| F (maintenir) | tracer une piste verte à la main |
| G | lâcher une alerte rouge |
| Maj | courir (souffle limité) |
| X, clic droit | libérer l'escouade |
| Molette | zoom |
| 1 à 5 | outils du mode Observer |
| C | suivre la meilleure fourmi |
| P, Échap | pause |
| R | réglages |
| N | vue du cerveau |
| D | debug : rayons de détection, couloir d'évitement, actions |
| H | mode cinéma : masque l'interface |
| M | son |

## Comportements utilisés

| Comportement | Où |
|---|---|
| `seek`, `arrive` | aller à la nourriture, rentrer au nid, suivre la souris |
| `flee`, `evade` | fuir les alertes rouges, les araignées, un groupe (araignée) |
| `pursue` | l'araignée chasse une fourmi isolée |
| `wander` | exploration, lucioles |
| `follow` (path following) | suivre une piste dans les deux sens, ronde du scarabée, galeries du menu |
| `avoid` | pierres, champignons, souches |
| `separate` | distance entre fourmis (réglable) |
| `cohesion`, `align` | se grouper |
| `followLeader` | suivre une leader ou le joueur |
| `boundaries` | rester dans le terrain |

## Réseau de neurones

- 8 entrées (charge, nourriture vue, piste, alerte, prédateur, groupe, distance au nid, leader proche),
  16 et 12 neurones cachés (tanh), 6 sorties (une valeur Q par action).
- Un seul réseau pour la colonie, une décision toutes les 0,2 s par fourmi, mémoire de rejeu, réseau cible, Adam.
- Le cerveau **entraîné** (`cerveauEntraine.js`) vient de 26 minutes de jeu simulées sur les trois terrains.
  Réglages > IA > **Exporter** télécharge les poids actuels pour remplacer ce fichier.
- Avec ses points, une fourmi devient éclaireuse (120) puis leader (300) : plus grande, dorée, plus rapide, et ses
  phéromones durent plus longtemps.

## Filmer pour YouTube

`H` cache l'interface. La capture d'écran de Windows (`Win + Alt + R`) ou OBS enregistre l'image et le son.
Un clic dans la page est nécessaire pour que le navigateur autorise le son.

## Fichiers

Une classe par fichier ; tout ce qui bouge hérite de `Vehicle`.

| Fichier | Rôle |
|---|---|
| `vehicle.js` | physique et steering behaviors |
| `fourmi.js`, `fourmiJoueur.js`, `fourmiMenu.js` | ouvrière (réseau + steering), leader du joueur, fourmi du menu |
| `predateur.js`, `araignee.js`, `scarabee.js` | prédateurs |
| `pheromone.js`, `piste.js` | gouttes de phéromone, pistes (chemins) |
| `nid.js`, `nourriture.js`, `obstacle.js`, `luciole.js`, `particule.js`, `texteFlottant.js` | décor et effets |
| `reseauNeurones.js`, `cerveauColonie.js`, `cerveauEntraine.js` | perceptron, agent Double DQN, poids entraînés |
| `terrain.js`, `monde.js` | niveaux, simulation et règles (sans interface) |
| `jeu.js`, `cameraMonde.js` | états, commandes, rendu, caméra |
| `ecrans.js`, `sceneMenu.js`, `hud.js`, `panneau.js`, `vueCerveau.js` | menu, HUD, réglages, vue du cerveau |
| `sons.js` | musique et effets Web Audio |
| `reglages.js` | valeurs des curseurs |
