/*
  Terrain : définition d'un niveau et texture du sol, dessinée une seule fois hors écran.
*/
class Terrain {
  static DEFINITIONS = {
    1: {
      nom: "Prairie", description: "Herbe tendre, une araignée. Idéal pour débuter.",
      sol: "#56612f", taches: ["#66733a", "#4a5428", "#6f6a3a", "#5d6a33"],
      debris: ["#7d9a3a", "#a8b84a", "#5a7a2a", "#c2b45a"], herbe: "#8fb04a",
      obstacles: 14, araignees: 1, scarabees: 0, nourritures: 7, objectif: 12, duree: 300,
      apercu: ["#6f7d3c", "#3f4a22"]
    },
    2: {
      nom: "Sous-bois", description: "Feuilles mortes, souches, deux araignées et un scarabée.",
      sol: "#3e2f22", taches: ["#4a3828", "#33261b", "#55402a", "#2e2418"],
      debris: ["#a0522d", "#c27c3a", "#7a3b1e", "#d9a441", "#6b5a2a"], herbe: "#62803c",
      obstacles: 22, araignees: 2, scarabees: 1, nourritures: 6, objectif: 16, duree: 330,
      apercu: ["#6a4a2e", "#2a1d12"]
    },
    3: {
      nom: "Dunes", description: "Sable rouge, peu de nourriture, trois araignées.",
      sol: "#7f5136", taches: ["#8f5f40", "#6f442c", "#9c6c48", "#74482f"],
      debris: ["#c9a27a", "#6b4a33", "#e0bf92"], herbe: "#8a8240",
      obstacles: 12, araignees: 3, scarabees: 2, nourritures: 5, objectif: 20, duree: 330,
      apercu: ["#a8704a", "#5a3420"], dunes: true
    }
  };

  constructor(numero, largeur, hauteur) {
    this.numero = numero;
    this.def = Terrain.DEFINITIONS[numero];
    this.largeur = largeur;
    this.hauteur = hauteur;
    this.texture = this.dessinerTexture();
    this.miniature = this.dessinerMiniature(220);
  }

  dessinerTexture() {
    const d = this.def;
    const c = document.createElement("canvas");
    c.width = this.largeur;
    c.height = this.hauteur;
    const ctx = c.getContext("2d");
    const L = this.largeur;
    const H = this.hauteur;
    ctx.fillStyle = d.sol;
    ctx.fillRect(0, 0, L, H);

    // grandes taches douces
    for (let i = 0; i < 90; i++) {
      const x = Math.random() * L;
      const y = Math.random() * H;
      const r = 80 + Math.random() * 260;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const teinte = d.taches[i % d.taches.length];
      g.addColorStop(0, teinte + "cc");
      g.addColorStop(1, teinte + "00");
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    // rides de sable
    if (d.dunes) {
      ctx.strokeStyle = "rgba(255,220,170,0.08)";
      ctx.lineWidth = 3;
      for (let y = -200; y < H + 200; y += 34) {
        ctx.beginPath();
        for (let x = 0; x <= L; x += 40) {
          const yy = y + Math.sin(x * 0.004 + y * 0.01) * 50 + Math.sin(x * 0.013) * 8;
          if (x === 0) ctx.moveTo(x, yy);
          else ctx.lineTo(x, yy);
        }
        ctx.stroke();
      }
    }

    // grains
    for (let i = 0; i < 14000; i++) {
      const clair = Math.random() < 0.5;
      ctx.fillStyle = clair ? "rgba(255,240,210,0.07)" : "rgba(0,0,0,0.12)";
      const s = 1 + Math.random() * 2.5;
      ctx.fillRect(Math.random() * L, Math.random() * H, s, s);
    }

    // débris : feuilles, graviers
    for (let i = 0; i < 420; i++) {
      const x = Math.random() * L;
      const y = Math.random() * H;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.random() * 7);
      ctx.fillStyle = d.debris[i % d.debris.length];
      ctx.globalAlpha = 0.35 + Math.random() * 0.45;
      if (d.dunes || i % 3 === 0) {
        ctx.beginPath();
        ctx.arc(0, 0, 1.5 + Math.random() * 4, 0, 7);
        ctx.fill();
      } else {
        const l = 7 + Math.random() * 13;
        ctx.beginPath();
        ctx.ellipse(0, 0, l, l * 0.45, 0, 0, 7);
        ctx.fill();
        ctx.strokeStyle = "rgba(0,0,0,0.25)";
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(-l, 0);
        ctx.lineTo(l, 0);
        ctx.stroke();
      }
      ctx.restore();
    }

    // brindilles
    ctx.lineCap = "round";
    for (let i = 0; i < 45; i++) {
      const x = Math.random() * L;
      const y = Math.random() * H;
      const a = Math.random() * 7;
      const l = 25 + Math.random() * 60;
      ctx.strokeStyle = "rgba(60,38,20,0.55)";
      ctx.lineWidth = 2 + Math.random() * 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      ctx.stroke();
    }

    // touffes d'herbe
    ctx.lineWidth = 1.4;
    for (let i = 0; i < (d.dunes ? 90 : 330); i++) {
      const x = Math.random() * L;
      const y = Math.random() * H;
      ctx.strokeStyle = d.herbe;
      ctx.globalAlpha = 0.45 + Math.random() * 0.4;
      ctx.beginPath();
      for (let k = 0; k < 7; k++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.8;
        const l = 6 + Math.random() * 12;
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + Math.cos(a) * l * 0.4, y + Math.sin(a) * l * 0.6, x + Math.cos(a) * l, y + Math.sin(a) * l);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // bords assombris : la limite du terrain se voit
    const bord = 140;
    for (const [x0, y0, x1, y1] of [[0, 0, bord, 0], [L, 0, L - bord, 0], [0, 0, 0, bord], [0, H, 0, H - bord]]) {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, "rgba(10,6,2,0.65)");
      g.addColorStop(1, "rgba(10,6,2,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, L, H);
    }
    return c;
  }

  dessinerMiniature(largeur) {
    const c = document.createElement("canvas");
    c.width = largeur;
    c.height = Math.round(largeur * this.hauteur / this.largeur);
    c.getContext("2d").drawImage(this.texture, 0, 0, c.width, c.height);
    return c;
  }

  // ne copie que la partie visible
  dessiner(ctx, vue) {
    const x = Math.max(0, Math.floor(vue.x));
    const y = Math.max(0, Math.floor(vue.y));
    const l = Math.min(this.largeur - x, Math.ceil(vue.l) + 2);
    const h = Math.min(this.hauteur - y, Math.ceil(vue.h) + 2);
    if (l > 0 && h > 0) ctx.drawImage(this.texture, x, y, l, h, x, y, l, h);
  }
}
