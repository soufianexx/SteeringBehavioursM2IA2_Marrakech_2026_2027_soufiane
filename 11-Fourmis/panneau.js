/*
  Panneau de réglages : onglets, curseurs avec boutons − et +.
  surChangement(propriete, valeur) est appelé à chaque modification.
*/
class Panneau {
  static ONGLETS = {
    Colonie: [
      ["nbFourmis", "Fourmis", 0, 150, 1, v => v],
      ["vitesseMax", "Vitesse max", 1, 4, 0.1, v => v.toFixed(1)],
      ["forceMax", "Force max", 0.05, 0.5, 0.01, v => v.toFixed(2)],
      ["distanceSeparation", "Distance entre fourmis", 8, 60, 1, v => v + " px"],
      ["poidsSeparation", "Poids séparation", 0, 4, 0.1, v => v.toFixed(1)]
    ],
    Sens: [
      ["rayonPheromone", "Détection phéromones", 20, 200, 5, v => v + " px"],
      ["rayonNourriture", "Détection nourriture", 30, 300, 5, v => v + " px"],
      ["rayonDanger", "Détection danger", 50, 350, 10, v => v + " px"],
      ["rayonGroupe", "Rayon du groupe", 30, 200, 5, v => v + " px"]
    ],
    Monde: [
      ["dureePheromone", "Durée phéromones", 5, 120, 1, v => v + " s"],
      ["largeurPiste", "Largeur de piste", 4, 40, 1, v => v + " px"],
      ["nbNourritures", "Réserves de nourriture", 1, 12, 1, v => v],
      ["nbAraignees", "Araignées", 0, 6, 1, v => v],
      ["nbScarabees", "Scarabées", 0, 4, 1, v => v],
      ["vitesseSimulation", "Vitesse de simulation", 1, 8, 1, v => "×" + v]
    ],
    IA: [
      ["exploration", "Exploration minimale (ε)", 0, 100, 1, v => v + " %"],
      ["tauxApprentissage", "Taux d'apprentissage", 0.1, 5, 0.1, v => (v / 1000).toFixed(4)]
    ],
    Son: [
      ["volume", "Volume", 0, 100, 1, v => v + " %"]
    ]
  };

  constructor(surChangement, actions) {
    this.surChangement = surChangement;
    this.lignes = {};
    this.racine = document.getElementById("panneau");
    this.racine.replaceChildren();

    const entete = this.creer("div", "panneau__entete", this.racine);
    this.creer("h2", "", entete, "Réglages");
    this.bascule = this.creer("button", "panneau__replier", entete, "−");
    this.bascule.title = "Replier (r)";
    this.bascule.addEventListener("click", () => this.basculer());

    this.contenu = this.creer("div", "panneau__contenu", this.racine);
    const onglets = this.creer("div", "onglets", this.contenu);
    this.pages = {};
    for (const nom of Object.keys(Panneau.ONGLETS)) {
      const b = this.creer("button", "onglet", onglets, nom);
      b.addEventListener("click", () => this.ouvrir(nom));
      const page = this.creer("div", "page", this.contenu);
      for (const def of Panneau.ONGLETS[nom]) this.creerLigne(page, ...def);
      this.pages[nom] = { b, page };
    }

    // options propres à l'IA et au son
    const ia = this.pages.IA.page;
    this.apprentissage = this.creerCase(ia, "Apprentissage actif", reglages.apprentissage, v => {
      reglages.apprentissage = v;
      this.surChangement("apprentissage", v);
    });
    this.infoIA = this.creer("p", "panneau__info", ia);
    const boutons = this.creer("div", "panneau__boutons", ia);
    this.bouton(boutons, "Cerveau vierge", actions.cerveauVierge);
    this.bouton(boutons, "Cerveau entraîné", actions.cerveauEntraine);
    this.bouton(boutons, "Exporter", actions.exporter);
    const son = this.pages.Son.page;
    this.bouton(this.creer("div", "panneau__boutons", son), "Son : ON / OFF (m)", actions.son);

    const bas = this.creer("div", "panneau__bas", this.contenu);
    this.debug = this.creerCase(bas, "Mode debug (d)", Vehicle.debug, v => { Vehicle.debug = v; });
    this.ouvrir("Colonie");
    this.ouvert = window.innerWidth > 900;
    this.afficher();
  }

