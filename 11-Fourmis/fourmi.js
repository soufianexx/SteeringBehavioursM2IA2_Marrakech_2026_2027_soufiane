/*
  Fourmi : le réseau de neurones choisit une action, les steering behaviors l'exécutent.
  Séparation, évitement d'obstacles et bords sont des réflexes toujours actifs.
*/
class Fourmi extends Vehicle {
  static EXPLORER = 0;
  static SUIVRE = 1;
  static PRENDRE = 2;
  static RENTRER = 3;
  static FUIR = 4;
  static GROUPER = 5;

  // frames entre deux décisions (0,2 s)
  static PERIODE = 12;
  // en dessous de ce nombre de voisines, une fourmi est isolée
  static GROUPE_SUR = 3;
  static SEUIL_ECLAIREUSE = 120;
  static SEUIL_LEADER = 300;
  static RANGS = {
    ouvriere: { taille: 1, corps: "#8c3a1c", clair: "#c9693a", vitesse: 1 },
    eclaireuse: { taille: 1.16, corps: "#b45f14", clair: "#f2a03d", vitesse: 1.06 },
    leader: { taille: 1.55, corps: "#d29a12", clair: "#ffe27a", vitesse: 1.12 }
  };
  static prochainId = 1;

  constructor(x, y) {
    super(x, y);
    this.id = Fourmi.prochainId++;
    this.r = 8;
    this.rang = "ouvriere";
    this.taille = 0.2;
    this.points = 0;
    this.vivante = true;
    this.parcours = 0;

    // portion portée : couleur, ou null
    this.charge = null;
    // piste tracée ou renforcée, et dernière goutte déposée
    this.piste = null;
    this.derniereGoutte = null;

    // perception
    this.voisins = [];
    this.groupe = [];
    this.nourritureVue = null;
    this.pisteVue = null;
    this.pisteIgnoree = null;
    this.oubliPiste = 0;
    this.alerte = 0;
    this.centreAlerte = createVector(0, 0);
    this.predateurVu = null;
    this.leaderVue = null;

    // apprentissage
    this.action = Fourmi.EXPLORER;
    this.etatPrecedent = null;
    this.recompense = 0;
    this.mesures = {};
    this.pixelsPiste = 0;

    // le joueur que cette fourmi suit
    this.guide = null;
    this.souffle = 1;
    this.delaiAlerte = 0;
    this.etourdie = 0;
    this.invulnerable = 60;
  }

  get isolee() { return this.groupe.length < Fourmi.GROUPE_SUR; }
  get estLeader() { return this.rang === "leader"; }

  // ---------------- perception ----------------

  percevoirVoisins(fourmis) {
    const d = reglages.distanceSeparation * 1.4;
    this.voisins.length = 0;
    for (const f of fourmis) if (f !== this && this.distance2(f.pos) < d * d) this.voisins.push(f);
  }

  percevoir(monde) {
    this.groupe.length = 0;
    this.leaderVue = null;
    let dLeader = 220 * 220;
    const rg = reglages.rayonGroupe * reglages.rayonGroupe;
    for (const f of monde.fourmis) {
      if (f === this) continue;
      const d2 = this.distance2(f.pos);
      if (d2 < rg) this.groupe.push(f);
      if (f.estLeader && !this.estLeader && d2 < dLeader) {
        dLeader = d2;
        this.leaderVue = f;
      }
    }

    this.nourritureVue = null;
    let dMin = Infinity;
    for (const n of monde.nourritures) {
      const d = this.distance(n.pos) - n.r;
      if (d < reglages.rayonNourriture && d < dMin && n.quantite > 0) {
        dMin = d;
        this.nourritureVue = n;
      }
    }

    this.pisteVue = null;
    let d2Min = Infinity;
    for (const p of monde.pistes) {
      if (!p.vivante || (p === this.pisteIgnoree && this.oubliPiste > 0)) continue;
      const proche = p.plusProche(this.pos, reglages.rayonPheromone);
      if (proche !== null && proche.d2 < d2Min) {
        d2Min = proche.d2;
        this.pisteVue = p;
      }
    }

    this.alerte = 0;
    this.centreAlerte.set(0, 0);
    const ra = reglages.rayonPheromone + 30;
    for (const a of monde.alertes) {
      if (this.distance2(a.pos) > ra * ra) continue;
      this.alerte += a.force;
      this.centreAlerte.x += a.pos.x * a.force;
      this.centreAlerte.y += a.pos.y * a.force;
    }
    if (this.alerte > 0) this.centreAlerte.div(this.alerte);

    this.predateurVu = null;
    let dPred = reglages.rayonDanger;
    for (const p of monde.predateurs) {
      const d = this.distance(p.pos) - p.r;
      if (d < dPred) {
        dPred = d;
        this.predateurVu = p;
      }
    }
  }

