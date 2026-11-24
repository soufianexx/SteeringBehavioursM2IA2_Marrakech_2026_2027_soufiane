/*
  Avion : classe de base des deux camps.
  Un avion sait locker les ennemis qui entrent dans son cercle de détection,
  leur tirer des missiles, et savoir qui le locke.
*/
class Avion extends Vehicle {
  static VITESSE_MAX = 4;
  static FORCE_MAX = 0.15;
  // délai (en s) entre le lock et le tir, et entre le lock et la réaction de la cible
  static DELAI_TIR = 1;
  static DELAI_ALERTE = 1;

  constructor(x, y) {
    super(x, y);
    this.maxSpeed = Avion.VITESSE_MAX;
    this.maxForce = Avion.FORCE_MAX;
    this.vel = p5.Vector.random2D().mult(this.maxSpeed);
    this.mort = false;

    // ennemis lockés par cet avion : Map(ennemi -> verrou)
    this.verrous = new Map();
    // dernier missile tiré sur chaque ennemi : Map(ennemi -> missile)
    this.missilesTires = new Map();
    // avions qui lockent celui-ci, recalculé à chaque frame
    this.verrouilleurs = [];
    // temps (en s) depuis lequel cet avion est locké sans interruption
    this.dureeLock = 0;
  }

  // à redéfinir dans les sous-classes
  get rayonDetection() { return 0; }
  get couleurMissile() { return "white"; }

  get estLocke() { return this.verrouilleurs.length > 0; }
  get enAlerte() { return this.estLocke && this.dureeLock >= Avion.DELAI_ALERTE; }

  // Met à jour les locks de cet avion
  majVerrous(ennemis, dt) {
    for (const ennemi of ennemis) {
      const dedans = this.pos.dist(ennemi.pos) <= this.rayonDetection;
      const verrou = this.verrous.get(ennemi);

      if (dedans && !verrou) {
        // nouvel ennemi détecté : locké !
        // dehors = temps passé hors du cercle, charge = temps avant le tir
        this.verrous.set(ennemi, { dehors: 0, charge: 0 });
      } else if (dedans) {
        verrou.dehors = 0;
      } else if (verrou) {
        // hors du cercle : le chrono de délock tourne
        verrou.dehors += dt;
        if (verrou.dehors > reglages.tempsDelock) this.verrous.delete(ennemi);
      }
    }

    // on oublie les avions qui n'existent plus
    for (const ennemi of [...this.verrous.keys()]) {
      if (ennemi.mort) this.verrous.delete(ennemi);
    }
    for (const ennemi of [...this.missilesTires.keys()]) {
      if (ennemi.mort) this.missilesTires.delete(ennemi);
    }
  }

  // Renvoie les missiles tirés à cette frame (un seul en vol par ennemi locké)
  tirer(dt) {
    const tirs = [];
    for (const [ennemi, verrou] of this.verrous) {
      const enVol = this.missilesTires.get(ennemi);
      if (enVol && !enVol.mort) {
        // on ne rechargera qu'une fois ce missile perdu
        verrou.charge = 0;
        continue;
      }

      verrou.charge += dt;
      if (verrou.charge >= Avion.DELAI_TIR && this.peutTirer()) {
        const missile = new Missile(this, ennemi);
        this.missilesTires.set(ennemi, missile);
        this.noterTir();
        tirs.push(missile);
      }
    }
    return tirs;
  }

  // à redéfinir dans les sous-classes pour limiter la cadence de tir
  peutTirer() { return true; }
  noterTir() { }

  // à redéfinir dans les sous-classes : renvoie true si l'avion parvient à semer le missile
  tenterEsquive(missile) { return false; }

  // prévient les ennemis lockés
  signalerVerrous() {
    for (const ennemi of this.verrous.keys()) ennemi.verrouilleurs.push(this);
  }

  // fait avancer les chronos de l'avion
  majChronos(dt) {
    this.dureeLock = this.estLocke ? this.dureeLock + dt : 0;
  }

  // le véhicule le plus proche parmi une liste, ou null
  plusProche(vehicules) {
    let proche = null;
    let distanceMin = Infinity;
    for (const v of vehicules) {
      const d = this.pos.dist(v.pos);
      if (d < distanceMin) {
        distanceMin = d;
        proche = v;
      }
    }
    return proche;
  }

  // à redéfinir dans les sous-classes : renvoie la force de pilotage
  piloter(missiles) {
    return this.wander();
  }

  appliquerComportements(missiles) {
    this.applyForce(this.piloter(missiles));
    // la force des bords est plus forte que les autres
    this.applyForce(this.boundaries().mult(2));
  }

  update() {
    super.update();
    this.resterDansCanvas();
  }

  // Contour d'une moitié de l'avion, du nez à la queue (1 = rayon du véhicule)
  static SILHOUETTE = [
    [1.4, 0], [1.2, 0.15], [0.5, 0.18],      // nez et fuselage
    [-0.25, 1.3], [-0.6, 1.3], [-0.25, 0.18], // aile
    [-0.85, 0.13], [-1.1, 0.55], [-1.35, 0.55], [-1.2, 0] // empennage
  ];

  // silhouette d'avion vue de dessus
  dessinerForme() {
    const moitie = Avion.SILHOUETTE;
    strokeWeight(1);
    strokeJoin(ROUND);
    beginShape();
    for (const [x, y] of moitie) vertex(x * this.r, y * this.r);
    // l'autre moitié est le miroir de la première, de la queue au nez
    for (const [x, y] of [...moitie].reverse()) vertex(x * this.r, -y * this.r);
    endShape(CLOSE);
  }

  show() {
    if (Vehicle.debug) this.showDebug();
    super.show();
  }

  showDebug() {
    push();
    // cercle de détection
    noFill();
    stroke(this.couleurMissile);
    strokeWeight(1);
    if (this.rayonDetection > 0) {
      circle(this.pos.x, this.pos.y, this.rayonDetection * 2);
    }

    // liens de lock et chronos de délock
    textSize(12);
    for (const [ennemi, verrou] of this.verrous) {
      stroke(this.couleurMissile);
      drawingContext.setLineDash([5, 8]);
      line(this.pos.x, this.pos.y, ennemi.pos.x, ennemi.pos.y);
      if (verrou.dehors > 0) {
        noStroke();
        fill("yellow");
        const reste = Math.max(0, reglages.tempsDelock - verrou.dehors);
        text("délock " + reste.toFixed(1) + "s",
          (this.pos.x + ennemi.pos.x) / 2, (this.pos.y + ennemi.pos.y) / 2);
      }
    }
    pop();
  }
}
