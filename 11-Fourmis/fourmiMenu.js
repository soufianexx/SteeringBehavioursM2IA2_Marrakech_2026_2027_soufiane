// Fourmi du menu : va et vient dans une galerie (path following) en gardant ses distances
class FourmiMenu extends Fourmi {
  constructor(galerie, sens) {
    const p = galerie[Math.floor(Math.random() * galerie.length)];
    super(p.x, p.y);
    this.galerie = galerie;
    this.sens = sens;
    this.maxSpeed = 1.1 + Math.random() * 0.6;
    this.maxForce = 0.12;
    this.taille = 1.2;
    if (Math.random() < 0.3) this.charge = random(["#e0405e", "#f2c14e", "#8fd14f"]);
  }

  applyBehaviors(voisines) {
    // au bout de la galerie, on fait demi-tour
    const bout = this.sens > 0 ? this.galerie[this.galerie.length - 1] : this.galerie[0];
    if (this.distance2(bout) < 12 * 12) this.sens = -this.sens;
    this.applyForce(this.follow(this.galerie, { sens: this.sens, rayon: 4, avance: 26 }));
    this.applyForce(this.separate(voisines, 20).mult(0.7));
  }

  update() {
    Vehicle.prototype.update.call(this);
    this.parcours += this.vel.mag();
  }
}
