class Vehicle {
  // mode debug, partagé par tous les véhicules (touche "d" ou checkbox)
  static debug = false;

  constructor(x, y) {
    // position du véhicule
    this.pos = createVector(x, y);
    // vitesse du véhicule
    this.vel = createVector(0, 0);
    // accélération du véhicule
    this.acc = createVector(0, 0);
    // vitesse maximale du véhicule
    this.maxSpeed = 10;
    // force maximale appliquée au véhicule
    this.maxForce = 0.25;
    // rayon du véhicule
    this.r = 16;
    // couleur du véhicule
    this.couleur = "white";

    // pour le comportement wander
    this.distanceCercle = 150;
    this.wanderRadius = 50;
    this.wanderTheta = -Math.PI / 2;
    this.displaceRange = 0.3;
  }

  // --------------------------------------------
  // COMPORTEMENTS : ils renvoient une force, sans l'appliquer et sans rien dessiner
  // --------------------------------------------

  /*
   seek permet de faire se rapprocher le véhicule de la cible passée en paramètre (un vecteur)
   */
  seek(target) {
    // ETAPE 1 (action : se diriger vers une cible) : la vitesse désirée
    let force = p5.Vector.sub(target, this.pos);
    force.setMag(this.maxSpeed);

    // ETAPE 2 : le pilotage. force = vitesse désirée - vitesse actuelle
    force.sub(this.vel);
    force.limit(this.maxForce);
    return force;
  }

  // inverse de seek !
  flee(target) {
    return this.seek(target.pos).mult(-1);
  }

  /* Poursuite d'un point situé 20 frames devant la target */
  pursue(target) {
    let targetAhead = target.vel.copy();
    targetAhead.mult(20);
    targetAhead.add(target.pos);
    return this.seek(targetAhead);
  }

  /* inverse de pursue */
  evade(target) {
    return this.pursue(target).mult(-1);
  }

  /*
   Point où ce véhicule, à sa vitesse max, rencontrera le véhicule passé en paramètre
   si ce dernier continue tout droit.

   On cherche t (en frames) tel que |r + v.t| = maxSpeed.t
     r = vecteur de ce véhicule vers l'autre, v = vitesse de l'autre
   ce qui donne : (v.v - maxSpeed²).t² + 2(r.v).t + r.r = 0
   S'il n'y a pas de solution (l'autre est trop rapide), on vise sa position actuelle.
  */
  pointInterception(vehicle, tempsMax = 120) {
    const r = p5.Vector.sub(vehicle.pos, this.pos);
    const a = vehicle.vel.magSq() - this.maxSpeed * this.maxSpeed;
    const b = 2 * r.dot(vehicle.vel);
    const c = r.magSq();
    const EPSILON = 1e-6;

    let t = -1;
    if (Math.abs(a) < EPSILON) {
      // vitesses égales : l'équation devient linéaire
      if (Math.abs(b) > EPSILON) t = -c / b;
    } else {
      const delta = b * b - 4 * a * c;
      if (delta >= 0) {
        const racine = Math.sqrt(delta);
        const solutions = [(-b - racine) / (2 * a), (-b + racine) / (2 * a)]
          .filter(s => s > 0);
        // plus petite solution positive
        if (solutions.length > 0) t = Math.min(...solutions);
      }
    }

    if (!(t > 0)) return vehicle.pos.copy();

    t = Math.min(t, tempsMax);
    return p5.Vector.mult(vehicle.vel, t).add(vehicle.pos);
  }

  /* Poursuite parfaite : on vise le point d'interception */
  pursuePerfect(vehicle) {
    return this.seek(this.pointInterception(vehicle));
  }

  /* Fuite parfaite : force inverse de pursuePerfect */
  evadePerfect(vehicle) {
    return this.pursuePerfect(vehicle).mult(-1);
  }

