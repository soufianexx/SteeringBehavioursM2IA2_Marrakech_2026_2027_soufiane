/*
  Jeu : machine à états et règles.
  simuler(dt, souris) fait avancer la logique, dessiner(souris) affiche.
*/
class Jeu {
  static NB_FRUITS = 5;
  static DISTANCE_ALERTE = 200;
  static DISTANCE_HALO = 260;
  static DISTANCE_AIMANT = 280;
  static DUREE_COMBO = 2;
  static COMBO_MAX = 5;
  static RIVAL_MAX = 80;
  // cadre du score
  static HUD = { x: 12, y: 12, l: 250, h: 140 };

  constructor() {
    this.etat = "MENU";
    this.choix = 1;
    this.fondu = 1;
    this.joueur = null;
    this.ennemis = [];
    this.obstacles = [];
    this.fruits = [];
    this.proies = [];
    this.bonus = [];
    this.particules = new Particules();
    this.score = 0;
    this.fruitsManges = 0;
    this.serpentsManges = 0;
    this.record = false;

    this.panneau = new PanneauReglages(() => {
      const enCours = this.etat === "JEU" || this.etat === "PAUSE";
      if (enCours) this.joueur.changerLongueur(reglages.nbAnneaux);
    });
    this.ecrans = new Ecrans(this);
    this.allerAuMenu();
  }

  get joueurLongueur() { return this.joueur ? this.longueurFinale ?? this.joueur.longueur : 0; }

  effetActif(nom) { return this.effets[nom] > 0; }

  // ---------------- états ----------------

  allerAuMenu() {
    this.etat = "MENU";
    this.fondu = 1;
    this.joueur = null;
    this.ennemis = [];
    this.obstacles = [];
    this.fruits = [];
    this.bonus = [];
    this.effets = {};
    this.particules = new Particules();
    this.niveau = new Niveau(this.choix);
    // serpents et souris décoratifs
    this.decor = [
      new SnakeErrant(width * 0.2, height * 0.3, 40, 3, { r: 18, couleur1: "#9dffcf", couleur2: "#1f7bff" }),
      new SnakeErrant(width * 0.8, height * 0.7, 25, 2.5, { r: 15, couleur1: "#ffd166", couleur2: "#b5179e" })
    ];
    this.proies = [new Proie(width * 0.5, height * 0.2), new Proie(width * 0.4, height * 0.8)];
    this.ecrans.montrer("MENU");
  }

  demarrer(numero) {
    sons.demarrer();
    sons.relancerMusique();
    this.ecrans.cacher();
    this.etat = "JEU";
    this.choix = numero;
    this.niveau = new Niveau(numero);
    this.fondu = 1;
    this.decompte = 3;
    this.bip = 4;
    this.score = 0;
    this.fruitsManges = 0;
    this.serpentsManges = 0;
    this.record = false;
    this.longueurFinale = undefined;
    this.causeMort = "";
    this.renfortVenu = false;
    this.tempsAlerte = 0;
    this.danger = 0;
    this.decor = [];
    this.particules = new Particules();
    this.bonus = [];
    this.effets = { aimant: 0, bouclier: 0, ralenti: 0, fantome: 0 };
    this.prochainBonus = random(6, 9);
    this.invulnerable = 0;
    this.combo = { nombre: 0, temps: 0 };
    this.reapparitions = [];

    this.joueur = new SnakeJoueur(width * 0.28, height / 2);
    this.joueur.adherence = this.niveau.adherence;
    this.placerObstacles();
    this.ennemis = [];
    const n = this.niveau;
    for (let i = 0; i < n.errants; i++) this.ajouterEnnemi(SnakeErrant);
    for (let i = 0; i < n.chasseurs; i++) this.ajouterEnnemi(SnakeChasseur);
    for (let i = 0; i < n.rivaux; i++) this.ajouterEnnemi(SnakeRival, n.vitesseRival, n.anneauxRival);
    this.fruits = [];
    this.completerFruits();
    // déjà visibles pendant le décompte
    this.fruits.forEach(f => { f.age = 0.4; });
    this.proies = [];
    for (let i = 0; i < n.proies; i++) this.ajouterProie().age = 0.4;
  }

  basculerPause() {
    if (this.etat === "JEU") {
      this.etat = "PAUSE";
      this.ecrans.montrer("PAUSE");
    } else if (this.etat === "PAUSE") {
      this.etat = "JEU";
      this.ecrans.cacher();
    }
  }

