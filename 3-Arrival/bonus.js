/*
  Bonus à ramasser avec la tête. Il flotte autour de son point d'apparition (arrive + wander)
  et disparaît s'il n'est pas pris à temps.
*/
class Bonus extends Vehicle {
  static DUREE_AU_SOL = 9;
  static TYPES = {
    aimant: { nom: "Aimant", icone: "🧲", couleur: "#ff5c8a", duree: 7, texte: "Les fruits viennent à vous" },
    bouclier: { nom: "Bouclier", icone: "🛡️", couleur: "#4cc9f0", duree: 12, texte: "Un choc pardonné" },
    ralenti: { nom: "Ralenti", icone: "⏳", couleur: "#ffd23f", duree: 6, texte: "Ennemis ralentis" },
    fantome: { nom: "Fantôme", icone: "👻", couleur: "#e0d7ff", duree: 6, texte: "Traversez les rochers" }
  };

  constructor(x, y, nom = random(Object.keys(Bonus.TYPES))) {
    super(x, y);
    this.nom = nom;
    this.type = Bonus.TYPES[nom];
    this.ancre = createVector(x, y);
    this.r = 16;
    this.maxSpeed = 0.6;
    this.maxForce = 0.03;
    this.distanceCercle = 30;
    this.wanderRadius = 15;
    this.rayonZoneDeFreinage = 40;
    this.vel = p5.Vector.random2D().mult(0.3);
    this.age = 0;
  }

  get perime() { return this.age >= Bonus.DUREE_AU_SOL; }

  update(dt = 1 / 60) {
    this.age += dt;
    // il flotte près de son ancre
    this.applyForce(this.wander());
    this.applyForce(this.arrive(this.ancre).mult(0.8));
    super.update();
  }

  show() {
    const apparition = constrain(this.age / 0.4, 0, 1);
    const reste = 1 - this.age / Bonus.DUREE_AU_SOL;
    // il clignote pendant ses 2 dernières secondes
    if (reste * Bonus.DUREE_AU_SOL < 2 && Math.floor(this.age * 8) % 2 === 0) return;
    const c = color(this.type.couleur);
    const r = this.r * apparition * (1 + 0.1 * sin(this.age * 5));
    push();
    translate(this.pos.x, this.pos.y);
    noStroke();
    fill(red(c), green(c), blue(c), 50);
    circle(0, 0, r * 3.4);
    fill(15, 20, 40, 220);
    stroke(c);
    strokeWeight(3);
    circle(0, 0, r * 2);
    noStroke();
    textAlign(CENTER, CENTER);
    textSize(r * 1.25);
    text(this.type.icone, 0, 1);
    // temps restant au sol
    noFill();
    stroke(255, 255, 255, 160);
    strokeWeight(2);
    if (reste > 0.001) arc(0, 0, r * 2.8, r * 2.8, -HALF_PI, -HALF_PI + TWO_PI * reste);
    pop();
  }
}
