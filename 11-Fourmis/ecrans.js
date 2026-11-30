/*
  Écrans HTML posés sur le canvas : menu (dans les chambres de la fourmilière), aide, pause, fin.
  L'écran est reconstruit à chaque affichage : aucun écouteur ne s'accumule.
*/
class Ecrans {
  constructor(jeu) {
    this.jeu = jeu;
    this.racine = document.getElementById("ecran");
  }

  cacher() {
    this.racine.className = "";
    this.racine.replaceChildren();
    this.etat = null;
  }

  montrer(etat) {
    this.etat = etat;
    this.racine.replaceChildren();
    this.racine.className = "visible ecran--" + etat.toLowerCase();
    if (etat === "MENU") this.menu();
    else if (etat === "AIDE") this.aide();
    else if (etat === "PAUSE") this.pause();
    else this.fin(etat === "VICTOIRE");
  }

  el(balise, classe, texte, parent) {
    const e = document.createElement(balise);
    if (classe) e.className = classe;
    if (texte) e.textContent = texte;
    parent.appendChild(e);
    return e;
  }

  bouton(texte, classe, action, parent) {
    const b = this.el("button", classe, texte, parent);
    b.addEventListener("click", () => {
      sons.clic();
      action();
    });
    b.addEventListener("mouseenter", () => sons.survol());
    return b;
  }

  // ---------------- menu ----------------

  menu() {
    const scene = this.jeu.scene;
    const titre = this.el("header", "titre", "", this.racine);
    const h1 = this.el("h1", "", "", titre);
    [..."Phéromia"].forEach((lettre, i) => {
      this.el("span", "", lettre, h1).style.animationDelay = i * 0.12 + "s";
    });
    this.el("p", "", "Une colonie, des phéromones, un cerveau qui apprend.", titre);
    titre.style.top = scene.surface * 0.42 + "px";

    const placer = (e, id) => {
      const c = scene.chambres[id];
      Object.assign(e.style, {
        left: c.x - c.rx + "px", top: c.y - c.ry + "px", width: c.rx * 2 + "px", height: c.ry * 2 + "px"
      });
      e.addEventListener("mouseenter", () => { scene.survol = id; });
      e.addEventListener("mouseleave", () => { if (scene.survol === id) scene.survol = null; });
      e.addEventListener("focus", () => { scene.survol = id; });
    };

    const jouer = this.bouton("", "chambre chambre--grande", () => this.jeu.demarrer("joueur"), this.racine);
    this.el("strong", "", "Jouer", jouer);
    this.el("span", "", "Tu es la fourmi leader", jouer);
    placer(jouer, "jouer");

    const observer = this.bouton("", "chambre chambre--grande", () => this.jeu.demarrer("spectateur"), this.racine);
    this.el("strong", "", "Observer", observer);
    this.el("span", "", "La colonie cherche et apprend seule", observer);
    placer(observer, "observer");

    // choix du terrain et du cerveau
    const options = this.el("div", "chambre chambre--options", "", this.racine);
    placer(options, "terrain");
    this.el("span", "etiquette", "Terrain", options);
    const terrains = this.el("div", "puces", "", options);
    const puces = [];
    for (const [numero, d] of Object.entries(Terrain.DEFINITIONS)) {
      const b = this.bouton("", "puce", () => {
        this.jeu.choixTerrain = Number(numero);
        maj();
      }, terrains);
      b.style.setProperty("--fond", `linear-gradient(150deg, ${d.apercu[0]}, ${d.apercu[1]})`);
      this.el("b", "", d.nom, b);
      b.title = d.description;
      puces.push([b, Number(numero)]);
    }
    this.el("span", "etiquette", "Cerveau", options);
    const cerveaux = this.el("div", "puces", "", options);
    const choixCerveau = [["entraine", "Entraîné"], ["vierge", "Vierge (apprend en direct)"]].map(([id, nom]) => {
      const b = this.bouton(nom, "puce puce--texte", () => {
        this.jeu.choixCerveau = id;
        maj();
      }, cerveaux);
      return [b, id];
    });
    const description = this.el("p", "description", "", options);
    const maj = () => {
      puces.forEach(([b, n]) => b.classList.toggle("choisi", n === this.jeu.choixTerrain));
      choixCerveau.forEach(([b, id]) => b.classList.toggle("choisi", id === this.jeu.choixCerveau));
      const d = Terrain.DEFINITIONS[this.jeu.choixTerrain];
      description.textContent = `${d.description} En jeu : rapporte ${d.objectif} portions avec ton escouade avant la nuit.`;
    };
    maj();

    const aide = this.bouton("Commandes", "chambre chambre--petite", () => this.montrer("AIDE"), this.racine);
    placer(aide, "aide");
    const son = this.bouton(sons.actif ? "Son : ON" : "Son : OFF", "chambre chambre--petite", () => {
      sons.basculer();
      son.textContent = sons.actif ? "Son : ON" : "Son : OFF";
    }, this.racine);
    placer(son, "son");
  }