  mourir() {
    this.etat = "MORT";
    this.tempsFin = 0;
    this.longueurFinale = this.joueur.longueur;
    this.resteAExploser = this.joueur.longueur + 1;
    this.ecranAffiche = false;
    this.enregistrerScore();
    sons.mort();
    this.particules.eclat(this.joueur.pos.x, this.joueur.pos.y, "#ffffff", 30, 260);
  }

  gagner() {
    this.etat = "VICTOIRE";
    this.tempsFin = 0;
    this.longueurFinale = this.joueur.longueur;
    this.ecranAffiche = false;
    this.enregistrerScore();
    sons.victoire();
  }

  meilleur(numero) {
    try {
      return Number(localStorage.getItem("ondula-meilleur-" + numero)) || 0;
    } catch (e) {
      return 0;
    }
  }

  enregistrerScore() {
    const numero = this.niveau.numero;
    this.record = this.score > this.meilleur(numero);
    if (!this.record) return;
    try {
      localStorage.setItem("ondula-meilleur-" + numero, String(this.score));
    } catch (e) {
      // stockage indisponible : le record ne sera pas gardé
    }
  }

  // ---------------- placement ----------------

  // Cherche une position dont tous les écarts sont positifs, sinon garde la meilleure
  // ecart(p) : plus petite marge restante par rapport aux distances demandées
  chercherPosition(marge, ecart, essais = 200) {
    let meilleure = null;
    let ecartMax = -Infinity;
    for (let i = 0; i < essais; i++) {
      const p = createVector(
        random(marge, Math.max(marge, width - marge)),
        random(marge, Math.max(marge, height - marge)));
      const e = ecart(p);
      if (e >= 0) return p;
      if (e > ecartMax) {
        ecartMax = e;
        meilleure = p;
      }
    }
    return meilleure;
  }

  // écart d'un point au panneau et au cadre du score
  ecartInterface(p) {
    return Math.min(
      this.panneau.distance(p) - 40,
      Math.max(p.x - Jeu.HUD.x - Jeu.HUD.l, p.y - Jeu.HUD.y - Jeu.HUD.h - 40) - 30);
  }

  placerObstacles() {
    this.obstacles = [];
    for (let i = 0; i < this.niveau.obstacles; i++) {
      const r = random(26, 44);
      // marge aux bords et écart entre obstacles : on peut toujours passer
      const p = this.chercherPosition(r + 90, p => Math.min(
        p.dist(this.joueur.pos) - r - 250,
        this.joueur.distanceA(p) - r - 60,
        ...this.obstacles.map(o => p.dist(o.pos) - o.r - r - 110)), 400);
      this.obstacles.push(new Obstacle(p.x, p.y, r, this.niveau.couleurObstacle));
    }
  }

  // L'ennemi apparaît loin du joueur, tête tournée vers lui : son corps s'étend à l'opposé
  ajouterEnnemi(Classe, vitesse = this.niveau.vitesse, anneaux = this.niveau.anneauxEnnemis) {
    const angleVersJoueur = p => Math.atan2(this.joueur.pos.y - p.y, this.joueur.pos.x - p.x);
    const p = this.chercherPosition(120, p => {
      const a = angleVersJoueur(p);
      const corps = [0, 50, 100, 150].map(recul =>
        createVector(p.x - cos(a) * recul, p.y - sin(a) * recul));
      return Math.min(
        p.dist(this.joueur.pos) - 400,
        this.joueur.distanceA(p) - 150,
        // ni la tête ni le début du corps sur un rocher
        ...this.obstacles.map(o => Math.min(...corps.map(c => c.dist(o.pos))) - o.r - 45),
        ...this.ennemis.map(e => e.distanceA(p) - 150));
    });
    const ennemi = new Classe(p.x, p.y, anneaux, vitesse, { angle: angleVersJoueur(p) });
    this.ennemis.push(ennemi);
    return ennemi;
  }

  completerFruits() {
    while (this.fruits.length < Jeu.NB_FRUITS) {
      const p = this.chercherPosition(50, p => Math.min(
        this.ecartInterface(p),
        this.joueur.distanceA(p) - 90,
        ...this.obstacles.map(o => p.dist(o.pos) - o.r - 50),
        ...this.ennemis.map(e => e.distanceA(p) - 90),
        ...this.fruits.map(f => p.dist(f.pos) - 70)));
      this.fruits.push(new Fruit(p.x, p.y));
    }
  }

