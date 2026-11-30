/*
  Vehicle : physique (modèle de Reynolds) et catalogue de steering behaviors.
  Chaque comportement renvoie une force (p5.Vector) ; applyBehaviors() les combine dans les sous-classes.
*/
class Vehicle {
  static debug = false;

  constructor(x, y) {
    this.pos = createVector(x, y);
    this.vel = createVector(0, 0);
    this.acc = createVector(0, 0);
    // cap (norme 1) : direction de la vitesse, ou la dernière connue à l'arrêt
    const a = Math.random() * Math.PI * 2;
    this.direction = createVector(Math.cos(a), Math.sin(a));
    this.maxSpeed = 2;
    this.maxForce = 0.15;
    this.r = 8;

    // wander
    this.distanceCercle = 60;
    this.wanderRadius = 32;
    this.wanderTheta = 0;
    this.displaceRange = 0.32;
    this.pointWander = null;

    // évitement : frames d'anticipation et marge autour des obstacles
    this.framesAnticipation = 26;
    this.margeObstacle = 5;
    this.obstacleMenacant = null;
  }

  applyForce(force) {
    this.acc.add(force);
  }

  update() {
    this.vel.add(this.acc);
    this.vel.limit(this.maxSpeed);
    this.pos.add(this.vel);
    this.acc.set(0, 0);
    if (this.vel.magSq() > 0.01) this.direction.set(this.vel).normalize();
  }

  // distance au carré, sans créer de vecteur
  distance2(p) {
    const dx = p.x - this.pos.x;
    const dy = p.y - this.pos.y;
    return dx * dx + dy * dy;
  }

  distance(p) {
    return Math.sqrt(this.distance2(p));
  }

  // ---------------- comportements individuels ----------------

  seek(cible, rayonFreinage = 0) {
    const force = createVector(cible.x - this.pos.x, cible.y - this.pos.y);
    const d = force.mag();
    if (d < 1e-6) return force.set(0, 0);
    let vitesse = this.maxSpeed;
    if (d < rayonFreinage) vitesse *= d / rayonFreinage;
    return force.mult(vitesse / d).sub(this.vel).limit(this.maxForce);
  }

  arrive(cible, rayonFreinage = 60) {
    return this.seek(cible, rayonFreinage);
  }

  flee(cible) {
    const force = createVector(this.pos.x - cible.x, this.pos.y - cible.y);
    if (force.magSq() < 1e-6) force.set(p5.Vector.random2D());
    return force.setMag(this.maxSpeed).sub(this.vel).limit(this.maxForce);
  }

  // position prédite d'un véhicule ; l'anticipation dépend de la distance
  positionFuture(vehicule, framesMax = 40) {
    const frames = Math.min(framesMax, this.distance(vehicule.pos) / Math.max(0.5, this.maxSpeed));
    return createVector(
      vehicule.pos.x + vehicule.vel.x * frames,
      vehicule.pos.y + vehicule.vel.y * frames);
  }

  pursue(vehicule) {
    return this.seek(this.positionFuture(vehicule));
  }

  evade(vehicule) {
    return this.flee(this.positionFuture(vehicule, 15));
  }

  wander() {
    const cx = this.pos.x + this.direction.x * this.distanceCercle;
    const cy = this.pos.y + this.direction.y * this.distanceCercle;
    const angle = this.wanderTheta + Math.atan2(this.direction.y, this.direction.x);
    this.wanderTheta += (Math.random() * 2 - 1) * this.displaceRange;
    this.pointWander = createVector(
      cx + Math.cos(angle) * this.wanderRadius,
      cy + Math.sin(angle) * this.wanderRadius);
    return this.seek(this.pointWander);
  }

  // ---------------- environnement ----------------

