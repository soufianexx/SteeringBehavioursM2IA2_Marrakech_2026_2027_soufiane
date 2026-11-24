let sons;
let jeu;

function setup() {
  createCanvas(windowWidth, windowHeight);
  textFont("Arial");
  sons = new Sons();
  jeu = new Jeu();
}

// appelée 60 fois par seconde
function draw() {
  // temps écoulé en secondes, plafonné (ex : retour sur un onglet en pause)
  const dt = Math.min(deltaTime, 100) / 1000;
  const souris = createVector(mouseX, mouseY);
  jeu.simuler(dt, souris);
  jeu.dessiner(souris);
}

function keyPressed() {
  if (key === " " && jeu.etat === "JEU") {
    // sinon Espace actionnerait aussi le dernier bouton ou la dernière case cliqués
    document.activeElement.blur();
    jeu.booster(createVector(mouseX, mouseY));
    return false;
  }

  const touche = key.toLowerCase();
  if (touche === "p" || key === "Escape") {
    jeu.basculerPause();
  } else if (touche === "m") {
    sons.basculer();
    jeu.ecrans.majSon();
  } else if (touche === "r") {
    jeu.panneau.basculer();
  } else if (touche === "d") {
    jeu.panneau.basculerDebug();
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  // peut être appelée avant la fin de setup
  if (jeu) jeu.redimensionner();
}
