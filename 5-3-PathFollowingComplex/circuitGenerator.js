/*
  Génère des circuits fermés plus ou moins complexes, sous forme d'une liste de points {x, y}.

  Principe : des points de contrôle répartis autour d'un ovale. Plus la complexité est grande,
  plus ils sont nombreux et plus certains se rapprochent du centre (virages serrés).
  On les relie par une courbe lisse, découpée en segments de même longueur.

  Une même graine redonne toujours le même circuit pour une complexité donnée.
*/
class CircuitGenerator {
  static COMPLEXITE_MAX = 10;
  // longueur visée d'un segment, en pixels
  static PAS = 30;
  // angle maximal entre deux segments consécutifs
  static ANGLE_MAX = Math.PI / 3;
  static ESSAIS = 60;
  // nombre de circuits valides parmi lesquels on garde le plus sinueux
  static CANDIDATS = 3;

  constructor(graine) {
    this.graine = Math.floor(graine);
  }

  // générateur pseudo-aléatoire (mulberry32), pour ne pas dépendre de random()
  static aleatoire(graine) {
    let etat = graine >>> 0;
    return () => {
      etat = (etat + 0x6D2B79F5) >>> 0;
      let t = etat;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // complexite : 0 (ovale) à COMPLEXITE_MAX
  // zone : rectangle {x, y, l, h} dans lequel doit tenir le circuit
  // degagement : distance minimale entre deux portions de route
  generer(complexite, zone, degagement) {
    const c = Math.max(0, Math.min(CircuitGenerator.COMPLEXITE_MAX, complexite));

    // si aucun circuit valide n'existe à cette complexité (petit écran), on la baisse
    for (let niveau = c; niveau > 0; niveau--) {
      const points = this.meilleurCircuit(niveau, zone, degagement);
      if (points !== null) return points;
    }
    return this.ovale(zone);
  }

  ovale(zone) {
    const points = [];
    for (let i = 0; i < 120; i++) {
      const angle = 2 * Math.PI * i / 120;
      points.push({
        x: zone.x + zone.l / 2 * (1 + Math.cos(angle)),
        y: zone.y + zone.h / 2 * (1 + Math.sin(angle))
      });
    }
    return this.decouper(points);
  }

  // le plus sinueux des premiers circuits valides trouvés, ou null
  meilleurCircuit(c, zone, degagement) {
    let meilleur = null;
    let sinuositeMax = -1;
    let valides = 0;

    for (let essai = 0; essai < CircuitGenerator.ESSAIS; essai++) {
      const hasard = CircuitGenerator.aleatoire(this.graine + essai * 7919);
      // les derniers essais creusent moins, pour finir par trouver un circuit valide
      const attenuation = 1 - 0.4 * essai / CircuitGenerator.ESSAIS;
      const controles = this.pointsDeControle(c, zone, hasard, attenuation);
      const points = this.decouper(this.lisser(controles));
      if (!this.estValide(points, zone, degagement)) continue;

      const sinuosite = CircuitGenerator.sinuosite(points);
      if (sinuosite > sinuositeMax) {
        sinuositeMax = sinuosite;
        meilleur = points;
      }
      valides++;
      if (valides === CircuitGenerator.CANDIDATS) break;
    }
    return meilleur;
  }

  pointsDeControle(c, zone, hasard, attenuation) {
    const nombre = 2 * Math.round(4 + c * 0.5);
    const creux = (0.16 + 0.05 * c) * attenuation;
    const pas = 2 * Math.PI / nombre;
    const decalage = hasard() * pas;
    const cx = zone.x + zone.l / 2;
    const cy = zone.y + zone.h / 2;

    const points = [];
    let dedans = hasard() < 0.5;
    for (let i = 0; i < nombre; i++) {
      // on alterne le plus souvent entre bord et intérieur, pour former des virages
      if (hasard() < 0.75) dedans = !dedans;
      const profondeur = dedans ? 0.55 + 0.45 * hasard() : 0.3 * hasard();
      const rayon = 1 - creux * profondeur;
      const angle = decalage + pas * (i + (hasard() - 0.5) * 0.06 * c);
      points.push({
        x: cx + Math.cos(angle) * rayon * zone.l / 2,
        y: cy + Math.sin(angle) * rayon * zone.h / 2
      });
    }
    return points;
  }

  // spline de Catmull-Rom centripète fermée : lisse, sans boucle ni pointe entre les points
  lisser(controles, parTroncon = 20) {
    const n = controles.length;
    const courbe = [];
    for (let i = 0; i < n; i++) {
      const p = [controles[(i + n - 1) % n], controles[i], controles[(i + 1) % n], controles[(i + 2) % n]];
      const t = [0, 0, 0, 0];
      for (let k = 1; k < 4; k++) {
        t[k] = t[k - 1] + Math.sqrt(Math.hypot(p[k].x - p[k - 1].x, p[k].y - p[k - 1].y));
      }
      for (let j = 0; j < parTroncon; j++) {
        courbe.push(this.pointSpline(p, t, t[1] + (t[2] - t[1]) * j / parTroncon));
      }
    }
    return courbe;
  }

  // algorithme de Barry et Goldman
  pointSpline(p, t, u) {
    const melange = (a, b, ta, tb) => {
      const k = (u - ta) / (tb - ta);
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
    };
    const a1 = melange(p[0], p[1], t[0], t[1]);
    const a2 = melange(p[1], p[2], t[1], t[2]);
    const a3 = melange(p[2], p[3], t[2], t[3]);
    const b1 = melange(a1, a2, t[0], t[2]);
    const b2 = melange(a2, a3, t[1], t[3]);
    return melange(b1, b2, t[1], t[2]);
  }

  // redécoupe une courbe fermée en segments de longueurs égales
  decouper(courbe) {
    const n = courbe.length;
    const cumul = [0];
    for (let i = 0; i < n; i++) {
      const a = courbe[i];
      const b = courbe[(i + 1) % n];
      cumul.push(cumul[i] + Math.hypot(b.x - a.x, b.y - a.y));
    }
    const perimetre = cumul[n];
    const nombre = Math.max(8, Math.round(perimetre / CircuitGenerator.PAS));

    const points = [];
    let i = 0;
    for (let k = 0; k < nombre; k++) {
      const distance = perimetre * k / nombre;
      while (cumul[i + 1] < distance) i++;
      const a = courbe[i];
      const b = courbe[(i + 1) % n];
      const longueur = cumul[i + 1] - cumul[i];
      const f = longueur > 0 ? (distance - cumul[i]) / longueur : 0;
      points.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f });
    }
    return points;
  }