  // Évitement de Reynolds : dans le repère local, l'obstacle le plus proche qui coupe le couloir devant
  avoid(obstacles) {
    const portee = this.r * 2 + this.vel.mag() * this.framesAnticipation;
    const fx = this.direction.x;
    const fy = this.direction.y;
    let menace = null;
    let dMin = Infinity;
    let lateral = 0;

    for (const o of obstacles) {
      const dx = o.pos.x - this.pos.x;
      const dy = o.pos.y - this.pos.y;
      const R = o.r + this.r + this.margeObstacle;
      const max = portee + R;
      if (dx * dx + dy * dy > max * max) continue;
      const x = dx * fx + dy * fy;
      const y = dy * fx - dx * fy;
      if (x <= 0 || Math.abs(y) >= R) continue;
      const entree = x - Math.sqrt(R * R - y * y);
      if (entree > portee || entree >= dMin) continue;
      dMin = entree;
      menace = o;
      lateral = y;
    }

    this.obstacleMenacant = menace;
    const force = createVector(0, 0);
    if (menace === null) return force;
    // on s'écarte du côté opposé au centre de l'obstacle
    const cote = lateral > 0 ? -1 : 1;
    const urgence = 0.4 + 0.6 * (1 - Math.max(0, dMin) / portee);
    return force.set(-fy * cote, fx * cote).mult(this.maxForce * urgence);
  }

  // Contrainte de contact : un véhicule n'entre jamais dans un obstacle
  empecherPenetration(obstacles) {
    for (const o of obstacles) {
      const dx = this.pos.x - o.pos.x;
      const dy = this.pos.y - o.pos.y;
      const R = o.r + this.r * 0.6;
      const d2 = dx * dx + dy * dy;
      if (d2 >= R * R || d2 < 1e-6) continue;
      const d = Math.sqrt(d2);
      this.pos.x = o.pos.x + dx / d * R;
      this.pos.y = o.pos.y + dy / d * R;
      // on retire la vitesse dirigée vers l'obstacle, pour glisser le long du bord
      const vn = (this.vel.x * dx + this.vel.y * dy) / d;
      if (vn < 0) {
        this.vel.x -= vn * dx / d;
        this.vel.y -= vn * dy / d;
      }
    }
  }

  boundaries(bx, by, bw, bh, d) {
    let vx = this.vel.x;
    let vy = this.vel.y;
    let dehors = false;
    if (this.pos.x < bx + d) { vx = this.maxSpeed; dehors = true; }
    else if (this.pos.x > bx + bw - d) { vx = -this.maxSpeed; dehors = true; }
    if (this.pos.y < by + d) { vy = this.maxSpeed; dehors = true; }
    else if (this.pos.y > by + bh - d) { vy = -this.maxSpeed; dehors = true; }
    const force = createVector(0, 0);
    if (!dehors) return force;
    return force.set(vx, vy).setMag(this.maxSpeed).sub(this.vel).limit(this.maxForce);
  }

  // Path following : on projette la position future sur le chemin, puis on vise un point plus loin.
  // points : vecteurs, ou objets ayant une propriété pos. sens : +1 ou -1 selon l'ordre des points.
  follow(points, { sens = 1, rayon = 20, boucle = false, avance = 34 } = {}) {
    const n = points.length;
    if (n < 2) return createVector(0, 0);
    const en = i => points[i].pos || points[i];
    const px = this.pos.x + this.direction.x * 18;
    const py = this.pos.y + this.direction.y * 18;

    let record = Infinity;
    let segment = 0;
    let tMin = 0;
    const nbSegments = boucle ? n : n - 1;
    for (let i = 0; i < nbSegments; i++) {
      const a = en(i);
      const b = en((i + 1) % n);
      const ux = b.x - a.x;
      const uy = b.y - a.y;
      const l2 = ux * ux + uy * uy || 1;
      const t = Math.max(0, Math.min(1, ((px - a.x) * ux + (py - a.y) * uy) / l2));
      const dx = a.x + ux * t - px;
      const dy = a.y + uy * t - py;
      const d2 = dx * dx + dy * dy;
      if (d2 < record) {
        record = d2;
        segment = i;
        tMin = t;
      }
    }

    // on avance de "avance" pixels le long du chemin, dans le bon sens
    const a = en(segment);
    const b = en((segment + 1) % n);
    let x = a.x + (b.x - a.x) * tMin;
    let y = a.y + (b.y - a.y) * tMin;
    let reste = avance;
    let i = sens > 0 ? segment + 1 : segment;
    for (let k = 0; k < n && reste > 0; k++) {
      if (boucle) i = (i + n) % n;
      else if (i < 0 || i >= n) break;
      const p = en(i);
      const d = Math.hypot(p.x - x, p.y - y);
      if (d >= reste) {
        x += (p.x - x) / d * reste;
        y += (p.y - y) / d * reste;
        reste = 0;
      } else {
        x = p.x;
        y = p.y;
        reste -= d;
      }
      i += sens;
    }
    this.cibleChemin = createVector(x, y);
    const force = this.seek(this.cibleChemin);
    // sur le chemin, une correction plus douce suffit
    return record < rayon * rayon ? force.mult(0.6) : force;
  }

