/*
  Calcule la projection orthogonale du point a sur le vecteur b
  a et b sont des vecteurs calculés comme ceci :
  let v1 = p5.Vector.sub(a, pos); soit v1 = pos -> a
  let v2 = p5.Vector.sub(b, pos); soit v2 = pos -> b
  */
function findProjection(pos, a, b) {
  let v1 = p5.Vector.sub(a, pos);
  let v2 = p5.Vector.sub(b, pos);
  v2.normalize();
  let sp = v1.dot(v2);
  v2.mult(sp);
  v2.add(pos);
  return v2;
}

class Vehicle {
  static debug = false;

  // longueurs des rayons : frames d'anticipation, et part conservée à l'arrière
  static FRAMES_ANTICIPATION = 30;
  static RACCOURCISSEMENT_ARRIERE = 0.5;
  // rayon de l'hexagone de la zone critique, en multiples de r
  static RAYON_HEXAGONE = 1.2;

  constructor(x, y) {
    // position du véhicule
    this.pos = createVector(x, y);
    // vitesse du véhicule
    this.vel = createVector(0, 0);
    // accélération du véhicule
    this.acc = createVector(0, 0);
    // vitesse maximale du véhicule
    this.maxSpeed = 4;
    // force maximale appliquée au véhicule
    this.maxForce = 0.2;
    this.color = "white";
    // à peu près en secondes
    this.dureeDeVie = 5;

    this.r_pourDessin = 16;
    // rayon du véhicule pour l'évitement
    this.r = this.r_pourDessin * 3;

    // Pour évitement d'obstacle
    this.largeurZoneEvitementDevantVaisseau = this.r / 2;

    // coefficient (0 à 1) sur les dimensions latérales de la zone critique
    this.largeurZone = 1;
    // angles des rayons par rapport au cap, en radians
    this.angles = Vehicle.calculerAngles(1, 180);
    // false : séparation entre vaisseaux ; true : les autres vaisseaux sont des obstacles
    this.vaisseauxSontObstacles = false;
    this.poidsSeparation = 1;

    // cap (norme 1) : direction de la vitesse, ou la dernière connue à l'arrêt
    this.direction = createVector(1, 0);
    // obstacles à portée, recalculés à chaque frame (tableau réutilisé)
    this.obstaclesAPortee = [];

    // chemin derrière vaisseaux
    this.path = [];
    this.pathMaxLength = 30;
  }

  // rayon de ce véhicule quand un autre le considère comme un obstacle
  get rayonObstacle() { return this.r_pourDessin; }

  // on fait une méthode applyBehaviors qui applique les comportements
  applyBehaviors(target, obstacles, vehicules) {
    let seekForce = this.arrive(target);
    let boudariesForce = this.boundaries(0, 0, width, height, 25);
    let avoidForce;

    if (this.vaisseauxSontObstacles) {
      // mode 2 : pas de séparation, les autres vaisseaux sont des obstacles
      avoidForce = this.avoid(obstacles, vehicules);
    } else {
      // mode 1 : séparation entre les vaisseaux
      avoidForce = this.avoid(obstacles);
      let separateForce = this.separate(vehicules);
      separateForce.mult(this.poidsSeparation);
      this.applyForce(separateForce);
    }

    seekForce.mult(0.2);
    avoidForce.mult(3);
    boudariesForce.mult(3);

    this.applyForce(seekForce);
    this.applyForce(avoidForce);
    this.applyForce(boudariesForce);
  }

  // --------------------------------------------
  // EVITEMENT D'OBSTACLES
  // --------------------------------------------

  // Angles (en radians) de n rayons répartis sur une amplitude en degrés.
  // n est impair : le rayon du milieu est toujours droit devant.
  static calculerAngles(n, amplitude) {
    const nombre = Math.max(1, Math.floor(n / 2) * 2 + 1);
    const milieu = (nombre - 1) / 2;
    const a = amplitude * Math.PI / 180;
    // sur 360°, le premier et le dernier rayon seraient confondus
    let pas = 0;
    if (nombre > 1) pas = amplitude >= 360 ? a / nombre : a / (nombre - 1);

    const angles = [];
    for (let i = 0; i < nombre; i++) angles.push((i - milieu) * pas);
    return angles;
  }

  longueurRayonCentral() {
    return Math.max(this.vel.mag() * Vehicle.FRAMES_ANTICIPATION, 2 * this.r_pourDessin);
  }

