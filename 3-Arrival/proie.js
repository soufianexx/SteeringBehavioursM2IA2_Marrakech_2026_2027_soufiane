/*
  Proie : une souris qui se promène (wander) et fuit (evade) la tête de serpent la plus proche.
  Elle vaut plus qu'un fruit, mais il faut la coincer.
*/
class Proie extends Vehicle {
  static POINTS = 40;
  static ANNEAUX = 2;
  static DISTANCE_PEUR = 170;
  static VITESSE_CALME = 1.8;
  static VITESSE_PEUR = 4.3;

  constructor(x, y) {
    super(x, y);
    this.r = 10;
    this.maxSpeed = Proie.VITESSE_CALME;
    this.maxForce = 0.28;
    // petit cercle de wander, adapté à une souris
    this.distanceCercle = 60;
    this.wanderRadius = 25;
    this.displaceRange = 0.4;
    this.vel = p5.Vector.random2D();
    this.direction = this.vel.copy();
    this.age = 0;
    this.peur = 0;
    this.menace = null;
  }

  // serpents = têtes qui font peur (joueur et ennemis)
  deplacer(dt, serpents, obstacles, proies, adherence = 1) {
    this.age += dt;
    this.applyBehaviors(serpents, obstacles, proies, adherence);
    this.update();
    this.majDirection();
    this.pos.x = constrain(this.pos.x, this.r, Math.max(this.r, width - this.r));
    this.pos.y = constrain(this.pos.y, this.r, Math.max(this.r, height - this.r));
    for (const o of obstacles) o.repousser(this);
  }

  applyBehaviors(serpents, obstacles, proies, adherence) {
    // tête la plus proche, si elle est assez près (distances au carré)
    let menace = null;
    let dMin = Proie.DISTANCE_PEUR * Proie.DISTANCE_PEUR;
    for (const s of serpents) {
      const dx = s.pos.x - this.pos.x;
      const dy = s.pos.y - this.pos.y;
      const d = dx * dx + dy * dy;
      if (d < dMin) {
        dMin = d;
        menace = s;
      }
    }
    this.menace = menace;
    this.peur = lerp(this.peur, menace ? 1 : 0, 0.15);
    this.maxSpeed = lerp(Proie.VITESSE_CALME, Proie.VITESSE_PEUR, this.peur);
    this.maxForce = 0.28 * adherence;

    if (menace) this.applyForce(this.evade(menace).mult(1.6));
    else this.applyForce(this.wander());
    this.applyForce(this.boundaries(0, 0, width, height, 50).mult(2.5));
    this.applyForce(this.avoid(obstacles, null, 50).mult(3));
    this.applyForce(this.separate(proies, 50));
  }

  show() {
    const r = this.r * constrain(this.age / 0.4, 0, 1);
    const pattes = sin(this.age * 25 * (0.4 + this.peur)) * 3;
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.direction.heading());
    noFill();

    // queue ondulante
    stroke("#e3a6b4");
    strokeWeight(2);
    beginShape();
    for (let i = 0; i <= 6; i++) {
      vertex(-r - i * 3, sin(this.age * 10 - i * 0.8) * 3 * (i / 6));
    }
    endShape();

    noStroke();
    // pattes
    fill("#6d6175");
    for (const cote of [-1, 1]) {
      ellipse(r * 0.4 + pattes * cote, cote * r * 0.75, 5, 3);
      ellipse(-r * 0.4 - pattes * cote, cote * r * 0.75, 5, 3);
    }
    // corps et tête
    fill("#b7aec2");
    ellipse(0, 0, r * 2.4, r * 1.6);
    fill("#cbc3d4");
    ellipse(r * 0.9, 0, r * 1.3, r * 1.1);
    // oreilles
    fill("#f2b8c6");
    circle(r * 0.6, -r * 0.6, r * 0.8);
    circle(r * 0.6, r * 0.6, r * 0.8);
    // yeux et museau
    fill(20);
    circle(r * 1.15, -r * 0.25, 3);
    circle(r * 1.15, r * 0.25, 3);
    fill("#ff7a9a");
    circle(r * 1.55, 0, 4);
    pop();

    // point d'exclamation quand elle a peur
    if (this.peur > 0.5) {
      push();
      fill(255, 255, 255, 255 * this.peur);
      textAlign(CENTER, CENTER);
      textStyle(BOLD);
      textSize(14);
      text("!", this.pos.x, this.pos.y - 20);
      pop();
    }

    if (Vehicle.debug) {
      push();
      noFill();
      stroke(255, 200, 0, 120);
      circle(this.pos.x, this.pos.y, Proie.DISTANCE_PEUR * 2);
      if (this.menace) {
        stroke(255, 80, 80);
        line(this.pos.x, this.pos.y, this.menace.pos.x, this.menace.pos.y);
      }
      pop();
    }
  }
}
