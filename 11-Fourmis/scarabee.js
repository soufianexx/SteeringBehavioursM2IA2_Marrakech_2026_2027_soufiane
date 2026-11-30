// Scarabée : fait sa ronde sur un circuit fermé (path following) et bouscule les fourmis
class Scarabee extends Predateur {
  constructor(x, y, monde) {
    super(x, y);
    this.r = 22;
    this.dangereux = false;
    this.maxSpeed = 1.5;
    this.maxForce = 0.1;
    this.circuit = this.creerCircuit(x, y, monde);
  }

  // boucle irrégulière autour du point de départ, dans le terrain et loin du nid
  creerCircuit(x, y, monde) {
    const n = 10;
    const marge = 120;
    const rx = random(220, 360);
    const ry = random(160, 280);
    const points = [];
    for (let i = 0; i < n; i++) {
      const a = i / n * TWO_PI;
      const k = random(0.75, 1.15);
      const p = createVector(
        constrain(x + Math.cos(a) * rx * k, marge, monde.largeur - marge),
        constrain(y + Math.sin(a) * ry * k, marge, monde.hauteur - marge));
      const versNid = p5.Vector.sub(p, monde.nid.pos);
      if (versNid.mag() < Nid.RAYON_SUR + 70) p.set(versNid.setMag(Nid.RAYON_SUR + 70).add(monde.nid.pos));
      points.push(p);
    }
    return points;
  }

  applyBehaviors(monde) {
    this.applyForce(this.follow(this.circuit, { sens: 1, rayon: 30, boucle: true, avance: 70 }).mult(1.4));
    this.appliquerReflexes(monde);
  }

  agir(monde) {
    for (const f of monde.fourmis) {
      if (f.etourdie > 0 || f.invulnerable > 0) continue;
      const contact = this.r + 6;
      if (this.distance2(f.pos) > contact * contact) continue;
      const choc = createVector(f.pos.x - this.pos.x, f.pos.y - this.pos.y).setMag(5);
      f.etourdie = 22;
      f.maxSpeed = 5;
      f.applyForce(choc);
      monde.bousculer(f);
    }
  }

  show(ctx) {
    ctx.save();
    ctx.translate(this.pos.x, this.pos.y);
    ctx.rotate(Math.atan2(this.direction.y, this.direction.x));
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.ellipse(-1, 5, 26, 18, 0, 0, 7);
    ctx.fill();
    ctx.strokeStyle = "#14202b";
    ctx.lineWidth = 3.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    const phase = this.parcours * 0.18;
    for (let i = 0; i < 3; i++) {
      for (let c = -1; c <= 1; c += 2) {
        const s = Math.sin(phase + i * 2 + (c > 0 ? 0 : Math.PI)) * 4;
        ctx.moveTo(10 - i * 11, c * 12);
        ctx.lineTo(14 - i * 14 + s, c * 22);
        ctx.lineTo(11 - i * 16 + s * 1.5, c * 29);
      }
    }
    ctx.stroke();
    // corne
    ctx.fillStyle = "#172530";
    ctx.beginPath();
    ctx.moveTo(20, -5);
    ctx.quadraticCurveTo(36, -3, 39, 0);
    ctx.quadraticCurveTo(36, 3, 20, 5);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(18, 0, 9, 11, 0, 0, 7);
    ctx.fill();
    // carapace
    const g = ctx.createRadialGradient(-6, -9, 2, -5, 0, 26);
    g.addColorStop(0, "#8fd6d8");
    g.addColorStop(0.35, "#2f7a86");
    g.addColorStop(1, "#123440");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(-5, 0, 22, 18, 0, 0, 7);
    ctx.fill();
    ctx.strokeStyle = "rgba(6,20,26,0.8)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-27, 0);
    ctx.lineTo(10, 0);
    ctx.moveTo(10, -14);
    ctx.quadraticCurveTo(5, 0, 10, 14);
    ctx.stroke();
    ctx.restore();
  }

  showDebug() {
    push();
    noFill();
    stroke("rgba(140,220,230,0.5)");
    strokeWeight(2);
    beginShape();
    for (const p of this.circuit) vertex(p.x, p.y);
    endShape(CLOSE);
    if (this.cibleChemin) circle(this.cibleChemin.x, this.cibleChemin.y, 10);
    this.couloirDebug();
    pop();
  }
}
