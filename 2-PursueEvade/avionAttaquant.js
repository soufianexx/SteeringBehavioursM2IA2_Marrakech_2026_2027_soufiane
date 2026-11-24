/*
  Attaquant (bleu) : patrouille, puis poursuit l'ennemi locké le plus proche.
*/
class AvionAttaquant extends Avion {
  // limite de cadence : au maximum 3 roquettes par période de 3 s
  static MAX_TIRS = 3;
  static PERIODE_TIRS = 3;
  // distance (en px) en dessous de laquelle l'attaquant se dégage
  static DISTANCE_MIN = 200;

  constructor(x, y) {
    super(x, y);
    this.couleur = "dodgerblue";
    // temps (en s) écoulé depuis chacun des tirs récents
    this.tirsRecents = [];
  }

  majChronos(dt) {
    super.majChronos(dt);
    this.tirsRecents = this.tirsRecents
      .map(age => age + dt)
      .filter(age => age < AvionAttaquant.PERIODE_TIRS);
  }

  peutTirer() {
    return !reglages.limiteTirs || this.tirsRecents.length < AvionAttaquant.MAX_TIRS;
  }

  noterTir() {
    this.tirsRecents.push(0);
  }

  get rayonDetection() { return reglages.rayonDetection; }
  get couleurMissile() { return "orange"; }

  piloter(missiles) {
    const proie = this.plusProche(this.verrous.keys());
    if (!proie) return this.wander();
    // trop près : on se dégage pour ne pas se coller à la cible et tirer à bout portant
    if (this.pos.dist(proie.pos) < AvionAttaquant.DISTANCE_MIN) return this.flee(proie);
    return this.pursuePerfect(proie);
  }

  show() {
    super.show();
    // anneau rouge quand une cible a locké cet attaquant
    if (this.estLocke) {
      push();
      noFill();
      stroke("red");
      strokeWeight(2);
      circle(this.pos.x, this.pos.y, this.r * 3);
      pop();
    }
  }
}
