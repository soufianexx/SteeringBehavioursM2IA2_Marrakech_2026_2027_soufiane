/*
  Caméra 2D : centre, zoom, suivi en douceur et tremblement.
  Ce n'est pas un élément graphique : elle ne fait que transformer le repère.
*/
class CameraMonde {
  constructor(largeurMonde, hauteurMonde) {
    this.L = largeurMonde;
    this.H = hauteurMonde;
    this.x = largeurMonde / 2;
    this.y = hauteurMonde / 2;
    this.zoom = 1;
    this.zoomCible = 1;
    this.cible = null;
    this.secousse = 0;
    this.decalage = { x: 0, y: 0 };
  }

  // zoom minimal : tout le terrain tient à l'écran
  get zoomMin() { return Math.min(width / this.L, height / this.H) * 0.98; }

  zoomer(facteur, ancreX = width / 2, ancreY = height / 2) {
    const avant = this.ecranVersMonde(ancreX, ancreY);
    this.zoomCible = constrain(this.zoomCible * facteur, this.zoomMin, 2.6);
    this.zoom = this.zoomCible;
    // le point sous la souris reste sous la souris
    const apres = this.ecranVersMonde(ancreX, ancreY);
    this.x += avant.x - apres.x;
    this.y += avant.y - apres.y;
    this.borner();
  }

  deplacer(dx, dy) {
    this.cible = null;
    this.x -= dx / this.zoom;
    this.y -= dy / this.zoom;
    this.borner();
  }

  secouer(force) {
    this.secousse = Math.max(this.secousse, force);
  }

  update() {
    this.zoom += (this.zoomCible - this.zoom) * 0.12;
    if (this.cible) {
      // on regarde un peu devant la cible
      const ax = this.cible.pos.x + this.cible.vel.x * 25;
      const ay = this.cible.pos.y + this.cible.vel.y * 25;
      this.x += (ax - this.x) * 0.08;
      this.y += (ay - this.y) * 0.08;
    }
    this.borner();
    this.secousse *= 0.88;
    this.decalage.x = (Math.random() - 0.5) * this.secousse;
    this.decalage.y = (Math.random() - 0.5) * this.secousse;
  }

  borner() {
    const demiL = width / 2 / this.zoom;
    const demiH = height / 2 / this.zoom;
    this.x = this.L < demiL * 2 ? this.L / 2 : constrain(this.x, demiL, this.L - demiL);
    this.y = this.H < demiH * 2 ? this.H / 2 : constrain(this.y, demiH, this.H - demiH);
  }

  appliquer() {
    translate(width / 2 + this.decalage.x, height / 2 + this.decalage.y);
    scale(this.zoom);
    translate(-this.x, -this.y);
  }

  ecranVersMonde(sx, sy) {
    return {
      x: (sx - width / 2) / this.zoom + this.x,
      y: (sy - height / 2) / this.zoom + this.y
    };
  }

  // rectangle visible, en coordonnées du monde
  get vue() {
    const l = width / this.zoom;
    const h = height / this.zoom;
    return { x: this.x - l / 2, y: this.y - h / 2, l, h };
  }

  // -1 (gauche) à 1 (droite) et 0 à 1 (proche) : pour placer les sons
  placement(p) {
    const v = this.vue;
    const pan = constrain((p.x - this.x) / (v.l / 2), -1, 1);
    const dx = Math.max(0, Math.abs(p.x - this.x) - v.l / 2);
    const dy = Math.max(0, Math.abs(p.y - this.y) - v.h / 2);
    return { pan, proche: Math.max(0, 1 - Math.hypot(dx, dy) / 700) };
  }
}
