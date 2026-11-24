/*
  Serpent : une tête et des anneaux.
  La position et la vitesse du serpent sont celles de sa tête.
*/
class Snake extends Vehicle {
  static R_MIN = 4;

  constructor(x, y, nbAnneaux, options = {}) {
    super(x, y);
    const { r = 16, couleur1 = "#7CFFB2", couleur2 = "#1B8A5A", angle = 0 } = options;
    this.couleur1 = color(couleur1);
    this.couleur2 = color(couleur2);

    this.tete = new TeteSerpent(x, y, r, this.couleur1);
    this.tete.direction = p5.Vector.fromAngle(angle);
    // mêmes objets que ceux de la tête : ils restent donc synchronisés
    this.pos = this.tete.pos;
    this.vel = this.tete.vel;
    this.direction = this.tete.direction;
    this.r = r;

    this.anneaux = [];
    // ondes visibles le long du corps quand le serpent mange (indice d'anneau)
    this.ondes = [];

    for (let i = 0; i < nbAnneaux; i++) {
      // corps aligné derrière la tête
      const recul = (i + 1) * r * 0.7;
      const a = new Anneau(x - cos(angle) * recul, y - sin(angle) * recul, r);
      a.direction = p5.Vector.fromAngle(angle);
      this.anneaux.push(a);
    }
    this.majRayons();
    this.anneaux.forEach(a => { a.r = a.rCible; });
  }

  get longueur() { return this.anneaux.length; }

  // rayon décroissant de la tête à la queue
  majRayons() {
    const n = this.anneaux.length;
    this.anneaux.forEach((a, i) => {
      a.rCible = Math.max(Snake.R_MIN, lerp(this.r * 0.92, Snake.R_MIN, (i + 1) / n));
    });
  }

  // ajoute des anneaux au bout de la queue, sans saut visible
  grandir(nombre = 1) {
    for (let i = 0; i < nombre; i++) {
      const bout = this.anneaux[this.anneaux.length - 1] || this.tete;
      const a = new Anneau(bout.pos.x, bout.pos.y, Math.min(bout.r, Snake.R_MIN));
      a.vel = bout.vel.copy();
      a.direction = bout.direction.copy();
      a.maxSpeed = this.anneaux.length ? bout.maxSpeed : a.maxSpeed;
      a.maxForce = this.anneaux.length ? bout.maxForce : a.maxForce;
      this.anneaux.push(a);
    }
    this.majRayons();
  }

  // fixe le nombre d'anneaux (curseur)
  changerLongueur(nombre) {
    if (nombre < this.anneaux.length) this.anneaux.length = nombre;
    else this.grandir(nombre - this.anneaux.length);
    this.majRayons();
  }

  // onde qui parcourt le corps
  lancerOnde() {
    this.ondes.push(0);
  }

  // les forces s'appliquent à la tête
  applyForce(force) {
    this.tete.applyForce(force);
  }

  update(dt = 1 / 60) {
    this.tete.update();
    this.tete.resterDansEcran();

    let precedent = this.tete;
    for (const a of this.anneaux) {
      a.suivre(precedent);
      precedent = a;
    }
    this.ondes = this.ondes.map(p => p + 45 * dt).filter(p => p < this.longueur + 4);
  }

  // un cercle touche-t-il la tête ou un anneau ?
  touche(point, rayon) {
    return [this.tete, ...this.anneaux].some(e => e.pos.dist(point) < e.r + rayon);
  }

  // distance entre un point et l'élément le plus proche du serpent
  distanceA(point) {
    return Math.min(...[this.tete, ...this.anneaux].map(e => e.pos.dist(point)));
  }

  couleurAnneau(i) {
    return lerpColor(this.couleur1, this.couleur2, this.longueur ? (i + 1) / this.longueur : 0);
  }

  // déformation de l'anneau i au passage d'une onde
  gonflement(i) {
    return this.ondes.reduce((g, p) => g + 0.5 * Math.exp(-((i - p) ** 2) / 4), 1);
  }

  show() {
    push();
    // lignes semi-transparentes entre les éléments
    let precedent = this.tete;
    this.anneaux.forEach((a, i) => {
      const c = this.couleurAnneau(i);
      stroke(red(c), green(c), blue(c), 110);
      strokeWeight(Math.max(2, a.r));
      line(precedent.pos.x, precedent.pos.y, a.pos.x, a.pos.y);
      precedent = a;
    });

    // anneaux, de la queue vers la tête
    noStroke();
    for (let i = this.anneaux.length - 1; i >= 0; i--) {
      const a = this.anneaux[i];
      const d = a.r * 2 * this.gonflement(i);
      fill(this.couleurAnneau(i));
      circle(a.pos.x, a.pos.y, d);
      // reflet
      fill(255, 255, 255, 45);
      circle(a.pos.x - a.r * 0.25, a.pos.y - a.r * 0.3, d * 0.4);
    }
    pop();

    this.tete.show();
    if (Vehicle.debug) this.showDebug();
  }

  showDebug() {
    push();
    noFill();
    strokeWeight(1);
    stroke(255, 255, 0);
    for (const e of [this.tete, ...this.anneaux]) circle(e.pos.x, e.pos.y, e.r * 2);
    // vitesse de la tête
    stroke(255, 0, 0);
    line(this.pos.x, this.pos.y, this.pos.x + this.vel.x * 10, this.pos.y + this.vel.y * 10);
    // points suivis par les anneaux
    noStroke();
    fill(255, 0, 255);
    let precedent = this.tete;
    for (const a of this.anneaux) {
      const p = a.pointDerriere(precedent);
      circle(p.x, p.y, 3);
      precedent = a;
    }
    pop();
  }
}
