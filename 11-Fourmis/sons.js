/*
  Sons et musique synthétisés avec Web Audio : aucun fichier à charger, jouable en file://.
  Musique générative (gamme pentatonique), tension quand un prédateur approche, grillons la nuit.
  Le jeu reste jouable si l'audio est indisponible.
*/
class Sons {
  // fondamentale (Hz), gamme et tempo de chaque terrain ; 0 : le menu
  static AMBIANCES = {
    0: { base: 196, gamme: [0, 3, 5, 7, 10], tempo: 0.34, timbre: "triangle" },
    1: { base: 220, gamme: [0, 2, 4, 7, 9], tempo: 0.3, timbre: "triangle" },
    2: { base: 174.6, gamme: [0, 3, 5, 7, 10], tempo: 0.36, timbre: "sine" },
    3: { base: 164.8, gamme: [0, 1, 5, 7, 8], tempo: 0.32, timbre: "triangle" }
  };

  constructor() {
    this.actif = true;
    this.ctx = null;
    this.derniers = {};
    this.pas = 0;
    this.prochaineNote = 0;
    this.tension = 0;
    this.nuit = 0;
    this.ambiance = 0;
    this.motif = [0, 2, 4, 2, 1, 3, 4, -1];
  }

  // à appeler depuis un clic : le navigateur bloque le son avant
  demarrer() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume();
      return;
    }
    try {
      this.ctx = new AudioContext();
      this.maitre = this.ctx.createGain();
      this.maitre.connect(this.ctx.destination);
      this.musiqueBus = this.ctx.createGain();
      this.musiqueBus.gain.value = 0.55;
      // écho léger pour la musique
      const echo = this.ctx.createDelay(1);
      echo.delayTime.value = 0.33;
      const retour = this.ctx.createGain();
      retour.gain.value = 0.28;
      this.musiqueBus.connect(this.maitre);
      this.musiqueBus.connect(echo);
      echo.connect(retour);
      retour.connect(echo);
      retour.connect(this.maitre);
      this.bruit = this.creerBruit();
      this.majVolume();
    } catch (e) {
      console.warn("Audio indisponible :", e.message);
      this.ctx = null;
    }
  }

  majVolume() {
    if (!this.maitre) return;
    this.maitre.gain.setTargetAtTime(this.actif ? reglages.volume / 100 * 0.8 : 0, this.ctx.currentTime, 0.05);
  }

  basculer() {
    this.actif = !this.actif;
    this.majVolume();
  }

  creerBruit() {
    const n = this.ctx.sampleRate;
    const tampon = this.ctx.createBuffer(1, n, n);
    const d = tampon.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return tampon;
  }

  // ---------------- briques ----------------

  // note simple ; pan de -1 à 1
  note(frequence, duree, { type = "sine", volume = 0.15, delai = 0, vers = frequence, pan = 0, bus = null } = {}) {
    if (!this.ctx || !this.actif) return;
    try {
      const c = this.ctx;
      const debut = c.currentTime + delai;
      const osc = c.createOscillator();
      const gain = c.createGain();
      const panneau = c.createStereoPanner();
      panneau.pan.value = Math.max(-1, Math.min(1, pan));
      osc.type = type;
      osc.frequency.setValueAtTime(frequence, debut);
      if (vers !== frequence) osc.frequency.exponentialRampToValueAtTime(vers, debut + duree);
      gain.gain.setValueAtTime(0.0001, debut);
      gain.gain.exponentialRampToValueAtTime(volume, debut + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, debut + duree);
      osc.connect(gain);
      gain.connect(panneau);
      panneau.connect(bus || this.maitre);
      osc.start(debut);
      osc.stop(debut + duree + 0.03);
      osc.onended = () => panneau.disconnect();
    } catch (e) {
      // un son raté ne doit pas arrêter le jeu
    }
  }

  // souffle filtré : grillons, sifflements, impacts
  souffle(duree, { frequence = 2000, q = 1, volume = 0.1, delai = 0, pan = 0, type = "bandpass", vers = frequence } = {}) {
    if (!this.ctx || !this.actif) return;
    try {
      const c = this.ctx;
      const debut = c.currentTime + delai;
      const source = c.createBufferSource();
      source.buffer = this.bruit;
      const filtre = c.createBiquadFilter();
      filtre.type = type;
      filtre.Q.value = q;
      filtre.frequency.setValueAtTime(frequence, debut);
      if (vers !== frequence) filtre.frequency.exponentialRampToValueAtTime(vers, debut + duree);
      const gain = c.createGain();
      gain.gain.setValueAtTime(0.0001, debut);
      gain.gain.exponentialRampToValueAtTime(volume, debut + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, debut + duree);
      const panneau = c.createStereoPanner();
      panneau.pan.value = Math.max(-1, Math.min(1, pan));
      source.connect(filtre);
      filtre.connect(gain);
      gain.connect(panneau);
      panneau.connect(this.maitre);
      source.start(debut, Math.random() * 0.5);
      source.stop(debut + duree + 0.05);
      source.onended = () => panneau.disconnect();
    } catch (e) {
      // idem
    }
  }

  // limite la fréquence d'un même son (100 fourmis peuvent ramasser en même temps)
  permis(nom, intervalle) {
    if (!this.ctx) return false;
    const t = this.ctx.currentTime;
    if (t - (this.derniers[nom] || 0) < intervalle) return false;
    this.derniers[nom] = t;
    return true;
  }

  // ---------------- effets ----------------

  clic() {
    this.demarrer();
    this.note(880, 0.06, { type: "triangle", volume: 0.1 });
    this.note(1320, 0.05, { type: "sine", volume: 0.05, delai: 0.03 });
  }

  survol() {
    if (this.permis("survol", 0.05)) this.note(1200, 0.03, { type: "sine", volume: 0.03 });
  }

  trouve({ pan, proche }) {
    if (proche < 0.05 || !this.permis("trouve", 0.07)) return;
    const f = 660 * Math.pow(2, [0, 4, 7][Math.floor(Math.random() * 3)] / 12);
    this.note(f, 0.14, { type: "triangle", volume: 0.12 * proche, pan, vers: f * 1.5 });
  }

  depot({ pan, proche }) {
    if (proche < 0.05 || !this.permis("depot", 0.08)) return;
    this.note(523, 0.12, { type: "sine", volume: 0.14 * proche, pan });
    this.note(784, 0.18, { type: "sine", volume: 0.12 * proche, pan, delai: 0.07 });
    this.souffle(0.08, { frequence: 5000, volume: 0.03 * proche, pan });
  }

  decouverte({ pan }) {
    [0, 4, 7, 12].forEach((d, i) =>
      this.note(523 * Math.pow(2, d / 12), 0.35, { type: "triangle", volume: 0.12, pan, delai: i * 0.08 }));
  }

  pisteComplete({ pan }) {
    [12, 7, 12, 16].forEach((d, i) =>
      this.note(392 * Math.pow(2, d / 12), 0.3, { type: "sine", volume: 0.1, pan, delai: i * 0.1 }));
  }

  promotion(leader, { pan }) {
    const notes = leader ? [0, 4, 7, 12, 16, 19] : [0, 7, 12];
    notes.forEach((d, i) => this.note(587 * Math.pow(2, d / 12), 0.4, { type: "triangle", volume: 0.11, pan, delai: i * 0.07 }));
    if (leader) this.souffle(1.2, { frequence: 6000, vers: 9000, q: 4, volume: 0.05, pan });
  }

  naissance({ pan, proche }) {
    if (proche < 0.1 || !this.permis("naissance", 0.3)) return;
    this.note(1046, 0.1, { type: "sine", volume: 0.08 * proche, pan, vers: 1568 });
  }

  alerte({ pan, proche }) {
    if (proche < 0.1 || !this.permis("alerte", 0.6)) return;
    this.note(988, 0.09, { type: "square", volume: 0.05 * proche, pan });
    this.note(740, 0.12, { type: "square", volume: 0.05 * proche, pan, delai: 0.11 });
  }

  chasse({ pan, proche }) {
    if (proche < 0.1 || !this.permis("chasse", 1.2)) return;
    this.souffle(0.5, { frequence: 3000, vers: 1200, q: 2, volume: 0.12 * proche, pan });
    this.note(110, 0.5, { type: "sawtooth", volume: 0.06 * proche, pan, vers: 82 });
  }

  mort({ pan, proche }) {
    if (proche < 0.05 || !this.permis("mort", 0.15)) return;
    this.souffle(0.25, { frequence: 800, vers: 200, q: 1, volume: 0.2 * proche, pan, type: "lowpass" });
    this.note(330, 0.5, { type: "triangle", volume: 0.1 * proche, pan, vers: 110 });
  }

  blessure() {
    this.souffle(0.3, { frequence: 1000, vers: 150, volume: 0.3, type: "lowpass" });
    this.note(220, 0.45, { type: "square", volume: 0.1, vers: 70 });
  }

  bouscule({ pan, proche }) {
    if (proche < 0.1 || !this.permis("bouscule", 0.2)) return;
    this.souffle(0.12, { frequence: 400, volume: 0.25 * proche, pan, type: "lowpass" });
    this.note(150, 0.15, { type: "sine", volume: 0.12 * proche, pan, vers: 60 });
  }

  intimidation({ pan, proche }) {
    if (proche < 0.1 || !this.permis("intimidation", 1)) return;
    [0, 5, 7].forEach((d, i) => this.note(330 * Math.pow(2, d / 12), 0.16, { type: "square", volume: 0.05 * proche, pan, delai: i * 0.06 }));
  }

  predateurMort({ pan }) {
    this.souffle(0.8, { frequence: 1200, vers: 80, volume: 0.3, pan, type: "lowpass" });
    [0, 4, 7, 12, 16].forEach((d, i) => this.note(392 * Math.pow(2, d / 12), 0.35, { type: "triangle", volume: 0.12, pan, delai: 0.2 + i * 0.08 }));
  }

  ralliement() {
    this.note(880, 0.25, { type: "sine", volume: 0.12, vers: 1760 });
    this.note(1320, 0.3, { type: "sine", volume: 0.08, delai: 0.12, vers: 1760 });
  }

  victoire() {
    [0, 4, 7, 12, 7, 12, 16, 19, 24].forEach((d, i) =>
      this.note(392 * Math.pow(2, d / 12), 0.45, { type: "triangle", volume: 0.13, delai: i * 0.12 }));
  }

  defaite() {
    [12, 10, 7, 3, 0].forEach((d, i) =>
      this.note(220 * Math.pow(2, d / 12), 0.6, { type: "sine", volume: 0.12, delai: i * 0.22 }));
  }

  // ---------------- musique (à appeler à chaque frame) ----------------

  // tension : 0 à 1 selon la proximité des prédateurs ; nuit : 0 à 1
  musique(ambiance, tension, nuit) {
    if (!this.ctx || !this.actif) return;
    const c = this.ctx;
    this.tension += (tension - this.tension) * 0.03;
    this.nuit = nuit;
    // pas de nappe ni de bourdon continus : leur ronronnement ressemblait à un moteur d'avion
    this.ambiance = ambiance;

    // programmation des notes avec un peu d'avance
    if (this.prochaineNote < c.currentTime) this.prochaineNote = c.currentTime + 0.05;
    while (this.prochaineNote < c.currentTime + 0.2) {
      this.jouerPas(Sons.AMBIANCES[ambiance], this.prochaineNote - c.currentTime);
      this.prochaineNote += Sons.AMBIANCES[ambiance].tempo * (1 - this.tension * 0.3);
    }
  }

  jouerPas(a, delai) {
    const pas = this.pas++;
    // le motif varie toutes les 32 notes
    if (pas % 32 === 0) this.motif = this.motif.map(n => (n < 0 || Math.random() < 0.3) ? Math.floor(Math.random() * 6) - 1 : n);
    const degre = this.motif[pas % this.motif.length];
    if (degre >= 0 && Math.random() < 0.85) {
      const octave = degre >= a.gamme.length ? 1 : 0;
      const demiTons = a.gamme[degre % a.gamme.length] + 12 * octave + (pas % 16 < 8 ? 12 : 0);
      this.note(a.base * Math.pow(2, demiTons / 12), a.tempo * 2.2,
        { type: a.timbre, volume: 0.05, delai, pan: Math.sin(pas * 0.7) * 0.5, bus: this.musiqueBus });
    }
    // basse sur les temps forts
    if (pas % 8 === 0) {
      this.note(a.base / 2 * Math.pow(2, a.gamme[(pas / 8) % 2 === 0 ? 0 : 3] / 12), a.tempo * 6,
        { type: "sine", volume: 0.07, delai, bus: this.musiqueBus });
    }
    // battement plus présent avec la tension
    if (this.tension > 0.2 && pas % 2 === 0) {
      this.note(70, 0.18, { type: "sine", volume: 0.12 * this.tension, delai, vers: 40 });
    }
    // grillons la nuit
    if (this.nuit > 0.35 && Math.random() < 0.25 * this.nuit) {
      for (let k = 0; k < 3; k++) {
        this.souffle(0.035, { frequence: 4600, q: 18, volume: 0.05 * this.nuit, delai: delai + k * 0.05, pan: Math.random() * 2 - 1 });
      }
    }
  }
}
