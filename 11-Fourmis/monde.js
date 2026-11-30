/*
  Monde : toutes les entités et les règles du jeu, sans interface.
  pas() fait avancer la simulation d'une frame. On peut donc l'accélérer, ou entraîner le réseau sans affichage.
  Les événements (sons, effets, messages) sont transmis à this.ecouteur.
*/
class Monde {
  static LARGEUR = 2600;
  static HAUTEUR = 1700;
  static MAX_FOURMIS = 150;
  static PORTIONS_PAR_NAISSANCE = 4;

  constructor(numero, cerveau, avecJoueur = false) {
    this.largeur = Monde.LARGEUR;
    this.hauteur = Monde.HAUTEUR;
    this.terrain = new Terrain(numero, this.largeur, this.hauteur);
    this.cerveau = cerveau;
    this.ecouteur = null;
    this.tick = 0;

    this.score = 0;
    this.recolte = 0;
    this.recolteJoueur = 0;
    this.trouvees = 0;
    this.morts = 0;
    this.naissances = 0;
    this.araigneesTuees = 0;

    this.nid = new Nid(this.largeur * 0.5, this.hauteur * 0.52);
    this.fourmis = [];
    this.nourritures = [];
    this.obstacles = [];
    this.predateurs = [];
    this.pistes = [];
    this.alertes = [];
    this.lucioles = [];
    this.delaiNourriture = 0;
    this.delaiAraignee = 0;
    this.delaiScarabee = 0;

    const def = this.terrain.def;
    for (let i = 0; i < def.obstacles; i++) this.placerObstacle();
    for (let i = 0; i < reglages.nbNourritures; i++) this.placerNourriture();
    for (let i = 0; i < 26; i++) this.lucioles.push(new Luciole(random(this.largeur), random(this.hauteur)));

    this.joueur = null;
    if (avecJoueur) {
      this.joueur = new FourmiJoueur(this.nid.pos.x, this.nid.pos.y + 70);
      this.fourmis.push(this.joueur);
    }
    this.ajusterFourmis(reglages.nbFourmis);
    this.maintenirPredateurs(true);
  }

  get ouvrieres() { return this.fourmis.filter(f => f !== this.joueur); }

  evenement(type, entite, valeur) {
    if (this.ecouteur) this.ecouteur(type, entite, valeur);
  }

  // ---------------- placement ----------------

  // Position où toutes les marges sont positives (ou la meilleure trouvée)
  chercherPosition(marge, ecart, essais = 300) {
    let meilleure = null;
    let record = -Infinity;
    for (let i = 0; i < essais; i++) {
      const p = createVector(random(marge, this.largeur - marge), random(marge, this.hauteur - marge));
      const e = ecart(p);
      if (e >= 0) return p;
      if (e > record) {
        record = e;
        meilleure = p;
      }
    }
    return meilleure;
  }

  ecartObstacles(p, marge) {
    let e = Infinity;
    for (const o of this.obstacles) e = Math.min(e, p.dist(o.pos) - o.r - marge);
    return e;
  }

  placerObstacle() {
    const r = random(22, 58);
    const p = this.chercherPosition(r + 60, p => Math.min(
      p.dist(this.nid.pos) - 190 - r,
      this.ecartObstacles(p, r + 55)));
    this.obstacles.push(new Obstacle(p.x, p.y, r));
  }

  placerNourriture() {
    const p = this.chercherPosition(90, p => Math.min(
      p.dist(this.nid.pos) - 380,
      this.ecartObstacles(p, 45),
      ...this.nourritures.map(n => p.dist(n.pos) - 220)));
    this.ajouterNourriture(p.x, p.y, Math.floor(random(14, 30)));
  }

  ajouterNourriture(x, y, quantite, genre) {
    const n = new Nourriture(x, y, quantite, genre);
    this.nourritures.push(n);
    return n;
  }

  ajouterObstacle(x, y, r = random(25, 50)) {
    this.obstacles.push(new Obstacle(x, y, r));
  }

