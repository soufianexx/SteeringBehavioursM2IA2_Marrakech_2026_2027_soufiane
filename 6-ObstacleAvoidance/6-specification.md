# 6-ObstacleAvoidance : spécification

## Deux modes (bouton)
- **Mode 1, séparation (défaut)** : `avoid(obstacles)` et `separate(vehicules)`, dont le poids est réglable.
- **Mode 2, vaisseaux = obstacles** : pas de séparation. Les autres vaisseaux passent par le même algorithme que
  les obstacles (points `pos`, `ahead`, `ahead2`). Rayon d'un vaisseau vu comme obstacle : `r_pourDessin`.
  Deux vaisseaux face à face s'écartent chacun sur leur droite.

## Rayons
- Nombre impair (1 par défaut) : il y a toujours un rayon droit devant.
- Angles égaux et symétriques sur l'amplitude A : pas = A / (N - 1), ou A / N à 360°.
- Deux points par rayon : `ahead` (au bout) et `ahead2` (au milieu). `pos` est commun.
- Rayon central : 30 × vitesse, au moins 2 × `r_pourDessin`. Les autres raccourcissent jusqu'à la moitié derrière.

## Zone critique
Réunion d'un hexagone de rayon `r × 1.2` et d'un rectangle allant jusqu'au bout du rayon central, de demi-largeur
`largeurZoneEvitementDevantVaisseau`. Le curseur « Largeur de la zone » réduit les dimensions latérales des deux.

## Algorithme `avoid`
1. Garder tous les obstacles à portée.
2. Mesurer la distance à la surface entre chaque point et chaque obstacle.
3. Risque réel : distance inférieure à `largeurZoneEvitementDevantVaisseau`, et point `pos`, ou du rayon central,
   ou d'un rayon latéral et dans la zone critique.
4. Garder la plus petite distance parmi les risques réels.
5. Force du centre de l'obstacle vers ce point, de norme `maxForce / 2`.

## Debug
Rayon central jaune, latéraux gris, `ahead` rouge, `ahead2` bleu clair (points vides : ignorés). Zone critique
rouge en cas de risque, blanche sinon. En jaune épais : la plus petite distance retenue et la force.

## Tâches
- [x] Corrections préalables (`separate`, `boundaries`, `avoid` sans obstacle, `Obstacle`, `Target`)
- [x] Deux modes et curseur de séparation
- [x] Rayons, amplitude
- [x] Zone critique et curseur de largeur
- [x] Algorithme `avoid`
- [x] Panneau, curseur de force max
- [x] Visualisation