  carte(titre) {
    const carte = this.el("div", "carte", "", this.racine);
    if (titre) this.el("h2", "", titre, carte);
    return carte;
  }

  aide() {
    const carte = this.carte("Commandes");
    const colonnes = this.el("div", "colonnes", "", carte);
    const liste = (titre, lignes) => {
      const bloc = this.el("section", "", "", colonnes);
      this.el("h3", "", titre, bloc);
      const dl = this.el("dl", "", "", bloc);
      for (const [touche, texte] of lignes) {
        this.el("dt", "", touche, dl);
        this.el("dd", "", texte, dl);
      }
    };
    liste("Jouer (fourmi leader)", [
      ["Souris / flèches", "déplacer la leader"],
      ["Clic / glisser", "choisir des fourmis à guider"],
      ["Espace", "rallier les fourmis proches"],
      ["F (maintenir)", "tracer une piste verte"],
      ["G", "lâcher une alerte rouge"],
      ["Maj", "courir (souffle limité)"],
      ["X / clic droit", "libérer les fourmis"],
      ["Molette", "zoom"]
    ]);
    liste("Observer", [
      ["1 à 5", "outils : observer, nourriture, pierre, araignée, gomme"],
      ["Clic sur une fourmi", "voir son cerveau et la suivre"],
      ["Glisser / molette", "déplacer, zoomer"],
      ["C", "suivre la meilleure fourmi"]
    ]);
    liste("Partout", [
      ["P / Échap", "pause"],
      ["R", "réglages"],
      ["N", "vue du cerveau"],
      ["D", "debug : rayons, forces, actions"],
      ["H", "mode cinéma (pour filmer)"],
      ["M", "son"]
    ]);
    const regles = this.el("p", "regles", "", carte);
    regles.textContent = "+10 points par nourriture trouvée, +25 de bonus quand elle arrive au nid. " +
      "Les araignées mangent les fourmis seules : restez en groupe. Cinq fourmis ensemble blessent l'araignée.";
    const actions = this.el("div", "actions", "", carte);
    this.bouton("Retour", "principal", () => this.montrer(this.jeu.etat === "PAUSE" ? "PAUSE" : "MENU"), actions);
  }

  pause() {
    const carte = this.carte("Pause");
    const actions = this.el("div", "actions", "", carte);
    this.bouton("Reprendre", "principal", () => this.jeu.basculerPause(), actions);
    this.bouton("Commandes", "secondaire", () => this.montrer("AIDE"), actions);
    this.bouton("Menu", "secondaire", () => this.jeu.allerAuMenu(), actions);
  }

  fin(victoire) {
    const m = this.jeu.monde;
    const carte = this.carte(victoire ? "La colonie est sauvée !" : this.jeu.raisonFin);
    carte.classList.add(victoire ? "carte--victoire" : "carte--defaite");
    this.el("p", "score", m.score.toLocaleString("fr-FR") + " points", carte);
    const stats = this.el("dl", "stats", "", carte);
    for (const [nom, valeur] of [
      ["Ton escouade", m.recolteJoueur], ["Toute la colonie", m.recolte], ["Naissances", m.naissances],
      ["Pertes", m.morts], ["Araignées vaincues", m.araigneesTuees]
    ]) {
      const paire = this.el("div", "", "", stats);
      this.el("dt", "", nom, paire);
      this.el("dd", "", String(valeur), paire);
    }
    if (this.jeu.record) this.el("p", "record", "Nouveau record !", carte);
    const actions = this.el("div", "actions", "", carte);
    this.bouton("Rejouer", "principal", () => this.jeu.demarrer(this.jeu.mode), actions);
    this.bouton("Menu", "secondaire", () => this.jeu.allerAuMenu(), actions);
  }
}
