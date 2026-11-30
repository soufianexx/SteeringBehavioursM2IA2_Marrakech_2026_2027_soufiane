/*
  Niveau : ses règles (ennemis, obstacles, objectif) et son décor animé
*/
class Niveau {
  // anneauxEnnemis : longueur des errants et chasseurs ; le joueur commence à 30 anneaux.
  // adherence : 1 = sol normal, moins = glisse
  static DEFINITIONS = {
    1: {
      nom: "Jardin", description: "Un rival gourmand vous dispute les fruits.", objectif: 10,
      errants: 0, chasseurs: 0, renfortAu: null, obstacles: 0, anneauxEnnemis: 0,
      vitesse: 0, vitesseRenfort: 0, anneauxRenfort: 0,
      rivaux: 1, anneauxRival: 14, vitesseRival: 3.4, proies: 2, adherence: 1,
      fond: ["#0b2f2a", "#14553f"], lueur: "#d9ff8a", couleurObstacle: "#5b7f5a"
    },
    2: {
      nom: "Marais", description: "Un grand serpent rôde entre les rochers.", objectif: 15,
      errants: 1, chasseurs: 0, renfortAu: null, obstacles: 4, anneauxEnnemis: 40,
      vitesse: 3, vitesseRenfort: 3, anneauxRenfort: 0,
      rivaux: 0, anneauxRival: 0, vitesseRival: 0, proies: 2, adherence: 1,
      fond: ["#14213d", "#2b1b4d"], lueur: "#7fe7ff", couleurObstacle: "#4f6d8f"
    },
    3: {
      nom: "Volcan", description: "Dévorez les chasseurs… ils reviennent plus grands !", objectif: 20,
      errants: 0, chasseurs: 2, renfortAu: 10, obstacles: 8, anneauxEnnemis: 26,
      vitesse: 4.4, vitesseRenfort: 5.2, anneauxRenfort: 45,
      rivaux: 0, anneauxRival: 0, vitesseRival: 0, proies: 1, adherence: 1,
      fond: ["#1a0a12", "#5a1a12"], lueur: "#ffb347", couleurObstacle: "#8a4a3a"
    },
    4: {
      nom: "Glace", description: "Le sol glisse, un rival et un errant vous attendent.", objectif: 18,
      errants: 1, chasseurs: 0, renfortAu: null, obstacles: 5, anneauxEnnemis: 36,
      vitesse: 2.6, vitesseRenfort: 2.6, anneauxRenfort: 0,
      rivaux: 1, anneauxRival: 22, vitesseRival: 3.6, proies: 3, adherence: 0.35,
      fond: ["#0d2a4a", "#5d8fb8"], lueur: "#e8f6ff", couleurObstacle: "#9fd3f2"
    }
  };

  constructor(numero) {
    this.numero = numero;
    Object.assign(this, Niveau.DEFINITIONS[numero]);
    this.temps = 0;
    // poussières du décor, en coordonnées relatives à l'écran
    this.poussieres = [];
    for (let i = 0; i < 45; i++) {
      this.poussieres.push({
        x: random(1), y: random(1), taille: random(2, 6),
        vitesse: random(0.01, 0.04), phase: random(TWO_PI)
      });
    }
  }

  update(dt) {
    this.temps += dt;
    for (const p of this.poussieres) {
      // lucioles qui flottent au jardin, bulles et braises qui montent, neige qui tombe
      const montee = { 1: 0.2, 2: 1, 3: 1.8, 4: -1.2 }[this.numero];
      p.y -= p.vitesse * montee * dt * 2;
      if (p.y < -0.02) {
        p.y = 1.02;
        p.x = random(1);
      } else if (p.y > 1.02) {
        p.y = -0.02;
        p.x = random(1);
      }
    }
  }

  show() {
    // fond en dégradé
    const ctx = drawingContext;
    const degrade = ctx.createLinearGradient(0, 0, 0, height);
    degrade.addColorStop(0, this.fond[0]);
    degrade.addColorStop(1, this.fond[1]);
    push();
    ctx.fillStyle = degrade;
    ctx.fillRect(0, 0, width, height);
    pop();

    if (this.numero === 1) this.showHerbes();
    else if (this.numero === 2) this.showBrume();
    else if (this.numero === 3) this.showLave();
    else this.showGlace();
    this.showPoussieres();
  }

  showPoussieres() {
    const c = color(this.lueur);
    push();
    noStroke();
    for (const p of this.poussieres) {
      const x = (p.x + 0.015 * sin(this.temps * 0.8 + p.phase)) * width;
      const y = p.y * height;
      const alpha = 90 + 60 * sin(this.temps * 1.2 + p.phase);
      fill(red(c), green(c), blue(c), alpha * 0.3);
      circle(x, y, p.taille * 3);
      if (this.numero === 2) {
        noFill();
        stroke(red(c), green(c), blue(c), alpha);
        strokeWeight(1);
        circle(x, y, p.taille * 2);
        noStroke();
      } else {
        fill(red(c), green(c), blue(c), alpha);
        circle(x, y, p.taille);
      }
    }
    pop();
  }

  // reflets qui glissent sur la glace et givre sur les bords
  showGlace() {
    const ctx = drawingContext;
    push();
    noStroke();
    for (let i = 0; i < 7; i++) {
      const x = ((i * 0.19 + this.temps * 0.02) % 1.3 - 0.15) * width;
      fill(255, 255, 255, 10 + 5 * (i % 3));
      quad(x, 0, x + 60 + i * 12, 0, x - 200 + i * 12, height, x - 260, height);
    }
    const rayon = Math.hypot(width, height) / 2;
    const g = ctx.createRadialGradient(width / 2, height / 2, rayon * 0.6, width / 2, height / 2, rayon);
    g.addColorStop(0, "rgba(230, 246, 255, 0)");
    g.addColorStop(1, "rgba(230, 246, 255, 0.28)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
    pop();
  }

  showHerbes() {
    push();
    strokeWeight(3);
    for (let i = 0; i < 70; i++) {
      const x = (i + 0.5) * width / 70;
      const h = 22 + 16 * Math.abs(sin(i * 12.9));
      const vent = 8 * sin(this.temps * 1.1 + i * 0.4);
      stroke(60, 150 + 40 * sin(i * 7.3), 90, 130);
      line(x, height, x + vent, height - h);
    }
    pop();
  }

  showBrume() {
    push();
    noStroke();
    fill(120, 160, 220, 14);
    for (let i = 0; i < 6; i++) {
      const x = width * (0.5 + 0.55 * sin(this.temps * 0.07 * (1 + i * 0.2) + i * 1.9));
      ellipse(x, height * (0.15 + i * 0.15), width * 0.6, 150);
    }
    pop();
  }

  showLave() {
    push();
    noStroke();
    for (let c = 0; c < 3; c++) {
      fill(255, 90 + c * 45, 20, 60);
      beginShape();
      vertex(0, height);
      for (let x = 0; x <= width + 40; x += 40) {
        vertex(x, height - 26 + c * 8 + 7 * sin(x * 0.012 + this.temps * (0.8 + c * 0.3) + c));
      }
      vertex(width + 40, height);
      endShape(CLOSE);
    }
    pop();
  }
}
