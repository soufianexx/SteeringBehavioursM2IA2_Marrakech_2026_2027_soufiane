// La fourmi leader du joueur : arrive sur la souris, ou direction donnée par les flèches
class FourmiJoueur extends Fourmi {
  static VIES = 3;

  constructor(x, y) {
    super(x, y);
    this.rang = "leader";
    this.vies = FourmiJoueur.VIES;
    this.cible = this.pos.copy();
    // ordres : clavier (-1 à 1), sprint, arrêt pendant une sélection
    this.clavier = createVector(0, 0);
    this.sprint = false;
    this.arret = false;
    this.pisteManuelle = null;
  }

  get estLeader() { return true; }

  // le joueur décide : aucune action du réseau
  decider(monde) {
    this.percevoir(monde);
    this.etatActuel = this.etat(monde);
  }

  applyBehaviors(monde) {
    if (this.etourdie > 0) return;
    let force;
    if (this.clavier.magSq() > 0) {
      force = this.seek(createVector(this.pos.x + this.clavier.x * 100, this.pos.y + this.clavier.y * 100));
    } else if (this.arret || this.distance2(this.cible) < 14 * 14) {
      // freinage
      force = createVector(-this.vel.x, -this.vel.y).limit(this.maxForce);
    } else {
      force = this.arrive(this.cible, 60);
    }
    this.applyForce(force.mult(1.6));
    this.applyForce(this.avoid(monde.obstacles).mult(1.8));
    this.applyForce(this.separate(this.voisins, 16).mult(0.3));
    this.applyForce(this.boundaries(0, 0, monde.largeur, monde.hauteur, 30).mult(2.5));
  }

  vitesseDeBase() {
    return reglages.vitesseMax * 1.25;
  }

  veutCourir() {
    return this.sprint;
  }

  // trace une piste à la main : les ouvrières viennent vers le joueur
  tracer(monde) {
    if (!this.pisteManuelle) {
      this.pisteManuelle = new Piste(null);
      monde.pistes.push(this.pisteManuelle);
    }
    const p = this.pisteManuelle;
    if (p.gouttes.length === 0 || p.bout.distance2(this.pos) > Piste.ESPACEMENT * Piste.ESPACEMENT) {
      p.ajouterDevant(this.pos.x, this.pos.y);
    }
  }

  finirTrace() {
    this.pisteManuelle = null;
  }

  show(ctx, nuit = 0) {
    if (this.invulnerable > 0 && Math.floor(this.invulnerable / 6) % 2 === 0) ctx.globalAlpha = 0.45;
    super.show(ctx, nuit);
    ctx.globalAlpha = 1;
    // anneau et souffle restant
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(255,226,122,0.35)";
    ctx.beginPath();
    ctx.arc(this.pos.x, this.pos.y, 25, 0, 7);
    ctx.stroke();
    ctx.strokeStyle = this.souffle < 0.25 ? "#ff5a4d" : "#ffe27a";
    ctx.beginPath();
    ctx.arc(this.pos.x, this.pos.y, 25, -Math.PI / 2, -Math.PI / 2 + this.souffle * Math.PI * 2);
    ctx.stroke();
  }
}