  // Les 8 entrées du réseau, toutes entre 0 et 1
  etat(monde) {
    const proximite = (d, rayon) => Math.max(0, 1 - d / rayon);
    return [
      this.charge ? 1 : 0,
      this.nourritureVue ? 0.3 + 0.7 * proximite(this.distance(this.nourritureVue.pos), reglages.rayonNourriture + 30) : 0,
      this.pisteVue ? 1 : 0,
      Math.min(1, this.alerte / 2),
      this.predateurVu ? 0.3 + 0.7 * proximite(this.distance(this.predateurVu.pos), reglages.rayonDanger + 20) : 0,
      Math.min(1, this.groupe.length / 5),
      Math.min(1, this.distance(monde.nid.pos) / 1200),
      this.leaderVue ? 1 : 0
    ];
  }

  // ---------------- décision (apprentissage par renforcement) ----------------

  decider(monde) {
    this.percevoir(monde);
    this.recompenserProgres(monde);
    const etat = this.etat(monde);
    if (this.guide) {
      // le joueur commande : l'expérience n'est pas celle du réseau
      this.etatPrecedent = null;
      this.recompense = 0;
    } else {
      if (this.etatPrecedent) {
        monde.cerveau.memoriser(this.etatPrecedent, this.action, this.recompense, etat, false);
      }
      this.recompense = -0.01;
      this.action = monde.cerveau.choisir(etat);
      this.etatPrecedent = etat;
      if (!this.actionPossible()) this.recompense -= 0.03;
    }
    this.etatActuel = etat;
    this.mesurer(monde);
  }

  actionPossible() {
    switch (this.action) {
      case Fourmi.SUIVRE: return this.pisteVue !== null && (!this.charge || this.pisteVue.complete);
      case Fourmi.PRENDRE: return this.nourritureVue !== null && !this.charge;
      case Fourmi.RENTRER: return this.charge !== null;
      case Fourmi.FUIR: return this.predateurVu !== null || this.alerte > 0;
      case Fourmi.GROUPER: return this.leaderVue !== null || this.groupe.length > 0;
      default: return true;
    }
  }

  // distances gardées jusqu'à la décision suivante
  mesurer(monde) {
    const m = this.mesures;
    m.charge = this.charge;
    m.nid = this.distance(monde.nid.pos);
    m.piste = this.action === Fourmi.SUIVRE && !this.charge ? this.pisteVue : null;
    m.bout = m.piste && m.piste.bout ? this.distance(m.piste.bout.pos) : 0;
    m.predateur = this.predateurVu;
    m.danger = this.predateurVu ? this.distance(this.predateurVu.pos) : 0;
  }

