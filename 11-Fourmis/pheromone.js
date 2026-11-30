// Goutte de phéromone : verte (piste vers la nourriture) ou rouge (alerte). Elle s'évapore.
class Pheromone extends Vehicle {
  static COULEURS = { verte: "80,255,170", rouge: "255,60,45", luciole: "220,255,120" };
  static halos = {};

  // tenue : multiplicateur de durée (une leader dépose des phéromones plus durables)
  constructor(x, y, type, duree, tenue = 1) {
    super(x, y);
    this.type = type;
    this.maxSpeed = 0;
    this.maxForce = 0;
    this.force = 1;
    this.duree = duree;
    this.tenue = tenue;
    this.age = 0;
  }

  get finie() { return this.force <= 0; }

  renforcer() {
    this.force = Math.min(1, this.force + 0.4);
  }

  // vitesse : 1 en temps normal, plus quand la piste ne mène plus à rien
  evaporer(vitesse = 1) {
    this.age++;
    this.force -= vitesse / (this.duree * this.tenue * 60);
  }

  // halo dessiné une seule fois, puis copié : dessiner des centaines de gouttes reste rapide
  static halo(type) {
    if (!Pheromone.halos[type]) {
      const c = document.createElement("canvas");
      c.width = c.height = 64;
      const g2 = c.getContext("2d");
      const rgb = Pheromone.COULEURS[type];
      const g = g2.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, `rgba(${rgb},0.95)`);
      g.addColorStop(0.22, `rgba(${rgb},0.5)`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      g2.fillStyle = g;
      g2.fillRect(0, 0, 64, 64);
      Pheromone.halos[type] = c;
    }
    return Pheromone.halos[type];
  }

  // pulsation : 0 à 1, pour l'onde lumineuse qui court le long des pistes
  show(ctx, pulsation = 0) {
    const f = Math.max(0, this.force);
    const apparition = Math.min(1, this.age / 15);
    let taille;
    if (this.type === "verte") {
      ctx.globalAlpha = Math.min(1, (0.25 + f * 0.5) * Math.min(1, f * 4) + pulsation * 0.35 * f);
      taille = (17 + f * 11 + pulsation * 9) * apparition;
    } else {
      ctx.globalAlpha = 0.6 * Math.min(1, f * 1.6);
      taille = (70 + Math.sin(this.age * 0.12) * 14) * (0.6 + 0.4 * f) * apparition;
    }
    ctx.drawImage(Pheromone.halo(this.type), this.pos.x - taille / 2, this.pos.y - taille / 2, taille, taille);
  }
}
