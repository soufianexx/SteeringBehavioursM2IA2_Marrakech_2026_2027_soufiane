// Réglages de la simulation, modifiables par l'interface
const reglages = {
  rayonDetection: 450,  // px, attaquants
  tempsDelock: 5,       // s
  coefMissile: 2,       // vitesse missile / vitesse avion
  nbAttaquants: 1,
  nbCibles: 1,
  riposte: true,        // les cibles tirent aussi
  rayonRiposte: 400,    // px, cibles
  esquive: true,        // les cibles peuvent semer une roquette
  chanceEsquive: 50,    // %, par roquette
  limiteTirs: true,     // 3 roquettes par 3 s pour chaque attaquant
  trajectoires: true    // affichage des trajectoires des roquettes
};

let debugCheckbox;

// Panneau en haut à droite.
// surPopulation est appelée quand un des deux nombres d'avions change
function creerUI(surPopulation, surRelance) {
  const panneau = createDiv();
  panneau.id("panneau");

  creerSlider(panneau, "Rayon détection", "rayonDetection", 50, 800, 10, " px");
  creerSlider(panneau, "Temps de délock", "tempsDelock", 0, 15, 0.5, " s");
  creerSlider(panneau, "Vitesse missile", "coefMissile", 1, 4, 0.1, " x");
  creerSlider(panneau, "Attaquants", "nbAttaquants", 0, 10, 1, "", surPopulation);
  creerSlider(panneau, "Cibles", "nbCibles", 0, 20, 1, "", surPopulation);
  creerSlider(panneau, "Rayon riposte", "rayonRiposte", 50, 800, 10, " px");
  creerSlider(panneau, "Chance d'esquive", "chanceEsquive", 0, 100, 5, " %");

  creerBascule(panneau, "Esquive des roquettes", "esquive");
  creerBascule(panneau, "Limite 3 roquettes / 3 s", "limiteTirs");
  creerBascule(panneau, "Trajectoires", "trajectoires");

  const riposte = createCheckbox("Riposte des cibles", reglages.riposte);
  riposte.parent(panneau);
  riposte.changed(() => { reglages.riposte = riposte.checked(); });

  debugCheckbox = createCheckbox("Mode debug (touche d)", Vehicle.debug);
  debugCheckbox.parent(panneau);
  debugCheckbox.changed(() => { Vehicle.debug = debugCheckbox.checked(); });

  const bouton = createButton("Relancer");
  bouton.parent(panneau);
  bouton.mousePressed(surRelance);
}

function creerSlider(panneau, nom, propriete, min, max, pas, unite, surChangement) {
  const ligne = createDiv();
  ligne.class("ligne");
  ligne.parent(panneau);

  const label = createSpan(nom);
  label.parent(ligne);
  const slider = createSlider(min, max, reglages[propriete], pas);
  slider.parent(ligne);
  const valeur = createSpan(reglages[propriete] + unite);
  valeur.class("valeur");
  valeur.parent(ligne);

  slider.input(() => {
    reglages[propriete] = slider.value();
    valeur.html(slider.value() + unite);
    if (surChangement) surChangement();
  });
}

// Bouton ON / OFF lié à un réglage booléen
function creerBascule(panneau, nom, propriete) {
  const bouton = createButton("");
  bouton.class("bascule");
  bouton.parent(panneau);

  const afficher = () => {
    bouton.html(nom + " : " + (reglages[propriete] ? "ON" : "OFF"));
    bouton.elt.classList.toggle("actif", reglages[propriete]);
  };
  bouton.mouseClicked(() => {
    reglages[propriete] = !reglages[propriete];
    afficher();
  });
  afficher();
}

function basculerDebug() {
  Vehicle.debug = !Vehicle.debug;
  debugCheckbox.checked(Vehicle.debug);
}
