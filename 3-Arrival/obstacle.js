/*
  Obstacle circulaire, mortel pour le joueur. Rocher irrégulier dessiné dans son cercle.
  C'est un Vehicle immobile (maxSpeed = 0) : il pourrait devenir mobile.
*/
class Obstacle extends Vehicle {
  constructor(x, y, r, couleur) {
    super(x, y);
    this.maxSpeed = 0;
    this.r = r;
    this.couleur = color(couleur);
    this.phase = random(TWO_PI);
    this.contour = [];
    const n = 14;
    for (let i = 0; i < n; i++) {
      this.contour.push({ angle: i * TWO_PI / n, d: random(0.88, 1) });
    }
  }

  // sort un véhicule de l'obstacle s'il y a pénétré
  repousser(vehicule) {
    const ecart = p5.Vector.sub(vehicule.pos, this.pos);
    const d = ecart.mag();
    const min = this.r + vehicule.r;
    if (d >= min) return;
    if (d === 0) ecart.set(1, 0);
    vehicule.pos.add(ecart.setMag(min - d));
  }

  show() {
    const c = this.couleur;
    push();
    translate(this.pos.x, this.pos.y);
    noStroke();

    // lueur de danger, qui respire
    const lueur = 1.25 + 0.06 * sin(frameCount * 0.04 + this.phase);
    fill(red(c), green(c), blue(c), 45);
    circle(0, 0, this.r * 2 * lueur);

    this.dessinerContour(1, lerpColor(c, color(0), 0.45));
    this.dessinerContour(0.8, c);
    fill(255, 255, 255, 40);
    ellipse(-this.r * 0.25, -this.r * 0.3, this.r * 0.6, this.r * 0.35);
    pop();

    if (Vehicle.debug) {
      push();
      noFill();
      stroke("yellow");
      circle(this.pos.x, this.pos.y, this.r * 2);
      pop();
    }
  }

  dessinerContour(echelle, couleur) {
    fill(couleur);
    beginShape();
    for (const p of this.contour) {
      vertex(cos(p.angle) * p.d * this.r * echelle, sin(p.angle) * p.d * this.r * echelle);
    }
    endShape(CLOSE);
  }
}
