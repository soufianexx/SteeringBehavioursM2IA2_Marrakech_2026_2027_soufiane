let attaquants = [];
let cibles = [];
let missiles = [];
let explosions = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  creerUI(ajusterPopulations, relancer);
  relancer();
}

function draw() {
  background(0);
  // temps écoulé en secondes, plafonné (ex : retour sur un onglet en pause)
  simuler(Math.min(deltaTime, 100) / 1000);
  dessiner();
}

// Fait avancer la simulation d'une frame
function simuler(dt) {
  const avions = [...attaquants, ...cibles];

  // 1 - détection et locks
  avions.forEach(a => { a.verrouilleurs = []; });
  attaquants.forEach(a => a.majVerrous(cibles, dt));
  cibles.forEach(c => c.majVerrous(attaquants, dt));
  avions.forEach(a => a.signalerVerrous());
  avions.forEach(a => a.majChronos(dt));

  // 2 - tirs
  avions.forEach(a => missiles.push(...a.tirer(dt)));

  // 3 - déplacement des avions
  avions.forEach(a => a.appliquerComportements(missiles));
  avions.forEach(a => a.update());

  // 4 - déplacement des missiles et collisions
  missiles.forEach(m => {
    m.avancer(dt);
    if (m.impact) {
      explosions.push(new Explosion(m.cible.pos.x, m.cible.pos.y));
    } else if (m.mort) {
      explosions.push(new Explosion(m.pos.x, m.pos.y, 0.4));
    }
  });

  // 5 - on retire ce qui est mort
  explosions.forEach(e => e.update(dt));
  attaquants = attaquants.filter(a => !a.mort);
  cibles = cibles.filter(c => !c.mort);
  missiles = missiles.filter(m => !m.mort);
  explosions = explosions.filter(e => !e.terminee);
}

function dessiner() {
  attaquants.forEach(a => a.show());
  cibles.forEach(c => c.show());
  missiles.forEach(m => m.show());
  explosions.forEach(e => e.show());
}

// Repart de zéro avec les nombres d'avions des curseurs
function relancer() {
  attaquants = [];
  cibles = [];
  missiles = [];
  explosions = [];
  ajusterPopulations();
}

// Ajoute ou retire des avions pour correspondre aux curseurs
function ajusterPopulations() {
  ajusterPopulation(attaquants, reglages.nbAttaquants, creerAttaquant);
  ajusterPopulation(cibles, reglages.nbCibles, creerCible);
}

function ajusterPopulation(avions, nombre, creer) {
  while (avions.length > nombre) {
    // marqué mort : les locks et les missiles qui le visent s'arrêtent
    avions.pop().mort = true;
  }
  while (avions.length < nombre) avions.push(creer());
}

// les attaquants arrivent à gauche, les cibles à droite
function creerAttaquant() {
  const p = positionLoinDe(cibles, 0.05, 0.2);
  return new AvionAttaquant(p.x, p.y);
}

function creerCible() {
  const p = positionLoinDe(attaquants, 0.8, 0.95);
  return new AvionCible(p.x, p.y);
}

// Position au hasard, hors du rayon de détection des ennemis si possible,
// sinon la plus éloignée trouvée
function positionLoinDe(ennemis, xMin, xMax) {
  let meilleure = null;
  let distanceMax = -1;
  for (let i = 0; i < 50; i++) {
    const p = createVector(random(xMin, xMax) * width, random(0.1, 0.9) * height);
    const d = Math.min(Infinity, ...ennemis.map(e => p.dist(e.pos)));
    if (d > reglages.rayonDetection) return p;
    if (d > distanceMax) {
      distanceMax = d;
      meilleure = p;
    }
  }
  return meilleure;
}

function keyPressed() {
  if (key === "d" || key === "D") basculerDebug();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