  // loin du nid, et hors de vue du joueur
  positionPredateur(distance) {
    return this.chercherPosition(120, p => Math.min(
      p.dist(this.nid.pos) - distance,
      this.joueur ? p.dist(this.joueur.pos) - 600 : 0,
      this.ecartObstacles(p, 40)));
  }

  ajouterAraignee(x, y) {
    if (x === undefined) ({ x, y } = this.positionPredateur(650));
    const a = new Araignee(x, y);
    this.predateurs.push(a);
    return a;
  }

  ajouterScarabee() {
    const p = this.positionPredateur(500);
    this.predateurs.push(new Scarabee(p.x, p.y, this));
  }

  compter(Classe) {
    return this.predateurs.filter(p => p instanceof Classe).length;
  }

  // le nombre de prédateurs suit les curseurs ; une araignée tuée revient après un délai
  maintenirPredateurs(immediat = false) {
    if (this.delaiAraignee > 0) this.delaiAraignee--;
    if (this.delaiScarabee > 0) this.delaiScarabee--;
    const araignees = this.compter(Araignee);
    if (araignees > reglages.nbAraignees) this.retirerPredateur(Araignee);
    else if (araignees < reglages.nbAraignees && (immediat || this.delaiAraignee === 0)) {
      this.ajouterAraignee();
      this.delaiAraignee = immediat ? 0 : 240;
      if (araignees + 1 < reglages.nbAraignees && immediat) return this.maintenirPredateurs(true);
    }
    const scarabees = this.compter(Scarabee);
    if (scarabees > reglages.nbScarabees) this.retirerPredateur(Scarabee);
    else if (scarabees < reglages.nbScarabees && (immediat || this.delaiScarabee === 0)) {
      this.ajouterScarabee();
      this.delaiScarabee = immediat ? 0 : 240;
      if (immediat) this.maintenirPredateurs(true);
    }
  }

  retirerPredateur(Classe) {
    const i = this.predateurs.findIndex(p => p instanceof Classe);
    if (i >= 0) this.predateurs.splice(i, 1);
  }

  // Ajoute ou retire des ouvrières (on retire celles qui ont le moins de points)
  ajusterFourmis(nombre) {
    nombre = Math.max(0, Math.min(Monde.MAX_FOURMIS, nombre));
    let ouvrieres = this.ouvrieres;
    while (ouvrieres.length < nombre) {
      this.ajouterFourmi();
      ouvrieres.length++;
    }
    if (ouvrieres.length > nombre) {
      const retirees = new Set(this.ouvrieres.filter(f => !f.guide)
        .sort((a, b) => a.points - b.points).slice(0, ouvrieres.length - nombre));
      this.fourmis = this.fourmis.filter(f => !retirees.has(f));
    }
  }

  ajouterFourmi() {
    const a = random(TWO_PI);
    const d = random(10, 40);
    const f = new Fourmi(this.nid.pos.x + Math.cos(a) * d, this.nid.pos.y + Math.sin(a) * d);
    f.vel.set(Math.cos(a), Math.sin(a));
    this.fourmis.push(f);
    return f;
  }

  ajouterAlerte(x, y, force = 1) {
    if (this.alertes.length > 260) return;
    const a = new Pheromone(x, y, "rouge", 6);
    a.force = force;
    this.alertes.push(a);
    this.evenement("alerte", a);
  }

  // ---------------- simulation ----------------

  pas() {
    this.tick++;
    this.evaporer();

    const fourmis = this.fourmis;
    for (const f of fourmis) f.percevoirVoisins(fourmis);
    for (const f of fourmis) {
      if ((this.tick + f.id) % Fourmi.PERIODE === 0) f.decider(this);
      f.applyBehaviors(this);
    }
    for (const p of this.predateurs) p.applyBehaviors(this);

    for (const f of fourmis) {
      f.update();
      f.empecherPenetration(this.obstacles);
      f.deposerPheromones(this);
      this.interagir(f);
    }
    for (const p of this.predateurs) {
      p.update();
      p.empecherPenetration(this.obstacles);
      p.agir(this);
    }
    for (const l of this.lucioles) {
      l.applyBehaviors(this);
      l.update();
    }
    this.nid.update();
    for (const n of this.nourritures) n.update();

    this.nettoyer();
    if (this.tick % 2 === 0) this.cerveau.apprendre();
    if (this.tick % 60 === 0) this.attribuerRangs();
    if (this.tick % 180 === 0) this.cerveau.echantillonner();
  }

