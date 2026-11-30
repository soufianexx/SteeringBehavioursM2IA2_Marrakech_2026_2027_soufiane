/*
  Araignée : erre (wander), poursuit une fourmi isolée (pursue), la mange, puis digère.
  Un groupe la fait fuir (flee) ; cinq fourmis au contact la blessent.
*/
class Araignee extends Predateur {
  static VISION = 230;
  static ESSAIM = 5;
  static PV = 100;

  constructor(x, y) {
    super(x, y);
    this.r = 17;
    this.etat = "patrouille";
    this.minuterie = 0;
    this.souffle = 1;
    this.pv = Araignee.PV;
    this.proie = null;
    this.centre = createVector(0, 0);
    this.blessee = 0;
  }

  changer(etat, frames) {
    this.etat = etat;
    this.minuterie = frames;
  }

  // ---------------- sélection d'action ----------------

  choisirEtat(monde) {
    let proches = 0;
    let contact = 0;
    this.centre.set(0, 0);
    this.proie = null;
    let dMin = Araignee.VISION * Araignee.VISION;
    for (const f of monde.fourmis) {
      const d2 = this.distance2(f.pos);
      if (d2 < 80 * 80) {
        proches++;
        this.centre.add(f.pos);
        if (d2 < 48 * 48) contact++;
      }
      // seules les fourmis isolées, hors du nid, sont des proies
      const horsNid = monde.nid.distance2(f.pos) > Nid.RAYON_SUR * Nid.RAYON_SUR;
      if (d2 < dMin && f.isolee && horsNid && f.invulnerable === 0) {
        dMin = d2;
        this.proie = f;
      }
    }
    if (proches > 0) this.centre.div(proches);

    if (contact >= Araignee.ESSAIM) {
      this.pv -= contact * 0.035;
      this.blessee = 10;
      if (this.pv <= 0) return monde.tuerPredateur(this);
    }
    if (proches > Fourmi.GROUPE_SUR) {
      if (this.etat !== "fuite") monde.evenement("intimidation", this);
      return this.changer("fuite", 80);
    }
    if (this.minuterie > 0) {
      this.minuterie--;
      return;
    }
    if (this.souffle <= 0) return this.changer("repos", 150);
    const chasse = this.proie !== null;
    if (chasse && this.etat !== "chasse") monde.evenement("chasse", this);
    this.etat = chasse ? "chasse" : "patrouille";
  }

  applyBehaviors(monde) {
    this.choisirEtat(monde);
    if (!this.vivante) return;
    this.souffle = Math.max(0, Math.min(1, this.souffle + (this.etat === "chasse" ? -1 / 300 : 1 / 200)));
    switch (this.etat) {
      case "chasse":
        this.maxSpeed = 2.6;
        this.applyForce(this.pursue(this.proie).mult(1.6));
        break;
      case "fuite":
        this.maxSpeed = 2;
        this.applyForce(this.flee(this.centre).mult(1.5));
        break;
      case "digestion":
      case "repos":
        this.maxSpeed = 0.5;
        this.applyForce(this.wander().mult(0.3));
        break;
      default:
        this.maxSpeed = 1.2;
        this.applyForce(this.wander());
    }
    this.appliquerReflexes(monde);
    if (this.blessee > 0) this.blessee--;
  }

  // mord la proie si elle est au contact
  agir(monde) {
    if (this.etat !== "chasse" || !this.proie || !this.proie.vivante) return;
    if (this.distance2(this.proie.pos) > 19 * 19) return;
    monde.mordre(this.proie, this);
    this.changer("digestion", 170);
  }

  // ---------------- dessin ----------------

  show(ctx) {
    ctx.save();
    ctx.translate(this.pos.x, this.pos.y);
    ctx.rotate(Math.atan2(this.direction.y, this.direction.x));
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.ellipse(-2, 6, 26, 14, 0, 0, 7);
    ctx.fill();
    ctx.lineCap = "round";
    ctx.strokeStyle = "#160e14";
    ctx.lineWidth = 3;
    ctx.beginPath();
    const phase = this.parcours * 0.16;
    for (let i = 0; i < 4; i++) {
      const angle = 0.45 + i * 0.62;
      for (let c = -1; c <= 1; c += 2) {
        const pas = Math.sin(phase + i * 1.7 + (c > 0 ? 0 : Math.PI)) * 0.16;
        const a = c * (angle + pas);
        ctx.moveTo(4 + Math.cos(a) * 6, Math.sin(a) * 6);
        ctx.lineTo(4 + Math.cos(a) * 22, Math.sin(a) * 24);
        ctx.lineTo(4 + Math.cos(a * 1.06) * 36, Math.sin(a * 1.06) * 33);
      }
    }
    ctx.stroke();
    // corps
    const rouge = this.blessee > 0 ? "#8f2f2a" : "#3a2430";
    let g = ctx.createRadialGradient(-15, -5, 2, -13, 0, 17);
    g.addColorStop(0, "#6d4757");
    g.addColorStop(1, rouge);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(-13, 0, 16, 12.5, 0, 0, 7);
    ctx.fill();
    // sablier
    ctx.fillStyle = "#e8402f";
    ctx.beginPath();
    ctx.moveTo(-19, -5);
    ctx.lineTo(-13, 0);
    ctx.lineTo(-19, 5);
    ctx.lineTo(-8, 5);
    ctx.lineTo(-13, 0);
    ctx.lineTo(-8, -5);
    ctx.fill();
    ctx.fillStyle = "#2a1922";
    ctx.beginPath();
    ctx.ellipse(6, 0, 9, 8, 0, 0, 7);
    ctx.fill();
    // yeux : brillants pendant la chasse
    ctx.fillStyle = this.etat === "chasse" ? "#ff4a36" : "#f2d8a0";
    for (const [x, y, r] of [[11, -2.4, 1.7], [11, 2.4, 1.7], [9, -5, 1.2], [9, 5, 1.2]]) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 7);
      ctx.fill();
    }
    ctx.restore();
    this.dessinerEtat(ctx);
  }

  dessinerEtat(ctx) {
    if (this.pv < Araignee.PV) {
      ctx.fillStyle = "rgba(20,8,4,0.7)";
      ctx.fillRect(this.pos.x - 26, this.pos.y - 44, 52, 6);
      ctx.fillStyle = "#ff5a4d";
      ctx.fillRect(this.pos.x - 25, this.pos.y - 43, 50 * Math.max(0, this.pv / Araignee.PV), 4);
    }
    const signe = { chasse: "!", fuite: "…", digestion: "z", repos: "z" }[this.etat];
    if (!signe) return;
    ctx.font = '20px "Lilita One", "Trebuchet MS", sans-serif';
    ctx.textAlign = "center";
    ctx.fillStyle = this.etat === "chasse" ? "#ff5a4d" : "#f7e9d3";
    ctx.fillText(signe, this.pos.x, this.pos.y - 48);
  }

  showDebug() {
    push();
    this.cercleDebug(Araignee.VISION, "rgba(255,60,45,0.45)");
    this.cercleDebug(80, "rgba(255,255,255,0.25)");
    this.couloirDebug();
    if (this.etat === "chasse" && this.proie) {
      const p = this.positionFuture(this.proie);
      stroke("#ff3c2d");
      line(this.pos.x, this.pos.y, p.x, p.y);
      circle(p.x, p.y, 10);
    }
    pop();
  }
}
