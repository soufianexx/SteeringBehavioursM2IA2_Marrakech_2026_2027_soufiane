let pursuer1;
let target;
let obstacles = [];
let vehicules = [];

// Réglages du panneau, appliqués à tous les vaisseaux
const reglages = {
  vaisseauxSontObstacles: false,
  poidsSeparation: 1,
  nbRayons: 1,
  amplitudeVue: 180,   // degrés
  largeurZone: 100,    // %
  forceMax: 0.2
};

function setup() {
  createCanvas(windowWidth, windowHeight);
  pursuer1 = creerVehicule(100, 100);

  // On cree un obstace au milieu de l'écran
  // un cercle de rayon 100px
  obstacles.push(new Obstacle(width / 2, height / 2, 100, "green"));

  lierPanneau();
}

function draw() {
  // changer le dernier param (< 100) pour effets de trainée
  background(0, 0, 0, 100);

  target = createVector(mouseX, mouseY);

  // Dessin de la cible qui suit la souris
  // Dessine un cercle de rayon 32px à la position de la souris
  fill(255, 0, 0);
  noStroke();
  circle(target.x, target.y, 32);

  // dessin des obstacles
  obstacles.forEach(o => {
    o.show();
  })

  vehicules.forEach(v => {
    // pursuer = le véhicule poursuiveur, il vise un point devant la cible
    v.applyBehaviors(target, obstacles, vehicules);

    // déplacement et dessin du véhicule et de la target
    v.update();
    v.show();
  });
}

// Crée un vaisseau avec les réglages courants
function creerVehicule(x, y) {
  const v = new Vehicle(x, y);
  appliquerReglages(v);
  vehicules.push(v);
  return v;
}

function appliquerReglages(v) {
  v.vaisseauxSontObstacles = reglages.vaisseauxSontObstacles;
  v.poidsSeparation = reglages.poidsSeparation;
  v.angles = Vehicle.calculerAngles(reglages.nbRayons, reglages.amplitudeVue);
  v.largeurZone = reglages.largeurZone / 100;
  v.maxForce = reglages.forceMax;
}

// ---------------- panneau ----------------

function lierPanneau() {
  lierCurseur("separation", "poidsSeparation", v => v.toFixed(1));
  lierCurseur("rayons", "nbRayons", v => `${v}`);
  lierCurseur("amplitude", "amplitudeVue", v => `${v}°`);
  lierCurseur("largeur-zone", "largeurZone", v => `${v} %`);
  lierCurseur("force-max", "forceMax", v => v.toFixed(2));

  document.getElementById("mode-btn").addEventListener("click", () => {
    reglages.vaisseauxSontObstacles = !reglages.vaisseauxSontObstacles;
    afficherMode();
    vehicules.forEach(appliquerReglages);
  });
  afficherMode();

  document.getElementById("debug-toggle").addEventListener("change", event => {
    Vehicle.debug = event.target.checked;
  });

  const panneau = document.getElementById("controls");
  const bouton = document.getElementById("controls-toggle");
  bouton.addEventListener("click", () => {
    const ouvert = !panneau.classList.toggle("controls--collapsed");
    bouton.textContent = ouvert ? "Masquer" : "Afficher";
    bouton.setAttribute("aria-expanded", String(ouvert));
  });
}

function lierCurseur(id, propriete, formater) {
  const curseur = document.getElementById(id);
  const sortie = document.getElementById(`${id}-value`);
  curseur.value = reglages[propriete];
  sortie.value = formater(reglages[propriete]);

  curseur.addEventListener("input", () => {
    reglages[propriete] = Number(curseur.value);
    sortie.value = formater(reglages[propriete]);
    vehicules.forEach(appliquerReglages);
  });
}

function afficherMode() {
  const mode2 = reglages.vaisseauxSontObstacles;
  document.getElementById("mode-btn").textContent =
    mode2 ? "Mode 2 : vaisseaux = obstacles" : "Mode 1 : séparation";
  // la séparation n'existe pas en mode 2
  document.getElementById("separation").disabled = mode2;
}

// ---------------- souris et clavier ----------------

function mousePressed(event) {
  // un clic commencé sur le panneau ne crée pas d'obstacle
  if (event?.target?.closest?.("#controls")) return;
  obstacles.push(new Obstacle(mouseX, mouseY, random(20, 100), "green"));
}

function keyPressed() {
  if (key == "v") {
    creerVehicule(random(width), random(height));
  }
  if (key == "d") {
    Vehicle.debug = !Vehicle.debug;
    document.getElementById("debug-toggle").checked = Vehicle.debug;
  } else if (key == "f") {
    // on crée 10 véhicules au même endroit
    for (let i = 0; i < 10; i++) {
      const v = creerVehicule(20, 300);
      // vitesse aléatoire
      v.vel = new p5.Vector(random(1, 5), random(1, 5));
    }
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