  ajouterProie() {
    const p = this.chercherPosition(60, p => Math.min(
      this.ecartInterface(p),
      this.joueur.distanceA(p) - 220,
      ...this.obstacles.map(o => p.dist(o.pos) - o.r - 40),
      ...this.ennemis.map(e => e.distanceA(p) - 120)));
    const proie = new Proie(p.x, p.y);
    this.proies.push(proie);
    return proie;
  }

  ajouterBonus() {
    // le fantôme ne sert à rien sans rochers
    const noms = Object.keys(Bonus.TYPES).filter(n => n !== "fantome" || this.obstacles.length > 0);
    const p = this.chercherPosition(70, p => Math.min(
      this.ecartInterface(p),
      this.joueur.distanceA(p) - 160,
      ...this.obstacles.map(o => p.dist(o.pos) - o.r - 60),
      ...this.ennemis.map(e => e.distanceA(p) - 100),
      ...this.fruits.map(f => p.dist(f.pos) - 50)));
    this.bonus.push(new Bonus(p.x, p.y, random(noms)));
  }

  // ---------------- logique ----------------

  simuler(dt, souris) {
    if (this.etat === "PAUSE") return;
    this.fondu = Math.max(0, this.fondu - dt / 0.5);
    this.niveau.update(dt);
    this.particules.update(dt);

    if (this.etat === "MENU") this.simulerMenu(dt);
    else if (this.etat === "JEU") this.simulerPartie(dt, souris);
    else if (this.etat === "MORT") this.simulerMort(dt);
    else if (this.etat === "VICTOIRE") this.simulerVictoire(dt);
  }

  // au menu, les souris fuient les serpents du décor
  simulerMenu(dt) {
    this.decor.forEach(s => s.deplacer(dt));
    const tetes = this.decor.map(s => s.tete);
    this.proies.forEach(p => p.deplacer(dt, tetes, [], this.proies));
  }

  simulerPartie(dt, souris) {
    if (this.decompte > 0) {
      this.simulerDecompte(dt);
      return;
    }
    sons.musique(this.niveau.numero, dt);

    this.majBoost(dt);
    this.majEffets(dt);
    this.majReapparitions(dt);
    this.joueur.diriger(souris);
    this.joueur.update(dt);
    // après un choc encaissé par le bouclier, les rochers repoussent la tête
    if (this.invulnerable > 0) this.obstacles.forEach(o => o.repousser(this.joueur.tete));

    const ctx = {
      obstacles: this.obstacles, joueur: this.joueur, ennemis: this.ennemis,
      repas: [...this.fruits, ...this.proies],
      ralenti: this.effetActif("ralenti") ? 0.45 : 1,
      adherence: this.niveau.adherence
    };
    for (const e of this.ennemis) {
      e.comestible = e.longueur < this.joueur.longueur;
      e.deplacer(dt, ctx);
    }
    const tetes = [this.joueur.tete, ...this.ennemis.filter(e => e.inoffensif === 0).map(e => e.tete)];
    this.proies.forEach(p => p.deplacer(dt, tetes, this.obstacles, this.proies, this.niveau.adherence));
    if (this.effetActif("aimant")) this.attirerFruits();

    this.mangerFruits(dt);
    this.mangerProies();
    this.repasDesRivaux();
    this.majBonus(dt);
    if (this.fruitsManges >= this.niveau.objectif) {
      this.gagner();
      return;
    }
    this.verifierRenfort();
    this.devorerSerpents();
    const cause = this.collisionMortelle();
    if (cause) {
      if (this.effetActif("bouclier")) this.casserBouclier();
      else {
        this.causeMort = cause;
        this.mourir();
        return;
      }
    }
    this.majDanger(dt);
  }

  // boost demandé par le joueur (touche Espace)
  booster(souris) {
    if (this.etat !== "JEU" || this.decompte > 0) return;
    if (this.joueur.booster(souris)) {
      sons.boost();
      this.particules.eclat(this.joueur.pos.x, this.joueur.pos.y, "#7fe7ff", 20, 220);
    }
  }

