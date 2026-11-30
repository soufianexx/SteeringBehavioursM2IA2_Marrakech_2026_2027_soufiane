/*
  Serpent ennemi qui se promène au hasard (wander), et décor du menu.
  Plus petit que le joueur, il le fuit (evade) quand celui-ci approche.
  Classe de base des autres ennemis (chasseur, rival).
*/
class SnakeErrant extends Snake {
  static DISTANCE_FUITE = 220;

  constructor(x, y, nbAnneaux, vitesse, options = {}) {
    super(x, y, nbAnneaux, { r: 15, couleur1: "#ffd166", couleur2: "#b5179e", ...options });
    // valeurs de référence : le ralenti et la glace les modifient sans les perdre
    this.vitesseBase = vitesse;
    this.forceBase = 0.18;
    this.tete.maxSpeed = vitesse;
    this.tete.maxForce = this.forceBase;
    this.tete.couleurYeux = "#fff2a8";
    // temps (en s) pendant lequel l'ennemi est inoffensif et immobile
    this.inoffensif = 0;
    // le joueur peut-il le manger ? (null au menu)
    this.comestible = null;
    // en train de fuir le joueur
    this.enFuite = false;
  }

  // sa tête tue-t-elle en touchant le corps du joueur ? (redéfini par le chasseur)
  get mortelSurLeCorps() { return true; }

  // le joueur est plus long : on le fuit s'il est assez près
  doitFuir(joueur) {
    if (!joueur || this.longueur >= joueur.longueur) return false;
    const dx = joueur.pos.x - this.pos.x;
    const dy = joueur.pos.y - this.pos.y;
    return dx * dx + dy * dy < SnakeErrant.DISTANCE_FUITE * SnakeErrant.DISTANCE_FUITE;
  }

  // force de base, redéfinie par le chasseur et le rival
  forcePrincipale(ctx) {
    return this.tete.wander();
  }

  // position à atteindre, ou null (pour contourner les obstacles du bon côté)
  but(ctx) {
    return null;
  }

  // ctx : { obstacles, joueur, ennemis, repas, ralenti, adherence }
  applyBehaviors(ctx) {
    this.enFuite = this.doitFuir(ctx.joueur);
    const principale = this.enFuite
      ? this.tete.evade(ctx.joueur.tete).mult(1.3)
      : this.forcePrincipale(ctx);
    this.applyForce(principale);
    this.applyForce(this.tete.boundaries(0, 0, width, height, 60).mult(2));
    this.applyForce(this.tete.avoid(ctx.obstacles, this.enFuite ? null : this.but(ctx)).mult(4));
  }

  // déplacement commun aux ennemis : bords et obstacles sont prioritaires
  deplacer(dt, ctx = {}) {
    ctx = { obstacles: [], joueur: null, ennemis: [], repas: [], ralenti: 1, adherence: 1, ...ctx };
    if (this.inoffensif > 0) {
      this.inoffensif = Math.max(0, this.inoffensif - dt);
      return;
    }
    this.tete.maxSpeed = this.vitesseBase * ctx.ralenti;
    this.tete.maxForce = this.forceBase * ctx.adherence;
    this.applyBehaviors(ctx);
    this.update(dt);

    // la tête ne pénètre jamais dans un obstacle
    for (const o of ctx.obstacles) o.repousser(this.tete);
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
    this.showLongueur();
  }

  // longueur au-dessus de la tête : verte si le joueur peut le manger, rouge sinon
  showLongueur() {
    if (this.comestible === null) return;
    push();
    const couleur = this.comestible ? "#7dff9b" : "#ff6b6b";
    noFill();
    stroke(couleur);
    strokeWeight(2);
    drawingContext.setLineDash([5, 5]);
    circle(this.pos.x, this.pos.y, this.r * 2 + 12);
    drawingContext.setLineDash([]);
    noStroke();
    // au-dessus de la tête, ou dessous près du haut de l'écran
    const y = this.pos.y - this.r - 21 < 12 ? this.pos.y + this.r + 21 : this.pos.y - this.r - 21;
    fill(0, 0, 0, 140);
    rect(this.pos.x - 17, y - 9, 34, 18, 9);
    fill(couleur);
    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    textSize(12);
    text(this.longueur, this.pos.x, y);
    pop();
  }
}
