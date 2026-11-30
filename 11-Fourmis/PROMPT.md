# Prompt structuré : Phéromia, un jeu de fourmis avec steering behaviors et apprentissage par renforcement

Ce prompt est autonome : il peut être donné tel quel à un assistant IA pour reconstruire le jeu. Il sert aussi de spécification.

## 1. Contexte et rôle

Tu es développeur de jeux en JavaScript avec p5.js. Je suis étudiant en M2 IA. Le mini-projet demande un jeu qui
combine plusieurs steering behaviors de Craig Reynolds et qui intègre un réseau de neurones.
Inspire-toi des exercices du dépôt (`1-Seek` à `9-VoitureSuitCircuit`) et respecte `ARCHITECTURE.md`,
`P5JS_BEST_PRACTICES.md` et `CLAUDE.md`.

Je vais publier une vidéo du jeu sur YouTube : l'image, le son et la lisibilité comptent autant que le code.

## 2. Concept

Une colonie de fourmis sort du nid, explore un terrain plus grand que l'écran, trouve de la nourriture et la rapporte.
La première fourmi qui trouve de la nourriture trace une **piste de phéromones verte** jusqu'au nid ; les autres la
suivent. Face à un danger, une fourmi lâche des **phéromones rouges** que les autres fuient.
Les prédateurs mangent les fourmis **isolées** et craignent les groupes.

## 3. Contraintes techniques

- p5.js local, pas de bundler, aucune dépendance en ligne obligatoire, jouable en `file://`.
- Une classe par fichier. Tout élément animé ou potentiellement mobile est un `Vehicle` ou une sous-classe.
- Chaque comportement renvoie un `p5.Vector` limité à `maxForce` ; `applyBehaviors()` pondère et appelle `applyForce()`.
- Réseau de neurones écrit à la main (pas de TensorFlow) : propagation, rétropropagation, Adam.
- Sons synthétisés avec Web Audio, sans fichier ni `p5.sound`.
- 60 images par seconde avec 100 fourmis.

## 4. Comportements à combiner

| Comportement | Exercice | Utilisation |
|---|---|---|
| Seek / Arrive | 1, 3 | Aller à la nourriture, rentrer au nid, suivre la souris |
| Flee / Evade | 1, 2 | Fuir les phéromones rouges et les prédateurs |
| Pursue | 2 | Araignée qui chasse |
| Wander | 4 | Exploration |
| Path following | 5 | Suivre la piste verte dans les deux sens ; ronde du scarabée |
| Obstacle avoidance | 6 | Pierres, champignons, souches |
| Separation | 6, 7 | Les fourmis gardent leurs distances |
| Cohesion / Alignment | 7 | Se regrouper pour se protéger |
| Leader following | Reynolds | Suivre une leader ou le joueur |
| Boundaries | 6 | Rester dans le terrain |

Les trois couches de Reynolds : le **réseau de neurones** fait la sélection d'action, les **steering behaviors** font
le pilotage, `update()` fait la locomotion. Séparation, évitement et bords restent des réflexes permanents.

## 5. Phéromones

- **Verte** : déposée par la fourmi qui porte de la nourriture, de la nourriture jusqu'au nid. Les porteuses suivantes
  la renforcent. Elle s'évapore. Quand la nourriture est épuisée, elle disparaît vite.
- **Rouge** : déposée en voyant un prédateur ou en mourant. Courte durée, halo pulsé.
- Rayon de détection, durée de vie et largeur de piste réglables.
- Une leader dépose des phéromones plus durables.

## 6. Réseau de neurones et apprentissage par renforcement

**Algorithme** : Double DQN. Un seul réseau pour toute la colonie, chaque fourmi lui apporte son expérience.

- **Entrées (8)** : charge portée, nourriture vue, piste verte, alerte rouge, prédateur vu, taille du groupe,
  distance au nid, leader proche.