  majBoost(dt) {
    const enRecharge = this.joueur.tempsRecharge > 0;
    this.joueur.majBoost(dt);
    if (enRecharge && this.joueur.tempsRecharge === 0) sons.boostPret();
    if (!this.joueur.enBoost) return;

    // sillage lumineux derrière la tête
    const t = this.joueur.tete;
    for (let i = 0; i < 2; i++) {
      this.particules.ajouter({
        genre: "rond", x: t.pos.x + random(-10, 10), y: t.pos.y + random(-10, 10),
        vx: -t.direction.x * random(60, 160), vy: -t.direction.y * random(60, 160),
        couleur: color("#7fe7ff"), taille: random(4, 9), duree: random(0.3, 0.6)
      });
    }
  }

  // durées des bonus actifs, invulnérabilité et combo
  majEffets(dt) {
    for (const nom of Object.keys(this.effets)) {
      if (this.effets[nom] === 0) continue;
      this.effets[nom] = Math.max(0, this.effets[nom] - dt);
      if (this.effets[nom] > 0) continue;
      sons.finBonus();
      // fin du fantôme : un court répit pour sortir d'un rocher
      if (nom === "fantome") this.invulnerable = Math.max(this.invulnerable, 1);
    }
    this.invulnerable = Math.max(0, this.invulnerable - dt);
    this.combo.temps = Math.max(0, this.combo.temps - dt);
    if (this.combo.temps === 0) this.combo.nombre = 0;
  }

  // ennemis et souris qui reviennent après avoir été mangés
  majReapparitions(dt) {
    for (const r of this.reapparitions) r.delai -= dt;
    const prets = this.reapparitions.filter(r => r.delai <= 0);
    this.reapparitions = this.reapparitions.filter(r => r.delai > 0);
    prets.forEach(r => r.creer());
  }

  simulerDecompte(dt) {
    const avant = Math.ceil(this.decompte);
    if (avant < this.bip) {
      this.bip = avant;
      sons.decompte(false);
    }
    this.decompte = Math.max(0, this.decompte - dt);
    if (this.decompte === 0) {
      sons.decompte(true);
      this.particules.texte(width / 2, height / 2, "C'est parti !", "#ffffff");
    }
  }

  // Un repas du joueur : le combo multiplie les points. Renvoie les points gagnés
  gagnerRepas(points, x, y, couleur) {
    this.combo.nombre = this.combo.temps > 0 ? this.combo.nombre + 1 : 1;
    this.combo.temps = Jeu.DUREE_COMBO;
    const multiplicateur = Math.min(this.combo.nombre, Jeu.COMBO_MAX);
    const total = points * multiplicateur;
    this.score += total;
    this.particules.texte(x, y - 20, "+" + total, couleur);
    if (multiplicateur > 1) {
      this.particules.texte(x, y - 46, "Combo ×" + multiplicateur, "#ffffff");
      sons.combo(multiplicateur);
    }
    return total;
  }

  attirerFruits() {
    const t = this.joueur.tete.pos;
    const d2 = Jeu.DISTANCE_AIMANT * Jeu.DISTANCE_AIMANT;
    for (const f of this.fruits) {
      const dx = f.pos.x - t.x;
      const dy = f.pos.y - t.y;
      if (dx * dx + dy * dy < d2) f.attirer(t);
    }
  }

  mangerFruits(dt) {
    this.fruits.forEach(f => f.update(dt));
    const tete = this.joueur.tete;
    const manges = this.fruits.filter(f => tete.pos.dist(f.pos) < tete.r + f.r);

    for (const f of manges) {
      this.gagnerRepas(f.type.points, f.pos.x, f.pos.y, f.type.couleur);
      this.fruitsManges++;
      this.joueur.grandir(f.type.anneaux);
      this.joueur.lancerOnde();
      this.particules.eclat(f.pos.x, f.pos.y, f.type.couleur, f.nom === "dore" ? 34 : 16);
      sons.manger(f.nom);
    }

    this.fruits = this.fruits.filter(f => !manges.includes(f) && !f.perime);
    this.completerFruits();
  }

  // une souris mangée revient ailleurs quelques secondes plus tard
  retirerProie(p) {
    this.proies = this.proies.filter(q => q !== p);
    this.reapparitions.push({ delai: 4, creer: () => this.ajouterProie() });
  }

