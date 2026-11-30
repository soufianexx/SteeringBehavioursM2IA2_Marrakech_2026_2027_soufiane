// Réserve de nourriture : un tas de portions que les fourmis emportent une par une
class Nourriture extends Vehicle {
  static GENRES = {
    baie: ["#e0405e", "#8f1433"],
    graine: ["#f2c14e", "#9a6a17"],
    sucre: ["#fff6e6", "#c9b8a0"],
    feuille: ["#8fd14f", "#3f7a22"],
    proie: ["#c79b76", "#6b4426"]
  };

  constructor(x, y, quantite = 20, genre = random(["baie", "graine", "sucre", "feuille"])) {
    super(x, y);
    this.quantite = quantite;
    this.genre = genre;
    this.maxSpeed = 0;
    this.maxForce = 0;
    this.piste = null;
    this.age = 0;
    this.phase = random(TWO_PI);
  }

  get couleur() { return Nourriture.GENRES[this.genre][0]; }

  // le tas rétrécit quand on le mange
  get r() { return 8 + Math.sqrt(Math.max(0, this.quantite)) * 4.2; }
  set r(valeur) { /* le rayon dépend de la quantité */ }

  update() {
    this.age++;
    super.update();
  }

  show(ctx) {
    const [clair, sombre] = Nourriture.GENRES[this.genre];
    const apparition = Math.min(1, this.age / 25);
    ctx.save();
    ctx.translate(this.pos.x, this.pos.y);
    ctx.scale(apparition, apparition);
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath();
    ctx.ellipse(3, 5, this.r, this.r * 0.92, 0, 0, 7);
    ctx.fill();
    // une bille par portion, en spirale d'or ; les dernières sont au-dessus
    for (let i = Math.min(this.quantite, 60) - 1; i >= 0; i--) {
      const a = this.phase + i * 2.39996;
      const d = Math.sqrt(i) * 4.4;
      const x = Math.cos(a) * d;
      const y = Math.sin(a) * d;
      ctx.fillStyle = sombre;
      ctx.beginPath();
      if (this.genre === "sucre") ctx.rect(x - 4.5, y - 4, 9, 9);
      else ctx.arc(x, y + 0.8, 5, 0, 7);
      ctx.fill();
      ctx.fillStyle = clair;
      ctx.beginPath();
      if (this.genre === "sucre") ctx.rect(x - 4.5, y - 5, 8, 8);
      else if (this.genre === "feuille") ctx.ellipse(x, y, 5, 3, a, 0, 7);
      else ctx.arc(x - 0.5, y - 0.6, 4.1, 0, 7);
      ctx.fill();
      if (this.genre !== "sucre" && this.genre !== "feuille") {
        ctx.fillStyle = "rgba(255,255,255,0.45)";
        ctx.fillRect(x - 2.4, y - 2.8, 1.8, 1.8);
      }
    }
    ctx.restore();
  }
}
