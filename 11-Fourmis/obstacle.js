// Obstacle : pierre, champignon ou souche. Fixe, mais c'est un Vehicle (il pourrait bouger).
class Obstacle extends Vehicle {
  static GENRES = ["pierre", "pierre", "champignon", "souche"];

  constructor(x, y, r, genre = random(Obstacle.GENRES)) {
    super(x, y);
    this.r = r;
    this.genre = genre;
    this.maxSpeed = 0;
    this.maxForce = 0;
    this.teinte = random(-12, 12);
    this.rotation = random(TWO_PI);
    // contour irrégulier de la pierre
    this.contour = Array.from({ length: 11 }, () => random(0.88, 1.06));
  }

  show(ctx) {
    const r = this.r;
    ctx.save();
    ctx.translate(this.pos.x, this.pos.y);
    // ombre
    ctx.fillStyle = "rgba(0,0,0,0.32)";
    ctx.beginPath();
    ctx.ellipse(r * 0.14, r * 0.2, r * 1.06, r * 1.02, 0, 0, 7);
    ctx.fill();
    ctx.rotate(this.genre === "champignon" ? 0 : this.rotation);
    if (this.genre === "pierre") this.dessinerPierre(ctx, r);
    else if (this.genre === "champignon") this.dessinerChampignon(ctx, r);
    else this.dessinerSouche(ctx, r);
    ctx.restore();
  }

  dessinerPierre(ctx, r) {
    const t = this.teinte;
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r * 1.1);
    g.addColorStop(0, `rgb(${168 + t},${160 + t},${148 + t})`);
    g.addColorStop(0.6, `rgb(${116 + t},${109 + t},${101 + t})`);
    g.addColorStop(1, `rgb(${66 + t},${61 + t},${58 + t})`);
    ctx.fillStyle = g;
    ctx.beginPath();
    const n = this.contour.length;
    for (let i = 0; i <= n; i++) {
      const a = i / n * Math.PI * 2;
      const b = (i + 0.5) / n * Math.PI * 2;
      const k = this.contour[i % n] * r;
      const m = (this.contour[i % n] + this.contour[(i + 1) % n]) / 2 * r;
      if (i === 0) ctx.moveTo(Math.cos(b) * m, Math.sin(b) * m);
      else ctx.quadraticCurveTo(Math.cos(a) * k * 1.04, Math.sin(a) * k * 1.04, Math.cos(b) * m, Math.sin(b) * m);
    }
    ctx.fill();
    // mousse
    ctx.fillStyle = "rgba(120,150,70,0.4)";
    ctx.beginPath();
    ctx.ellipse(r * 0.35, r * 0.4, r * 0.38, r * 0.22, 0.7, 0, 7);
    ctx.fill();
  }

  dessinerChampignon(ctx, r) {
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
    g.addColorStop(0, "#e8734f");
    g.addColorStop(0.7, "#b8382b");
    g.addColorStop(1, "#6d1b1a");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, 7);
    ctx.fill();
    ctx.fillStyle = "rgba(255,240,220,0.9)";
    for (let i = 0; i < 7; i++) {
      const a = this.rotation + i * 2.4;
      const d = r * (0.15 + 0.1 * i);
      ctx.beginPath();
      ctx.arc(Math.cos(a) * d, Math.sin(a) * d, r * (0.15 - i * 0.012), 0, 7);
      ctx.fill();
    }
  }

  dessinerSouche(ctx, r) {
    ctx.fillStyle = "#4a3020";
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, 7);
    ctx.fill();
    ctx.fillStyle = "#b98b5a";
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.86, 0, 7);
    ctx.fill();
    ctx.strokeStyle = "rgba(96,58,30,0.65)";
    ctx.lineWidth = 1.5;
    for (let k = 0.15; k < 0.85; k += 0.16) {
      ctx.beginPath();
      ctx.ellipse(r * 0.05, 0, r * k, r * k * 0.94, 0, 0, 7);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(r * 0.82, r * 0.12);
    ctx.stroke();
  }
}
