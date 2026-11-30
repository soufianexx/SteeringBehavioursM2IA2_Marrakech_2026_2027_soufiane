import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../circuitGenerator.js', import.meta.url), 'utf8');
const CircuitGenerator = vm.runInNewContext(source + '; CircuitGenerator');

const ZONES = [
  { x: 70, y: 70, l: 964, h: 660 },
  { x: 70, y: 70, l: 1780, h: 900 },
  { x: 70, y: 70, l: 700, h: 460 }
];
const DEGAGEMENT = 60;

function seCroisent(points) {
  const n = points.length;
  const cote = (a, b, c) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
  for (let i = 0; i < n; i++) {
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const [a, b, c, d] = [points[i], points[i + 1], points[j], points[(j + 1) % n]];
      if (cote(a, b, c) !== cote(a, b, d) && cote(c, d, a) !== cote(c, d, b)) return true;
    }
  }
  return false;
}

test('même graine et même complexité : même circuit', () => {
  const g = new CircuitGenerator(42);
  assert.deepEqual(g.generer(6, ZONES[0], DEGAGEMENT), new CircuitGenerator(42).generer(6, ZONES[0], DEGAGEMENT));
  assert.notDeepEqual(g.generer(6, ZONES[0], DEGAGEMENT), new CircuitGenerator(43).generer(6, ZONES[0], DEGAGEMENT));
});

test('circuits valides : dans la zone, sans croisement, segments réguliers', () => {
  for (const zone of ZONES) {
    for (let c = 0; c <= 10; c++) {
      for (let graine = 0; graine < 40; graine++) {
        const g = new CircuitGenerator(graine);
        const points = g.generer(c, zone, DEGAGEMENT);
        assert.ok(g.estValide(points, zone, DEGAGEMENT), `complexité ${c}, graine ${graine}`);
        assert.equal(seCroisent(points), false);
        points.forEach((p, i) => {
          const q = points[(i + 1) % points.length];
          const longueur = Math.hypot(q.x - p.x, q.y - p.y);
          assert.ok(longueur > 5 && longueur < 45, `segment de ${longueur}`);
        });
      }
    }
  }
});

test('la sinuosité moyenne augmente avec la complexité', () => {
  for (const zone of ZONES) {
    const moyennes = [];
    for (let c = 0; c <= 10; c++) {
      let somme = 0;
      for (let graine = 0; graine < 60; graine++) {
        somme += CircuitGenerator.sinuosite(new CircuitGenerator(graine * 31).generer(c, zone, DEGAGEMENT));
      }
      moyennes.push(somme / 60 / (2 * Math.PI));
    }
    assert.ok(Math.abs(moyennes[0] - 1) < 0.05, `ovale : ${moyennes[0]}`);
    for (let c = 1; c <= 10; c++) {
      assert.ok(moyennes[c] > moyennes[c - 1] * 0.97, moyennes.map(m => m.toFixed(2)).join(' '));
    }
    assert.ok(moyennes[10] > 2, moyennes.map(m => m.toFixed(2)).join(' '));
    console.log(`zone ${zone.l}x${zone.h} :`, moyennes.map(m => m.toFixed(2)).join(' '));
  }
});