  evaporer() {
    for (const p of this.pistes) p.update();
    const manuelle = this.joueur ? this.joueur.pisteManuelle : null;
    this.pistes = this.pistes.filter(p => p.gouttes.length > 0 || p === manuelle);
    for (const a of this.alertes) a.evaporer();
    this.alertes = this.alertes.filter(a => !a.finie);
  }

  nettoyer() {
    if (this.fourmis.some(f => !f.vivante)) this.fourmis = this.fourmis.filter(f => f.vivante);
    if (this.predateurs.some(p => !p.vivante)) this.predateurs = this.predateurs.filter(p => p.vivante);
    if (this.nourritures.some(n => n.quantite <= 0)) this.nourritures = this.nourritures.filter(n => n.quantite > 0);

    // une nouvelle réserve remplace celle qui est épuisée
    const grandes = this.nourritures.filter(n => !n.petite).length;
    if (grandes < reglages.nbNourritures) {
      if (this.delaiNourriture <= 0) {
        this.placerNourriture();
        this.delaiNourriture = 200;
      } else this.delaiNourriture--;
    } else if (grandes > reglages.nbNourritures) {
      // le curseur a baissé : on retire la plus petite réserve
      const i = this.nourritures.reduce((k, n, j) => !n.petite && (k < 0 || n.quantite < this.nourritures[k].quantite) ? j : k, -1);
      this.nourritures.splice(i, 1);
    }
    this.maintenirPredateurs();
  }

  // ramassage au contact, dépôt au nid
  interagir(f) {
    if (!f.vivante || f.etourdie > 0) return;
    if (!f.charge) {
      for (const n of this.nourritures) {
        if (n.quantite <= 0) continue;
        const contact = n.r + 4;
        if (f.distance2(n.pos) < contact * contact) return this.ramasser(f, n);
      }
    } else if (f.distance2(this.nid.pos) < this.nid.r * this.nid.r) {
      this.deposer(f);
    }
  }

  ramasser(f, n) {
    n.quantite--;
    f.charge = n.couleur;
    f.genreCharge = n.genre;
    f.recompense += 1;
    f.points += 10;
    this.score += 10;
    this.trouvees++;
    f.derniereGoutte = null;
    if (n.piste && n.piste.vivante && n.piste.nourriture === n) {
      f.piste = n.piste;
    } else {
      // première trouvaille : cette fourmi trace une nouvelle piste
      f.piste = new Piste(n);
      f.piste.auteur = f;
      f.piste.ajouter(f.pos.x, f.pos.y, f.estLeader ? 1.8 : 1);
      n.piste = f.piste;
      this.pistes.push(f.piste);
      this.evenement("decouverte", f, n);
    }
    this.evenement("trouve", f, n);
  }

  deposer(f) {
    f.charge = null;
    f.recompense += 2.5;
    f.points += 25;
    this.score += 25;
    this.recolte++;
    if (f.piste && f.piste.auteur === f && !f.piste.complete) {
      f.piste.ajouter(this.nid.pos.x, this.nid.pos.y, 1);
      f.piste.complete = true;
      this.evenement("pisteComplete", f, f.piste);
    }
    f.piste = null;
    // portion rapportée par le joueur ou une fourmi de son escouade (elle reste dans l'escouade)
    if (f === this.joueur || f.guide) this.recolteJoueur++;
    this.nid.illuminer();
    this.evenement("depot", f);
    if (this.recolte % Monde.PORTIONS_PAR_NAISSANCE === 0 && this.fourmis.length < Monde.MAX_FOURMIS) {
      const bebe = this.ajouterFourmi();
      this.naissances++;
      this.evenement("naissance", bebe);
    }
  }