  // les rayons sont plus courts sur les côtés et derrière
  longueurRayon(angle, longueurCentrale) {
    const ecart = Math.abs(angle) / Math.PI;
    return longueurCentrale * (1 - Vehicle.RACCOURCISSEMENT_ARRIERE * ecart);
  }

  // Un point est-il dans la zone critique : hexagone autour du vaisseau, ou rectangle devant ?
  // x, y : repère local du vaisseau (x selon le cap, y sur le côté)
  estDansZoneCritique(x, y, longueurCentrale) {
    const lateral = Math.abs(y);
    const demiLargeur = this.largeurZoneEvitementDevantVaisseau * this.largeurZone;
    if (x >= 0 && x <= longueurCentrale && lateral <= demiLargeur) return true;

    // hexagone avec un sommet devant, aplati latéralement par largeurZone
    const R = this.r * Vehicle.RAYON_HEXAGONE;
    const v = lateral / this.largeurZone;
    return v <= R * Math.sqrt(3) / 2 && Math.abs(x) + v / Math.sqrt(3) <= R;
  }

  // Contour de la zone critique, en repère local, avec les mêmes dimensions
  contourZoneCritique(longueurCentrale) {
    const R = this.r * Vehicle.RAYON_HEXAGONE;
    const w = this.largeurZoneEvitementDevantVaisseau;
    const f = this.largeurZone;
    const h = R * Math.sqrt(3) / 2;
    const L = longueurCentrale;
    // abscisse où le bord du rectangle rencontre l'hexagone
    const xCoupe = R - w / Math.sqrt(3);

    let avant;
    if (L >= R) {
      avant = [[xCoupe, -w], [L, -w], [L, w], [xCoupe, w]];
    } else if (L > xCoupe) {
      // la pointe de l'hexagone dépasse du rectangle
      const yPointe = (R - L) * Math.sqrt(3);
      avant = [[xCoupe, -w], [L, -w], [L, -yPointe], [R, 0], [L, yPointe], [L, w], [xCoupe, w]];
    } else {
      avant = [[R, 0]];
    }
    const contour = [...avant, [R / 2, h], [-R / 2, h], [-R, 0], [-R / 2, -h], [R / 2, -h]];
    return contour.map(([x, y]) => [x, y * f]);
  }

  // Garde dans this.obstaclesAPortee les obstacles à portée du plus long rayon
  filtrerObstacles(liste, portee) {
    for (const o of liste) {
      if (o === this) continue;
      const dx = o.pos.x - this.pos.x;
      const dy = o.pos.y - this.pos.y;
      const max = portee + o.rayonObstacle;
      if (dx * dx + dy * dy < max * max) this.obstaclesAPortee.push(o);
    }
  }

  // Cherche le risque réel le plus proche parmi tous les points et tous les obstacles à portée.
  // Renvoie { obstacle, x, y, distance } (distance à la surface), ou null.
  chercherRisque(longueurCentrale) {
    const marge = this.largeurZoneEvitementDevantVaisseau;
    const cx = this.direction.x;
    const cy = this.direction.y;
    let obstacle = null;
    let distance = Infinity;
    let risqueX = 0;
    let risqueY = 0;

    // point en repère local ; pas de vecteur créé ici, c'est la boucle critique
    const tester = (lx, ly) => {
      const px = this.pos.x + lx * cx - ly * cy;
      const py = this.pos.y + lx * cy + ly * cx;
      for (const o of this.obstaclesAPortee) {
        const dx = px - o.pos.x;
        const dy = py - o.pos.y;
        const seuil = o.rayonObstacle + Math.min(marge, distance);
        // seuil négatif : on est déjà plus profondément dans un autre obstacle
        if (seuil <= 0 || dx * dx + dy * dy >= seuil * seuil) continue;
        distance = Math.sqrt(dx * dx + dy * dy) - o.rayonObstacle;
        obstacle = o;
        risqueX = px;
        risqueY = py;
      }
    };

    // pos est commun à tous les rayons
    tester(0, 0);
    for (const angle of this.angles) {
      const longueur = this.longueurRayon(angle, longueurCentrale);
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      for (let k = 1; k >= 0.5; k -= 0.5) {
        const lx = c * longueur * k;
        const ly = s * longueur * k;
        // un point latéral ne compte que s'il est dans la zone critique
        if (angle !== 0 && !this.estDansZoneCritique(lx, ly, longueurCentrale)) continue;
        tester(lx, ly);
      }
    }
    return obstacle === null ? null : { obstacle, x: risqueX, y: risqueY, distance };
  }

