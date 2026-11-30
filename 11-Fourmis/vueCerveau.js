/*
  Vue du cerveau : le réseau de la colonie appliqué à la fourmi suivie (activations en direct),
  la valeur Q de chaque action et la courbe de récompense moyenne.
*/
class VueCerveau {
  static COULEURS = { positif: "#ffcf5a", negatif: "#5ab8ff", texte: "#f7e9d3", doux: "rgba(247,233,211,0.55)" };

  constructor() {
    this.racine = document.getElementById("cerveau");
    this.titre = document.getElementById("cerveau-titre");
    this.canvas = document.getElementById("cerveau-canvas");
    this.ctx = this.canvas.getContext("2d");
    this.ouvert = true;
    this.redimensionner();
  }

  redimensionner() {
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const l = this.canvas.clientWidth || 300;
    const h = this.canvas.clientHeight || 236;
    this.canvas.width = Math.round(l * ratio);
    this.canvas.height = Math.round(h * ratio);
    this.l = l;
    this.h = h;
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  basculer() {
    this.ouvert = !this.ouvert;
    this.racine.hidden = !this.ouvert;
  }

  dessiner(cerveau, fourmi) {
    if (!this.ouvert || !fourmi) return;
    const ctx = this.ctx;
    const { l, h } = this;
    ctx.clearRect(0, 0, l, h);

    const rang = { ouvriere: "ouvrière", eclaireuse: "éclaireuse", leader: "leader" }[fourmi.rang];
    const qui = fourmi instanceof FourmiJoueur ? "toi" : `fourmi n°${fourmi.id} · ${rang} · ${fourmi.points} pts`;
    if (this.titre.textContent !== qui) this.titre.textContent = qui;

    const etat = fourmi.etatActuel || new Array(8).fill(0);
    const reseau = cerveau.reseau;
    const q = Array.from(reseau.predire(etat));
    const choisie = fourmi.guide ? -1 : (fourmi instanceof FourmiJoueur ? cerveau.meilleure(q) : fourmi.action);

    // positions des neurones
    const hautReseau = 150;
    const xs = [74, 132, 186, 236];
    const couches = reseau.tailles.map((n, c) => {
      const pas = (hautReseau - 16) / Math.max(1, n - 1);
      return Array.from({ length: n }, (_, i) => ({ x: xs[c], y: 10 + i * pas }));
    });

    // liaisons : couleur selon le signe du poids, opacité selon la force du signal
    ctx.lineWidth = 1;
    for (let c = 0; c < reseau.poids.length; c++) {
      const w = reseau.poids[c];
      const nIn = reseau.tailles[c];
      const act = reseau.activations[c];
      for (let j = 0; j < couches[c + 1].length; j++) {
        for (let i = 0; i < nIn; i++) {
          const signal = w[j * nIn + i] * act[i];
          const a = Math.min(0.75, Math.abs(signal) * 0.9);
          if (a < 0.04) continue;
          ctx.strokeStyle = signal > 0 ? `rgba(255,207,90,${a})` : `rgba(90,184,255,${a})`;
          ctx.beginPath();
          ctx.moveTo(couches[c][i].x, couches[c][i].y);
          ctx.lineTo(couches[c + 1][j].x, couches[c + 1][j].y);
          ctx.stroke();
        }
      }
    }

    // neurones
    for (let c = 0; c < couches.length; c++) {
      const act = reseau.activations[c];
      const derniere = c === couches.length - 1;
      const qMax = derniere ? Math.max(...q.map(Math.abs), 0.01) : 1;
      couches[c].forEach((p, i) => {
        const v = derniere ? act[i] / qMax : act[i];
        ctx.fillStyle = v >= 0 ? `rgba(255,207,90,${0.15 + Math.min(1, v) * 0.85})` : `rgba(90,184,255,${0.15 + Math.min(1, -v) * 0.85})`;
        ctx.strokeStyle = derniere && i === choisie ? "#ffffff" : "rgba(0,0,0,0.5)";
        ctx.lineWidth = derniere && i === choisie ? 2 : 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, c === 0 || derniere ? 5 : 3.6, 0, 7);
        ctx.fill();
        ctx.stroke();
      });
    }

    // étiquettes
    ctx.font = "10.5px Rubik, 'Segoe UI', sans-serif";
    ctx.textBaseline = "middle";
    ctx.textAlign = "right";
    couches[0].forEach((p, i) => {
      ctx.fillStyle = etat[i] > 0.05 ? VueCerveau.COULEURS.texte : VueCerveau.COULEURS.doux;
      ctx.fillText(CerveauColonie.ENTREES[i], p.x - 9, p.y);
    });
    ctx.textAlign = "left";
    couches[couches.length - 1].forEach((p, i) => {
      ctx.fillStyle = i === choisie ? "#ffffff" : VueCerveau.COULEURS.doux;
      ctx.font = (i === choisie ? "600 " : "") + "10.5px Rubik, 'Segoe UI', sans-serif";
      ctx.fillText(CerveauColonie.ACTIONS[i], p.x + 9, p.y);
    });
    if (fourmi.guide) {
      ctx.fillStyle = "#78e1ff";
      ctx.fillText("suit le joueur", 250, hautReseau + 1);
    }

    this.dessinerCourbe(cerveau.courbe, hautReseau + 14, h - hautReseau - 18);
  }

  dessinerCourbe(courbe, y0, hauteur) {
    const ctx = this.ctx;
    const x0 = 10;
    const largeur = this.l - 20;
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    ctx.fillRect(x0, y0, largeur, hauteur);
    ctx.fillStyle = VueCerveau.COULEURS.doux;
    ctx.font = "10px Rubik, 'Segoe UI', sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText("récompense moyenne par décision", x0 + 4, y0 + 3);
    if (courbe.length < 2) return;
    const min = Math.min(0, ...courbe);
    const max = Math.max(0.05, ...courbe);
    const y = v => y0 + hauteur - 3 - (v - min) / (max - min) * (hauteur - 16);
    // ligne du zéro
    ctx.strokeStyle = "rgba(255,255,255,0.15)";
    ctx.beginPath();
    ctx.moveTo(x0, y(0));
    ctx.lineTo(x0 + largeur, y(0));
    ctx.stroke();
    ctx.strokeStyle = "#7dffb0";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    courbe.forEach((v, i) => {
      const x = x0 + i / (courbe.length - 1) * largeur;
      if (i === 0) ctx.moveTo(x, y(v));
      else ctx.lineTo(x, y(v));
    });
    ctx.stroke();
    ctx.fillStyle = "#7dffb0";
    ctx.textAlign = "right";
    ctx.fillText(courbe[courbe.length - 1].toFixed(3), x0 + largeur - 4, y0 + 3);
  }
}