  // morsure d'araignée : le joueur perd une vie, une ouvrière meurt
  mordre(f, araignee) {
    if (f === this.joueur) {
      if (f.invulnerable > 0 || f.vies <= 0) return;
      f.vies--;
      f.invulnerable = 150;
      f.etourdie = 18;
      f.applyForce(createVector(f.pos.x - araignee.pos.x, f.pos.y - araignee.pos.y).setMag(5));
      this.ajouterAlerte(f.pos.x, f.pos.y);
      this.evenement(f.vies > 0 ? "blessure" : "joueurMort", f);
      return;
    }
    f.vivante = false;
    this.morts++;
    if (f.etatPrecedent) {
      this.cerveau.memoriser(f.etatPrecedent, f.action, f.recompense - 3, f.etatActuel || f.etatPrecedent, true);
    }
    if (f.piste && f.piste.auteur === f) f.piste.auteur = null;
    this.ajouterAlerte(f.pos.x, f.pos.y, 1);
    this.evenement("mort", f, araignee);
  }

  // choc de scarabée : la fourmi lâche sa portion
  bousculer(f) {
    if (f.charge) {
      const n = this.ajouterNourriture(f.pos.x, f.pos.y, 1, f.genreCharge || "graine");
      n.petite = true;
      f.charge = null;
      f.piste = null;
      f.recompense -= 0.3;
    }
    this.evenement("bouscule", f);
  }

  tuerPredateur(p) {
    p.vivante = false;
    this.araigneesTuees++;
    this.score += 150;
    this.delaiAraignee = 1200;
    const n = this.ajouterNourriture(p.pos.x, p.pos.y, 16, "proie");
    n.petite = true;
    this.evenement("predateurMort", p);
  }

  // promotions : éclaireuse, puis leader (une pour 12 fourmis au plus)
  attribuerRangs() {
    const ouvrieres = this.ouvrieres.sort((a, b) => b.points - a.points);
    const max = Math.max(1, Math.floor(ouvrieres.length / 12));
    let leaders = ouvrieres.filter(f => f.rang === "leader").length;
    for (const f of ouvrieres) {
      if (f.rang !== "leader" && f.points >= Fourmi.SEUIL_LEADER && leaders < max) {
        f.rang = "leader";
        leaders++;
        this.evenement("promotion", f, "leader");
      } else if (f.rang === "ouvriere" && f.points >= Fourmi.SEUIL_ECLAIREUSE) {
        f.rang = "eclaireuse";
        this.evenement("promotion", f, "eclaireuse");
      }
    }
  }

  // nombre de fourmis par rang
  rangs() {
    const n = { ouvriere: 0, eclaireuse: 0, leader: 0 };
    for (const f of this.ouvrieres) n[f.rang]++;
    return n;
  }

  // ---------------- outils du mode observation ----------------

  // retire l'objet le plus proche du point (gomme)
  effacer(x, y) {
    const p = createVector(x, y);
    const listes = [this.predateurs, this.nourritures, this.obstacles];
    for (const liste of listes) {
      const i = liste.findIndex(o => p.dist(o.pos) < o.r + 20);
      if (i < 0) continue;
      const [o] = liste.splice(i, 1);
      if (o instanceof Araignee) reglages.nbAraignees = this.compter(Araignee);
      if (o instanceof Scarabee) reglages.nbScarabees = this.compter(Scarabee);
      return o;
    }
    return null;
  }

  // fourmi la plus proche d'un point, dans un rayon
  fourmiProche(x, y, rayon) {
    let choix = null;
    let d2 = rayon * rayon;
    for (const f of this.fourmis) {
      const d = (f.pos.x - x) ** 2 + (f.pos.y - y) ** 2;
      if (d < d2) {
        d2 = d;
        choix = f;
      }
    }
    return choix;
  }
}