  creer(balise, classe, parent, texte = "") {
    const e = document.createElement(balise);
    if (classe) e.className = classe;
    if (texte) e.textContent = texte;
    parent.appendChild(e);
    return e;
  }

  bouton(parent, texte, action) {
    const b = this.creer("button", "panneau__action", parent, texte);
    b.addEventListener("click", () => {
      sons.clic();
      action();
    });
    return b;
  }

  creerCase(parent, texte, valeur, action) {
    const label = this.creer("label", "case", parent);
    const input = this.creer("input", "", label);
    input.type = "checkbox";
    input.checked = valeur;
    this.creer("span", "", label, texte);
    input.addEventListener("change", () => action(input.checked));
    return input;
  }

  creerLigne(page, propriete, nom, min, max, pas, formater) {
    const ligne = this.creer("div", "ligne", page);
    const label = this.creer("label", "ligne__nom", ligne, nom);
    const sortie = this.creer("output", "ligne__valeur", ligne);
    const moins = this.creer("button", "ligne__pas", ligne, "−");
    const curseur = this.creer("input", "", ligne);
    const plus = this.creer("button", "ligne__pas", ligne, "+");
    curseur.type = "range";
    curseur.id = "r-" + propriete;
    label.htmlFor = curseur.id;
    Object.assign(curseur, { min, max, step: pas });
    moins.setAttribute("aria-label", nom + " : baisser");
    plus.setAttribute("aria-label", nom + " : augmenter");

    const appliquer = valeur => {
      valeur = Math.round(Math.min(max, Math.max(min, valeur)) / pas) * pas;
      valeur = Number(valeur.toFixed(4));
      reglages[propriete] = valeur;
      curseur.value = valeur;
      sortie.value = formater(valeur);
      this.surChangement(propriete, valeur);
    };
    curseur.addEventListener("input", () => appliquer(Number(curseur.value)));
    moins.addEventListener("click", () => appliquer(reglages[propriete] - pas));
    plus.addEventListener("click", () => appliquer(reglages[propriete] + pas));
    this.lignes[propriete] = { curseur, sortie, formater };
    this.majLigne(propriete);
  }

  // affiche une valeur changée par le jeu (naissances, morts, outils)
  majLigne(propriete) {
    const l = this.lignes[propriete];
    if (!l || document.activeElement === l.curseur) return;
    if (Number(l.curseur.value) !== reglages[propriete]) l.curseur.value = reglages[propriete];
    const texte = String(l.formater(reglages[propriete]));
    if (l.sortie.value !== texte) l.sortie.value = texte;
  }

  majTout() {
    for (const p of Object.keys(this.lignes)) this.majLigne(p);
    this.debug.checked = Vehicle.debug;
    this.apprentissage.checked = reglages.apprentissage;
  }

  majInfoIA(cerveau) {
    if (!this.ouvert || this.ongletOuvert !== "IA") return;
    const texte = `ε actuel ${(cerveau.epsilon * 100).toFixed(1)} % · ${cerveau.memoire.length} souvenirs · ` +
      `${cerveau.apprentissages} lots appris · cerveau ${cerveau.entraine ? "entraîné" : "vierge"}`;
    if (this.infoIA.textContent !== texte) this.infoIA.textContent = texte;
  }

  ouvrir(nom) {
    this.ongletOuvert = nom;
    for (const [n, { b, page }] of Object.entries(this.pages)) {
      b.classList.toggle("actif", n === nom);
      page.hidden = n !== nom;
    }
  }

  basculer() {
    this.ouvert = !this.ouvert;
    this.afficher();
  }

  afficher() {
    this.contenu.hidden = !this.ouvert;
    this.bascule.textContent = this.ouvert ? "−" : "+";
    this.racine.classList.toggle("replie", !this.ouvert);
  }
}
