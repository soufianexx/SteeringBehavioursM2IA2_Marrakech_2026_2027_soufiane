// Path Following (Complex Path)
// The Nature of Code
// The Coding Train / Daniel Shiffman
// https://youtu.be/LrnR6dc2IfM
// https://thecodingtrain.com/learning/nature-of-code/5.7-path-following.html

// Path Following: https://editor.p5js.org/codingtrain/sketches/dqM054vBV
// Complex Path: https://editor.p5js.org/codingtrain/sketches/2FFzvxwVt

// Crowd Path Following
// Via Reynolds: http://www.red3d.com/cwr/steer/CrowdPath.html

// Pour debug on/off affichage des lignes etc.
let debug = false;

// le chemin
let path;

// Tableau des véhicules
let vehicles = [];
let snakes = [];
let snakeFollowWeight = 2;
let snakeSeparationWeight = 1.2;
let circuitWidth = 20;
let snakeSpacing = 20;
let snakeSize = 22;
let entitySpacing = 24;
// complexité du circuit (0 = ovale) et graine du circuit affiché
let circuitComplexity = 3;
let circuitSeed = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  // la fonction suivante créer un chemin composé de plusieurs points
  readCircuitComplexity();
  newPath();

  // On crée n véhicules placés aléatoirement sur le canvas
  const nbVehicules = 1;

  for (let i = 0; i < nbVehicules; i++) {
    newVehicle(random(width), random(height));
  }
  newSnake(path.points[0].x, path.points[0].y);
  bindSnakeControls();
  bindCircuitControls();
}

function draw() {
  background(240);
  // Affichage du chemin
  path.display();

  const allSegments = snakes.flatMap(snake => snake.anneaux);
  const neighbors = [...vehicles, ...allSegments];
  for (let v of vehicles) {
    // On applique les comportements pour suivre le chemin
    // Comme on utilise ici plusieurs comportements, notamment un comportement qui 
    // dépend des autres véhicules, on passe en paramètre le tableau des véhicules 
    // et le chemin
    v.applyBehaviors(neighbors, path);
    // on a regroupé update, draw etc. dans une méthode run (update, borders, display, etc.)
    v.run();
  }
  for (const snake of snakes) {
    snake.move(path, neighborsForSnake(snake, neighbors));
    snake.show();
  }
}

function neighborsForSnake(snake, allNeighbors) {
  const ownSegments = new Set(snake.anneaux);
  return allNeighbors.filter(vehicle => !ownSegments.has(vehicle));
}

function newSnake(x, y) {
  const snake = new SnakePathFollowing(x, y, 12, snakeSize,
    color(random(40, 200), random(70, 190), random(40, 200)));
  snake.followWeight = snakeFollowWeight;
  snake.separationWeight = snakeSeparationWeight;
  snake.setRingSpacing(snakeSpacing);
  snake.setSize(snakeSize);
  snake.setSeparationDistance(entitySpacing);
  snakes.push(snake);
  document.getElementById('snake-count').value = `${snakes.length} serpent${snakes.length > 1 ? 's' : ''}`;
  return snake;
}

function bindSnakeControls() {
  const synchronize = () => {
    snakeFollowWeight = Number(document.getElementById('snake-follow').value);
    snakeSeparationWeight = Number(document.getElementById('snake-separation').value);
    circuitWidth = Number(document.getElementById('circuit-width').value);
    snakeSpacing = Number(document.getElementById('snake-spacing').value);
    snakeSize = Number(document.getElementById('snake-size').value);
    const entitySpacingEl = document.getElementById('entity-spacing');
    if (entitySpacingEl) {
      entitySpacing = Number(entitySpacingEl.value);
    }
    if (path) path.radius = circuitWidth;
    for (const v of vehicles) {
      v.separationDistance = entitySpacing;
    }
    for (const snake of snakes) {
      snake.followWeight = snakeFollowWeight;
      snake.separationWeight = snakeSeparationWeight;
      snake.setRingSpacing(snakeSpacing);
      snake.setSize(snakeSize);
      snake.setSeparationDistance(entitySpacing);
    }
    document.getElementById('snake-follow-value').value = snakeFollowWeight.toFixed(1);
    document.getElementById('snake-separation-value').value = snakeSeparationWeight.toFixed(1);
    document.getElementById('circuit-width-value').value = `${circuitWidth.toFixed(0)} px`;
    document.getElementById('snake-spacing-value').value = `${snakeSpacing.toFixed(0)} px`;
    document.getElementById('snake-size-value').value = `${snakeSize.toFixed(0)} px`;
    const entitySpacingValEl = document.getElementById('entity-spacing-value');
    if (entitySpacingValEl) {
      entitySpacingValEl.value = `${entitySpacing.toFixed(0)} px`;
    }
  };
  for (const id of ['snake-follow', 'snake-separation', 'circuit-width', 'snake-spacing', 'snake-size', 'entity-spacing']) {
    const el = document.getElementById(id);
    if (!el) continue;
    el.addEventListener('input', synchronize);
    el.addEventListener('change', synchronize);
  }

  const addSnakeBtn = document.getElementById('add-snake-btn');
  if (addSnakeBtn) {
    addSnakeBtn.addEventListener('click', () => {
      const startPt = path?.points?.[0];
      const sx = startPt ? startPt.x : width * 0.5;
      const sy = startPt ? startPt.y : height * 0.5;
      newSnake(sx, sy);
    });
  }

  const toggleBtn = document.getElementById('controls-toggle');
  const controlsPanel = document.getElementById('controls');
  if (toggleBtn && controlsPanel) {
    toggleBtn.addEventListener('click', () => {
      const isOpen = !controlsPanel.classList.toggle('controls--collapsed');
      toggleBtn.textContent = isOpen ? 'Masquer' : 'Afficher';
      toggleBtn.setAttribute('aria-expanded', String(isOpen));
    });
  }

  const debugToggle = document.getElementById('debug-toggle');
  if (debugToggle) {
    debugToggle.checked = debug;
    debugToggle.addEventListener('change', () => {
      debug = debugToggle.checked;
      Vehicle.debug = debug;
    });
  }

  synchronize();
}

