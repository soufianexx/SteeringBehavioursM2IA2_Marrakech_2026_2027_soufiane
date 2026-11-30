/*
  Jeu : machine à états (MENU, JEU, PAUSE, VICTOIRE, DEFAITE), commandes, rendu et effets.
  La simulation est dans Monde ; ici on ne fait que la piloter et l'afficher.
*/
class Jeu {
  static PAS = 1000 / 60;
  static CYCLE_OBSERVATION = 300;
  static MAX_SUIVEUSES = 40;

  constructor() {
    this.etat = "MENU";
    this.mode = "joueur";
    this.choixTerrain = 1;
    this.choixCerveau = "entraine";
    this.cerveau = new CerveauColonie(true);
    this.monde = null;
    this.camera = null;
    this.effets = [];
    this.textes = [];
    this.accumulateur = 0;
    this.frame = 0;
    this.outil = "observer";
    this.suivie = null;
    this.choixManuel = 0;
    this.selection = null;
    this.glisse = null;
    this.cinema = false;
    this.sourisSurCanvas = true;
    this.dejaVu = new Set();
    // nombre de fourmis choisi au curseur (la population change ensuite avec les naissances)
    this.nbFourmisDepart = reglages.nbFourmis;

    this.scene = new SceneMenu();
    this.ecrans = new Ecrans(this);
    this.hud = new Hud(outil => this.choisirOutil(outil));
    this.vueCerveau = new VueCerveau();
    this.panneau = new Panneau((p, v) => this.reglageChange(p, v), {
      cerveauVierge: () => this.changerCerveau(false),
      cerveauEntraine: () => this.changerCerveau(true),
      exporter: () => this.exporterCerveau(),
      son: () => sons.basculer()
    });
    this.allerAuMenu();
  }

  // ---------------- états ----------------

  allerAuMenu() {
    this.etat = "MENU";
    this.monde = null;
    this.hud.montrer(false, "");
    document.body.classList.remove("en-jeu");
    this.ecrans.montrer("MENU");
  }

