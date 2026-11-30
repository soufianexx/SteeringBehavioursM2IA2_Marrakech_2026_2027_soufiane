// Le nid : les fourmis y rapportent la nourriture. Les prédateurs ne s'en approchent pas.
class Nid extends Vehicle {
  static RAYON_SUR = 190;

  constructor(x, y) {
    super(x, y);
    this.r = 46;
    this.maxSpeed = 0;
    this.maxForce = 0;
    this.eclat = 0;
    this.miettes = Array.from({ length: 170 }, () => {
      const a = random(TWO_PI);
      const d = 24 + Math.abs(randomGaussian(0, 30));
      return { x: Math.cos(a) * d, y: Math.sin(a) * d, r: random(1.5, 5), c: random(["#8a5a34", "#a36d42", "#6b4426", "#54341d"]) };
    });
  }

  // lueur quand une portion arrive
  illuminer() { this.eclat = 1; }

  update() {
    this.eclat *= 0.94;
    super.update();
  }

  show(ctx) {
    ctx.save();
    ctx.translate(this.pos.x, this.pos.y);
    let g = ctx.createRadialGradient(0, 0, 10, 0, 0, 110);
    g.addColorStop(0, "rgba(122,78,44,0.95)");
    g.addColorStop(0.55, "rgba(104,66,38,0.75)");
    g.addColorStop(1, "rgba(90,56,32,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 110, 0, 7);
    ctx.fill();
    for (const m of this.miettes) {
      ctx.fillStyle = m.c;
      ctx.fillRect(m.x - m.r / 2, m.y - m.r / 2, m.r, m.r);
    }
    // entrée
    g = ctx.createRadialGradient(0, 0, 4, 0, 0, 30);
    g.addColorStop(0, "#0c0604");
    g.addColorStop(0.75, "#1d0f08");
    g.addColorStop(1, "#4a2c18");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, 7);
    ctx.fill();
    // lueur de l'intérieur
    ctx.globalCompositeOperation = "lighter";
    g = ctx.createRadialGradient(0, 0, 0, 0, 0, 34 + this.eclat * 70);
    g.addColorStop(0, `rgba(255,170,70,${0.4 + this.eclat * 0.5})`);
    g.addColorStop(1, "rgba(255,150,50,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 34 + this.eclat * 70, 0, 7);
    ctx.fill();
    ctx.restore();
  }
}