// Nouveau circuit au hasard, de la complexité choisie
function newPath() {
  circuitSeed = Math.floor(random(1000000));
  buildPath();
}

// (Re)construit le circuit de la graine courante.
// Quand on bouge le curseur, on garde la graine ; le bouton en tire une nouvelle.
function buildPath() {
  const generator = new CircuitGenerator(circuitSeed);
  // place pour deux demi-routes et un intervalle entre deux portions du circuit
  const clearance = min(circuitWidth, 35) * 2 + 20;
  const points = generator.generer(circuitComplexity, circuitZone(), clearance);

  path = new Path();
  path.radius = circuitWidth;
  for (const p of points) path.addPoint(p.x, p.y);
}

// Zone du canvas réservée au circuit : à gauche du panneau s'il est ouvert et qu'il reste de la place
function circuitZone() {
  const margin = 70;
  let right = width;
  const panel = document.getElementById('controls');
  if (panel && !panel.classList.contains('controls--collapsed')) {
    const left = panel.getBoundingClientRect().left;
    if (left > 600) right = left;
  }
  return { x: margin, y: margin, l: max(200, right - 2 * margin), h: max(200, height - 2 * margin) };
}

function readCircuitComplexity() {
  const slider = document.getElementById('circuit-complexity');
  if (!slider) return;
  circuitComplexity = Number(slider.value);
  document.getElementById('circuit-complexity-value').value = circuitComplexity === 0 ? 'ovale' : `${circuitComplexity}`;
}

function bindCircuitControls() {
  const slider = document.getElementById('circuit-complexity');
  if (slider) {
    slider.addEventListener('input', () => {
      readCircuitComplexity();
      buildPath();
    });
  }
  const newCircuitBtn = document.getElementById('new-circuit-btn');
  if (newCircuitBtn) newCircuitBtn.addEventListener('click', newPath);
}

function newVehicle(x, y) {
  let maxspeed = random(1, 3);
  let maxforce = 0.3;
  let v = new Vehicle(x, y, maxspeed, maxforce);
  v.separationDistance = entitySpacing;
  vehicles.push(v);
  return v;
}

function keyPressed(event) {
  if (document.activeElement?.matches('input, select, textarea')) return;
  const pressed = key.toLowerCase();
  if (pressed === "t") {
    if (!event?.repeat) newSnake(constrain(mouseX, 0, width), constrain(mouseY, 0, height));
  } else if (pressed === "d") {
    debug = !debug;
    Vehicle.debug = debug;
    const debugToggle = document.getElementById('debug-toggle');
    if (debugToggle) debugToggle.checked = debug;
  } else if (pressed === "s") {
    let v = newVehicle(mouseX, mouseY);
    v.maxSpeed = 7;
    v.couleur = "red";
  } else if (pressed === "w") {
    // Création d'un véhicule vert avec comportement Wander de Craig Reynolds
    let v = new Vehicle(mouseX, mouseY, 4, 0.2);
    v.wanderWeight = 1;
    v.followPathWeight = 0;
    v.separateWeight = 2;
    v.r = 28;
    v.couleur = "lightgreen";
    vehicles.push(v);
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

function mouseDragged(event) {
  if (event?.target?.closest?.('#controls')) return;
  if (mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height) 
    newVehicle(mouseX, mouseY);
}
