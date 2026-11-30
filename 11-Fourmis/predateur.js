// Base des prédateurs : réflexes communs (obstacles, bords, peur du nid)
class Predateur extends Vehicle {
  constructor(x, y) {
    super(x, y);
    this.vivante = true;
    // dangereux : déclenche les phéromones rouges
    this.dangereux = true;
    this.parcours = 0;
    this.maxForce = 0.12;
  }

  appliquerReflexes(monde) {
    this.applyForce(this.avoid(monde.obstacles).mult(3));
    this.applyForce(this.boundaries(0, 0, monde.largeur, monde.hauteur, 60).mult(3));
    if (this.distance2(monde.nid.pos) < Nid.RAYON_SUR * Nid.RAYON_SUR) {
      this.applyForce(this.flee(monde.nid.pos).mult(3));
    }
    this.applyForce(this.separate(monde.predateurs, 90));
  }

  update() {
    super.update();
    this.parcours += this.vel.mag();
  }
}
