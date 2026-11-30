// Particule d'effet : éclat, poussière ou onde circulaire
class Particule extends Vehicle {
  constructor(x, y, { couleur = "#ffffff", vitesse = 2, r = 3, duree = 35, onde = 0 } = {}) {
    super(x, y);
    this.couleur = couleur;
    this.maxSpeed = vitesse + 1;
    this.maxForce = 1;
    this.r = r;
    this.vie = duree;
    this.duree = duree;
    // rayon final d'une onde (0 : simple éclat)
    this.onde = onde;
    if (!onde) this.applyForce(p5.Vector.random2D().mult(Math.random() * vitesse));
  }

  get finie() { return this.vie <= 0; }

  update() {
    // frottement de l'air
    this.applyForce(createVector(-this.vel.x * 0.06, -this.vel.y * 0.06));
    super.update();
    this.vie--;
  }

  show(ctx) {
    const t = this.vie / this.duree;
    ctx.globalAlpha = Math.max(0, t);
    if (this.onde) {
      ctx.strokeStyle = this.couleur;
      ctx.lineWidth = 1 + 3 * t;
      ctx.beginPath();
      ctx.arc(this.pos.x, this.pos.y, this.onde * (1 - t * t), 0, 7);
      ctx.stroke();
    } else {
      ctx.fillStyle = this.couleur;
      ctx.beginPath();
      ctx.arc(this.pos.x, this.pos.y, this.r * t, 0, 7);
      ctx.fill();
    }
  }
}
