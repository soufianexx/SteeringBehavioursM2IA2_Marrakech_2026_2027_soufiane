/*
  Serpent rival : il mange les fruits et les souris comme le joueur, et grandit.
  Il va vers le repas le plus proche (arrive) et fuit le joueur quand celui-ci est plus long.
  S'il devient plus long que le joueur, sa tête tue en touchant le corps du joueur.
*/
class SnakeRival extends SnakeErrant {
  constructor(x, y, nbAnneaux, vitesse, options = {}) {
    super(x, y, nbAnneaux, vitesse, { r: 15, couleur1: "#c77dff", couleur2: "#3a0ca3", ...options });
    this.tete.couleurYeux = "#ffe5ff";
    this.forceBase = 0.25;
    this.cible = null;
  }

  // repas le plus proche (fruit ou souris)
  choisirCible(repas) {
    let meilleure = null;
    let dMin = Infinity;
    for (const r of repas) {
      const dx = r.pos.x - this.pos.x;
      const dy = r.pos.y - this.pos.y;
      const d = dx * dx + dy * dy;
      if (d < dMin) {
        dMin = d;
        meilleure = r;
      }
    }
    return meilleure;
  }

  but(ctx) {
    return this.cible ? this.cible.pos : null;
  }

  forcePrincipale(ctx) {
    this.cible = this.choisirCible(ctx.repas);
    if (!this.cible) return this.tete.wander();
    // une souris s'anticipe, un fruit s'atteint en freinant
    if (this.cible instanceof Proie) return this.tete.pursue(this.cible);
    return this.tete.arrive(this.cible.pos);
  }

  show() {
    super.show();
    if (Vehicle.debug && this.cible && this.inoffensif === 0) {
      push();
      stroke(199, 125, 255, 160);
      drawingContext.setLineDash([4, 6]);
      line(this.pos.x, this.pos.y, this.cible.pos.x, this.cible.pos.y);
      pop();
    }
  }
}