  // dans la zone, sans virage trop sec, et sans portions de route qui se touchent
  estValide(points, zone, degagement) {
    const n = points.length;
    const marge = 1;
    for (let i = 0; i < n; i++) {
      const p = points[i];
      if (p.x < zone.x - marge || p.x > zone.x + zone.l + marge) return false;
      if (p.y < zone.y - marge || p.y > zone.y + zone.h + marge) return false;
      if (Math.abs(CircuitGenerator.angleVirage(points, i)) > CircuitGenerator.ANGLE_MAX) return false;
    }

    // deux points éloignés le long du circuit doivent l'être aussi à vol d'oiseau
    const ecartMin = Math.ceil(degagement * 1.8 / CircuitGenerator.PAS);
    const d2 = degagement * degagement;
    for (let i = 0; i < n; i++) {
      for (let j = i + ecartMin; j < n; j++) {
        if (n - (j - i) < ecartMin) continue;
        const dx = points[i].x - points[j].x;
        const dy = points[i].y - points[j].y;
        if (dx * dx + dy * dy < d2) return false;
      }
    }
    return true;
  }

  // somme des virages : 2π pour un ovale, davantage quand le circuit serpente
  static sinuosite(points) {
    let somme = 0;
    for (let i = 0; i < points.length; i++) {
      somme += Math.abs(CircuitGenerator.angleVirage(points, i));
    }
    return somme;
  }

  // angle (signé) dont tourne le circuit au point i
  static angleVirage(points, i) {
    const n = points.length;
    const a = points[(i + n - 1) % n];
    const b = points[i];
    const c = points[(i + 1) % n];
    const ux = b.x - a.x;
    const uy = b.y - a.y;
    const vx = c.x - b.x;
    const vy = c.y - b.y;
    return Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
  }
}