  recompenserProgres(monde) {
    const m = this.mesures;
    const dNid = this.distance(monde.nid.pos);
    if (m.charge && this.charge) {
      this.recompense += (m.nid - dNid) / 100 * 0.15;
    } else if (!m.charge && !this.charge) {
      // à vide, s'éloigner du nid (explorer) est un peu encouragé ; c'est un potentiel : un aller-retour rapporte 0
      this.recompense += (dNid - m.nid) / 100 * 0.05;
    }
    if (m.piste && m.piste.vivante && !this.charge) {
      const avance = m.bout - this.distance(m.piste.bout.pos);
      if (Math.abs(avance) < 60) {
        this.recompense += avance / 100 * 0.15;
        // suivre la bonne piste rapporte des points
        this.pixelsPiste += Math.max(0, avance);
        if (this.pixelsPiste >= 60) {
          this.pixelsPiste -= 60;
          this.points++;
          monde.score++;
        }
      }
    }
    if (m.predateur && m.predateur.vivante) {
      this.recompense += (this.distance(m.predateur.pos) - m.danger) / 100 * 0.2;
    }
  }

  // ---------------- steering ----------------

  applyBehaviors(monde) {
    if (this.etourdie > 0) return;
    const force = this.guide ? this.forceGuidee(monde) : this.forceAction(monde);
    this.applyForce(force);
    this.appliquerReflexes(monde);
  }

  // réflexes : ne passent pas par le réseau
  appliquerReflexes(monde) {
    // près du nid ou de la nourriture, on accepte d'être plus serrées
    const dock = this.distance2(monde.nid.pos) < 75 * 75 ||
      (this.nourritureVue !== null && this.distance(this.nourritureVue.pos) < this.nourritureVue.r + 25);
    const s = this.separate(this.voisins, reglages.distanceSeparation * this.taille);
    this.applyForce(s.mult(reglages.poidsSeparation * (dock ? 0.4 : 1)));
    this.applyForce(this.avoid(monde.obstacles).mult(3.2));
    this.applyForce(this.boundaries(0, 0, monde.largeur, monde.hauteur, 50).mult(2.5));
  }

  forceAction(monde) {
    switch (this.action) {
      case Fourmi.SUIVRE:
        if (this.actionPossible()) return this.suivrePiste();
        break;
      case Fourmi.PRENDRE:
        if (this.nourritureVue && !this.charge) return this.arrive(this.nourritureVue.pos, 20);
        break;
      case Fourmi.RENTRER:
        return this.rentrer(monde);
      case Fourmi.FUIR:
        if (this.predateurVu) return this.evade(this.predateurVu).mult(1.8);
        if (this.alerte > 0) return this.flee(this.centreAlerte).mult(1.3);
        break;
      case Fourmi.GROUPER:
        if (this.leaderVue) return this.followLeader(this.leaderVue);
        if (this.groupe.length > 0) {
          return this.cohesion(this.groupe).mult(0.8).add(this.align(this.groupe)).add(this.wander().mult(0.4));
        }
        break;
    }
    return this.wander();
  }

  // path following : vers la nourriture à vide, vers le nid en portant
  suivrePiste() {
    const p = this.pisteVue;
    if (!p.vivante) return this.wander();
    const sens = this.charge ? 1 : -1;
    const force = this.follow(p.gouttes, { sens, rayon: reglages.largeurPiste });
    if (!this.charge && this.distance2(p.bout.pos) < 26 * 26) this.arriverAuBout(p);
    return force;
  }

  // au bout de la piste sans rien trouver : on l'oublie un moment
  arriverAuBout(p) {
    const reserve = p.nourriture;
    if (reserve && reserve.quantite > 0 && this.distance(reserve.pos) < reserve.r + 60) return;
    if (reserve && reserve.quantite <= 0) p.epuisee = true;
    this.pisteIgnoree = p;
    this.oubliPiste = 300;
    this.pisteVue = null;
  }

  rentrer(monde) {
    const p = this.pisteVue;
    const loin = this.distance2(monde.nid.pos) > 120 * 120;
    if (this.charge && p && p.complete && p.vivante && loin) {
      return this.follow(p.gouttes, { sens: 1, rayon: reglages.largeurPiste }).mult(0.8)
        .add(this.seek(monde.nid.pos).mult(0.35));
    }
    return this.seek(monde.nid.pos);
  }