  /* Déplacement aléatoire mais fluide (voir 4-Wander) */
  wander() {
    // centre du cercle, devant le véhicule
    let pointDevant = this.vel.copy();
    pointDevant.setMag(this.distanceCercle);
    pointDevant.add(this.pos);

    // point sur le cercle
    let theta = this.wanderTheta + this.vel.heading();
    let pointSurLeCercle = createVector(
      this.wanderRadius * cos(theta), this.wanderRadius * sin(theta));
    pointSurLeCercle.add(pointDevant);

    // on fait varier un peu l'angle pour la prochaine frame
    this.wanderTheta += random(-this.displaceRange, this.displaceRange);

    let force = p5.Vector.sub(pointSurLeCercle, this.pos);
    force.setMag(this.maxForce);
    return force;
  }

  /* Force qui ramène le véhicule vers l'intérieur du canvas près des bords */
  boundaries(distance = 100) {
    const dx = Math.min(distance, width / 4);
    const dy = Math.min(distance, height / 4);
    let desired = null;

    if (this.pos.x < dx) {
      desired = createVector(this.maxSpeed, this.vel.y);
    } else if (this.pos.x > width - dx) {
      desired = createVector(-this.maxSpeed, this.vel.y);
    }
    if (this.pos.y < dy) {
      desired = createVector(desired ? desired.x : this.vel.x, this.maxSpeed);
    } else if (this.pos.y > height - dy) {
      desired = createVector(desired ? desired.x : this.vel.x, -this.maxSpeed);
    }

    if (desired === null) return createVector(0, 0);

    desired.setMag(this.maxSpeed);
    desired.sub(this.vel);
    desired.limit(this.maxForce);
    return desired;
  }

  // --------------------------------------------
  // DEPLACEMENT ET DESSIN
  // --------------------------------------------

  // on additionne le vecteur force au vecteur accélération
  applyForce(force) {
    this.acc.add(force);
  }

  update() {
    // l'accélération est un incrément de vitesse
    this.vel.add(this.acc);
    // on contraint la vitesse à la valeur maxSpeed
    this.vel.limit(this.maxSpeed);
    // la vitesse est un incrément de position
    this.pos.add(this.vel);
    // on remet l'accélération à zéro
    this.acc.set(0, 0);
  }

  // bloque la position à l'intérieur du canvas
  resterDansCanvas() {
    this.pos.x = constrain(this.pos.x, this.r, width - this.r);
    this.pos.y = constrain(this.pos.y, this.r, height - this.r);
  }

  // On dessine le véhicule, orienté selon sa vitesse
  show() {
    push();
    stroke(255);
    strokeWeight(2);
    fill(this.couleur);
    translate(this.pos.x, this.pos.y);
    rotate(this.vel.heading());
    this.dessinerForme();
    pop();

    if (Vehicle.debug) {
      drawArrow(this.pos, p5.Vector.mult(this.vel, 10), "yellow");
    }
  }

  // forme du véhicule, centrée en (0, 0) et tournée vers la droite
  // (à redéfinir dans les sous-classes pour changer d'apparence)
  dessinerForme() {
    triangle(-this.r, -this.r / 2, -this.r, this.r / 2, this.r, 0);
  }

  // le véhicule ré-apparait de l'autre côté du canvas
  edges() {
    if (this.pos.x > width + this.r) {
      this.pos.x = -this.r;
    } else if (this.pos.x < -this.r) {
      this.pos.x = width + this.r;
    }
    if (this.pos.y > height + this.r) {
      this.pos.y = -this.r;
    } else if (this.pos.y < -this.r) {
      this.pos.y = height + this.r;
    }
  }
}

// dessine une flèche pour un vecteur à une position donnée
function drawArrow(base, vec, myColor) {
  push();
  stroke(myColor);
  strokeWeight(2);
  fill(myColor);
  translate(base.x, base.y);
  line(0, 0, vec.x, vec.y);
  rotate(vec.heading());
  let arrowSize = 7;
  translate(vec.mag() - arrowSize, 0);
  triangle(0, arrowSize / 2, 0, -arrowSize / 2, arrowSize, 0);
  pop();
}
