/*
  Fruit à manger. Trois types : commun, rare et doré.
  Immobile, sauf quand l'aimant du joueur l'attire (seek).
*/
class Fruit extends Vehicle {
  static TYPES = {
    commun: { points: 10, anneaux: 1, r: 11, couleur: "#ff4d6d", duree: Infinity, chance: 0.7 },
    rare: { points: 25, anneaux: 2, r: 13, couleur: "#b388ff", duree: Infinity, chance: 0.22 },
    dore: { points: 50, anneaux: 3, r: 14, couleur: "#ffd23f", duree: 6, chance: 0.08 }
  };

  // type au hasard, selon les chances
  static typeAuHasard() {
    let tirage = random(1);
    for (const [nom, t] of Object.entries(Fruit.TYPES)) {
      if (tirage < t.chance) return nom;
      tirage -= t.chance;
    }
    return "commun";
  }

  // duree : durée de vie en secondes (par défaut celle du type)
  constructor(x, y, nom = Fruit.typeAuHasard(), duree = null) {
    super(x, y);
    this.nom = nom;
    this.type = Fruit.TYPES[nom];
    this.r = this.type.r;
    this.duree = duree ?? this.type.duree;
    this.age = 0;
    this.maxSpeed = 7;
    this.maxForce = 0.6;
  }

  get perime() { return this.age >= this.duree; }

  // aimant : le fruit file vers la tête du joueur
  attirer(cible) {
    this.applyForce(this.seek(cible));
  }

  update(dt) {
    this.age += dt;
    super.update();
    // sans aimant, il s'arrête vite
    this.vel.mult(0.85);
  }

  show() {
    // apparition en douceur puis pulsation
    const apparition = constrain(this.age / 0.4, 0, 1);
    const taille = this.r * apparition * (1 + 0.08 * sin(this.age * 4));
    const c = color(this.type.couleur);

    push();
    translate(this.pos.x, this.pos.y);
    noStroke();

    // halo
    fill(red(c), green(c), blue(c), 45);
    circle(0, 0, taille * 3.4);

    if (this.nom === "commun") this.dessinerCerise(taille);
    else if (this.nom === "rare") this.dessinerGrappe(taille);
    else this.dessinerEtoile(taille);

    // temps restant du fruit doré
    if (this.duree !== Infinity) {
      noFill();
      stroke(255, 240, 160);
      strokeWeight(3);
      const reste = 1 - this.age / this.duree;
      if (reste > 0.001) arc(0, 0, this.r * 3.2, this.r * 3.2, -HALF_PI, -HALF_PI + TWO_PI * reste);
    }
    pop();
  }

  dessinerCerise(t) {
    fill(this.type.couleur);
    circle(0, 0, t * 2);
    fill(255, 255, 255, 150);
    circle(-t * 0.35, -t * 0.35, t * 0.5);
    stroke("#6fbf73");
    strokeWeight(2);
    line(0, -t * 0.9, t * 0.4, -t * 1.5);
    noStroke();
    fill("#6fbf73");
    ellipse(t * 0.8, -t * 1.4, t * 0.9, t * 0.45);
  }

  dessinerGrappe(t) {
    const grains = [[-0.5, -0.4], [0.5, -0.4], [0, -0.1], [-0.3, 0.45], [0.3, 0.45], [0, 0.95]];
    for (const [x, y] of grains) {
      fill(this.type.couleur);
      circle(x * t, y * t, t);
      fill(255, 255, 255, 110);
      circle(x * t - t * 0.12, y * t - t * 0.14, t * 0.3);
    }
  }

  dessinerEtoile(t) {
    rotate(this.age * 0.8);
    fill(this.type.couleur);
    beginShape();
    for (let i = 0; i < 10; i++) {
      const d = i % 2 === 0 ? t * 1.2 : t * 0.55;
      vertex(cos(i * PI / 5 - HALF_PI) * d, sin(i * PI / 5 - HALF_PI) * d);
    }
    endShape(CLOSE);
  }
}
