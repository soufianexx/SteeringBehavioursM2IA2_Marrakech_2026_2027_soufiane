/*
  Cible : verte, rouge quand elle est lockée, clignotante après 1s de lock.
  Elle fuit, et riposte si un attaquant entre dans son propre cercle de détection.
*/
class AvionCible extends Avion {
  // nombre de cycles vert/rouge par seconde
  static FREQUENCE_CLIGNOTEMENT = 4;

  // virage d'esquive : durée (en s) et force, plus grande que la force normale
  static DUREE_ESQUIVE = 0.6;
  static FORCE_ESQUIVE = 0.75;

  constructor(x, y) {
    super(x, y);
    this.couleur = "lime";
    // temps restant et direction du virage d'esquive en cours
    this.tempsEsquive = 0;
    this.directionEsquive = createVector(0, 0);
  }

  majChronos(dt) {
    super.majChronos(dt);
    this.tempsEsquive = Math.max(0, this.tempsEsquive - dt);
  }

  // Une seule tentative par missile, réussie ou non au hasard.
  // Si elle réussit, la cible vire brusquement et le missile perd sa trace.
  tenterEsquive(missile) {
    if (!reglages.esquive || random(100) >= reglages.chanceEsquive) return false;

    // on vire perpendiculairement au missile, du côté opposé à notre déplacement :
    // le missile visait un point d'interception devant nous
    const cote = createVector(-missile.vel.y, missile.vel.x).normalize();
    if (cote.dot(this.vel) > 0) cote.mult(-1);
    this.directionEsquive = cote;
    this.tempsEsquive = AvionCible.DUREE_ESQUIVE;
    return true;
  }

  forceEsquive() {
    const force = p5.Vector.mult(this.directionEsquive, this.maxSpeed);
    force.sub(this.vel);
    force.limit(AvionCible.FORCE_ESQUIVE);
    return force;
  }

  // riposte désactivée : rayon négatif, la cible ne détecte plus rien
  get rayonDetection() { return reglages.riposte ? reglages.rayonRiposte : -1; }
  get couleurMissile() { return "magenta"; }

  // Que doit-elle fuir ? Le missile le plus proche qui la vise,
  // sinon l'attaquant le plus proche qui la locke
  menace(missiles) {
    const missile = this.plusProche(
      missiles.filter(m => !m.mort && !m.perdu && m.cible === this));
    if (missile) return missile;
    return this.enAlerte ? this.plusProche(this.verrouilleurs) : null;
  }

  piloter(missiles) {
    if (this.tempsEsquive > 0) return this.forceEsquive();
    const menace = this.menace(missiles);
    return menace ? this.evadePerfect(menace) : this.wander();
  }

  show() {
    if (this.enAlerte) {
      const phase = this.dureeLock * AvionCible.FREQUENCE_CLIGNOTEMENT * 2;
      this.couleur = Math.floor(phase) % 2 === 0 ? "red" : "lime";
    } else {
      this.couleur = this.estLocke ? "red" : "lime";
    }
    super.show();
  }
}
