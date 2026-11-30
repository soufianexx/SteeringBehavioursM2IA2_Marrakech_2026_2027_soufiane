// Luciole : décor de la nuit, elle erre (wander) et clignote
class Luciole extends Vehicle {
  constructor(x, y) {
    super(x, y);
    this.maxSpeed = 0.9;
    this.maxForce = 0.04;
    this.distanceCercle = 40;
    this.wanderRadius = 20;
    this.phase = Math.random() * 100;
  }

  applyBehaviors(monde) {
    this.applyForce(this.wander());
    this.applyForce(this.boundaries(0, 0, monde.largeur, monde.hauteur, 80));
  }

  show(ctx, nuit) {
    this.phase += 0.03;
    const eclat = Math.max(0, Math.sin(this.phase)) ** 3 * nuit;
    if (eclat < 0.02) return;
    ctx.globalAlpha = eclat;
    const t = 14 + eclat * 16;
    ctx.drawImage(Pheromone.halo("luciole"), this.pos.x - t / 2, this.pos.y - t / 2, t, t);
  }
}