  demarrer(mode) {
    sons.demarrer();
    this.mode = mode;
    this.etat = "JEU";
    this.ecrans.cacher();
    const def = Terrain.DEFINITIONS[this.choixTerrain];
    // le terrain fixe le nombre d'ennemis et de réserves ; les curseurs peuvent ensuite les changer
    reglages.nbAraignees = def.araignees;
    reglages.nbScarabees = def.scarabees;
    reglages.nbNourritures = def.nourritures;
    reglages.nbFourmis = this.nbFourmisDepart;
    if (mode === "joueur") reglages.vitesseSimulation = 1;
    this.panneau.majTout();

    const entraine = this.choixCerveau === "entraine";
    if (!this.cerveau || this.cerveau.entraine !== entraine || entraine) this.cerveau = new CerveauColonie(entraine);
    this.monde = new Monde(this.choixTerrain, this.cerveau, mode === "joueur");
    this.monde.ecouteur = (type, e, v) => this.evenement(type, e, v);
    this.camera = new CameraMonde(this.monde.largeur, this.monde.hauteur);
    this.camera.x = this.monde.nid.pos.x;
    this.camera.y = this.monde.nid.pos.y;
    this.camera.zoomCible = this.camera.zoom = mode === "joueur" ? 1.35 : Math.max(this.camera.zoomMin, 0.75);
    if (mode === "joueur") this.camera.cible = this.monde.joueur;

    this.temps = 0;
    this.effets = [];
    this.textes = [];
    this.suivie = null;
    this.choixManuel = 0;
    this.selection = null;
    this.record = false;
    this.dejaVu.clear();
    this.choisirOutil("observer");
    this.hud.montrer(!this.cinema, mode);
    document.body.classList.add("en-jeu");
    this.hud.message(mode === "joueur"
      ? `Rapporte ${def.objectif} portions au nid avec ton escouade avant la nuit.`
      : "La colonie part explorer. Clique sur une fourmi pour voir son cerveau.");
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

  terminer(victoire, raison = "") {
    if (this.etat !== "JEU") return;
    this.etat = victoire ? "VICTOIRE" : "DEFAITE";
    this.raisonFin = raison;
    const cle = "pheromia-record-" + this.choixTerrain;
    try {
      const ancien = Number(localStorage.getItem(cle)) || 0;
      this.record = victoire && this.monde.score > ancien;
      if (this.record) localStorage.setItem(cle, String(this.monde.score));
    } catch (e) {
      this.record = false;
    }
    if (victoire) sons.victoire();
    else sons.defaite();
    setTimeout(() => this.ecrans.montrer(this.etat), 900);
  }

  // ---------------- cerveau ----------------

  changerCerveau(entraine) {
    this.choixCerveau = entraine ? "entraine" : "vierge";
    this.cerveau = new CerveauColonie(entraine);
    if (this.monde) {
      this.monde.cerveau = this.cerveau;
      for (const f of this.monde.fourmis) f.etatPrecedent = null;
    }
    this.hud.message(entraine ? "Cerveau entraîné chargé." : "Cerveau vierge : la colonie repart de zéro.");
  }

  // télécharge les poids, à copier dans cerveauEntraine.js
  exporterCerveau() {
    const texte = "// Poids du réseau, exportés depuis le jeu\nconst CERVEAU_ENTRAINE = " +
      JSON.stringify(this.cerveau.reseau.versObjet()) + ";\n";
    const lien = document.createElement("a");
    lien.href = URL.createObjectURL(new Blob([texte], { type: "text/javascript" }));
    lien.download = "cerveauEntraine.js";
    lien.click();
    setTimeout(() => URL.revokeObjectURL(lien.href), 1000);
  }

  // ---------------- réglages et outils ----------------

  reglageChange(propriete, valeur) {
    if (propriete === "volume") sons.majVolume();
    if (!this.monde) return;
    if (propriete === "nbFourmis") {
      this.nbFourmisDepart = valeur;
      this.monde.ajusterFourmis(valeur);
    }
  }

  choisirOutil(outil) {
    this.outil = outil;
    this.hud.choisirOutil(outil);
    document.body.dataset.outil = outil;
  }

  suiveuses() {
    return this.monde.fourmis.filter(f => f.guide);
  }

  liberer() {
    for (const f of this.suiveuses()) f.guide = null;
  }

  guider(fourmis) {
    let n = this.suiveuses().length;
    let ajoutees = 0;
    for (const f of fourmis) {
      if (f === this.monde.joueur || f.guide || n >= Jeu.MAX_SUIVEUSES) continue;
      f.guide = this.monde.joueur;
      n++;
      ajoutees++;
    }
    return ajoutees;
  }

  rallier() {
    const j = this.monde.joueur;
    const proches = this.monde.fourmis.filter(f => !f.charge && f.distance2(j.pos) < 190 * 190);
    const n = this.guider(proches);
    this.effets.push(new Particule(j.pos.x, j.pos.y, { couleur: "#78e1ff", onde: 190, duree: 40 }));
    sons.ralliement();
    if (n > 0) this.texte(j.pos, `+${n} suiveuses`, "#78e1ff", 16);
  }

  // ---------------- boucle ----------------

  boucle(dt) {
    this.frame++;
    if (this.etat === "MENU") {
      background("#21140b");
      this.scene.dessiner();
      sons.musique(0, 0, 0.2);
      return;
    }
    if (this.etat === "JEU") {
      this.commander();
      this.accumulateur += dt;
      let pas = 0;
      while (this.accumulateur >= Jeu.PAS && pas < 4) {
        for (let k = 0; k < reglages.vitesseSimulation; k++) {
          this.monde.pas();
          this.temps += 1 / 60;
        }
        this.accumulateur -= Jeu.PAS;
        pas++;
      }
      if (pas === 4) this.accumulateur = 0;
      this.verifierFin();
    }
    this.majEffets();
    this.choisirSuivie();
    this.camera.update();
    this.dessiner();
    if (this.etat === "JEU") sons.musique(this.choixTerrain, this.tension(), this.nuit);
    if (this.frame % 6 === 0 && !this.cinema) {
      this.hud.maj(this);
      this.panneau.majInfoIA(this.cerveau);
      if (this.frame % 30 === 0) {
        reglages.nbFourmis = this.monde.ouvrieres.length;
        this.panneau.majTout();
      }
    }
    if (this.frame % 3 === 0 && !this.cinema) this.vueCerveau.dessiner(this.cerveau, this.suivie);
  }

  // commandes continues du joueur
  commander() {
    const j = this.monde.joueur;
    if (!j) return;
    const souris = this.camera.ecranVersMonde(mouseX, mouseY);
    if (this.sourisSurCanvas) j.cible.set(souris.x, souris.y);
    j.clavier.set(
      (keyIsDown(RIGHT_ARROW) ? 1 : 0) - (keyIsDown(LEFT_ARROW) ? 1 : 0),
      (keyIsDown(DOWN_ARROW) ? 1 : 0) - (keyIsDown(UP_ARROW) ? 1 : 0));
    // un mouvement clavier ramène la cible sur la fourmi, pour ne pas repartir vers la souris
    if (j.clavier.magSq() > 0) {
      j.cible.set(j.pos);
      this.sourisSurCanvas = false;
    }
    j.sprint = keyIsDown(SHIFT);
    j.arret = this.selection !== null;
    if (keyIsDown(70)) j.tracer(this.monde);
    else if (j.pisteManuelle) j.finirTrace();
  }

  verifierFin() {
    if (this.mode !== "joueur") return;
    const m = this.monde;
    const def = m.terrain.def;
    if (m.recolteJoueur >= def.objectif) this.terminer(true);
    else if (this.temps >= def.duree) this.terminer(false, "La nuit est tombée…");
    else if (m.joueur.vies <= 0) this.terminer(false, "La leader a été dévorée…");
    else if (m.ouvrieres.length === 0) this.terminer(false, "La colonie a disparu…");
  }

  // 0 (jour) à 1 (nuit noire)
  get nuit() {
    const lisse = (a, b, x) => {
      const t = constrain((x - a) / (b - a), 0, 1);
      return t * t * (3 - 2 * t);
    };
    if (this.mode === "joueur") return lisse(0.62, 1, this.temps / this.monde.terrain.def.duree) * 0.82;
    const p = (this.temps / Jeu.CYCLE_OBSERVATION) % 1;
    return 0.82 * lisse(0.5, 0.68, p) * (1 - lisse(0.88, 1, p));
  }

  get avancementJour() {
    if (this.mode === "joueur") return Math.min(1, this.temps / this.monde.terrain.def.duree);
    return (this.temps / Jeu.CYCLE_OBSERVATION) % 1;
  }

  // la musique se tend quand un prédateur chasse près de la caméra
  tension() {
    const centre = this.monde.joueur ? this.monde.joueur.pos : createVector(this.camera.x, this.camera.y);
    let t = 0;
    for (const p of this.monde.predateurs) {
      if (!(p instanceof Araignee)) continue;
      const d = p.distance(centre);
      t = Math.max(t, (1 - d / 600) * (p.etat === "chasse" ? 1 : 0.4));
    }
    return constrain(t, 0, 1);
  }

  // fourmi montrée dans la vue du cerveau : celle cliquée, sinon la meilleure
  choisirSuivie() {
    const m = this.monde;
    if (this.suivie && !this.suivie.vivante) this.suivie = null;
    if (this.choixManuel > 0) this.choixManuel--;
    if (this.suivie && this.choixManuel > 0) return;
    if (this.frame % 120 !== 0 && this.suivie) return;
    if (m.joueur) {
      this.suivie = m.joueur;
      return;
    }
    let meilleure = null;
    for (const f of m.fourmis) if (!meilleure || f.points > meilleure.points) meilleure = f;
    this.suivie = meilleure;
  }

  // ---------------- événements de la simulation ----------------

  evenement(type, e, valeur) {
    const place = e && e.pos ? this.camera.placement(e.pos) : { pan: 0, proche: 1 };
    const visible = place.proche > 0.95;
    switch (type) {
      case "trouve":
        if (visible) this.texte(e.pos, "+10", "#ffd66b");
        sons.trouve(place);
        break;
      case "decouverte":
        if (!this.dejaVu.has(valeur)) {
          this.dejaVu.add(valeur);
          this.hud.message(e === this.monde.joueur ? "Tu as trouvé de la nourriture ! Rapporte-la pour tracer la piste." : "Nourriture trouvée ! Une piste verte se trace vers le nid.", "vert");
          this.effets.push(new Particule(e.pos.x, e.pos.y, { couleur: "#7dffb0", onde: 90, duree: 45 }));
          sons.decouverte(place);
        }
        break;
      case "pisteComplete":
        if (!this.dejaVu.has("piste")) {
          this.dejaVu.add("piste");
          this.hud.message("Première piste complète : les ouvrières vont la suivre.", "vert");
        }
        sons.pisteComplete(place);
        break;
      case "depot":
        if (visible) this.texte(e.pos, "+25 bonus", "#7dffb0", 16);
        for (let i = 0; i < 6 && visible; i++) this.effets.push(new Particule(e.pos.x, e.pos.y, { couleur: "#ffcf7a", vitesse: 2.5, r: 2.5 }));
        sons.depot(place);
        break;
      case "promotion":
        if (valeur === "leader") {
          this.hud.message(`La fourmi n°${e.id} devient leader !`, "or");
          this.effets.push(new Particule(e.pos.x, e.pos.y, { couleur: "#ffe27a", onde: 70, duree: 50 }));
        }
        sons.promotion(valeur === "leader", place);
        break;
      case "naissance":
        sons.naissance(place);
        break;
      case "mort":
        for (let i = 0; i < 10 && place.proche > 0; i++) this.effets.push(new Particule(e.pos.x, e.pos.y, { couleur: "#ff5a4d", vitesse: 3, r: 3 }));
        if (this.frame - (this.dernierMessageMort || -9999) > 600) {
          this.dernierMessageMort = this.frame;
          this.hud.message("Une fourmi isolée a été dévorée. Restez groupées !", "rouge");
        }
        sons.mort(place);
        break;
      case "blessure":
        this.camera.secouer(14);
        this.hud.message(`Morsure ! Il te reste ${e.vies} vie${e.vies > 1 ? "s" : ""}.`, "rouge");
        sons.blessure();
        break;
      case "joueurMort":
        this.camera.secouer(20);
        sons.blessure();
        break;
      case "chasse":
        sons.chasse(place);
        break;
      case "intimidation":
        if (visible) this.texte(e.pos, "Le groupe fait fuir l'araignée !", "#f7e9d3", 14);
        sons.intimidation(place);
        break;
      case "predateurMort":
        this.camera.secouer(16);
        this.hud.message("Araignée vaincue par le groupe ! +150", "or");
        for (let i = 0; i < 24; i++) this.effets.push(new Particule(e.pos.x, e.pos.y, { couleur: i % 2 ? "#ffe27a" : "#ff5a4d", vitesse: 4, r: 4 }));
        sons.predateurMort(place);
        break;
      case "bouscule":
        for (let i = 0; i < 5 && visible; i++) this.effets.push(new Particule(e.pos.x, e.pos.y, { couleur: "#c9a27a", vitesse: 2, r: 3 }));
        sons.bouscule(place);
        break;
      case "alerte":
        sons.alerte(place);
        break;
    }
  }

  texte(p, contenu, couleur, taille) {
    if (this.textes.length < 60) this.textes.push(new TexteFlottant(p.x, p.y - 14, contenu, couleur, taille));
  }

  majEffets() {
    if (this.etat !== "JEU") return;
    for (const e of this.effets) e.update();
    for (const t of this.textes) t.update();
    this.effets = this.effets.filter(e => !e.finie);
    this.textes = this.textes.filter(t => !t.finie);
  }

  // ---------------- rendu ----------------

  dessiner() {
    const m = this.monde;
    const ctx = drawingContext;
    const nuit = this.nuit;
    background("#120a05");
    push();
    this.camera.appliquer();
    const v = this.camera.vue;
    const dedans = (p, marge) => p.x > v.x - marge && p.x < v.x + v.l + marge && p.y > v.y - marge && p.y < v.y + v.h + marge;

    m.terrain.dessiner(ctx, v);
    m.nid.show(ctx);
    // la nuit assombrit le sol ; les phéromones, dessinées ensuite, brillent davantage
    if (nuit > 0.01) {
      ctx.fillStyle = `rgba(8,12,38,${nuit * 0.62})`;
      ctx.fillRect(v.x, v.y, v.l, v.h);
    }
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const p of m.pistes) p.show(ctx, m.tick, v);
    for (const a of m.alertes) if (dedans(a.pos, 60)) a.show(ctx);
    ctx.restore();
    ctx.globalAlpha = 1;

    for (const n of m.nourritures) if (dedans(n.pos, 60)) n.show(ctx);
    for (const o of m.obstacles) if (dedans(o.pos, o.r + 10)) o.show(ctx);
    for (const p of m.predateurs) if (p instanceof Scarabee && dedans(p.pos, 60)) p.show(ctx);
    for (const f of m.fourmis) {
      if (!dedans(f.pos, 40)) continue;
      if (f.guide) f.dessinerSelection(ctx, this.frame);
      if (f !== m.joueur) f.show(ctx, nuit);
    }
    if (m.joueur) m.joueur.show(ctx, nuit);
    if (this.suivie && this.suivie !== m.joueur && dedans(this.suivie.pos, 40)) this.dessinerReticule(ctx, this.suivie);
    for (const p of m.predateurs) if (p instanceof Araignee && dedans(p.pos, 80)) p.show(ctx);

    for (const e of this.effets) e.show(ctx);
    ctx.globalAlpha = 1;
    for (const t of this.textes) t.show(ctx);
    ctx.globalAlpha = 1;

    if (nuit > 0.05) {
      ctx.fillStyle = `rgba(8,10,32,${nuit * 0.22})`;
      ctx.fillRect(v.x, v.y, v.l, v.h);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const l of m.lucioles) if (dedans(l.pos, 20)) l.show(ctx, nuit);
      ctx.restore();
      ctx.globalAlpha = 1;
    }