  mangerProies() {
    const tete = this.joueur.tete;
    for (const p of [...this.proies]) {
      if (tete.pos.dist(p.pos) >= tete.r + p.r) continue;
      this.gagnerRepas(Proie.POINTS, p.pos.x, p.pos.y, "#f2b8c6");
      this.fruitsManges++;
      this.joueur.grandir(Proie.ANNEAUX);
      this.joueur.lancerOnde();
      this.particules.eclat(p.pos.x, p.pos.y, "#cbc3d4", 20);
      sons.proie();
      this.retirerProie(p);
    }
  }

  // le rival mange les fruits et les souris qu'il touche, et grandit
  repasDesRivaux() {
    for (const r of this.ennemis) {
      if (!(r instanceof SnakeRival) || r.inoffensif > 0) continue;
      const tete = r.tete;
      const fruits = this.fruits.filter(f => tete.pos.dist(f.pos) < tete.r + f.r);
      const proies = this.proies.filter(p => tete.pos.dist(p.pos) < tete.r + p.r);
      for (const f of fruits) {
        r.grandir(Math.min(f.type.anneaux, Jeu.RIVAL_MAX - r.longueur));
        this.particules.eclat(f.pos.x, f.pos.y, "#c77dff", 12);
      }
      for (const p of proies) {
        r.grandir(Math.min(Proie.ANNEAUX, Jeu.RIVAL_MAX - r.longueur));
        this.particules.eclat(p.pos.x, p.pos.y, "#c77dff", 12);
        this.retirerProie(p);
      }
      if (fruits.length + proies.length === 0) continue;
      r.lancerOnde();
      sons.vol();
      this.particules.texte(tete.pos.x, tete.pos.y - 24, "Volé !", "#c77dff");
      this.fruits = this.fruits.filter(f => !fruits.includes(f));
    }
    this.completerFruits();
  }

  // un bonus apparaît de temps en temps ; la tête le ramasse
  majBonus(dt) {
    this.bonus.forEach(b => b.update(dt));
    this.prochainBonus -= dt;
    if (this.prochainBonus <= 0 && this.bonus.length === 0) {
      this.ajouterBonus();
      this.prochainBonus = random(10, 14);
    }
    const tete = this.joueur.tete;
    for (const b of this.bonus) {
      if (tete.pos.dist(b.pos) >= tete.r + b.r) continue;
      this.effets[b.nom] = b.type.duree;
      sons.bonus();
      this.particules.eclat(b.pos.x, b.pos.y, b.type.couleur, 26, 220);
      this.particules.texte(b.pos.x, b.pos.y - 24, b.type.nom + " : " + b.type.texte, b.type.couleur);
    }
    this.bonus = this.bonus.filter(b => !b.perime && tete.pos.dist(b.pos) >= tete.r + b.r);
  }

  // au niveau 3 : un chasseur de plus et des ennemis plus rapides
  verifierRenfort() {
    const n = this.niveau;
    if (this.renfortVenu || n.renfortAu === null || this.fruitsManges < n.renfortAu) return;
    this.renfortVenu = true;
    this.ennemis.forEach(e => { e.vitesseBase = n.vitesseRenfort; });
    const renfort = this.ajouterEnnemi(SnakeChasseur, n.vitesseRenfort, n.anneauxRenfort);
    renfort.inoffensif = 2;
    this.particules.texte(width / 2, height * 0.3, "Un chasseur arrive !", "#ff8a5c");
  }

  // La tête du joueur touche un serpent plus court : il est dévoré
  devorerSerpents() {
    const tete = this.joueur.tete;
    const rayon = tete.r * 0.8;
    const devores = this.ennemis.filter(e =>
      e.inoffensif === 0 && e.longueur < this.joueur.longueur && e.touche(tete.pos, rayon));
    for (const e of devores) this.devorer(e);
  }

