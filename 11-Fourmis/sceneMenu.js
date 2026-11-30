/*
  Scène du menu : coupe de la fourmilière. Les chambres sont les boutons (placés par Ecrans),
  et des fourmis circulent dans les galeries.
*/
class SceneMenu {
  constructor() {
    this.survol = null;
    this.t = 0;
    this.construire();
  }

  // chambres en fractions de l'écran ; disposition verticale sur écran étroit
  static dispositions(etroit) {
    if (etroit) {
      return {
        surface: 0.24,
        chambres: {
          jouer: { x: 0.5, y: 0.4, rx: 0.4, ry: 0.065 },
          observer: { x: 0.5, y: 0.555, rx: 0.4, ry: 0.065 },
          terrain: { x: 0.5, y: 0.74, rx: 0.46, ry: 0.09 },
          aide: { x: 0.27, y: 0.915, rx: 0.2, ry: 0.04 },
          son: { x: 0.73, y: 0.915, rx: 0.2, ry: 0.04 }
        },
        galeries: [["surface", "jouer"], ["jouer", "observer"], ["observer", "terrain"], ["terrain", "aide"], ["terrain", "son"]]
      };
    }
    return {
      surface: 0.31,
      chambres: {
        jouer: { x: 0.29, y: 0.52, rx: 0.135, ry: 0.105 },
        observer: { x: 0.71, y: 0.52, rx: 0.135, ry: 0.105 },
        terrain: { x: 0.5, y: 0.8, rx: 0.2, ry: 0.115 },
        aide: { x: 0.11, y: 0.84, rx: 0.07, ry: 0.06 },
        son: { x: 0.89, y: 0.84, rx: 0.07, ry: 0.06 }
      },
      galeries: [["surface", "jouer"], ["surface", "observer"], ["jouer", "terrain"], ["observer", "terrain"], ["jouer", "aide"], ["observer", "son"]]
    };
  }

  construire() {
    const d = SceneMenu.dispositions(width < 760);
    this.surface = d.surface * height;
    this.chambres = {};
    for (const [id, c] of Object.entries(d.chambres)) {
      this.chambres[id] = { x: c.x * width, y: c.y * height, rx: c.rx * width, ry: c.ry * height };
    }
    this.chambres.surface = { x: width * 0.5, y: this.surface - 10, rx: 0, ry: 0 };

    // galeries : courbes de Bézier découpées en points (le chemin des fourmis)
    this.galeries = d.galeries.map(([a, b], k) => {
      const A = this.chambres[a];
      const B = this.chambres[b];
      const points = [];
      const cx = (A.x + B.x) / 2 + (k % 2 ? 1 : -1) * Math.min(80, width * 0.06);
      const cy = (A.y + B.y) / 2;
      for (let t = 0; t <= 1.0001; t += 1 / 40) {
        const u = 1 - t;
        points.push(createVector(u * u * A.x + 2 * u * t * cx + t * t * B.x, u * u * A.y + 2 * u * t * cy + t * t * B.y));
      }
      return points;
    });

    this.fourmis = [];
    for (const g of this.galeries) {
      for (let i = 0; i < 5; i++) this.fourmis.push(new FourmiMenu(g, Math.random() < 0.5 ? 1 : -1));
    }
    // quelques fourmis à la surface
    const sol = [];
    for (let x = -40; x <= width + 40; x += 30) sol.push(createVector(x, this.surface - 5));
    for (let i = 0; i < 6; i++) this.fourmis.push(new FourmiMenu(sol, Math.random() < 0.5 ? 1 : -1));

    this.texture = this.dessinerSol();
    this.herbe = Array.from({ length: Math.floor(width / 7) }, (_, i) => ({
      x: i * 7 + Math.random() * 6, h: 14 + Math.random() * 30, p: Math.random() * 6
    }));
  }

