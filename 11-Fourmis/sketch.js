// Phéromia : point d'entrée p5.js. Toute la logique est dans Jeu et Monde.
p5.disableFriendlyErrors = true;

const sons = new Sons();
let jeu;
let toile;

function setup() {
  toile = createCanvas(windowWidth, windowHeight);
  pixelDensity(Math.min(1.5, displayDensity()));
  frameRate(60);
  jeu = new Jeu();

  // clic droit : libérer les fourmis, sans menu contextuel
  toile.elt.addEventListener("contextmenu", e => e.preventDefault());
  // la leader ne suit la souris que lorsqu'elle est sur le terrain
  document.addEventListener("mousemove", e => {
    jeu.sourisSurCanvas = e.target === toile.elt;
  });
}

function draw() {
  jeu.boucle(Math.min(deltaTime, 100));
}

function surLaToile(event) {
  return event && event.target === toile.elt;
}

function mousePressed(event) {
  if (surLaToile(event)) jeu.sourisPressee(mouseButton);
}

function mouseDragged(event) {
  jeu.sourisGlissee();
}

function mouseReleased(event) {
  jeu.sourisRelachee();
}

function mouseWheel(event) {
  if (!surLaToile(event)) return true;
  jeu.molette(event.delta);
  return false;
}

function keyPressed(event) {
  // un bouton gardant le focus serait de nouveau cliqué par Espace
  const actif = document.activeElement;
  if (actif && actif.tagName === "BUTTON") actif.blur();
  if (actif && actif.tagName === "INPUT" && actif.type === "range" && keyCode >= LEFT_ARROW && keyCode <= DOWN_ARROW) return true;
  jeu.touche(key, keyCode);
  // Espace et flèches ne font pas défiler la page
  return !(key === " " || (keyCode >= 37 && keyCode <= 40));
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  jeu.redimensionner();
}