  // Force d'évitement. obstacles : obstacles fixes ;
  // vaisseaux (facultatif) : autres vaisseaux, traités exactement comme des obstacles
  avoid(obstacles, vaisseaux = null) {
    const L = this.longueurRayonCentral();
    const portee = L + this.largeurZoneEvitementDevantVaisseau;
    this.obstaclesAPortee.length = 0;
    this.filtrerObstacles(obstacles, portee);
    if (vaisseaux !== null) this.filtrerObstacles(vaisseaux, portee);

    const risque = this.chercherRisque(L);
    const force = risque === null ? createVector(0, 0) : this.forceEvitement(risque);
    if (Vehicle.debug) this.dessinerEvitement(L, risque, force);
    return force;
  }

  // Du centre de l'obstacle vers le point à risque
  forceEvitement(risque) {
    const force = createVector(risque.x - risque.obstacle.pos.x, risque.y - risque.obstacle.pos.y);

    if (force.magSq() < 1e-6) {
      // point exactement au centre : au hasard pour deux vaisseaux superposés,
      // sur le côté pour un obstacle fixe
      if (risque.obstacle.estFixe) force.set(-this.direction.y, this.direction.x);
      else force.set(p5.Vector.random2D());
    } else if (!risque.obstacle.estFixe) {
      // vaisseaux face à face : chacun s'écarte sur sa droite
      force.normalize();
      const alignement = force.x * this.direction.y - force.y * this.direction.x;
      if (Math.abs(alignement) < 0.2) {
        force.add(-this.direction.y * 0.5, this.direction.x * 0.5);
      }
    }
    return force.setMag(this.maxForce / 2);
  }

  // les obstacles fixes redéfinissent cette propriété
  get estFixe() { return false; }

  // Visualisation de l'évitement (mode debug)
  dessinerEvitement(longueurCentrale, risque, force) {
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.direction.heading());

    // zone critique
    strokeWeight(1);
    if (risque !== null) {
      stroke(255, 60, 60);
      fill(255, 60, 60, 60);
    } else {
      stroke(255, 160);
      fill(255, 35);
    }
    beginShape();
    for (const [x, y] of this.contourZoneCritique(longueurCentrale)) vertex(x, y);
    endShape(CLOSE);

    // rayons et points
    for (const angle of this.angles) {
      const longueur = this.longueurRayon(angle, longueurCentrale);
      const x = Math.cos(angle) * longueur;
      const y = Math.sin(angle) * longueur;
      strokeWeight(angle === 0 ? 2 : 1);
      stroke(angle === 0 ? "yellow" : color(200, 150));
      line(0, 0, x, y);
      this.dessinerPoint(x, y, "red", angle, longueurCentrale);
      this.dessinerPoint(x / 2, y / 2, "lightblue", angle, longueurCentrale);
    }
    pop();

