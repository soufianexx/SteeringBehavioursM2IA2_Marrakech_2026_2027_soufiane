/*
  Missile à tête chercheuse : poursuit sa cible avec pursuePerfect.
  Utilisé par les deux camps.
*/
class Missile extends Vehicle {
  // durée de vie en secondes
  static DUREE_VIE = 8;
  // durée (en s) avant autodestruction quand la cible l'a semé
  static DUREE_PERDU = 1.5;
  // la cible tente son esquive quand le missile est à ce nombre de frames d'elle
  static FRAMES_ESQUIVE = 15;

  constructor(tireur, cible) {
    super(tireur.pos.x, tireur.pos.y);
    this.cible = cible;
    this.couleur = tireur.couleurMissile;
    this.r = 6;
    this.age = 0;
    this.mort = false;
    this.impact = false;
    // esquiveTentee : la cible a déjà eu sa chance ; perdu : elle a semé ce missile
    this.esquiveTentee = false;
    this.perdu = false;
    this.tempsPerdu = 0;
    this.trainee = [];
    this.majVitesse();
    this.vel = p5.Vector.fromAngle(tireur.vel.heading(), this.maxSpeed);
  }

  // le coefficient est réglable pendant le vol
  majVitesse() {
    const coef = reglages.coefMissile;
    this.maxSpeed = Avion.VITESSE_MAX * coef;
    // force × coef² : même rayon de virage (v²/a) que les avions
    this.maxForce = Avion.FORCE_MAX * coef * coef;
  }

  // Avance d'une frame ; met mort (et impact si touché) à true quand c'est fini
  avancer(dt) {
    this.age += dt;
    if (this.perdu) this.tempsPerdu += dt;
    if (this.cible.mort || this.age > Missile.DUREE_VIE
      || this.tempsPerdu > Missile.DUREE_PERDU) {
      this.mort = true;
      return;
    }

    this.majVitesse();
    this.verifierEsquive();
    // semé, le missile continue tout droit
    if (!this.perdu) this.applyForce(this.pursuePerfect(this.cible));
    this.update();

    this.trainee.push(this.pos.copy());
    if (this.trainee.length > 25) this.trainee.shift();

    // un missile semé ne touche plus, même tiré à bout portant :
    // la chance d'esquive réglée est ainsi exacte
    if (!this.perdu && this.pos.dist(this.cible.pos) < this.r + this.cible.r) {
      this.mort = true;
      this.impact = true;
      this.cible.mort = true;
    }
  }

  // quand le missile est proche, la cible tente une seule fois de l'esquiver
  verifierEsquive() {
    if (this.esquiveTentee) return;
    const distance = this.pos.dist(this.cible.pos);
    if (distance > this.maxSpeed * Missile.FRAMES_ESQUIVE) return;

    this.esquiveTentee = true;
    if (this.cible.tenterEsquive(this)) {
      this.perdu = true;
      this.couleur = "gray";
    }
  }

  show() {
    if (reglages.trajectoires) {
      this.showTrainee();
      if (!this.perdu) this.showInterception();
    }
    super.show();
  }

  showTrainee() {
    push();
    noFill();
    stroke(255, 255, 255, 90);
    strokeWeight(2);
    beginShape();
    for (const p of this.trainee) vertex(p.x, p.y);
    endShape();
    pop();
  }

  // point d'interception : une croix reliée au missile
  showInterception() {
    const p = this.pointInterception(this.cible);
    push();
    stroke(this.couleur);
    strokeWeight(1);
    drawingContext.setLineDash([3, 6]);
    line(this.pos.x, this.pos.y, p.x, p.y);
    drawingContext.setLineDash([]);
    strokeWeight(2);
    line(p.x - 7, p.y - 7, p.x + 7, p.y + 7);
    line(p.x - 7, p.y + 7, p.x + 7, p.y - 7);
    pop();
  }
}