- **Couches cachées** : 16 puis 12 neurones, tanh.
- **Sorties (6)** : valeur de chaque action : explorer, suivre la piste, prendre, rentrer, fuir, se grouper.
- Décision toutes les 0,2 s, epsilon-greedy, mémoire de rejeu (20 000), réseau cible, γ = 0,97.

| Événement | Récompense (RL) | Points affichés |
|---|---|---|
| Nourriture trouvée | +1 | +10 |
| Nourriture rapportée au nid | +2,5 | +25 (bonus) |
| Progresser sur la piste verte, à vide | +0,15 par 100 px | +1 par 60 px |
| Se rapprocher du nid en portant | +0,15 par 100 px | - |
| S'éloigner du nid à vide (potentiel) | +0,05 par 100 px | - |
| S'éloigner d'un prédateur | +0,2 par 100 px | - |
| Action impossible dans la situation | -0,03 | - |
| Chaque décision | -0,01 | - |
| Être mangée | -3 | - |

**Deux cerveaux au choix** : *entraîné* (fourni) ou *vierge* (apprend en direct devant le spectateur).

**Évolution** : avec ses points, une fourmi devient **éclaireuse** (120) puis **leader** (300, une pour 12 fourmis au
plus). La leader est plus grande, dorée, entourée d'un halo, plus rapide ; les autres peuvent la suivre.

## 7. Ennemis

- **Araignée** : erre, poursuit une fourmi isolée, la mange, digère. Elle fuit un groupe. Cinq fourmis au contact la
  blessent ; morte, elle devient une réserve de nourriture.
- **Scarabée** : fait sa ronde sur un circuit et bouscule les fourmis, qui lâchent leur charge.
- Le voisinage du nid est une zone sûre.

## 8. Modes de jeu

1. **Jouer** : je suis la fourmi leader. Elle suit la souris (ou les flèches), la molette zoome. Je sélectionne des
   fourmis (clic ou rectangle), je les rallie, je dépose des phéromones, je chasse l'araignée en groupe. Il faut
   rapporter l'objectif **avant la nuit** avec mon escouade (moi et les fourmis qui me suivent). Trois vies.
2. **Observer** : la colonie vit seule. Caméra libre. Je pose nourriture, pierres et araignées, et je clique sur une
   fourmi pour voir son cerveau en direct.

Trois terrains : Prairie, Sous-bois, Dunes, de difficulté croissante.

## 9. Interface

- **Menu** : coupe de la fourmilière ; les chambres sont les boutons, des fourmis circulent dans les galeries.
- **Panneau de réglages** repliable, onglets, curseurs avec boutons − et + : nombre de fourmis, rayons de détection
  (phéromones, nourriture, danger, groupe), distance et poids de séparation, vitesse, force, évaporation, largeur de
  piste, prédateurs, nourriture, vitesse de simulation, exploration, taux d'apprentissage.
- **Vue du cerveau** : réseau de la fourmi suivie, activations, action choisie, courbe de récompense.
- Score, objectif, jour et nuit, mini-carte, barre d'outils.
- **Debug** (`d`) : rayons de détection, couloir d'évitement, cible de wander, action de chaque fourmi.
- **Mode cinéma** (`h`) : masque l'interface pour filmer.

## 10. Son

Musique générative selon le terrain, tension quand un prédateur approche, grillons la nuit, effets stéréo placés selon
la position : trouvaille, dépôt, promotion, alerte, mort, ralliement, victoire, défaite. Volume réglable, muet (`m`).

## 11. Critères d'acceptation

1. Une piste verte complète apparaît sans intervention et attire d'autres fourmis.
2. Les fourmis gardent leurs distances, évitent les obstacles et restent dans le terrain.
3. Cerveau vierge : la récolte par minute augmente nettement en quelques minutes.
4. Une fourmi isolée se fait manger ; un groupe fait fuir l'araignée.
5. Au moins une fourmi devient leader et change d'apparence.
6. Chaque curseur agit immédiatement.
7. Les deux modes, la pause, la victoire et la défaite fonctionnent, sans erreur dans la console.
