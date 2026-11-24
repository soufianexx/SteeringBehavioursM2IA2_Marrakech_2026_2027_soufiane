/*
  Jeu : machine à états et règles.
  simuler(dt, souris) fait avancer la logique, dessiner(souris) affiche.
*/
class Jeu {
  static NB_FRUITS = 5;
  static DISTANCE_ALERTE = 200;
  static DISTANCE_HALO = 260;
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
    this.particules = new Particules();
    this.score = 0;
    this.fruitsManges = 0;
    this.record = false;

    this.panneau = new PanneauReglages(() => {
      const enCours = this.etat === "JEU" || this.etat === "PAUSE";
      if (enCours) this.joueur.changerLongueur(reglages.nbAnneaux);
    });
    this.ecrans = new Ecrans(this);
    this.allerAuMenu();
  }

  get joueurLongueur() { return this.joueur ? this.longueurFinale ?? this.joueur.longueur : 0; }

  // ---------------- états ----------------

  allerAuMenu() {
    this.etat = "MENU";
    this.fondu = 1;
    this.joueur = null;
    this.ennemis = [];
    this.obstacles = [];
    this.fruits = [];
    this.particules = new Particules();
    this.niveau = new Niveau(this.choix);
    // serpents décoratifs
    this.decor = [
      new SnakeErrant(width * 0.2, height * 0.3, 40, 3, { r: 18, couleur1: "#9dffcf", couleur2: "#1f7bff" }),
      new SnakeErrant(width * 0.8, height * 0.7, 25, 2.5, { r: 15, couleur1: "#ffd166", couleur2: "#b5179e" })
    ];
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
    this.record = false;
    this.longueurFinale = undefined;
    this.renfortVenu = false;
    this.tempsAlerte = 0;
    this.danger = 0;
    this.decor = [];
    this.particules = new Particules();

    this.joueur = new SnakeJoueur(width * 0.28, height / 2);
    this.placerObstacles();
    this.ennemis = [];
    for (let i = 0; i < this.niveau.errants; i++) this.ajouterEnnemi(SnakeErrant);
    for (let i = 0; i < this.niveau.chasseurs; i++) this.ajouterEnnemi(SnakeChasseur);
    this.fruits = [];
    this.completerFruits();
    // déjà visibles pendant le décompte
    this.fruits.forEach(f => { f.age = 0.4; });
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

  ajouterEnnemi(Classe, vitesse = this.niveau.vitesse) {
    const p = this.chercherPosition(120, p => Math.min(
      p.dist(this.joueur.pos) - 400,
      this.joueur.distanceA(p) - 150,
      // ni la tête ni le corps (aligné à sa gauche) sur un rocher
      ...this.obstacles.map(o => Math.min(...[0, 50, 100, 150].map(recul =>
        createVector(p.x - recul, p.y).dist(o.pos))) - o.r - 45),
      ...this.ennemis.map(e => e.distanceA(p) - 150)));
    const ennemi = new Classe(p.x, p.y, this.niveau.anneauxEnnemis, vitesse);
    this.ennemis.push(ennemi);
    return ennemi;
  }

  completerFruits() {
    while (this.fruits.length < Jeu.NB_FRUITS) {
      const p = this.chercherPosition(50, p => Math.min(
        this.panneau.distance(p) - 40,
        // pas sous le score, en haut à gauche
        Math.max(p.x - Jeu.HUD.x - Jeu.HUD.l, p.y - Jeu.HUD.y - Jeu.HUD.h) - 30,
        this.joueur.distanceA(p) - 90,
        ...this.obstacles.map(o => p.dist(o.pos) - o.r - 50),
        ...this.ennemis.map(e => e.distanceA(p) - 90),
        ...this.fruits.map(f => p.dist(f.pos) - 70)));
      this.fruits.push(new Fruit(p.x, p.y));
    }
  }

  // ---------------- logique ----------------

  simuler(dt, souris) {
    if (this.etat === "PAUSE") return;
    this.fondu = Math.max(0, this.fondu - dt / 0.5);
    this.niveau.update(dt);
    this.particules.update(dt);

    if (this.etat === "MENU") this.decor.forEach(s => s.deplacer(dt, [], null, []));
    else if (this.etat === "JEU") this.simulerPartie(dt, souris);
    else if (this.etat === "MORT") this.simulerMort(dt);
    else if (this.etat === "VICTOIRE") this.simulerVictoire(dt);
  }

  simulerPartie(dt, souris) {
    if (this.decompte > 0) {
      this.simulerDecompte(dt);
      return;
    }
    sons.musique(this.niveau.numero, dt);

    this.majBoost(dt);
    this.joueur.diriger(souris);
    this.joueur.update(dt);
    this.ennemis.forEach(e => e.deplacer(dt, this.obstacles, this.joueur, this.ennemis));

    this.mangerFruits(dt);
    if (this.fruitsManges >= this.niveau.objectif) {
      this.gagner();
      return;
    }
    this.verifierRenfort();
    if (this.collisionMortelle()) {
      this.mourir();
      return;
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

  mangerFruits(dt) {
    this.fruits.forEach(f => f.update(dt));
    const tete = this.joueur.tete;
    const manges = this.fruits.filter(f => tete.pos.dist(f.pos) < tete.r + f.r);

    for (const f of manges) {
      this.score += f.type.points;
      this.fruitsManges++;
      this.joueur.grandir(f.type.anneaux);
      this.joueur.lancerOnde();
      this.particules.eclat(f.pos.x, f.pos.y, f.type.couleur, f.nom === "dore" ? 34 : 16);
      this.particules.texte(f.pos.x, f.pos.y - 20, "+" + f.type.points, f.type.couleur);
      sons.manger(f.nom);
    }

    this.fruits = this.fruits.filter(f => !manges.includes(f) && !f.perime);
    this.completerFruits();
  }

  // au niveau 3 : un chasseur de plus et des ennemis plus rapides
  verifierRenfort() {
    const n = this.niveau;
    if (this.renfortVenu || n.renfortAu === null || this.fruitsManges < n.renfortAu) return;
    this.renfortVenu = true;
    this.ennemis.forEach(e => { e.tete.maxSpeed = n.vitesseRenfort; });
    const renfort = this.ajouterEnnemi(SnakeChasseur, n.vitesseRenfort);
    renfort.inoffensif = 2;
    this.particules.texte(width / 2, height * 0.3, "Un chasseur arrive !", "#ff8a5c");
  }

  collisionMortelle() {
    const tete = this.joueur.tete;
    // un peu de tolérance en faveur du joueur
    const rayon = tete.r * 0.8;
    if (this.obstacles.some(o => o.pos.dist(tete.pos) < o.r + rayon)) return true;
    return this.ennemis.some(e => e.inoffensif === 0 && (
      e.touche(tete.pos, rayon)
      || (e.mortelSurLeCorps && this.joueur.touche(e.pos, e.r * 0.8))));
  }

  // proximité des chasseurs : halo et alerte sonore
  majDanger(dt) {
    const distances = this.ennemis
      .filter(e => e instanceof SnakeChasseur && e.inoffensif === 0)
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
    for (const e of [...this.fruits, ...this.obstacles]) {
      e.pos.x = constrain(e.pos.x, e.r, Math.max(e.r, width - e.r));
      e.pos.y = constrain(e.pos.y, e.r, Math.max(e.r, height - e.r));
    }
  }

  // ---------------- affichage ----------------

  dessiner(souris) {
    this.niveau.show();
    if (this.etat === "MENU") {
      this.decor.forEach(s => s.show());
    } else {
      this.obstacles.forEach(o => o.show());
      this.fruits.forEach(f => f.show());
      this.ennemis.forEach(e => e.show());
      this.dessinerJoueur(souris);
    }
    this.particules.show();
    if (this.etat !== "MENU") {
      this.dessinerHalo();
      this.dessinerHUD();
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
    this.joueur.show();
    if (this.etat === "JEU") {
      // repère à la position de la souris
      push();
      noFill();
      stroke(255, 255, 255, 140);
      strokeWeight(2);
      circle(souris.x, souris.y, 16 + 3 * sin(this.niveau.temps * 5));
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
    text("Fruits : " + this.fruitsManges + " / " + n.objectif, 248, 78);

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
    text("Suivez la souris et mangez " + this.niveau.objectif + " fruits  ·  Espace : boost",
      width / 2, height / 2 + 110);
    pop();
  }
}
