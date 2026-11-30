# Ondula : spécification

## But du jeu
Le joueur guide un serpent avec la souris. Il prend des repas (fruits et souris) pour grandir et marquer des points,
dévore les serpents plus courts que lui, fuit les plus longs, et atteint l'objectif de repas du niveau.

## Classes

| Classe | Parent | Rôle |
|---|---|---|
| `Vehicle` | - | Physique et comportements : seek, arrive, flee, pursue, evade, wander, avoid, separate, boundaries |
| `TeteSerpent` | `Vehicle` | Tête d'un serpent (yeux, langue) |
| `Anneau` | `Vehicle` | Suit avec `arrive` un point derrière l'élément précédent |
| `Snake` | `Vehicle` | Une tête et des anneaux ; `pos` et `vel` sont ceux de la tête |
| `SnakeJoueur` | `Snake` | `arrive` sur la souris, réglable par curseurs ; `adherence` réduit sa force sur la glace |
| `SnakeErrant` | `Snake` | `wander` ; `evade` du joueur s'il est plus court que lui et à moins de 220 px |
| `SnakeChasseur` | `SnakeErrant` | `pursue` sur la tête du joueur ; `evade` partout dès qu'il est plus court |
| `SnakeRival` | `SnakeErrant` | `arrive` vers le fruit le plus proche, `pursue` vers une souris ; mange et grandit (80 anneaux au plus) |
| `Proie` | `Vehicle` | Souris : `wander`, `evade` de la tête de serpent la plus proche (170 px), `avoid`, `separate` |
| `Bonus` | `Vehicle` | Flotte autour de son ancre (`wander` + `arrive`), disparaît après 9 s |
| `Fruit` | `Vehicle` | Immobile ; `seek` vers la tête du joueur pendant l'aimant |
| `Obstacle` | `Vehicle` | Rocher immobile (`maxSpeed = 0`) |
| `Particules` | - | Effets visuels |
| `Sons` | - | Sons et musique synthétisés |
| `Niveau` | - | Définition, fond et ambiance d'un niveau |
| `Ecrans` | - | Menu, pause, écrans de fin (HTML) |
| `Jeu` | - | Machine à états et règles |

## États
`MENU` → `JEU` (décompte puis partie) ↔ `PAUSE`, puis `MORT` ou `VICTOIRE` → `JEU` ou `MENU`.

## Commandes
Souris : diriger. Espace : boost (vitesse x2 pendant 0,6 s, recharge 3 s). `p` ou Échap : pause. `m` : son. `r` : réglages. `d` : debug.

## Repas
Un repas compte pour l'objectif du niveau.

| Repas | Points | Anneaux gagnés | Particularité |
|---|---|---|---|
| Fruit commun | 10 | 1 | - |
| Fruit rare | 25 | 2 | - |
| Fruit doré | 50 | 3 | Disparaît après 6 s |
| Souris | 40 | 2 | Fuit les têtes de serpent ; revient 4 s après avoir été mangée |

Cinq fruits sont toujours présents. **Combo** : un repas pris moins de 2 s après le précédent multiplie
ses points par le nombre de repas enchaînés (×5 au plus).

## Serpents ennemis : manger ou être mangé
- Le joueur commence avec 30 anneaux. La longueur de chaque ennemi est écrite au-dessus de sa tête :
  **verte** s'il est plus court que le joueur (comestible), **rouge** sinon.
- La tête du joueur touche un serpent plus court : il est **dévoré**. Points : 5 par anneau (× combo), +3 anneaux,
  et son corps laisse jusqu'à 8 fruits qui disparaissent après 7 s.
- Un serpent dévoré revient 5 s plus tard, inoffensif pendant 2 s, avec `max(longueur du niveau, joueur + 5)` anneaux.
  Le rival revient après 6 s à sa longueur de départ.

## Bonus
Un bonus apparaît toutes les 10 à 14 s (le premier après 6 à 9 s), un seul à la fois.

| Bonus | Durée | Effet |
|---|---|---|
| 🧲 Aimant | 7 s | Les fruits à moins de 280 px filent vers la tête (`seek`) |
| 🛡️ Bouclier | 12 s | Le prochain choc mortel est annulé, puis 1,5 s d'invulnérabilité (les rochers repoussent la tête) |
| ⏳ Ralenti | 6 s | Vitesse des ennemis × 0,45 |
| 👻 Fantôme | 6 s | La tête traverse les rochers ; 1 s de répit à la fin pour en sortir (absent s'il n'y a pas de rochers) |

## Niveaux

| | 1 : Jardin | 2 : Marais | 3 : Volcan | 4 : Glace |
|---|---|---|---|---|
| Objectif | 10 repas | 15 repas | 20 repas | 18 repas |
| Ennemis | 1 rival (14 anneaux) | 1 errant (40) | 2 chasseurs (26), un 3e de 45 au 10e repas | 1 errant (36), 1 rival (22) |
| Souris | 2 | 2 | 1 | 3 |
| Obstacles | aucun | 4 | 8 | 5 blocs de glace |
| Vitesse max des ennemis (joueur : 6) | rival 3.4 | 3 | 4.4, puis 5.2 au 10e repas | 2.6, rival 3.6 |
| Sol | normal | normal | normal | glissant (force × 0,35 pour tous) |

## Règles de mort
Seuls les serpents **au moins aussi longs** que le joueur sont dangereux.
- La tête du joueur touche un obstacle (sauf en fantôme) ou un serpent dangereux.
- La tête d'un errant ou du rival dangereux touche n'importe quelle partie du joueur.
- Un chasseur ne tue qu'en touchant la tête du joueur : un long corps ne peut pas être protégé.
- Les bords ne tuent pas.
- Aucune mort pendant le décompte. Un serpent qui apparaît en cours de partie est inoffensif 2 s.
- L'écran « Perdu » indique la cause de la mort.

## Équilibrage
Vérifié avec un joueur automatique (8 parties par niveau, sans tenir compte de la glisse) :
8 victoires au Jardin, 5 au Marais, 4 au Volcan, 3 sur la Glace.

## Tâches
- [x] Étape 0 : spécification
- [x] Corrections de `vehicle.js`
- [x] Tâche 1 : serpent, curseurs, mode debug
- [x] Tâche 2 : menu et états
- [x] Tâche 3 : fruits et croissance
- [x] Tâche 4 : niveaux, ennemis, obstacles, règles de mort
- [x] Tâche 5 : sons
- [x] Tâche 6 : animations et présentation
- [x] Tâche 7 : souris (`evade`), serpent rival, manger ou être mangé, bonus, combo, niveau Glace