  // sous les ordres du joueur : leader following, sauf pour prendre et rapporter la nourriture
  forceGuidee(monde) {
    if (this.charge) return this.rentrer(monde);
    const n = this.nourritureVue;
    if (n && n.quantite > 0 && this.distance2(this.guide.pos) < 220 * 220) return this.arrive(n.pos, 20);
    return this.followLeader(this.guide, 45);
  }

  // ---------------- vie ----------------

  vitesseDeBase() {
    // une suiveuse distancée rattrape le joueur
    const rattrapage = this.guide && !this.charge && this.distance2(this.guide.pos) > 110 * 110 ? 1.3 : 1;
    return reglages.vitesseMax * Fourmi.RANGS[this.rang].vitesse * (this.charge ? 0.92 : 1) * rattrapage;
  }

  // la fuite est plus rapide, mais le souffle s'épuise
  veutCourir() {
    return this.predateurVu !== null && (this.action === Fourmi.FUIR || this.guide !== null);
  }

  update() {
    const court = this.veutCourir() && this.souffle > 0;
    this.souffle = Math.max(0, Math.min(1, this.souffle + (court ? -1 / 100 : 1 / 240)));
    if (this.etourdie > 0) {
      this.etourdie--;
      this.maxSpeed = 5;
      this.applyForce(createVector(-this.vel.x * 0.08, -this.vel.y * 0.08));
    } else {
      this.maxSpeed = this.vitesseDeBase() * (court ? 1.35 : 1);
    }
    this.maxForce = reglages.forceMax;
    super.update();
    this.parcours += this.vel.mag();
    this.taille += (Fourmi.RANGS[this.rang].taille - this.taille) * 0.05;
    if (this.oubliPiste > 0) this.oubliPiste--;
    if (this.delaiAlerte > 0) this.delaiAlerte--;
    if (this.invulnerable > 0) this.invulnerable--;
  }

  // dépose la piste verte en portant, et l'alerte rouge devant un prédateur
  deposerPheromones(monde) {
    if (this.charge && this.piste) {
      const dernier = this.derniereGoutte;
      if (dernier === null || this.distance2(dernier) > Piste.ESPACEMENT * Piste.ESPACEMENT) {
        this.derniereGoutte = this.pos.copy();
        if (this.piste.auteur === this && !this.piste.complete) {
          this.piste.ajouter(this.pos.x, this.pos.y, this.estLeader ? 1.8 : 1);
        } else {
          this.piste.renforcer(this.pos, 34);
        }
      }
    }
    if (this.predateurVu && this.predateurVu.dangereux && this.delaiAlerte === 0) {
      monde.ajouterAlerte(this.pos.x, this.pos.y);
      this.delaiAlerte = 45;
    }
  }

  // ---------------- dessin ----------------

  show(ctx, nuit = 0) {
    const rang = Fourmi.RANGS[this.rang];
    ctx.save();
    ctx.translate(this.pos.x, this.pos.y);
    if (this.estLeader) this.dessinerHalo(ctx, "255,205,80", 26);
    ctx.rotate(Math.atan2(this.direction.y, this.direction.x));
    ctx.scale(this.taille, this.taille);
    this.dessinerCorps(ctx, rang, nuit);
    ctx.restore();
  }

