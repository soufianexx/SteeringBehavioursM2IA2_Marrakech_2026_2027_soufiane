/*
  Serpent ennemi qui poursuit la tête du joueur (niveau 3).
  Il partage le déplacement des ennemis (bords, obstacles) avec SnakeErrant.
*/
class SnakeChasseur extends SnakeErrant {
  constructor(x, y, nbAnneaux, vitesse) {
    super(x, y, nbAnneaux, vitesse, { couleur1: "#ff5a36", couleur2: "#5c0a1e" });
  }

  // il doit atteindre la tête : un long corps ne peut pas être protégé,
  // et le niveau serait impossible à gagner
  get mortelSurLeCorps() { return false; }

  but(joueur) {
    return joueur.pos;
  }

  forcePrincipale(joueur, ennemis) {
    const force = this.tete.pursue(joueur.tete);
    // les chasseurs ne se superposent pas, mais la poursuite reste prioritaire :
    // sinon ils se repousseraient autour d'un joueur immobile sans le toucher
    const autres = ennemis.map(e => e.tete);
    return force.add(this.tete.separate(autres, 60).mult(0.7));
  }
}