    if (Vehicle.debug) {
      for (const f of m.fourmis) if (dedans(f.pos, 40)) f.showDebug();
      for (const p of m.predateurs) p.showDebug();
      push();
      noFill();
      stroke("rgba(255,170,70,0.5)");
      circle(m.nid.pos.x, m.nid.pos.y, Nid.RAYON_SUR * 2);
      pop();
    }
    pop();

    this.dessinerVignette(ctx, nuit);
    if (this.selection) this.dessinerSelection(ctx);
    if (!this.cinema) this.dessinerMiniCarte(ctx);
  }

  dessinerReticule(ctx, f) {
    const r = 20 * f.taille;
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 1.5;
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + this.frame * 0.02;
      ctx.beginPath();
      ctx.arc(f.pos.x, f.pos.y, r, a, a + 0.8);
      ctx.stroke();
    }
  }

  dessinerVignette(ctx, nuit) {
    const g = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.35, width / 2, height / 2, Math.max(width, height) * 0.75);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, `rgba(5,3,10,${0.45 + nuit * 0.3})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  }

  dessinerSelection(ctx) {
    const s = this.selection;
    ctx.fillStyle = "rgba(120,225,255,0.12)";
    ctx.strokeStyle = "rgba(120,225,255,0.9)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.fillRect(s.x0, s.y0, s.x1 - s.x0, s.y1 - s.y0);
    ctx.strokeRect(s.x0, s.y0, s.x1 - s.x0, s.y1 - s.y0);
    ctx.setLineDash([]);
  }

  // rectangle de la mini-carte à l'écran
  get miniCarte() {
    const l = width < 700 ? 150 : 220;
    const h = l * this.monde.hauteur / this.monde.largeur;
    return { x: 16, y: height - h - 16, l, h };
  }

  dessinerMiniCarte(ctx) {
    const m = this.monde;
    const c = this.miniCarte;
    const k = c.l / m.largeur;
    ctx.save();
    ctx.fillStyle = "rgba(20,12,6,0.8)";
    ctx.fillRect(c.x - 4, c.y - 4, c.l + 8, c.h + 8);
    ctx.globalAlpha = 0.85;
    ctx.drawImage(m.terrain.miniature, c.x, c.y, c.l, c.h);
    ctx.globalAlpha = 1;
    ctx.translate(c.x, c.y);
    ctx.fillStyle = "#7dffb0";
    for (const p of m.pistes) for (let i = 0; i < p.gouttes.length; i += 3) ctx.fillRect(p.gouttes[i].pos.x * k, p.gouttes[i].pos.y * k, 1.5, 1.5);
    for (const n of m.nourritures) {
      ctx.fillStyle = n.couleur;
      ctx.beginPath();
      ctx.arc(n.pos.x * k, n.pos.y * k, 2 + n.r * k, 0, 7);
      ctx.fill();
    }
    ctx.fillStyle = "#ffb547";
    ctx.beginPath();
    ctx.arc(m.nid.pos.x * k, m.nid.pos.y * k, 4, 0, 7);
    ctx.fill();
    for (const f of m.fourmis) {
      ctx.fillStyle = f.estLeader ? "#ffe27a" : "#f2a07a";
      ctx.fillRect(f.pos.x * k - 0.8, f.pos.y * k - 0.8, 1.6, 1.6);
    }
    ctx.fillStyle = "#ff5a4d";
    for (const p of m.predateurs) ctx.fillRect(p.pos.x * k - 2, p.pos.y * k - 2, 4, 4);
    if (m.joueur) {
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(m.joueur.pos.x * k, m.joueur.pos.y * k, 3.5, 0, 7);
      ctx.stroke();
    }
    const v = this.camera.vue;
    ctx.strokeStyle = "rgba(255,255,255,0.8)";
    ctx.lineWidth = 1;
    ctx.strokeRect(Math.max(0, v.x * k), Math.max(0, v.y * k), Math.min(c.l, v.l * k), Math.min(c.h, v.h * k));
    ctx.restore();
  }

  // ---------------- souris et clavier ----------------

  dansMiniCarte(x, y) {
    const c = this.miniCarte;
    return !this.cinema && x >= c.x && x <= c.x + c.l && y >= c.y && y <= c.y + c.h;
  }

  sourisPressee(bouton) {
    if (this.etat !== "JEU") return;
    if (this.dansMiniCarte(mouseX, mouseY)) {
      this.glisse = { miniCarte: true };
      this.deplacerParMiniCarte();
      return;
    }
    const p = this.camera.ecranVersMonde(mouseX, mouseY);
    if (this.mode === "joueur") {
      if (bouton === RIGHT) return this.liberer();
      this.selection = { x0: mouseX, y0: mouseY, x1: mouseX, y1: mouseY };
      return;
    }
    // mode observation : outils
    const m = this.monde;
    switch (this.outil) {
      case "nourriture":
        m.ajouterNourriture(p.x, p.y, 20).petite = true;
        break;
      case "pierre":
        m.ajouterObstacle(p.x, p.y);
        break;
      case "araignee":
        m.ajouterAraignee(p.x, p.y);
        reglages.nbAraignees = m.compter(Araignee);
        this.panneau.majTout();
        break;
      case "gomme":
        m.effacer(p.x, p.y);
        this.panneau.majTout();
        break;
      default:
        this.glisse = { x: mouseX, y: mouseY, bouge: false };
    }
  }

  sourisGlissee() {
    if (!this.glisse && !this.selection) return;
    if (this.glisse && this.glisse.miniCarte) return this.deplacerParMiniCarte();
    if (this.selection) {
      this.selection.x1 = mouseX;
      this.selection.y1 = mouseY;
      return;
    }
    const g = this.glisse;
    if (Math.abs(mouseX - g.x) + Math.abs(mouseY - g.y) > 3) g.bouge = true;
    this.camera.deplacer(mouseX - pmouseX, mouseY - pmouseY);
  }

  sourisRelachee() {
    if (this.selection) {
      const s = this.selection;
      this.selection = null;
      const a = this.camera.ecranVersMonde(Math.min(s.x0, s.x1), Math.min(s.y0, s.y1));
      const b = this.camera.ecranVersMonde(Math.max(s.x0, s.x1), Math.max(s.y0, s.y1));
      if (Math.abs(s.x1 - s.x0) + Math.abs(s.y1 - s.y0) < 8) {
        // simple clic : une fourmi
        const f = this.monde.fourmiProche(a.x, a.y, 26 / this.camera.zoom + 6);
        if (f && f !== this.monde.joueur) {
          if (f.guide) f.guide = null;
          else if (this.guider([f])) sons.clic();
        }
      } else {
        const dedans = this.monde.fourmis.filter(f => f.pos.x >= a.x && f.pos.x <= b.x && f.pos.y >= a.y && f.pos.y <= b.y);
        const n = this.guider(dedans);
        if (n > 0) {
          sons.ralliement();
          this.texte(this.monde.joueur.pos, `+${n} suiveuses`, "#78e1ff", 16);
        }
      }
      return;
    }
    const g = this.glisse;
    this.glisse = null;
    if (!g || g.miniCarte || g.bouge) return;
    // clic sans glisser : on choisit la fourmi à observer
    const p = this.camera.ecranVersMonde(mouseX, mouseY);
    const f = this.monde.fourmiProche(p.x, p.y, 26 / this.camera.zoom + 6);
    if (f) {
      this.suivie = f;
      this.choixManuel = 60 * 30;
      this.camera.cible = f;
      sons.clic();
    }
  }

  deplacerParMiniCarte() {
    const c = this.miniCarte;
    this.camera.cible = null;
    this.camera.x = (mouseX - c.x) / c.l * this.monde.largeur;
    this.camera.y = (mouseY - c.y) / c.h * this.monde.hauteur;
  }

  molette(delta) {
    if (this.etat !== "JEU" && this.etat !== "PAUSE") return;
    this.camera.zoomer(delta > 0 ? 1 / 1.12 : 1.12, mouseX, mouseY);
  }

  touche(k, code) {
    if (k === "m" || k === "M") {
      sons.basculer();
      return;
    }
    if (this.etat === "MENU") return;
    if (code === ESCAPE || k === "p" || k === "P") return this.basculerPause();
    if (this.etat !== "JEU") return;
    const m = this.monde;
    switch (k.toLowerCase()) {
      case "d":
        Vehicle.debug = !Vehicle.debug;
        this.panneau.majTout();
        break;
      case "r":
        this.panneau.basculer();
        break;
      case "n":
        this.vueCerveau.basculer();
        break;
      case "h":
        this.cinema = !this.cinema;
        document.body.classList.toggle("cinema", this.cinema);
        this.hud.montrer(!this.cinema, this.mode);
        break;
      case " ":
        if (m.joueur) this.rallier();
        break;
      case "x":
        this.liberer();
        break;
      case "g":
        if (m.joueur && m.joueur.delaiAlerte === 0) {
          m.ajouterAlerte(m.joueur.pos.x, m.joueur.pos.y);
          m.joueur.delaiAlerte = 30;
        }
        break;
      case "c":
        if (!m.joueur) {
          this.choixManuel = 0;
          this.suivie = null;
          this.choisirSuivie();
          this.camera.cible = this.suivie;
        }
        break;
      default:
        if (!m.joueur && k >= "1" && k <= "5") this.choisirOutil(Hud.OUTILS[Number(k) - 1][0]);
    }
  }

  redimensionner() {
    this.scene = new SceneMenu();
    this.vueCerveau.redimensionner();
    if (this.etat === "MENU") this.ecrans.montrer("MENU");
    if (this.camera) this.camera.zoomer(1);
  }
}