  // ---------------- groupe ----------------

  separate(voisins, distance) {
    let sx = 0;
    let sy = 0;
    for (const v of voisins) {
      if (v === this) continue;
      let dx = this.pos.x - v.pos.x;
      let dy = this.pos.y - v.pos.y;
      let d2 = dx * dx + dy * dy;
      if (d2 >= distance * distance) continue;
      if (d2 < 1e-4) {
        dx = Math.random() - 0.5;
        dy = Math.random() - 0.5;
        d2 = 0.5;
      }
      sx += dx / d2;
      sy += dy / d2;
    }
    const force = createVector(sx, sy);
    if (sx === 0 && sy === 0) return force;
    // plus les voisins sont proches, plus la force est grande
    const intensite = Math.min(1, force.mag() * distance * 0.6);
    return force.setMag(this.maxSpeed).sub(this.vel).limit(this.maxForce * intensite);
  }

  cohesion(voisins) {
    const centre = createVector(0, 0);
    if (voisins.length === 0) return centre;
    for (const v of voisins) centre.add(v.pos);
    return this.arrive(centre.div(voisins.length), 40);
  }

  align(voisins) {
    const moyenne = createVector(0, 0);
    for (const v of voisins) moyenne.add(v.vel);
    if (moyenne.magSq() < 1e-6) return moyenne;
    return moyenne.setMag(this.maxSpeed).sub(this.vel).limit(this.maxForce);
  }

  // Leader following : arrive derrière la leader, et dégage le passage devant elle
  followLeader(leader, recul = 40) {
    const devant = createVector(leader.pos.x + leader.direction.x * 40, leader.pos.y + leader.direction.y * 40);
    if (leader.vel.magSq() > 0.4 && this.distance2(devant) < 30 * 30) return this.flee(devant);
    const derriere = createVector(leader.pos.x - leader.direction.x * recul, leader.pos.y - leader.direction.y * recul);
    return this.arrive(derriere, 70);
  }

  // ---------------- debug ----------------

  cercleDebug(rayon, couleur) {
    noFill();
    stroke(couleur);
    strokeWeight(1);
    circle(this.pos.x, this.pos.y, rayon * 2);
  }

  flecheDebug(v, echelle, couleur) {
    stroke(couleur);
    strokeWeight(1.5);
    line(this.pos.x, this.pos.y, this.pos.x + v.x * echelle, this.pos.y + v.y * echelle);
  }

  // couloir d'évitement et obstacle menaçant
  couloirDebug() {
    const portee = this.r * 2 + this.vel.mag() * this.framesAnticipation;
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.direction.heading());
    noFill();
    stroke(this.obstacleMenacant ? "#ff5a4d" : "rgba(255,255,255,0.25)");
    strokeWeight(1);
    rect(0, -this.r, portee, this.r * 2);
    pop();
    if (this.obstacleMenacant) {
      const o = this.obstacleMenacant;
      stroke("#ff5a4d");
      line(this.pos.x, this.pos.y, o.pos.x, o.pos.y);
    }
  }
}
