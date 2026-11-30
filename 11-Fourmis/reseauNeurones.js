/*
  Perceptron multicouche écrit à la main : couches cachées tanh, sortie linéaire, optimiseur Adam.
  Aucune dépendance (pas de TensorFlow) : le jeu fonctionne hors ligne.
*/
class ReseauNeurones {
  // tailles : par exemple [8, 16, 12, 6]
  constructor(tailles) {
    this.tailles = tailles;
    this.poids = [];
    this.biais = [];
    this.activations = tailles.map(n => new Float64Array(n));
    for (let c = 1; c < tailles.length; c++) {
      const entrees = tailles[c - 1];
      const n = tailles[c];
      // initialisation de Xavier
      const borne = Math.sqrt(6 / (entrees + n));
      this.poids.push(Float64Array.from({ length: n * entrees }, () => (Math.random() * 2 - 1) * borne));
      this.biais.push(new Float64Array(n));
    }
    this.gradPoids = this.poids.map(w => new Float64Array(w.length));
    this.gradBiais = this.biais.map(b => new Float64Array(b.length));
    this.deltas = tailles.map(n => new Float64Array(n));
    // moments d'Adam
    this.parametres = [...this.poids, ...this.biais];
    this.gradients = [...this.gradPoids, ...this.gradBiais];
    this.m = this.parametres.map(w => new Float64Array(w.length));
    this.v = this.parametres.map(w => new Float64Array(w.length));
    this.pas = 0;
  }

  // Propagation avant ; renvoie le tableau de sortie (réutilisé d'un appel à l'autre)
  predire(entrees) {
    const a = this.activations;
    a[0].set(entrees);
    const derniere = this.tailles.length - 1;
    for (let c = 0; c < derniere; c++) {
      const nIn = this.tailles[c];
      const w = this.poids[c];
      const source = a[c];
      const cible = a[c + 1];
      for (let j = 0; j < cible.length; j++) {
        let somme = this.biais[c][j];
        const base = j * nIn;
        for (let i = 0; i < nIn; i++) somme += w[base + i] * source[i];
        cible[j] = c === derniere - 1 ? somme : Math.tanh(somme);
      }
    }
    return a[derniere];
  }

  // Rétropropagation : ajoute le gradient d'une erreur sur une seule sortie (juste après predire)
  accumuler(sortie, erreur) {
    const L = this.tailles.length - 1;
    this.deltas[L].fill(0);
    this.deltas[L][sortie] = erreur;
    for (let c = L - 1; c >= 0; c--) {
      const nIn = this.tailles[c];
      const w = this.poids[c];
      const d = this.deltas[c + 1];
      const source = this.activations[c];
      const precedent = this.deltas[c];
      precedent.fill(0);
      for (let j = 0; j < d.length; j++) {
        if (d[j] === 0) continue;
        const base = j * nIn;
        this.gradBiais[c][j] += d[j];
        for (let i = 0; i < nIn; i++) {
          this.gradPoids[c][base + i] += d[j] * source[i];
          precedent[i] += d[j] * w[base + i];
        }
      }
      // dérivée de tanh
      if (c > 0) for (let i = 0; i < nIn; i++) precedent[i] *= 1 - source[i] * source[i];
    }
  }

  // Un pas d'Adam sur le gradient accumulé
  appliquer(taux, taille) {
    this.pas++;
    const b1 = 0.9;
    const b2 = 0.999;
    const c1 = 1 - Math.pow(b1, this.pas);
    const c2 = 1 - Math.pow(b2, this.pas);
    for (let k = 0; k < this.parametres.length; k++) {
      const p = this.parametres[k];
      const g = this.gradients[k];
      const m = this.m[k];
      const v = this.v[k];
      for (let i = 0; i < p.length; i++) {
        const gi = g[i] / taille;
        m[i] = b1 * m[i] + (1 - b1) * gi;
        v[i] = b2 * v[i] + (1 - b2) * gi * gi;
        p[i] -= taux * (m[i] / c1) / (Math.sqrt(v[i] / c2) + 1e-8);
        g[i] = 0;
      }
    }
  }

  copierDepuis(autre) {
    this.poids.forEach((w, i) => w.set(autre.poids[i]));
    this.biais.forEach((b, i) => b.set(autre.biais[i]));
  }

  versObjet() {
    const arrondir = t => Array.from(t, x => Math.round(x * 1e4) / 1e4);
    return { tailles: this.tailles, poids: this.poids.map(arrondir), biais: this.biais.map(arrondir) };
  }

  depuisObjet(o) {
    o.poids.forEach((w, i) => this.poids[i].set(w));
    o.biais.forEach((b, i) => this.biais[i].set(b));
  }
}
