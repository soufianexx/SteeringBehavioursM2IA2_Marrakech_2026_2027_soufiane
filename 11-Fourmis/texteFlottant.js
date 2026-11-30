// Score animé : monte puis s'efface
class TexteFlottant extends Vehicle {
  constructor(x, y, texte, couleur, taille = 15) {
    super(x, y);
    this.texte = texte;
    this.couleur = couleur;
    this.taille = taille;
    this.maxSpeed = 1.1;
    this.maxForce = 0.1;
    this.duree = 60;
    this.vie = this.duree;
  }

  get finie() { return this.vie <= 0; }

  update() {
    this.applyForce(createVector(0, -0.06));
    super.update();
    this.vie--;
  }

  show(ctx) {
    ctx.globalAlpha = Math.min(1, this.vie / 25);
    ctx.font = `${this.taille}px "Lilita One", "Trebuchet MS", sans-serif`;
    ctx.textAlign = "center";
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "rgba(25,12,4,0.8)";
    ctx.strokeText(this.texte, this.pos.x, this.pos.y);
    ctx.fillStyle = this.couleur;
    ctx.fillText(this.texte, this.pos.x, this.pos.y);
  }
}