  // la terre et ses cailloux, dessinés une seule fois
  dessinerSol() {
    const c = document.createElement("canvas");
    c.width = width;
    c.height = height;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, this.surface, 0, height);
    g.addColorStop(0, "#5a3a22");
    g.addColorStop(0.4, "#3f2717");
    g.addColorStop(1, "#21140b");
    ctx.fillStyle = g;
    ctx.fillRect(0, this.surface, width, height - this.surface);
    // strates
    for (let k = 0; k < 6; k++) {
      ctx.strokeStyle = `rgba(0,0,0,${0.08 + k * 0.02})`;
      ctx.lineWidth = 10 + k * 4;
      ctx.beginPath();
      const y0 = this.surface + (height - this.surface) * (k + 1) / 7;
      for (let x = 0; x <= width; x += 30) ctx.lineTo(x, y0 + Math.sin(x * 0.006 + k) * 14);
      ctx.stroke();
    }
    for (let i = 0; i < 700; i++) {
      const x = Math.random() * width;
      const y = this.surface + Math.random() * (height - this.surface);
      const r = 1 + Math.random() * (Math.random() < 0.05 ? 14 : 4);
      ctx.fillStyle = `rgba(${150 + Math.random() * 60},${110 + Math.random() * 40},${80 + Math.random() * 30},${0.1 + Math.random() * 0.25})`;
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.75, Math.random() * 3, 0, 7);
      ctx.fill();
    }
    // racines
    ctx.strokeStyle = "rgba(160,110,70,0.35)";
    ctx.lineCap = "round";
    for (let i = 0; i < 9; i++) {
      let x = Math.random() * width;
      let y = this.surface;
      ctx.lineWidth = 2 + Math.random() * 3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 8; k++) {
        x += (Math.random() - 0.5) * 50;
        y += 12 + Math.random() * 18;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    return c;
  }

  dessiner() {
    this.t++;
    const ctx = drawingContext;
    // ciel du soir
    const ciel = ctx.createLinearGradient(0, 0, 0, this.surface);
    ciel.addColorStop(0, "#2d1f45");
    ciel.addColorStop(0.55, "#9a4b4f");
    ciel.addColorStop(1, "#f0a35a");
    ctx.fillStyle = ciel;
    ctx.fillRect(0, 0, width, this.surface + 2);
    // soleil couchant
    const sx = width * 0.82;
    const sy = this.surface - 6;
    const soleil = ctx.createRadialGradient(sx, sy, 10, sx, sy, 160);
    soleil.addColorStop(0, "rgba(255,226,150,0.95)");
    soleil.addColorStop(0.25, "rgba(255,190,100,0.45)");
    soleil.addColorStop(1, "rgba(255,150,80,0)");
    ctx.fillStyle = soleil;
    ctx.fillRect(sx - 160, sy - 160, 320, 166);

    ctx.drawImage(this.texture, 0, 0);
    this.dessinerGaleries(ctx);
    for (const [id, c] of Object.entries(this.chambres)) if (id !== "surface") this.dessinerChambre(ctx, id, c);

    for (const f of this.fourmis) {
      f.applyBehaviors(this.fourmis);
      f.update();
      ctx.save();
      ctx.translate(f.pos.x, f.pos.y);
      ctx.rotate(Math.atan2(f.direction.y, f.direction.x));
      ctx.scale(f.taille, f.taille);
      f.dessinerCorps(ctx, Fourmi.RANGS.ouvriere, 0);
      ctx.restore();
    }
    this.dessinerHerbe(ctx);
  }

  dessinerGaleries(ctx) {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const [largeur, couleur] of [[30, "#6b4528"], [22, "#170c06"]]) {
      ctx.strokeStyle = couleur;
      ctx.lineWidth = largeur;
      for (const g of this.galeries) {
        ctx.beginPath();
        g.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
        ctx.stroke();
      }
    }
    // entrée du nid
    ctx.fillStyle = "#170c06";
    ctx.beginPath();
    ctx.ellipse(width / 2, this.surface, 26, 10, 0, 0, 7);
    ctx.fill();
  }

  dessinerChambre(ctx, id, c) {
    const actif = this.survol === id;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.fillStyle = "#6b4528";
    ctx.beginPath();
    ctx.ellipse(0, 0, c.rx + 7, c.ry + 7, 0, 0, 7);
    ctx.fill();
    const g = ctx.createRadialGradient(0, -c.ry * 0.2, 4, 0, 0, Math.max(c.rx, c.ry));
    const pulse = 0.5 + 0.5 * Math.sin(this.t * 0.04 + c.x);
    g.addColorStop(0, actif ? "#7a4d22" : "#4a2c14");
    g.addColorStop(1, "#140904");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, c.rx, c.ry, 0, 0, 7);
    ctx.fill();
    // lueur ambrée
    ctx.globalCompositeOperation = "lighter";
    const lueur = ctx.createRadialGradient(0, c.ry * 0.4, 0, 0, c.ry * 0.4, c.rx * 1.1);
    lueur.addColorStop(0, `rgba(255,170,70,${(actif ? 0.42 : 0.16) + pulse * 0.06})`);
    lueur.addColorStop(1, "rgba(255,140,40,0)");
    ctx.fillStyle = lueur;
    ctx.beginPath();
    ctx.ellipse(0, 0, c.rx, c.ry, 0, 0, 7);
    ctx.fill();
    ctx.restore();
  }

  dessinerHerbe(ctx) {
    ctx.strokeStyle = "#2c3a18";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const h of this.herbe) {
      const vent = Math.sin(this.t * 0.02 + h.p + h.x * 0.01) * 5;
      ctx.moveTo(h.x, this.surface + 3);
      ctx.quadraticCurveTo(h.x + vent * 0.3, this.surface - h.h * 0.5, h.x + vent, this.surface - h.h);
    }
    ctx.stroke();
    ctx.fillStyle = "#2c3a18";
    ctx.fillRect(0, this.surface - 2, width, 6);
  }
}