  dessinerHalo(ctx, rgb, rayon) {
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, rayon);
    g.addColorStop(0, `rgba(${rgb},0.5)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rayon, 0, 7);
    ctx.fill();
  }

  dessinerCorps(ctx, rang, nuit) {
    // ombre
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath();
    ctx.ellipse(-1, 2.5, 11, 4.4, 0, 0, 7);
    ctx.fill();
    // pattes : démarche en trépied, selon la distance parcourue
    const phase = this.parcours * 0.42;
    ctx.strokeStyle = nuit > 0.5 ? "#5a2a16" : "#3d1a0c";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const x = 3 - i * 3;
      for (let c = -1; c <= 1; c += 2) {
        const balancement = Math.sin(phase + (i % 2 === (c > 0 ? 0 : 1) ? 0 : Math.PI)) * 2.4;
        const ecart = (1 - i) * 3.4;
        ctx.moveTo(x, c * 1.4);
        ctx.lineTo(x + ecart * 0.7 + balancement * 0.4, c * 5);
        ctx.lineTo(x + ecart * 1.3 + balancement, c * 8.6);
      }
    }
    // antennes
    const a = Math.sin(phase * 0.5 + this.id) * 1.2;
    ctx.moveTo(8, -1);
    ctx.lineTo(11.5, -3.4 + a * 0.4);
    ctx.lineTo(15, -2.6 + a);
    ctx.moveTo(8, 1);
    ctx.lineTo(11.5, 3.4 + a * 0.4);
    ctx.lineTo(15, 2.6 + a);
    ctx.stroke();
    // abdomen, thorax, tête
    ctx.fillStyle = rang.corps;
    ctx.beginPath();
    ctx.ellipse(-7.2, 0, 5.6, 3.9, 0, 0, 7);
    ctx.ellipse(0, 0, 3.6, 2.3, 0, 0, 7);
    ctx.ellipse(6.6, 0, 3.4, 3, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = rang.clair;
    ctx.globalAlpha *= 0.85;
    ctx.beginPath();
    ctx.ellipse(-7.6, -1.2, 3.4, 1.5, 0, 0, 7);
    ctx.ellipse(6.6, -0.9, 1.9, 1, 0, 0, 7);
    ctx.fill();
    ctx.globalAlpha /= 0.85;
    if (this.estLeader) {
      // couronne
      ctx.fillStyle = "#fff3b8";
      ctx.beginPath();
      ctx.moveTo(4, -3.2);
      ctx.lineTo(8.5, -2);
      ctx.lineTo(6.4, -0.8);
      ctx.lineTo(9.5, 0);
      ctx.lineTo(6.4, 0.8);
      ctx.lineTo(8.5, 2);
      ctx.lineTo(4, 3.2);
      ctx.fill();
    }
    if (this.charge) {
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.beginPath();
      ctx.arc(12.5, 0.6, 4.2, 0, 7);
      ctx.fill();
      ctx.fillStyle = this.charge;
      ctx.beginPath();
      ctx.arc(12.5, 0, 3.8, 0, 7);
      ctx.fill();
    }
  }

  // anneau de sélection : fourmi qui suit le joueur
  dessinerSelection(ctx, tick) {
    ctx.strokeStyle = "rgba(120,225,255,0.95)";
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 4]);
    ctx.lineDashOffset = -tick * 0.3;
    ctx.beginPath();
    ctx.arc(this.pos.x, this.pos.y, 15, 0, 7);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // rayons de détection et action en cours
  showDebug() {
    push();
    this.cercleDebug(reglages.distanceSeparation * this.taille / 2, "rgba(255,255,255,0.5)");
    this.cercleDebug(reglages.rayonPheromone, "rgba(80,255,170,0.22)");
    this.cercleDebug(reglages.rayonNourriture, "rgba(255,200,80,0.18)");
    this.couloirDebug();
    this.flecheDebug(this.vel, 12, "#7cc8ff");
    if (this.action === Fourmi.EXPLORER && this.pointWander && !this.guide) {
      stroke("rgba(255,255,255,0.3)");
      line(this.pos.x, this.pos.y, this.pointWander.x, this.pointWander.y);
    }
    if ((this.action === Fourmi.SUIVRE || this.action === Fourmi.RENTRER) && this.cibleChemin && this.pisteVue) {
      stroke("#50ffaa");
      line(this.pos.x, this.pos.y, this.cibleChemin.x, this.cibleChemin.y);
    }
    if (this.predateurVu) {
      stroke("#ff3c2d");
      line(this.pos.x, this.pos.y, this.predateurVu.pos.x, this.predateurVu.pos.y);
    }
    noStroke();
    fill("white");
    textSize(10);
    textAlign(CENTER);
    const etiquette = this instanceof FourmiJoueur ? "toi" : this.guide ? "suit le joueur" : CerveauColonie.ACTIONS[this.action];
    text(etiquette, this.pos.x, this.pos.y - 16);
    pop();
  }
}
