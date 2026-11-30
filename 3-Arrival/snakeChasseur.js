/*
  Serpent ennemi qui poursuit la tête du joueur (niveau 3).
  Il partage le déplacement des ennemis (bords, obstacles, fuite) avec SnakeErrant :
  dès que le joueur devient plus long que lui, le chasseur devient la proie.
*/
class SnakeChasseur extends SnakeErrant {
  constructor(x, y, nbAnneaux, vitesse, options = {}) {
    super(x, y, nbAnneaux, vitesse, { couleur1: "#ff5a36", couleur2: "#5c0a1e", ...options });
  }

  // il doit atteindre la tête : un long corps ne peut pas être protégé,
  // et le niveau serait impossible à gagner
  get mortelSurLeCorps() { return false; }

  // plus petit, il fuit le joueur où qu'il soit
  doitFuir(joueur) {
    return !!joueur && this.longueur < joueur.longueur;
  }

  but(ctx) {
    return ctx.joueur ? ctx.joueur.pos : null;
  }

  forcePrincipale(ctx) {
    if (!ctx.joueur) return this.tete.wander();
    const force = this.tete.pursue(ctx.joueur.tete);
    // les chasseurs ne se superposent pas, mais la poursuite reste prioritaire :
    // sinon ils se repousseraient autour d'un joueur immobile sans le toucher
    const autres = ctx.ennemis.map(e => e.tete);
    return force.add(this.tete.separate(autres, 60).mult(0.7));
  }
}
