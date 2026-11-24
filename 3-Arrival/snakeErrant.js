/*
  Serpent ennemi qui se promène au hasard (niveau 2, et décor du menu)
*/
class SnakeErrant extends Snake {
  constructor(x, y, nbAnneaux, vitesse, options = {}) {
    super(x, y, nbAnneaux, { r: 15, couleur1: "#ffd166", couleur2: "#b5179e", ...options });
    this.tete.maxSpeed = vitesse;
    this.tete.maxForce = 0.18;
    this.tete.couleurYeux = "#fff2a8";
    // temps (en s) pendant lequel l'ennemi est inoffensif et immobile
    this.inoffensif = 0;
  }

  // sa tête tue-t-elle en touchant le corps du joueur ? (redéfini par le chasseur)
  get mortelSurLeCorps() { return true; }

  // force de base, redéfinie par le chasseur
  forcePrincipale() {
    return this.tete.wander();
  }

  // position à atteindre, ou null (redéfinie par le chasseur)
  but(joueur) {
    return null;
  }

  // déplacement commun aux ennemis : bords et obstacles sont prioritaires
  deplacer(dt, obstacles, joueur, ennemis) {
    if (this.inoffensif > 0) {
      this.inoffensif = Math.max(0, this.inoffensif - dt);
      return;
    }
    this.applyForce(this.forcePrincipale(joueur, ennemis));
    this.applyForce(this.tete.boundaries(0, 0, width, height, 60).mult(2));
    this.applyForce(this.tete.avoid(obstacles, this.but(joueur)).mult(4));
    this.update(dt);

    // la tête ne pénètre jamais dans un obstacle
    for (const o of obstacles) o.repousser(this.tete);
  }

  show() {
    if (this.inoffensif > 0) {
      // avertissement : cercle qui se referme, serpent estompé
      push();
      noFill();
      stroke(255, 120, 60, 200);
      strokeWeight(3);
      circle(this.pos.x, this.pos.y, 40 + this.inoffensif * 60);
      drawingContext.globalAlpha = 0.35;
      super.show();
      pop();
      return;
    }
    super.show();
  }
}
