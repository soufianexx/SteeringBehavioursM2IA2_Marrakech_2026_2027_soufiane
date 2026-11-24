# Ondula : spécification

## But du jeu
Le joueur guide un serpent avec la souris, mange des fruits pour grandir et marquer des points,
et atteint l'objectif de fruits du niveau sans toucher d'ennemi ni d'obstacle.

## Classes

| Classe | Parent | Rôle |
|---|---|---|
| `Vehicle` | - | Physique et comportements : seek, arrive, flee, pursue, evade, wander, avoid, separate, boundaries |
| `TeteSerpent` | `Vehicle` | Tête d'un serpent (yeux, langue) |
| `Anneau` | `Vehicle` | Suit avec `arrive` un point derrière l'élément précédent |
| `Snake` | `Vehicle` | Une tête et des anneaux ; `pos` et `vel` sont ceux de la tête |
| `SnakeJoueur` | `Snake` | `arrive` sur la souris, réglable par curseurs |
| `SnakeErrant` | `Snake` | `wander` |
| `SnakeChasseur` | `Snake` | `pursue` sur la tête du joueur |
| `Fruit`, `Obstacle` | - | Éléments du terrain |
| `Particules` | - | Effets visuels |
| `Sons` | - | Sons et musique synthétisés |
| `Niveau` | - | Définition, fond et ambiance d'un niveau |
| `Ecrans` | - | Menu, pause, écrans de fin (HTML) |
| `Jeu` | - | Machine à états et règles |

## États
`MENU` → `JEU` (décompte puis partie) ↔ `PAUSE`, puis `MORT` ou `VICTOIRE` → `JEU` ou `MENU`.

## Commandes
Souris : diriger. Espace : boost (vitesse x2 pendant 0,6 s, recharge 3 s). `p` ou Échap : pause. `m` : son. `r` : réglages. `d` : debug.

## Fruits

| Type | Points | Anneaux gagnés | Particularité |
|---|---|---|---|
| Commun | 10 | 1 | - |
| Rare | 25 | 2 | - |
| Doré | 50 | 3 | Disparaît après 6 s |

Cinq fruits sont toujours présents.

## Niveaux

| | 1 : Jardin | 2 : Marais | 3 : Volcan |
|---|---|---|---|
| Objectif | 10 fruits | 15 fruits | 20 fruits |
| Ennemis | aucun | 1 errant (15 anneaux) | 2 chasseurs (12 anneaux), un 3e au 10e fruit |
| Obstacles | aucun | 4 | 8 |
| Vitesse max des ennemis (joueur : 6) | - | 3 | 4.4, puis 5.2 au 10e fruit |

## Règles de mort
- La tête du joueur touche un ennemi ou un obstacle.
- La tête d'un ennemi errant touche n'importe quelle partie du joueur.
- Un chasseur ne tue qu'en touchant la tête du joueur : un long corps ne peut pas être protégé,
  et le niveau 3 serait impossible à gagner (vérifié avec un joueur automatique).
- Les bords et le corps du joueur ne tuent pas.
- Aucune mort pendant le décompte. Un chasseur qui apparaît en cours de partie est inoffensif 2 s.
- Les ennemis ne mangent pas et ne meurent pas.

## Tâches
- [x] Étape 0 : spécification
- [x] Corrections de `vehicle.js`
- [x] Tâche 1 : serpent, curseurs, mode debug
- [x] Tâche 2 : menu et états
- [x] Tâche 3 : fruits et croissance
- [x] Tâche 4 : niveaux, ennemis, obstacles, règles de mort
- [x] Tâche 5 : sons
- [x] Tâche 6 : animations et présentation
