/*
  Explosion : particules + onde de choc. Animation seule, aucun effet sur la simulation.
*/
class Explosion {
  // taille : 1 pour un avion, plus petit pour un missile qui s'autodétruit
  constructor(x, y, taille = 1) {
    this.pos = createVector(x, y);
    this.taille = taille;
    this.duree = taille >= 1 ? 1 : 0.5;
    this.age = 0;
    this.particules = [];
    const nb = Math.round(40 * taille);
    for (let i = 0; i < nb; i++) {
      this.particules.push({
        // vitesse en pixels par seconde
        vitesse: p5.Vector.random2D().mult(random(20, 160) * taille),
        rayon: random(3, 9) * taille,
        couleur: random([[255, 240, 150], [255, 170, 40], [255, 80, 20], [160, 160, 160]])
      });
    }
  }

  get terminee() { return this.age >= this.duree; }

  update(dt) {
    this.age += dt;
  }

  show() {
    const avancement = constrain(this.age / this.duree, 0, 1);
    const alpha = 255 * (1 - avancement);
    push();
    translate(this.pos.x, this.pos.y);

    // flash du début
    noStroke();
    if (avancement < 0.2) {
      fill(255, 255, 220, alpha);
      circle(0, 0, 80 * this.taille * (1 - avancement));
    }

    // onde de choc
    noFill();
    stroke(255, 200, 100, alpha);
    strokeWeight(3);
    circle(0, 0, 200 * this.taille * avancement);

    // particules
    noStroke();
    for (const p of this.particules) {
      fill(p.couleur[0], p.couleur[1], p.couleur[2], alpha);
      circle(p.vitesse.x * this.age, p.vitesse.y * this.age, p.rayon * 2 * (1 - avancement));
    }
    pop();
  }
}
