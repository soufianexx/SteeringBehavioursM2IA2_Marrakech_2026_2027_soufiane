/*
  Tête d'un serpent : un cercle avec des yeux orientés et une langue animée
*/
class TeteSerpent extends Vehicle {
  constructor(x, y, r, couleur) {
    super(x, y);
    this.r = r;
    this.couleur = couleur;
    this.couleurYeux = "white";
  }

  update() {
    super.update();
    this.majDirection();
  }

  // bloque la tête à l'intérieur de l'écran
  resterDansEcran() {
    this.pos.x = constrain(this.pos.x, this.r, Math.max(this.r, width - this.r));
    this.pos.y = constrain(this.pos.y, this.r, Math.max(this.r, height - this.r));
  }

  show() {
    const r = this.r;
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.direction.heading());

    // langue, qui sort par à-coups
    const sortie = Math.max(0, sin(frameCount * 0.12)) * r * 0.9;
    if (sortie > 1) {
      stroke("#ff5d7a");
      strokeWeight(2);
      const bout = r + sortie;
      line(r * 0.8, 0, bout, 0);
      line(bout, 0, bout + 4, -4);
      line(bout, 0, bout + 4, 4);
    }

    noStroke();
    fill(this.couleur);
    circle(0, 0, r * 2);

    for (const cote of [-1, 1]) {
      fill(this.couleurYeux);
      circle(r * 0.35, cote * r * 0.48, r * 0.6);
      fill(20);
      circle(r * 0.48, cote * r * 0.48, r * 0.3);
    }
    pop();
  }
}
