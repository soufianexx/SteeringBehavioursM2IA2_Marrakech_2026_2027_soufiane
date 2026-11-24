/*
  Anneau du corps d'un serpent : suit avec arrive un point situé derrière l'élément précédent
*/
class Anneau extends Vehicle {
  static AMORTISSEMENT = 0.2;

  constructor(x, y, r) {
    super(x, y);
    this.r = r;
    // rayon vers lequel l'anneau évolue en douceur quand le serpent grandit
    this.rCible = r;
    // zone de freinage courte, pour que le corps reste compact
    this.rayonZoneDeFreinage = 20;
    this.maxSpeed = 12;
    this.maxForce = 1.5;
  }

  // point situé derrière l'élément précédent (tête ou anneau)
  pointDerriere(precedent) {
    const espacement = Math.max(4, precedent.r * 0.7);
    return p5.Vector.mult(precedent.direction, -espacement).add(precedent.pos);
  }

  suivre(precedent) {
    // amortissement : on réduit l'écart de vitesse avec l'élément précédent,
    // sinon le corps oscille sans fin à certains réglages
    this.vel.lerp(precedent.vel, Anneau.AMORTISSEMENT);
    this.applyForce(this.arrive(this.pointDerriere(precedent)));
    this.update();
    this.majDirection();
    this.r = lerp(this.r, this.rCible, 0.1);
  }
}