    if (risque === null) return;
    // plus petite distance retenue : du point à la surface de l'obstacle
    const o = risque.obstacle;
    const versPoint = createVector(risque.x - o.pos.x, risque.y - o.pos.y).setMag(o.rayonObstacle);
    push();
    stroke("yellow");
    strokeWeight(4);
    line(o.pos.x + versPoint.x, o.pos.y + versPoint.y, risque.x, risque.y);
    noFill();
    circle(risque.x, risque.y, 14);
    pop();
    // force d'évitement, agrandie pour être visible
    this.drawVector(this.pos, p5.Vector.mult(force, 60 / this.maxForce), "yellow");
  }

  // plein si le point compte, vide s'il est ignoré
  dessinerPoint(x, y, couleur, angle, longueurCentrale) {
    stroke(couleur);
    strokeWeight(1);
    if (angle === 0 || this.estDansZoneCritique(x, y, longueurCentrale)) fill(couleur);
    else noFill();
    circle(x, y, 8);
  }

  // Permet de rester dans les limites d'une zone rectangulaire.
  // Lorsque le véhicule s'approche d'un bord vertical ou horizontal
  // on calcule la vitesse désirée dans la direction "réfléchie" par
  // rapport au bord (comme au billard).
  // Par exemple, si le véhicule s'approche du bord gauche à moins de 
  // 25 pixels (valeur par défaut de la variable d),
  // on calcule la vitesse désirée en gardant le x du vecteur vitesse
  // et en mettant son y positif. x vaut maxSpeed et y vaut avant une valeur
  // négative (puisque le véhicule va vers la gauche), on lui donne un y positif
  // ça c'est pour la direction à prendre (vitesse désirée). Une fois la direction
  // calculée on lui donne une norme égale à maxSpeed, puis on calcule la force
  // normalement : force = vitesseDesiree - vitesseActuelle
  // paramètres = un rectangle (bx, by, bw, bh) et une distance d
  boundaries(bx, by, bw, bh, d) {
    let vitesseDesiree = null;

    const xBordGauche = bx + d;
    const xBordDroite = bx + bw - d;
    const yBordHaut = by + d;
    const yBordBas = by + bh - d;

    // si le véhicule est trop à gauche ou trop à droite
    if (this.pos.x < xBordGauche) {
      // 
      vitesseDesiree = createVector(this.maxSpeed, this.vel.y);
    } else if (this.pos.x > xBordDroite) {
      vitesseDesiree = createVector(-this.maxSpeed, this.vel.y);
    }

    // dans un coin, on garde aussi la correction horizontale
    const vx = vitesseDesiree === null ? this.vel.x : vitesseDesiree.x;
    if (this.pos.y < yBordHaut) {
      vitesseDesiree = createVector(vx, this.maxSpeed);
    } else if (this.pos.y > yBordBas) {
      vitesseDesiree = createVector(vx, -this.maxSpeed);
    }

    if (vitesseDesiree !== null) {
      vitesseDesiree.setMag(this.maxSpeed);
      const force = p5.Vector.sub(vitesseDesiree, this.vel);
      force.limit(this.maxForce);
      return force;
    }

    if (Vehicle.debug) {
      // dessin du cadre de la zone
      push();

      noFill();
      stroke("white");
      rect(bx, by, bw, bh);

      // et du rectangle intérieur avec une bordure rouge de d pixels
      stroke("red");
      rect(bx + d, by + d, bw - 2 * d, bh - 2 * d);

      pop();
    }

    // si on est pas près du bord (vitesse désirée nulle), on renvoie un vecteur nul
    return createVector(0, 0);
  }


  getClosestObstacle(pos, obstacles) {
    // on parcourt les obstacles et on renvoie celui qui est le plus près du véhicule
    let closestObstacle = null;
    let closestDistance = 1000000000;
    for (let obstacle of obstacles) {
      let distance = pos.dist(obstacle.pos);
      if (closestObstacle == null || distance < closestDistance) {
        closestObstacle = obstacle;
        closestDistance = distance;
      }
    }
    return closestObstacle;
  }

  arrive(target) {
    // 2nd argument true enables the arrival behavior
    return this.seek(target, true);
  }

  seek(target, arrival = false) {
    let force = p5.Vector.sub(target, this.pos);
    let desiredSpeed = this.maxSpeed;
    if (arrival) {
      let slowRadius = 100;
      let distance = force.mag();
      if (distance < slowRadius) {
        desiredSpeed = map(distance, 0, slowRadius, 0, this.maxSpeed);
      }
    }
    force.setMag(desiredSpeed);
    force.sub(this.vel);
    force.limit(this.maxForce);
    return force;
  }

  // inverse de seek !
  flee(target) {
    return this.seek(target).mult(-1);
  }

  /* Poursuite d'un point devant la target !
     cette methode renvoie la force à appliquer au véhicule
  */
  pursue(vehicle) {
    let target = vehicle.pos.copy();
    let prediction = vehicle.vel.copy();
    prediction.mult(10);
    target.add(prediction);
    if (Vehicle.debug) {
      push();
      fill(0, 255, 0);
      circle(target.x, target.y, 16);
      pop();
    }
    return this.seek(target);
  }

  evade(vehicle) {
    let pursuit = this.pursue(vehicle);
    pursuit.mult(-1);
    return pursuit;
  }

  // Comportement Separation : on garde ses distances par rapport aux voisins
  // ON ETUDIERA CE COMPORTEMENT PLUS TARD !
  separate(boids) {
    let desiredseparation = this.r;
    let steer = createVector(0, 0, 0);
    let count = 0;
    // On examine les autres boids pour voir s'ils sont trop près
    for (let i = 0; i < boids.length; i++) {
      let other = boids[i];
      let d = p5.Vector.dist(this.pos, other.pos);
      // Si la distance est supérieure à 0 et inférieure à une valeur arbitraire (0 quand on est soi-même)
      if (d > 0 && d < desiredseparation) {
        // Calculate vector pointing away from neighbor
        let diff = p5.Vector.sub(this.pos, other.pos);
        diff.normalize();
        diff.div(d); // poids en fonction de la distance. Plus le voisin est proche, plus le poids est grand
        steer.add(diff);
        count++; // On compte le nombre de voisins
      }
    }
    // On moyenne le vecteur steer en fonction du nombre de voisins
    if (count > 0) {
      steer.div(count);
    }

    // si la force de répulsion est supérieure à 0
    if (steer.mag() > 0) {
      // On implemente : Steering = Desired - Velocity
      steer.normalize();
      steer.mult(this.maxSpeed);
      steer.sub(this.vel);
      steer.limit(this.maxForce);
    }
    return steer;
  }

  // applyForce est une méthode qui permet d'appliquer une force au véhicule
  // en fait on additionne le vecteurr force au vecteur accélération
  applyForce(force) {
    this.acc.add(force);
  }

  update() {
    // on ajoute l'accélération à la vitesse. L'accélération est un incrément de vitesse
    // (accélératiion = dérivée de la vitesse)
    this.vel.add(this.acc);
    // on contraint la vitesse à la valeur maxSpeed
    this.vel.limit(this.maxSpeed);
    // on ajoute la vitesse à la position. La vitesse est un incrément de position, 
    // (la vitesse est la dérivée de la position)
    this.pos.add(this.vel);

    // on remet l'accélération à zéro
    this.acc.set(0, 0);

    // mise à jour du cap ; à l'arrêt, on garde le dernier connu
    if (this.vel.magSq() > 0.01) this.direction.set(this.vel).normalize();

    // mise à jour du path (la trainée derrière)
    this.ajoutePosAuPath();

    // durée de vie
    this.dureeDeVie -= 0.01;
  }

  ajoutePosAuPath() {
    // on rajoute la position courante dans le tableau
    this.path.push(this.pos.copy());

    // si le tableau a plus de 50 éléments, on vire le plus ancien
    if (this.path.length > this.pathMaxLength) {
      this.path.shift();
    }
  }

  // On dessine le véhicule, le chemin etc.
  show() {
    // dessin du chemin
    this.drawPath();
    // dessin du vehicule
    this.drawVehicle();
  }

  drawVehicle() {
    // formes fil de fer en blanc
    stroke(255);
    // épaisseur du trait = 2
    strokeWeight(2);

    // formes pleines
    fill(this.color);

    // sauvegarde du contexte graphique (couleur pleine, fil de fer, épaisseur du trait, 
    // position et rotation du repère de référence)
    push();
    // on déplace le repère de référence.
    translate(this.pos.x, this.pos.y);
    // et on le tourne selon le cap du véhicule
    rotate(this.direction.heading());

    // Dessin d'un véhicule sous la forme d'un triangle. Comme s'il était droit, avec le 0, 0 en haut à gauche
    triangle(-this.r_pourDessin, -this.r_pourDessin / 2, -this.r_pourDessin, this.r_pourDessin / 2, this.r_pourDessin, 0);
    // Que fait cette ligne ?
    //this.edges();

    // draw velocity vector
    pop();
    //this.drawVector(this.pos, p5.Vector.mult(this.vel, 10), color(255, 0, 0));

    // Cercle pour évitement entre vehicules et obstacles
    if (Vehicle.debug) {
      stroke(255);
      noFill();
      circle(this.pos.x, this.pos.y, this.r * 2);
    }
  }

  drawPath() {
    push();
    stroke(255);
    noFill();
    strokeWeight(1);

    fill(this.color);
    // dessin du chemin
    this.path.forEach((p, index) => {
      if (!(index % 5)) {

        circle(p.x, p.y, 1);
      }
    });
    pop();
  }
  drawVector(pos, v, color) {
    push();
    // Dessin du vecteur vitesse
    // Il part du centre du véhicule et va dans la direction du vecteur vitesse
    strokeWeight(3);
    stroke(color);
    line(pos.x, pos.y, pos.x + v.x, pos.y + v.y);
    // dessine une petite fleche au bout du vecteur vitesse
    let arrowSize = 5;
    translate(pos.x + v.x, pos.y + v.y);
    rotate(v.heading());
    translate(-arrowSize / 2, 0);
    triangle(0, arrowSize / 2, 0, -arrowSize / 2, arrowSize, 0);
    pop();
  }

  // que fait cette méthode ?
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
