/*
  Agent Double DQN partagé par toute la colonie.
  Chaque fourmi choisit ses actions avec le même réseau et lui apporte son expérience.
*/
class CerveauColonie {
  static TAILLES = [8, 16, 12, 6];
  static ENTREES = ["charge", "nourriture", "piste", "alerte", "prédateur", "groupe", "nid", "leader"];
  static ACTIONS = ["explorer", "suivre", "prendre", "rentrer", "fuir", "grouper"];
  static MEMOIRE = 20000;
  static LOT = 32;
  static GAMMA = 0.97;

  constructor(entraine) {
    this.reseau = new ReseauNeurones(CerveauColonie.TAILLES);
    this.cible = new ReseauNeurones(CerveauColonie.TAILLES);
    this.entraine = entraine && typeof CERVEAU_ENTRAINE !== "undefined";
    if (this.entraine) this.reseau.depuisObjet(CERVEAU_ENTRAINE);
    this.cible.copierDepuis(this.reseau);
    // un cerveau vierge commence par agir au hasard
    this.epsilon = this.entraine ? reglages.exploration / 100 : 1;
    this.memoire = [];
    this.indice = 0;
    this.decisions = 0;
    this.apprentissages = 0;
    // courbe : récompense moyenne par décision
    this.somme = 0;
    this.nombre = 0;
    this.courbe = [];
  }

  // Epsilon-greedy ; l'exploration baisse jusqu'à la valeur du curseur
  choisir(etat) {
    this.decisions++;
    const minimum = reglages.exploration / 100;
    if (!reglages.apprentissage) this.epsilon = minimum;
    else this.epsilon = Math.max(minimum, this.epsilon * 0.9999);
    if (Math.random() < this.epsilon) return Math.floor(Math.random() * CerveauColonie.ACTIONS.length);
    return this.meilleure(this.reseau.predire(etat));
  }

  meilleure(q) {
    let k = 0;
    for (let i = 1; i < q.length; i++) if (q[i] > q[k]) k = i;
    return k;
  }

  memoriser(etat, action, recompense, suivant, fin) {
    this.somme += recompense;
    this.nombre++;
    if (!reglages.apprentissage) return;
    this.memoire[this.indice] = { etat, action, recompense, suivant, fin };
    this.indice = (this.indice + 1) % CerveauColonie.MEMOIRE;
  }

  // Un lot de rejeu : erreur TD sur l'action jouée
  apprendre() {
    if (!reglages.apprentissage || this.memoire.length < 500) return;
    const n = CerveauColonie.LOT;
    for (let k = 0; k < n; k++) {
      const t = this.memoire[Math.floor(Math.random() * this.memoire.length)];
      let but = t.recompense;
      if (!t.fin) {
        // Double DQN : le réseau choisit l'action, le réseau cible l'évalue
        const a = this.meilleure(this.reseau.predire(t.suivant));
        but += CerveauColonie.GAMMA * this.cible.predire(t.suivant)[a];
      }
      const q = this.reseau.predire(t.etat)[t.action];
      // erreur bornée (Huber) : une mort ne déstabilise pas le réseau
      this.reseau.accumuler(t.action, Math.max(-1, Math.min(1, q - but)));
    }
    this.reseau.appliquer(reglages.tauxApprentissage / 1000, n);
    this.apprentissages++;
    if (this.apprentissages % 400 === 0) this.cible.copierDepuis(this.reseau);
  }

  // Ajoute un point à la courbe (appelé toutes les 3 secondes de jeu)
  echantillonner() {
    if (this.nombre === 0) return;
    this.courbe.push(this.somme / this.nombre);
    if (this.courbe.length > 80) this.courbe.shift();
    this.somme = 0;
    this.nombre = 0;
  }
}
