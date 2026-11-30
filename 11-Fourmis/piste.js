/*
  Piste : le chemin (path following) formé par des gouttes de phéromone verte.
  gouttes[0] est du côté de la nourriture, la dernière est du côté du nid.
*/
class Piste {
  static ESPACEMENT = 20;

  // nourriture : la réserve d'où part la piste, ou null pour une piste tracée à la main
  constructor(nourriture) {
    this.nourriture = nourriture;
    this.gouttes = [];
    // complète : elle va jusqu'au nid
    this.complete = false;
    // épuisée : plus rien au bout, elle s'évapore vite
    this.epuisee = false;
  }

  get vivante() { return !this.epuisee && this.gouttes.length >= 2; }
  get bout() { return this.gouttes[0]; }

  ajouter(x, y, tenue) {
    this.gouttes.push(new Pheromone(x, y, "verte", reglages.dureePheromone, tenue));
  }

  // piste tracée par le joueur : le bout suit le joueur
  ajouterDevant(x, y) {
    this.gouttes.unshift(new Pheromone(x, y, "verte", reglages.dureePheromone, 1));
  }

  // une porteuse renforce les gouttes sous ses pattes
  renforcer(p, rayon) {
    for (const g of this.gouttes) if (g.distance2(p) < rayon * rayon) g.renforcer();
  }

  // goutte la plus proche de p dans un rayon : { goutte, d2 }, ou null
  plusProche(p, rayon) {
    let goutte = null;
    let d2 = rayon * rayon;
    for (const g of this.gouttes) {
      const d = g.distance2(p);
      if (d < d2) {
        d2 = d;
        goutte = g;
      }
    }
    return goutte === null ? null : { goutte, d2 };
  }

  update() {
    const vitesse = this.epuisee ? 7 : 1;
    let mortes = false;
    for (const g of this.gouttes) {
      g.evaporer(vitesse);
      if (g.finie) mortes = true;
    }
    if (mortes) this.gouttes = this.gouttes.filter(g => !g.finie);
  }

  show(ctx, tick, vue) {
    for (let i = 0; i < this.gouttes.length; i++) {
      const g = this.gouttes[i];
      if (g.pos.x < vue.x - 30 || g.pos.x > vue.x + vue.l + 30 || g.pos.y < vue.y - 30 || g.pos.y > vue.y + vue.h + 30) continue;
      // onde lumineuse qui court vers la nourriture
      g.show(ctx, Math.max(0, Math.sin(i * 0.5 + tick * 0.09)) ** 4);
    }
  }
}