  devorer(e) {
    this.ennemis = this.ennemis.filter(x => x !== e);
    this.serpentsManges++;
    this.gagnerRepas(5 * e.longueur, e.pos.x, e.pos.y, "#7dff9b");
    this.particules.texte(e.pos.x, e.pos.y - 72, "Serpent dévoré !", "#7dff9b");
    this.joueur.grandir(3);
    this.joueur.lancerOnde();
    sons.devorer();

    // le corps éclate et laisse des fruits, qui disparaissent après 7 s
    const elements = [e.tete, ...e.anneaux];
    elements.forEach((a, i) => {
      if (i % 3 === 0) this.particules.eclat(a.pos.x, a.pos.y, e.couleurAnneau(Math.max(0, i - 1)), 4, 140);
    });
    const nbFruits = Math.min(8, Math.ceil(e.longueur / 6));
    for (let i = 0; i < nbFruits; i++) {
      const a = elements[Math.floor((i + 0.5) * elements.length / nbFruits)];
      const f = new Fruit(a.pos.x, a.pos.y, "commun", 7);
      f.pos.x = constrain(f.pos.x, f.r, width - f.r);
      f.pos.y = constrain(f.pos.y, f.r, height - f.r);
      this.obstacles.forEach(o => o.repousser(f));
      this.fruits.push(f);
    }

    // il revient plus tard : le rival à sa taille de départ, les autres plus longs que le joueur
    const Classe = e.constructor;
    const vitesse = e.vitesseBase;
    const rival = e instanceof SnakeRival;
    this.reapparitions.push({
      delai: rival ? 6 : 5,
      creer: () => {
        const anneaux = rival ? this.niveau.anneauxRival
          : Math.max(this.niveau.anneauxEnnemis, this.joueur.longueur + 5);
        this.ajouterEnnemi(Classe, vitesse, anneaux).inoffensif = 2;
        if (!rival) this.particules.texte(width / 2, height * 0.3, "Un serpent plus grand arrive !", "#ff8a5c");
      }
    });
  }

  // le bouclier encaisse le choc ; un court répit permet de s'éloigner
  casserBouclier() {
    this.effets.bouclier = 0;
    this.invulnerable = 1.5;
    sons.bouclierCasse();
    const t = this.joueur.tete.pos;
    this.particules.eclat(t.x, t.y, "#4cc9f0", 30, 260);
    this.particules.texte(t.x, t.y - 30, "Bouclier brisé !", "#4cc9f0");
  }

  // Renvoie la cause de la mort (texte de l'écran de fin), ou null
  collisionMortelle() {
    if (this.invulnerable > 0) return null;
    const tete = this.joueur.tete;
    // un peu de tolérance en faveur du joueur
    const rayon = tete.r * 0.8;
    if (!this.effetActif("fantome") && this.obstacles.some(o => o.pos.dist(tete.pos) < o.r + rayon)) {
      return "Votre tête a heurté un rocher.";
    }
    // seuls les serpents au moins aussi longs que le joueur sont dangereux
    for (const e of this.ennemis) {
      if (e.inoffensif > 0 || e.longueur < this.joueur.longueur) continue;
      const [le, du] = e instanceof SnakeRival ? ["le rival", "du rival"]
        : e instanceof SnakeChasseur ? ["un chasseur", "d'un chasseur"] : ["le grand serpent", "du grand serpent"];
      if (e.touche(tete.pos, rayon)) return "Vous avez foncé dans " + le + " (" + e.longueur + " anneaux).";
      if (e.mortelSurLeCorps && this.joueur.touche(e.pos, e.r * 0.8)) {
        return "La tête " + du + " (" + e.longueur + " anneaux) a touché votre corps.";
      }
    }
    return null;
  }

  // proximité des chasseurs dangereux : halo et alerte sonore
  majDanger(dt) {
    const distances = this.ennemis
      .filter(e => e instanceof SnakeChasseur && e.inoffensif === 0 && !e.comestible)
      .map(e => e.pos.dist(this.joueur.pos));
    const d = Math.min(Infinity, ...distances);
    const cible = constrain(1 - d / Jeu.DISTANCE_HALO, 0, 1);
    this.danger = lerp(this.danger, cible, 0.1);

    this.tempsAlerte = Math.max(0, this.tempsAlerte - dt);
    if (d < Jeu.DISTANCE_ALERTE && this.tempsAlerte === 0) {
      this.tempsAlerte = 1;
      sons.alerte();
    }
  }

  // les éléments du serpent explosent un par un, depuis la tête
  simulerMort(dt) {
    this.tempsFin += dt;
    this.danger = lerp(this.danger, 0, 0.05);
    const total = this.longueurFinale + 1;
    const duree = Math.min(1.5, total * 0.05);
    const doitRester = Math.ceil(total * (1 - constrain(this.tempsFin / duree, 0, 1)));

    while (this.resteAExploser > doitRester) {
      const indice = total - this.resteAExploser;
      const e = indice === 0 ? this.joueur.tete : this.joueur.anneaux[indice - 1];
      const c = indice === 0 ? this.joueur.couleur1 : this.joueur.couleurAnneau(indice - 1);
      this.particules.eclat(e.pos.x, e.pos.y, c, 7, 140);
      this.resteAExploser--;
    }
    this.montrerFin(duree + 0.5, "MORT");
  }

