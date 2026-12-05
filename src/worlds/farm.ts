// Countryside farm: chickens and corn → sheep, pigs, hay → cows and tractors → barns, silos, windmills.
import { mulberry32, pick } from '../core/rng.ts';
import { ball, box, cone, cyl, merge, wheel } from './geo.ts';
import type { GroundShape, KindSpec, Layout, Placement, WorldDef } from './types.ts';

export const FARM: WorldDef = {
  id: 'farm',
  name: 'Sunny Farm',
  emoji: '🚜',
  sky: '#b8e2ff',
  ground: '#8fcf5a',
  speckle: '#7dbd48',
  sun: '#fff0cf',
  sunIntensity: 2.8,
  ambient: '#d9ecff',
  kinds: [
    { id: 'egg', r: 0.14, h: 0.2, value: 0.4, build: () => merge([ball(0.08, '#fff6e6', { y: 0.1 }, 0.85, 1.15, 0.85)]) },
    {
      id: 'chicken', r: 0.3, h: 0.55, value: 1,
      build: () => merge([ball(0.2, '#ffffff', { y: 0.25 }, 1.2, 1, 1), ball(0.12, '#ffffff', { y: 0.45, z: 0.15 }), cone(0.04, 0.08, '#ffb703', { y: 0.43, z: 0.29, rx: Math.PI / 2 }), ball(0.05, '#e8334f', { y: 0.58, z: 0.15 }), cyl(0.015, 0.015, 0.1, '#ffb703', { x: 0.06 }), cyl(0.015, 0.015, 0.1, '#ffb703', { x: -0.06 })]),
    },
    { id: 'corn', r: 0.3, h: 1.5, value: 1.2, build: () => merge([cyl(0.04, 0.05, 1.4, '#6fae3a'), ball(0.1, '#ffd34d', { y: 0.95, x: 0.08 }, 0.8, 1.8, 0.8), ball(0.06, '#6fae3a', { y: 0.7, x: -0.15 }, 2.5, 0.4, 1), ball(0.06, '#6fae3a', { y: 1.15, x: 0.12, z: 0.05 }, 2.5, 0.4, 1)]) },
    { id: 'pumpkin', r: 0.48, h: 0.6, value: 2.5, build: () => merge([ball(0.32, '#ff8a2a', { y: 0.28, x: -0.12 }, 0.8, 0.85, 1), ball(0.32, '#ff8a2a', { y: 0.28, x: 0.12 }, 0.8, 0.85, 1), ball(0.34, '#ff9a3a', { y: 0.28 }, 0.9, 0.85, 1), cyl(0.04, 0.05, 0.14, '#5a7a2a', { y: 0.55 })]) },
    { id: 'scarecrow', r: 0.5, h: 1.9, value: 3, build: () => merge([cyl(0.04, 0.04, 1.6, '#8a5a3c'), box(1.1, 0.06, 0.06, '#8a5a3c', { y: 1.2 }), box(0.45, 0.55, 0.25, '#4a74c9', { y: 0.9 }), ball(0.18, '#f0d29a', { y: 1.55 }), cone(0.32, 0.3, '#c9a24a', { y: 1.66 })]) },
    {
      id: 'sheep', r: 0.7, h: 0.95, value: 5,
      build: () => merge([ball(0.42, '#f6f3ea', { y: 0.55 }, 1.25, 0.95, 1), ball(0.22, '#3b3d4d', { y: 0.62, z: 0.5 }, 0.9, 1, 1.1), ...[[-0.22, -0.25], [0.22, -0.25], [-0.22, 0.25], [0.22, 0.25]].map(([x, z]) => cyl(0.05, 0.05, 0.3, '#3b3d4d', { x, z }))]),
    },
    {
      id: 'pig', r: 0.65, h: 0.75, value: 5,
      build: () => merge([ball(0.38, '#ffb3c6', { y: 0.42 }, 1.3, 1, 1), cyl(0.12, 0.12, 0.08, '#ff9ab5', { y: 0.45, z: 0.5, rx: Math.PI / 2 }), cone(0.08, 0.12, '#ff9ab5', { x: 0.15, y: 0.72, z: 0.25 }), cone(0.08, 0.12, '#ff9ab5', { x: -0.15, y: 0.72, z: 0.25 }), ...[[-0.2, -0.25], [0.2, -0.25], [-0.2, 0.25], [0.2, 0.25]].map(([x, z]) => cyl(0.06, 0.06, 0.15, '#ff9ab5', { x, z }))]),
    },
    { id: 'hay', r: 0.8, h: 0.9, value: 6, build: () => merge([cyl(0.55, 0.55, 1.1, '#e6c35a', { rz: Math.PI / 2, y: 0.55, x: 0.55 }, 20), cyl(0.4, 0.4, 1.12, '#d4ad44', { rz: Math.PI / 2, y: 0.55, x: 0.56 }, 20)]) },
    { id: 'fence', r: 0.9, h: 0.9, value: 3, build: () => merge([box(0.1, 0.9, 0.1, '#e9e4dc', { x: -0.75 }), box(0.1, 0.9, 0.1, '#e9e4dc', { x: 0.75 }), box(1.6, 0.1, 0.05, '#ffffff', { y: 0.35 }), box(1.6, 0.1, 0.05, '#ffffff', { y: 0.7 })]) },
    { id: 'well', r: 0.95, h: 1.8, value: 8, build: () => merge([cyl(0.7, 0.7, 0.6, '#a8a29a'), cyl(0.55, 0.55, 0.62, '#3a6fb0'), box(0.08, 1.2, 0.08, '#8a5a3c', { x: -0.6, y: 0.6 }), box(0.08, 1.2, 0.08, '#8a5a3c', { x: 0.6, y: 0.6 }), cone(0.9, 0.5, '#c0394b', { y: 1.5 }, 4)]) },
    {
      id: 'cow', r: 1.3, h: 1.5, value: 14,
      build: () => merge([box(0.9, 0.75, 1.6, '#ffffff', { y: 0.65 }), box(0.35, 0.35, 0.5, '#2a2b38', { x: 0.28, y: 1.0, z: 0.2 }), box(0.3, 0.3, 0.4, '#2a2b38', { x: -0.3, y: 0.8, z: -0.4 }), box(0.55, 0.55, 0.5, '#ffffff', { y: 0.95, z: 0.95 }), box(0.5, 0.25, 0.15, '#ffb3c6', { y: 0.95, z: 1.25 }), cone(0.05, 0.18, '#e9e4dc', { x: 0.22, y: 1.45, z: 0.95 }), cone(0.05, 0.18, '#e9e4dc', { x: -0.22, y: 1.45, z: 0.95 }), ...[[-0.3, -0.6], [0.3, -0.6], [-0.3, 0.6], [0.3, 0.6]].map(([x, z]) => box(0.16, 0.5, 0.16, '#ffffff', { x, z }))]),
    },
    { id: 'tree', r: 1.25, h: 4.2, value: 14, build: () => merge([cyl(0.2, 0.28, 1.8, '#8a5a3c'), ball(1.2, '#4f9d3a', { y: 2.7 }), ball(0.8, '#5cb346', { x: 0.6, y: 3.3, z: 0.3 }), ...[[0.5, 2.4, 0.9], [-0.7, 2.9, 0.5], [0.2, 3.5, -0.6]].map(([x, y, z]) => ball(0.12, '#e8434f', { x, y, z }))]) },
    { id: 'haystack', r: 1.6, h: 2.2, value: 20, build: () => merge([cone(1.5, 2.2, '#e6c35a', {}, 18), cone(1.2, 1.4, '#d4ad44', { y: 0.9 }, 18)]) },
    {
      id: 'tractor', r: 1.9, h: 2.4, value: 28, metal: true,
      build: () => merge([box(1.3, 0.8, 2.2, '#e8434f', { y: 0.6 }), box(1.2, 1.1, 1.0, '#e8434f', { y: 1.4, z: -0.5 }), box(1.1, 0.8, 0.9, '#9fd8ff', { y: 1.55, z: -0.5 }), box(1.3, 0.1, 1.1, '#2a2b38', { y: 2.5, z: -0.5 }), cyl(0.07, 0.07, 0.6, '#3b3d4d', { y: 1.4, z: 0.6, x: 0.35 }), wheel(0.7, 0.4, { x: -1.05, z: -0.6 }), wheel(0.7, 0.4, { x: 0.65, z: -0.6 }), wheel(0.4, 0.3, { x: -0.95, z: 0.8 }), wheel(0.4, 0.3, { x: 0.65, z: 0.8 })]),
    },
    {
      id: 'silo', r: 2.0, h: 8.5, value: 120, metal: true,
      build: () => merge([cyl(1.6, 1.6, 7, '#d8dde6', {}, 24), ...Array.from({ length: 6 }, (_, i) => cyl(1.63, 1.63, 0.12, '#aeb5c2', { y: 0.8 + i * 1.1 }, 24)), ball(1.6, '#c0394b', { y: 7 }, 1, 0.75, 1, 24)]),
    },
    {
      id: 'house', r: 3.0, h: 5.5, value: 140,
      build: () => merge([box(4.4, 3, 3.8, '#fff1d6'), cone(3.4, 2.2, '#4a74c9', { y: 3, ry: Math.PI / 4 }, 4), box(1, 1.7, 0.1, '#8a5a3c', { z: 1.92 }), box(0.9, 0.9, 0.1, '#9fd8ff', { x: -1.4, y: 1.4, z: 1.92 }), box(0.9, 0.9, 0.1, '#9fd8ff', { x: 1.4, y: 1.4, z: 1.92 }), box(4.6, 0.15, 1.2, '#c9a27a', { y: 0, z: 2.4 }), box(0.5, 1.2, 0.5, '#a8a29a', { x: 1.2, y: 4, z: -0.6 })]),
    },
    {
      id: 'barn', r: 3.7, h: 6.5, value: 180,
      build: () => merge([
        box(5, 3.8, 6, '#c0394b'),
        // gable: the front and back walls rise to a point, then two roof planes meet at the ridge
        box(3.4, 0.8, 5.98, '#c0394b', { y: 3.8 }), box(1.8, 0.7, 5.98, '#c0394b', { y: 4.6 }),
        box(3.3, 0.2, 6.4, '#5a3a4a', { x: -1.25, y: 4.35, rz: 0.62 }), box(3.3, 0.2, 6.4, '#5a3a4a', { x: 1.25, y: 4.35, rz: -0.62 }),
        box(2.2, 2.8, 0.1, '#8a2532', { z: 3.02 }), box(2.2, 0.15, 0.12, '#ffffff', { y: 1.4, z: 3.06, rz: 0.9 }), box(2.2, 0.15, 0.12, '#ffffff', { y: 1.4, z: 3.06, rz: -0.9 }), box(1.0, 1.0, 0.1, '#ffffff', { y: 4.3, z: 3.0 })]),
    },
    {
      id: 'windmill', r: 2.7, h: 10, value: 160,
      build: () => merge([cyl(1.1, 1.8, 7, '#f4f1e6', {}, 8), cone(1.4, 1.6, '#8a5a3c', { y: 7 }, 8), cyl(0.15, 0.15, 0.6, '#3b3d4d', { y: 7.2, z: 1.3, rx: Math.PI / 2 }), ...[0, 1, 2, 3].map((i) => box(0.5, 3.6, 0.08, '#e9e4dc', { y: 7.2, z: 1.6, rz: (i * Math.PI) / 2 + 0.4 }).translate(0, 0, 0)), box(0.9, 1.6, 0.1, '#8a5a3c', { z: 1.6 })]),
    },
  ] as KindSpec[],

  layout(seed: number, size: number): Layout {
    const rng = mulberry32(seed);
    const K = (id: string) => FARM.kinds.findIndex((k) => k.id === id);
    const out: Placement[] = [];
    const ground: GroundShape[] = [];
    const add = (id: string, x: number, z: number, rot = rng() * Math.PI * 2) => out.push({ kind: K(id), x, z, rot });
    const half = size / 2;
    // the map is cut into fields; each field is crops, a pen with animals, or meadow
    const F = 15;
    const n = Math.max(2, Math.floor(size / F));
    const o = -(n * F) / 2;
    ground.push({ t: 'line', x1: -half, z1: 0, x2: half, z2: 0, color: '#c9a27a', width: 3.2 });
    ground.push({ t: 'line', x1: 0, z1: -half, x2: 0, z2: half, color: '#c9a27a', width: 3.2 });
    const center = (n - 1) / 2;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const cx = o + i * F + F / 2;
        const cz = o + j * F + F / 2;
        const nearMid = Math.abs(i - center) < 1 && Math.abs(j - center) < 1;
        const r = rng();
        if (nearMid) {
          // the farmyard: barn, silo, house
          ground.push({ t: 'rect', x: cx, z: cz, w: F - 3, d: F - 3, color: '#cdb38a', round: 1 });
          const pick3 = rng();
          if (pick3 < 0.4) {
            add('barn', cx - 2, cz, Math.PI / 2);
            add('silo', cx + 4, cz - 3.5);
          } else if (pick3 < 0.7) {
            add('house', cx, cz - 1, 0);
            add('well', cx + 4.5, cz + 4);
          } else {
            add('silo', cx - 3, cz - 3);
            add('silo', cx + 2, cz - 3.5);
            add('tractor', cx, cz + 3, 0);
          }
          for (let k = 0; k < 6; k++) add(pick(rng, ['chicken', 'chicken', 'egg', 'hay', 'pumpkin']), cx + (rng() - 0.5) * 11, cz + (rng() - 0.5) * 11);
        } else if (r < 0.38) {
          // crops in rows
          ground.push({ t: 'rect', x: cx, z: cz, w: F - 2, d: F - 2, color: '#a07a4a', round: 0.6 });
          const crop = rng() < 0.6 ? 'corn' : 'pumpkin';
          for (let row = -5; row <= 5; row += crop === 'corn' ? 1.3 : 2) {
            ground.push({ t: 'line', x1: cx - (F - 3) / 2, z1: cz + row, x2: cx + (F - 3) / 2, z2: cz + row, color: '#8a6438', width: 0.45 });
            for (let c = -5.5; c <= 5.5; c += crop === 'corn' ? 1.1 : 2.2) if (rng() < 0.85) add(crop, cx + c + (rng() - 0.5) * 0.3, cz + row);
          }
          if (rng() < 0.5) add('scarecrow', cx + (rng() - 0.5) * 6, cz + (rng() - 0.5) * 6);
        } else if (r < 0.7) {
          // a fenced pen with animals
          const w = F - 3;
          for (let s = -w / 2 + 0.8; s < w / 2; s += 1.6) {
            add('fence', cx + s, cz - w / 2, 0);
            add('fence', cx + s, cz + w / 2, 0);
            add('fence', cx - w / 2, cz + s, Math.PI / 2);
            if (Math.abs(s) > 1.6) add('fence', cx + w / 2, cz + s, Math.PI / 2);
          }
          const animal = pick(rng, ['sheep', 'pig', 'cow', 'chicken']);
          const count = animal === 'cow' ? 4 : animal === 'chicken' ? 12 : 7;
          for (let k = 0; k < count; k++) add(animal, cx + (rng() - 0.5) * (w - 3), cz + (rng() - 0.5) * (w - 3));
          if (rng() < 0.6) add('hay', cx + (rng() - 0.5) * 5, cz + (rng() - 0.5) * 5);
        } else {
          // meadow: trees, hay, a haystack, maybe a windmill or a pond
          if (rng() < 0.3) {
            ground.push({ t: 'circle', x: cx, z: cz, r: 4, color: '#6fb6e8' });
          } else if (rng() < 0.35) add('windmill', cx, cz, rng() * 0.6);
          else add('haystack', cx, cz);
          for (let k = 0; k < 4; k++) add('tree', cx + (rng() < 0.5 ? -1 : 1) * (4.5 + rng() * 1.5), cz + (rng() - 0.5) * 10);
          for (let k = 0; k < 3; k++) add(pick(rng, ['hay', 'sheep', 'pumpkin', 'egg']), cx + (rng() - 0.5) * 11, cz + (rng() - 0.5) * 11);
        }
      }
    }
    // a tractor or two on the dirt roads
    for (let k = 0; k < Math.max(1, n - 1); k++) add('tractor', (rng() - 0.5) * size * 0.8, 0.2, rng() < 0.5 ? Math.PI / 2 : -Math.PI / 2);
    return { placements: out, ground };
  },
};
