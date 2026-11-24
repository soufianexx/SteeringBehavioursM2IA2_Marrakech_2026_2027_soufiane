// Réglages du serpent, modifiables par le panneau
const reglages = {
  nbAnneaux: 30,
  vitesseTete: 6,
  forceTete: 0.35,
  vitesseAnneaux: 12,
  forceAnneaux: 1.5
};

// Panneau de réglages en haut à droite, repliable
class PanneauReglages {
  // surLongueur est appelée quand le nombre d'anneaux change
  constructor(surLongueur) {
    this.racine = createDiv();
    this.racine.id("panneau");

    this.titre = createButton("");
    this.titre.class("titre");
    this.titre.parent(this.racine);
    this.titre.mouseClicked(() => this.basculer());

    this.contenu = createDiv();
    this.contenu.parent(this.racine);

    this.creerSlider("Anneaux", "nbAnneaux", 5, 100, 1, surLongueur);
    this.creerSlider("Vitesse tête", "vitesseTete", 2, 12, 0.5);
    this.creerSlider("Accélération tête", "forceTete", 0.05, 1, 0.05);
    this.creerSlider("Vitesse anneaux", "vitesseAnneaux", 4, 20, 0.5);
    this.creerSlider("Accélération anneaux", "forceAnneaux", 0.1, 3, 0.1);

    this.debug = createCheckbox("Mode debug (touche d)", Vehicle.debug);
    this.debug.parent(this.contenu);
    this.debug.changed(() => { Vehicle.debug = this.debug.checked(); });

    // replié au départ sur un petit écran, pour ne pas recouvrir le menu
    this.ouvert = windowWidth >= 1400;
    this.afficher();
  }

  creerSlider(nom, propriete, min, max, pas, surChangement) {
    const ligne = createDiv();
    ligne.class("ligne");
    ligne.parent(this.contenu);
    createSpan(nom).parent(ligne);
    const slider = createSlider(min, max, reglages[propriete], pas);
    slider.parent(ligne);
    const valeur = createSpan(String(reglages[propriete]));
    valeur.class("valeur");
    valeur.parent(ligne);

    slider.input(() => {
      reglages[propriete] = slider.value();
      valeur.html(String(slider.value()));
      if (surChangement) surChangement();
    });
  }

  basculer() {
    this.ouvert = !this.ouvert;
    this.afficher();
  }

  afficher() {
    this.titre.html((this.ouvert ? "▾" : "▸") + " Réglages (r)");
    this.contenu.style("display", this.ouvert ? "block" : "none");
    this.titre.elt.blur();
  }

  basculerDebug() {
    Vehicle.debug = !Vehicle.debug;
    this.debug.checked(Vehicle.debug);
  }

  // distance entre un point et le panneau (0 s'il est dessous)
  distance(p) {
    const b = this.racine.elt.getBoundingClientRect();
    const dx = Math.max(b.left - p.x, 0, p.x - b.right);
    const dy = Math.max(b.top - p.y, 0, p.y - b.bottom);
    return Math.hypot(dx, dy);
  }
}