  simulerVictoire(dt) {
    this.tempsFin += dt;
    this.danger = lerp(this.danger, 0, 0.05);
    if (this.tempsFin < 3) this.particules.confettis(2);
    this.montrerFin(1, "VICTOIRE");
  }

  montrerFin(delai, etat) {
    if (this.ecranAffiche || this.tempsFin < delai) return;
    this.ecranAffiche = true;
    this.ecrans.montrer(etat);
  }

  // la fenêtre a changé de taille : on ramène les éléments dans l'écran
  redimensionner() {
    for (const e of [...this.fruits, ...this.obstacles, ...this.proies, ...this.bonus]) {
      e.pos.x = constrain(e.pos.x, e.r, Math.max(e.r, width - e.r));
      e.pos.y = constrain(e.pos.y, e.r, Math.max(e.r, height - e.r));
    }
    for (const b of this.bonus) b.ancre.set(b.pos);
  }

  // ---------------- affichage ----------------

  dessiner(souris) {
    this.niveau.show();
    if (this.etat === "MENU") {
      this.proies.forEach(p => p.show());
      this.decor.forEach(s => s.show());
    } else {
      this.obstacles.forEach(o => o.show());
      this.fruits.forEach(f => f.show());
      this.bonus.forEach(b => b.show());
      this.proies.forEach(p => p.show());
      this.ennemis.forEach(e => e.show());
      this.dessinerJoueur(souris);
    }
    this.particules.show();
    if (this.etat !== "MENU") {
      this.dessinerHalo();
      this.dessinerHUD();
      this.dessinerEffets();
      this.dessinerCombo();
    }
    if (this.etat === "JEU" && this.decompte > 0) this.dessinerDecompte();

    if (this.fondu > 0) {
      push();
      noStroke();
      fill(0, 255 * this.fondu);
      rect(0, 0, width, height);
      pop();
    }
  }

  dessinerJoueur(souris) {
    if (this.etat === "MORT") {
      this.dessinerReste();
      return;
    }
    const t = this.joueur.tete.pos;
    const temps = this.niveau.temps;
    if (this.effetActif("aimant")) {
      // champ de l'aimant
      push();
      noFill();
      stroke(255, 92, 138, 50 + 30 * sin(temps * 6));
      strokeWeight(2);
      drawingContext.setLineDash([8, 10]);
      circle(t.x, t.y, Jeu.DISTANCE_AIMANT * 2);
      pop();
    }

    // fantôme : serpent translucide ; répit : il clignote
    const clignote = this.invulnerable > 0 && Math.floor(temps * 12) % 2 === 0;
    push();
    if (this.effetActif("fantome")) drawingContext.globalAlpha = 0.45;
    if (clignote) drawingContext.globalAlpha = 0.3;
    this.joueur.show();
    pop();

    if (this.effetActif("bouclier")) {
      push();
      noStroke();
      fill(76, 201, 240, 45);
      circle(t.x, t.y, this.joueur.tete.r * 3.6);
      noFill();
      stroke(76, 201, 240, 200);
      strokeWeight(3);
      circle(t.x, t.y, this.joueur.tete.r * 3.6 + 2 * sin(temps * 8));
      pop();
    }

    if (this.etat === "JEU") {
      // repère à la position de la souris
      push();
      noFill();
      stroke(255, 255, 255, 140);
      strokeWeight(2);
      circle(souris.x, souris.y, 16 + 3 * sin(temps * 5));
      pop();
    }
  }

  // ce qui n'a pas encore explosé
  dessinerReste() {
    const debut = this.longueurFinale + 1 - this.resteAExploser;
    push();
    noStroke();
    for (let i = this.longueurFinale; i >= Math.max(1, debut); i--) {
      const a = this.joueur.anneaux[i - 1];
      fill(this.joueur.couleurAnneau(i - 1));
      circle(a.pos.x, a.pos.y, a.r * 2);
    }
    pop();
  }

  // bords rouges quand un chasseur est proche
  dessinerHalo() {
    if (this.danger < 0.02) return;
    const ctx = drawingContext;
    const rayon = Math.hypot(width, height) / 2;
    const g = ctx.createRadialGradient(width / 2, height / 2, rayon * 0.55, width / 2, height / 2, rayon);
    g.addColorStop(0, "rgba(255, 30, 30, 0)");
    g.addColorStop(1, `rgba(255, 30, 30, ${0.6 * this.danger})`);
    push();
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
    pop();
  }

