/*
  Particules : éclats, confettis et textes flottants. Aucun effet sur les règles.
*/
class Particules {
  static MAX = 500;

  constructor() {
    this.liste = [];
  }

  ajouter(p) {
    if (this.liste.length < Particules.MAX) this.liste.push({ age: 0, gravite: 0, ...p });
  }

  // éclat de points colorés (vitesses en px/s)
  eclat(x, y, couleur, nombre = 16, vitesse = 180) {
    for (let i = 0; i < nombre; i++) {
      const v = p5.Vector.random2D().mult(random(0.3, 1) * vitesse);
      this.ajouter({
        genre: "rond", x, y, vx: v.x, vy: v.y, couleur: color(couleur),
        taille: random(3, 8), duree: random(0.4, 0.8)
      });
    }
  }

  confettis(nombre) {
    const palette = ["#ff4d6d", "#ffd23f", "#4cc9f0", "#80ed99", "#b388ff"];
    for (let i = 0; i < nombre; i++) {
      this.ajouter({
        genre: "confetti", x: random(width), y: -10, vx: random(-60, 60), vy: random(80, 220),
        couleur: color(random(palette)), taille: random(6, 12), duree: random(2, 4),
        gravite: 60, rotation: random(TWO_PI), tourne: random(-6, 6)
      });
    }
  }

  texte(x, y, message, couleur) {
    this.ajouter({
      genre: "texte", x, y, vx: 0, vy: -60, couleur: color(couleur),
      taille: 22, duree: 1, message
    });
  }

  update(dt) {
    for (const p of this.liste) {
      p.age += dt;
      p.vy += p.gravite * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.genre === "confetti") p.rotation += p.tourne * dt;
    }
    this.liste = this.liste.filter(p => p.age < p.duree);
  }

  show() {
    push();
    noStroke();
    for (const p of this.liste) {
      const c = p.couleur;
      fill(red(c), green(c), blue(c), 255 * (1 - p.age / p.duree));
      if (p.genre === "rond") {
        circle(p.x, p.y, p.taille);
      } else if (p.genre === "texte") {
        textAlign(CENTER, CENTER);
        textStyle(BOLD);
        textSize(p.taille);
        text(p.message, p.x, p.y);
      } else {
        push();
        translate(p.x, p.y);
        rotate(p.rotation);
        rect(-p.taille / 2, -p.taille / 4, p.taille, p.taille / 2);
        pop();
      }
    }
    pop();
  }
}
