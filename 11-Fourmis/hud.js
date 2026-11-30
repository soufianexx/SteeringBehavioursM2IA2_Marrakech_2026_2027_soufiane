/*
  HUD : score, récolte, population, jour et nuit, vies, messages et barre d'outils.
  Le DOM n'est modifié que si la valeur change.
*/
class Hud {
  static OUTILS = [
    ["observer", "Observer", "1"],
    ["nourriture", "Nourriture", "2"],
    ["pierre", "Pierre", "3"],
    ["araignee", "Araignée", "4"],
    ["gomme", "Gomme", "5"]
  ];

  constructor(surOutil) {
    this.racine = document.getElementById("hud");
    this.$ = id => this.racine.querySelector("#" + id);
    this.cache = {};
    this.surOutil = surOutil;
    this.toasts = this.$("toasts");
    this.outils = this.$("outils");
    for (const [id, nom, touche] of Hud.OUTILS) {
      const b = document.createElement("button");
      b.className = "outil";
      b.dataset.outil = id;
      b.innerHTML = `<span class="outil__icone outil__icone--${id}"></span><span>${nom}</span><kbd>${touche}</kbd>`;
      b.addEventListener("click", () => {
        sons.clic();
        this.surOutil(id);
      });
      this.outils.appendChild(b);
    }
  }

  ecrire(id, texte) {
    if (this.cache[id] === texte) return;
    this.cache[id] = texte;
    this.$(id).textContent = texte;
  }

  style(id, propriete, valeur) {
    const cle = id + propriete;
    if (this.cache[cle] === valeur) return;
    this.cache[cle] = valeur;
    this.$(id).style.setProperty(propriete, valeur);
  }

  montrer(visible, mode) {
    this.racine.hidden = !visible;
    this.racine.dataset.mode = mode;
  }

  choisirOutil(id) {
    for (const b of this.outils.children) b.classList.toggle("actif", b.dataset.outil === id);
  }

  maj(jeu) {
    const m = jeu.monde;
    const def = m.terrain.def;
    const joueur = jeu.mode === "joueur";
    this.ecrire("hud-terrain", def.nom + (joueur ? " · Leader" : " · Observation"));
    this.ecrire("hud-score", m.score.toLocaleString("fr-FR"));
    this.ecrire("hud-recolte-nom", joueur ? "Ton escouade" : "Récolte");
    if (joueur) {
      this.ecrire("hud-recolte", `${m.recolteJoueur} / ${def.objectif}`);
      this.style("hud-barre", "width", Math.min(100, m.recolteJoueur / def.objectif * 100).toFixed(1) + "%");
    } else {
      this.ecrire("hud-recolte", `${m.recolte} portions`);
      this.style("hud-barre", "width", Math.min(100, (m.recolte % 50) * 2) + "%");
    }
    const r = m.rangs();
    this.ecrire("hud-ouvrieres", r.ouvriere);
    this.ecrire("hud-eclaireuses", r.eclaireuse);
    this.ecrire("hud-leaders", r.leader);
    this.ecrire("hud-morts", m.morts);
    this.ecrire("hud-pistes", m.pistes.filter(p => p.vivante).length);
    const minutes = Math.max(1 / 60, jeu.temps / 60);
    this.ecrire("hud-debit", (m.recolte / minutes).toFixed(1));

    // jour et nuit
    this.style("hud-soleil", "left", (jeu.avancementJour * 100).toFixed(2) + "%");
    if (joueur) {
      const reste = Math.max(0, Math.ceil(def.duree - jeu.temps));
      this.ecrire("hud-temps", reste > 0 ? `Nuit dans ${Math.floor(reste / 60)}:${String(reste % 60).padStart(2, "0")}` : "Nuit");
      const coeurs = "♥".repeat(Math.max(0, m.joueur.vies)) + "♡".repeat(Math.max(0, FourmiJoueur.VIES - m.joueur.vies));
      this.ecrire("hud-vies", coeurs);
      this.ecrire("hud-suiveuses", `${jeu.suiveuses().length} fourmis te suivent`);
    } else {
      this.ecrire("hud-temps", jeu.nuit > 0.4 ? "Nuit" : jeu.nuit > 0.05 ? "Crépuscule" : "Jour");
      this.ecrire("hud-vies", "");
      this.ecrire("hud-suiveuses", `×${reglages.vitesseSimulation}`);
    }
  }

  // message temporaire en haut de l'écran
  message(texte, genre = "info") {
    // le même message déjà affiché n'est pas répété
    for (const autre of this.toasts.children) if (autre.textContent === texte && !autre.classList.contains("toast--sort")) return;
    const t = document.createElement("div");
    t.className = "toast toast--" + genre;
    t.textContent = texte;
    this.toasts.prepend(t);
    while (this.toasts.children.length > 4) this.toasts.lastChild.remove();
    setTimeout(() => t.classList.add("toast--sort"), 3200);
    setTimeout(() => t.remove(), 3800);
  }
}
