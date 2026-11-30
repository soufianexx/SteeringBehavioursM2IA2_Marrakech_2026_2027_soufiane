/*
  Ecrans HTML posés sur le canvas : menu, pause, mort, victoire.
  L'écran est reconstruit à chaque affichage : aucun écouteur ne s'accumule.
*/
class Ecrans {
  constructor(jeu) {
    this.jeu = jeu;
    this.racine = document.createElement("div");
    this.racine.id = "ecran";
    document.body.appendChild(this.racine);
  }

  cacher() {
    this.racine.classList.remove("visible");
    this.racine.replaceChildren();
  }

  montrer(etat) {
    this.racine.replaceChildren();
    // carte centrale, dont l'animation d'apparition redémarre
    this.carte = this.element("div", "carte", "", this.racine);
    if (etat === "MENU") this.menu();
    else if (etat === "PAUSE") this.pause();
    else if (etat === "MORT") this.mort();
    else if (etat === "VICTOIRE") this.victoire();
    this.racine.classList.add("visible");
  }

  element(balise, classe, texte, parent = this.carte) {
    const e = document.createElement(balise);
    e.className = classe;
    e.textContent = texte;
    parent.appendChild(e);
    return e;
  }

  bouton(texte, classe, action, parent = this.carte) {
    const b = this.element("button", classe, texte, parent);
    b.addEventListener("click", () => {
      sons.clic();
      action();
    });
    return b;
  }

  texteSon() {
    return "Son : " + (sons.actif ? "ON" : "OFF");
  }

  boutonSon(parent) {
    this.son = this.bouton(this.texteSon(), "secondaire", () => {
      sons.basculer();
      this.majSon();
    }, parent);
  }

  // met à jour le bouton du son s'il est affiché
  majSon() {
    if (this.son) this.son.textContent = this.texteSon();
  }

  menu() {
    const titre = this.element("h1", "", "");
    [..."ONDULA"].forEach((lettre, i) => {
      this.element("span", "", lettre, titre).style.animationDelay = (i * 0.15) + "s";
    });
    this.element("p", "sous-titre", "Ondulez, mangez, survivez.");

    const liste = this.element("div", "niveaux", "");
    const boutons = [];
    for (const [numero, n] of Object.entries(Niveau.DEFINITIONS)) {
      const b = this.bouton("", "niveau", () => {
        this.jeu.choix = Number(numero);
        majChoix();
      }, liste);
      b.style.background = `linear-gradient(160deg, ${n.fond[0]}, ${n.fond[1]})`;
      this.element("strong", "", numero + ". " + n.nom, b);
      this.element("span", "", n.description, b);
      this.element("em", "", "Objectif : " + n.objectif + " repas", b);
      this.element("em", "", "Meilleur : " + this.jeu.meilleur(Number(numero)), b);
      boutons.push({ b, numero: Number(numero) });
    }
    const majChoix = () => boutons.forEach(({ b, numero }) =>
      b.classList.toggle("choisi", numero === this.jeu.choix));
    majChoix();

    const actions = this.element("div", "actions", "");
    this.bouton("Start", "principal", () => this.jeu.demarrer(this.jeu.choix), actions);
    this.boutonSon(actions);
    const regles = this.element("ul", "regles", "");
    [
      "🍒 Fruits et 🐭 souris : des repas pour grandir (les souris fuient, coincez-les)",
      "🟢 Serpent plus court que vous : dévorez-le  ·  🔴 plus long : fuyez-le",
      "🟣 Le rival vous vole les repas  ·  Enchaînez les repas pour un combo (jusqu'à ×5)",
      "Bonus : 🧲 aimant  ·  🛡️ bouclier  ·  ⏳ ralenti  ·  👻 fantôme"
    ].forEach(t => this.element("li", "", t, regles));
    this.element("p", "aide",
      "Souris : diriger  ·  Espace : boost  ·  p ou Échap : pause  ·  m : son  ·  r : réglages  ·  d : debug");
  }

  pause() {
    this.element("h2", "", "Pause");
    const actions = this.element("div", "actions", "");
    this.bouton("Reprendre", "principal", () => this.jeu.basculerPause(), actions);
    this.boutonSon(actions);
    this.bouton("Menu", "secondaire", () => this.jeu.allerAuMenu(), actions);
  }

  resultat(titre, classe) {
    this.element("h2", classe, titre);
    this.element("p", "score", this.jeu.score + " points");
    this.element("p", "", this.jeu.fruitsManges + " repas, " + this.jeu.serpentsManges
      + " serpent" + (this.jeu.serpentsManges > 1 ? "s" : "") + " dévoré" + (this.jeu.serpentsManges > 1 ? "s" : "")
      + ", longueur " + this.jeu.joueurLongueur);
    if (this.jeu.record) this.element("p", "record", "Nouveau record !");
    return this.element("div", "actions", "");
  }

  mort() {
    const actions = this.resultat("Perdu !", "perdu");
    if (this.jeu.causeMort) this.carte.insertBefore(this.element("p", "cause", this.jeu.causeMort), actions);
    this.bouton("Rejouer", "principal", () => this.jeu.demarrer(this.jeu.niveau.numero), actions);
    this.bouton("Menu", "secondaire", () => this.jeu.allerAuMenu(), actions);
  }

  victoire() {
    const numero = this.jeu.niveau.numero;
    const dernier = !Niveau.DEFINITIONS[numero + 1];
    const actions = this.resultat(dernier ? "Vous avez tout gagné !" : "Niveau réussi !", "gagne");
    if (!dernier) {
      this.bouton("Niveau suivant", "principal", () => this.jeu.demarrer(numero + 1), actions);
    }
    this.bouton("Menu", dernier ? "principal" : "secondaire", () => this.jeu.allerAuMenu(), actions);
  }
}
