// Obstacle circulaire : un véhicule immobile
class Obstacle extends Vehicle {
  constructor(x, y, r, couleur) {
    super(x, y);
    this.r = r;
    this.color = couleur;
    this.maxSpeed = 0;
    this.maxForce = 0;
  }

  get rayonObstacle() { return this.r; }
  get estFixe() { return true; }

  show() {
    push();
    fill(this.color);
    stroke(0)
    strokeWeight(3);
    ellipse(this.pos.x, this.pos.y, this.r * 2);
    fill(0);
    ellipse(this.pos.x, this.pos.y, 10);
    pop();
  }
}