  dessinerHUD() {
    const n = this.niveau;
    push();
    noStroke();
    fill(0, 0, 0, 110);
    rect(Jeu.HUD.x, Jeu.HUD.y, Jeu.HUD.l, Jeu.HUD.h, 12);

    fill(255);
    textAlign(LEFT, TOP);
    textStyle(BOLD);
    textSize(16);
    text("Niveau " + n.numero + " : " + n.nom, 26, 24);
    textSize(24);
    text(this.score, 26, 46);
    textStyle(NORMAL);
    textSize(13);
    text("Meilleur : " + Math.max(this.score, this.meilleur(n.numero)), 120, 54);
    text("Longueur : " + this.joueurLongueur, 26, 78);
    textAlign(RIGHT, TOP);
    text("Repas : " + this.fruitsManges + " / " + n.objectif, 248, 78);

    // barre de progression
    fill(255, 255, 255, 60);
    rect(26, 100, 222, 10, 5);
    fill(n.lueur);
    rect(26, 100, 222 * constrain(this.fruitsManges / n.objectif, 0, 1), 10, 5);

    // jauge du boost
    const charge = this.joueur.chargeBoost;
    const pret = charge >= 1;
    fill(pret ? "#7fe7ff" : "#b8c4d6");
    textAlign(LEFT, TOP);
    textSize(12);
    text(pret ? "Boost prêt (Espace)" : "Boost en recharge", 26, 120);
    fill(255, 255, 255, 60);
    rect(150, 122, 98, 8, 4);
    fill(pret ? "#7fe7ff" : "#5d8fb0");
    rect(150, 122, 98 * charge, 8, 4);
    pop();
  }

  // bonus actifs, sous le cadre du score
  dessinerEffets() {
    const actifs = Object.keys(this.effets).filter(nom => this.effets[nom] > 0);
    push();
    actifs.forEach((nom, i) => {
      const t = Bonus.TYPES[nom];
      const x = Jeu.HUD.x + i * 62;
      const y = Jeu.HUD.y + Jeu.HUD.h + 8;
      noStroke();
      fill(0, 0, 0, 120);
      rect(x, y, 56, 30, 8);
      textAlign(LEFT, CENTER);
      textSize(15);
      fill(255);
      text(t.icone, x + 6, y + 13);
      fill(255, 255, 255, 60);
      rect(x + 28, y + 12, 22, 5, 2);
      fill(t.couleur);
      rect(x + 28, y + 12, 22 * this.effets[nom] / t.duree, 5, 2);
    });
    pop();
  }

  // combo en cours, en haut au centre
  dessinerCombo() {
    if (this.combo.nombre < 2 || this.etat !== "JEU") return;
    const m = Math.min(this.combo.nombre, Jeu.COMBO_MAX);
    push();
    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    textSize(26 + m * 3);
    fill(255, 210, 63);
    text("Combo ×" + m, width / 2, 34);
    noStroke();
    fill(255, 255, 255, 60);
    rect(width / 2 - 60, 58, 120, 6, 3);
    fill(255, 210, 63);
    rect(width / 2 - 60, 58, 120 * this.combo.temps / Jeu.DUREE_COMBO, 6, 3);
    pop();
  }

  dessinerDecompte() {
    const chiffre = Math.ceil(this.decompte);
    const t = chiffre - this.decompte; // 0 -> 1 pendant chaque seconde
    push();
    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    textSize(150 - 60 * t);
    fill(255, 255, 255, 255 * (1 - t * 0.7));
    text(chiffre, width / 2, height / 2);
    textSize(18);
    fill(255, 255, 255, 200);
    text("Suivez le curseur et prenez " + this.niveau.objectif + " repas (fruits ou souris)  ·  Espace : boost",
      width / 2, height / 2 + 110);
    textSize(15);
    fill(255, 255, 255, 170);
    text("Chiffre vert : vous pouvez dévorer ce serpent  ·  Chiffre rouge : fuyez-le",
      width / 2, height / 2 + 140);
    if (this.niveau.adherence < 1) {
      fill("#bfe6ff");
      text("Attention : le sol glisse !", width / 2, height / 2 + 166);
    }
    pop();
  }
}
