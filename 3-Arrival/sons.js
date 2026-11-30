/*
  Sons et musique synthétisés avec l'API Web Audio du navigateur : aucun fichier à charger.
  (p5.sound n'est pas utilisé : ouvert en file://, il empêche la page de démarrer.)
  Le jeu reste jouable si l'audio est indisponible.
*/
class Sons {
  // notes (Hz) de la musique de chaque niveau ; 0 = silence
  static MUSIQUES = {
    1: { type: "triangle", tempo: 0.32, notes: [262, 330, 392, 330, 440, 392, 330, 0, 294, 349, 440, 349, 392, 330, 294, 0] },
    2: { type: "sine", tempo: 0.42, notes: [220, 0, 262, 247, 0, 196, 220, 0, 175, 0, 220, 208, 0, 165, 175, 0] },
    3: { type: "sawtooth", tempo: 0.24, notes: [147, 147, 175, 147, 196, 175, 147, 0, 139, 139, 165, 139, 185, 165, 139, 0] },
    4: { type: "sine", tempo: 0.3, notes: [659, 0, 784, 988, 0, 880, 784, 0, 587, 0, 698, 880, 0, 784, 659, 0] }
  };

  constructor() {
    this.actif = true;
    this.ctx = null;
    this.sortie = null;
    this.attente = 0;
    this.pas = 0;
  }

  // à appeler depuis un clic : le navigateur bloque le son avant
  demarrer() {
    if (this.ctx) return;
    try {
      this.ctx = new AudioContext();
      this.ctx.resume();
      this.sortie = this.ctx.createGain();
      this.sortie.gain.value = this.actif ? 1 : 0;
      this.sortie.connect(this.ctx.destination);
    } catch (e) {
      console.warn("Audio indisponible :", e.message);
      this.ctx = null;
    }
  }

  basculer() {
    this.actif = !this.actif;
    if (this.sortie) this.sortie.gain.value = this.actif ? 1 : 0;
  }

  // joue une note ; l'oscillateur se libère tout seul à la fin
  note(frequence, duree, { type = "sine", volume = 0.15, delai = 0, vers = frequence } = {}) {
    if (!this.ctx || !this.actif) return;
    try {
      const debut = this.ctx.currentTime + delai;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(frequence, debut);
      osc.frequency.exponentialRampToValueAtTime(vers, debut + duree);
      gain.gain.setValueAtTime(0.0001, debut);
      gain.gain.exponentialRampToValueAtTime(volume, debut + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, debut + duree);
      osc.connect(gain);
      gain.connect(this.sortie);
      osc.start(debut);
      osc.stop(debut + duree + 0.02);
      osc.onended = () => gain.disconnect();
    } catch (e) {
      console.warn("Son impossible :", e.message);
    }
  }

  manger(nom) {
    const base = { commun: 440, rare: 587, dore: 784 }[nom];
    this.note(base, 0.12, { type: "triangle", vers: base * 1.5 });
    if (nom === "dore") {
      [1, 1.25, 1.5, 2].forEach((k, i) =>
        this.note(base * k, 0.18, { type: "triangle", delai: 0.06 + i * 0.07 }));
    }
  }

  mort() {
    this.note(330, 0.9, { type: "sawtooth", vers: 55, volume: 0.18 });
    this.note(165, 1.1, { type: "square", vers: 40, volume: 0.08, delai: 0.1 });
  }

  victoire() {
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) =>
      this.note(f, 0.28, { type: "triangle", delai: i * 0.13, volume: 0.18 }));
  }

  decompte(fin) {
    this.note(fin ? 880 : 440, fin ? 0.4 : 0.15, { type: "square", volume: 0.08 });
  }

  clic() {
    this.demarrer();
    this.note(660, 0.07, { type: "triangle", volume: 0.12 });
  }

  boost() {
    this.note(180, 0.35, { type: "sawtooth", vers: 900, volume: 0.09 });
    this.note(360, 0.3, { type: "triangle", vers: 1400, volume: 0.1 });
  }

  boostPret() {
    this.note(988, 0.1, { type: "sine", volume: 0.07 });
  }

  alerte() {
    this.note(740, 0.12, { type: "square", volume: 0.07 });
    this.note(740, 0.12, { type: "square", volume: 0.07, delai: 0.16 });
  }

  // couinement de souris attrapée
  proie() {
    this.note(1400, 0.08, { type: "square", vers: 2200, volume: 0.05 });
    this.note(1800, 0.1, { type: "square", vers: 2600, volume: 0.05, delai: 0.09 });
  }

  // le joueur dévore un serpent
  devorer() {
    this.note(110, 0.5, { type: "sawtooth", vers: 330, volume: 0.14 });
    [392, 523, 659, 784].forEach((f, i) =>
      this.note(f, 0.16, { type: "triangle", delai: 0.12 + i * 0.06, volume: 0.13 }));
  }

  // le rival a pris un repas
  vol() {
    this.note(330, 0.15, { type: "triangle", vers: 196, volume: 0.07 });
  }

  bonus() {
    [523, 784, 1047].forEach((f, i) => this.note(f, 0.14, { type: "sine", delai: i * 0.05, volume: 0.12 }));
  }

  finBonus() {
    this.note(784, 0.18, { type: "sine", vers: 392, volume: 0.07 });
  }

  bouclierCasse() {
    this.note(1200, 0.3, { type: "square", vers: 200, volume: 0.09 });
    this.note(600, 0.35, { type: "triangle", vers: 120, volume: 0.1, delai: 0.03 });
  }

  // le combo monte d'une note à chaque palier
  combo(niveau) {
    this.note(523 * Math.pow(1.122, niveau), 0.12, { type: "triangle", volume: 0.1, delai: 0.08 });
  }

  // à appeler à chaque frame de partie : sans appel, la musique s'arrête d'elle-même
  musique(numero, dt) {
    this.attente -= dt;
    if (this.attente > 0) return;
    const m = Sons.MUSIQUES[numero];
    this.attente += m.tempo;
    const f = m.notes[this.pas % m.notes.length];
    this.pas++;
    if (f > 0) this.note(f, m.tempo * 1.4, { type: m.type, volume: m.type === "sawtooth" ? 0.025 : 0.05 });
  }

  relancerMusique() {
    this.attente = 0;
    this.pas = 0;
  }
}
