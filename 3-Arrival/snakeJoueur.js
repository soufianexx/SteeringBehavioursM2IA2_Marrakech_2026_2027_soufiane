/*
  Serpent du joueur : la tête suit la souris avec arrive.
  Il peut déclencher un boost de vitesse, limité par un temps de recharge.
*/
class SnakeJoueur extends Snake {
  // durée et recharge en secondes, multiplicateurs de vitesse et d'accélération
  static BOOST_DUREE = 0.6;
  static BOOST_RECHARGE = 3;
  static BOOST_VITESSE = 2;
  static BOOST_FORCE = 2;

  constructor(x, y) {
    super(x, y, reglages.nbAnneaux, { r: 16, couleur1: "#9dffcf", couleur2: "#1f7bff" });
    this.tempsBoost = 0;
    this.tempsRecharge = 0;
    // 1 = sol normal ; sur la glace la tête accélère et tourne moins (elle glisse)
    this.adherence = 1;
    this.appliquerReglages();
  }

  get enBoost() { return this.tempsBoost > 0; }
  // 0 = vient d'être utilisé, 1 = prêt
  get chargeBoost() { return 1 - this.tempsRecharge / SnakeJoueur.BOOST_RECHARGE; }

  // Lance le boost vers la souris. Renvoie false s'il n'est pas encore rechargé
  booster(cible) {
    if (this.tempsRecharge > 0) return false;
    this.tempsBoost = SnakeJoueur.BOOST_DUREE;
    this.tempsRecharge = SnakeJoueur.BOOST_RECHARGE;
    this.appliquerReglages();

    // effet immédiat : vitesse maximale dès cette frame
    const versCible = p5.Vector.sub(cible, this.pos);
    const sens = versCible.mag() > 20 ? versCible : this.tete.direction.copy();
    this.vel.set(sens.setMag(this.tete.maxSpeed));
    return true;
  }

  majBoost(dt) {
    this.tempsBoost = Math.max(0, this.tempsBoost - dt);
    this.tempsRecharge = Math.max(0, this.tempsRecharge - dt);
  }

  // vitesses et accélérations des curseurs, augmentées pendant le boost
  appliquerReglages() {
    const boost = this.enBoost;
    this.tete.maxSpeed = reglages.vitesseTete * (boost ? SnakeJoueur.BOOST_VITESSE : 1);
    this.tete.maxForce = reglages.forceTete * (boost ? SnakeJoueur.BOOST_FORCE : 1) * this.adherence;

    // pendant le boost, les anneaux doivent pouvoir suivre la tête
    const vitesseAnneaux = boost
      ? Math.max(reglages.vitesseAnneaux, Math.min(32, this.tete.maxSpeed * 1.3))
      : reglages.vitesseAnneaux;
    for (const a of this.anneaux) {
      a.maxSpeed = vitesseAnneaux;
      a.maxForce = reglages.forceAnneaux;
    }
  }

  diriger(cible) {
    this.appliquerReglages();
    if (!this.enBoost) {
      this.applyForce(this.tete.arrive(cible));
    } else if (this.pos.dist(cible) > 60) {
      // en boost on fonce vers la souris sans freiner, et on la dépasse tout droit si on l'atteint
      this.applyForce(this.tete.seek(cible));
    }
  }
}
