// Picnic in the park: berries → cupcakes → baskets and cakes → tables, umbrellas and trees.
import { mulberry32, pick } from '../core/rng.ts';
import { ball, box, cone, cyl, merge, ring } from './geo.ts';
import type { GroundShape, KindSpec, Layout, Placement, WorldDef } from './types.ts';

export const PICNIC: WorldDef = {
  id: 'picnic',
  name: 'Picnic Park',
  emoji: '🧺',
  sky: '#bfe6ff',
  ground: '#86cc6c',
  speckle: '#69bd4c',
  sun: '#fff4d9',
  sunIntensity: 2.7,
  ambient: '#d4ecff',
  kinds: [
    { id: 'berry', r: 0.16, h: 0.25, value: 0.5, build: () => merge([ball(0.13, '#e8334f', { y: 0.13 }), cyl(0.02, 0.02, 0.08, '#3f9d4a', { y: 0.24 })]) },
    { id: 'grapes', r: 0.22, h: 0.35, value: 0.7, build: () => merge([[0, 0.1, 0], [0.09, 0.12, 0.05], [-0.08, 0.12, 0.04], [0, 0.2, -0.05], [0.05, 0.27, 0], [-0.04, 0.22, 0.06]].map(([x, y, z]) => ball(0.07, '#7b3fbf', { x, y, z }))) },
    { id: 'cookie', r: 0.26, h: 0.08, value: 0.8, build: () => merge([cyl(0.24, 0.24, 0.07, '#d9a066'), ...[[0.08, 0.05], [-0.1, 0.02], [0.02, -0.11], [-0.03, 0.12]].map(([x, z]) => ball(0.03, '#5a3520', { x, y: 0.07, z }))]) },
    { id: 'candy', r: 0.22, h: 0.15, value: 0.7, build: () => merge([ball(0.09, '#ff5d9e', { y: 0.09 }, 1.3, 1, 1), cone(0.07, 0.1, '#ff9fc6', { x: 0.18, y: 0.09, rz: Math.PI / 2 }), cone(0.07, 0.1, '#ff9fc6', { x: -0.18, y: 0.09, rz: -Math.PI / 2 })]) },
    { id: 'cupcake', r: 0.3, h: 0.5, value: 1.2, build: () => merge([cyl(0.22, 0.16, 0.22, '#f7b2c8'), ball(0.24, '#fff3f8', { y: 0.27 }, 1, 0.7, 1), ball(0.06, '#e8334f', { y: 0.45 })]) },
    { id: 'apple', r: 0.3, h: 0.5, value: 1.2, build: () => merge([ball(0.24, '#e8434f', { y: 0.23 }), cyl(0.02, 0.02, 0.12, '#6b3f2a', { y: 0.44 }), ball(0.07, '#4fb35a', { x: 0.07, y: 0.5 }, 1.6, 0.5, 1)]) },
    { id: 'donut', r: 0.34, h: 0.16, value: 1.4, build: () => merge([ring(0.2, 0.1, '#d9a066', { rx: Math.PI / 2, y: 0.1 }), ring(0.2, 0.085, '#ff8ab5', { rx: Math.PI / 2, y: 0.14 })]) },
    { id: 'juice', r: 0.3, h: 0.7, value: 1.5, build: () => merge([box(0.32, 0.55, 0.22, '#ffb703'), box(0.33, 0.25, 0.23, '#8fd16a', { y: 0.15 }), cyl(0.02, 0.02, 0.18, '#ffffff', { y: 0.55, x: 0.08, rz: 0.2 })]) },
    { id: 'sandwich', r: 0.45, h: 0.3, value: 2.4, build: () => merge([box(0.7, 0.07, 0.6, '#f0d29a'), box(0.72, 0.04, 0.62, '#6fbf4f', { y: 0.07 }), box(0.66, 0.05, 0.56, '#ff6b5a', { y: 0.11 }), box(0.68, 0.05, 0.58, '#ffd34d', { y: 0.16 }), box(0.7, 0.07, 0.6, '#f0d29a', { y: 0.21 })]) },
    { id: 'cheese', r: 0.42, h: 0.4, value: 2, build: () => merge([cyl(0.38, 0.38, 0.35, '#ffd34d', { ry: 0.3 }, 3), ball(0.05, '#e6b52a', { x: 0.1, y: 0.2, z: 0.15 })]) },
    { id: 'pie', r: 0.62, h: 0.22, value: 4, build: () => merge([cyl(0.6, 0.55, 0.06, '#ffffff'), cyl(0.48, 0.45, 0.14, '#d98e4a', { y: 0.05 }), ...Array.from({ length: 4 }, (_, i) => box(0.9, 0.03, 0.06, '#f0b46a', { y: 0.2, ry: (i * Math.PI) / 4 }))]) },
    { id: 'teapot', r: 0.55, h: 0.65, value: 4, build: () => merge([ball(0.35, '#7fc8f8', { y: 0.33 }, 1, 0.85, 1), cyl(0.12, 0.16, 0.12, '#7fc8f8', { y: 0.58 }), ball(0.06, '#ffffff', { y: 0.73 }), cyl(0.04, 0.07, 0.35, '#7fc8f8', { x: 0.38, y: 0.3, rz: -0.9 }), ring(0.14, 0.035, '#7fc8f8', { x: -0.36, y: 0.38 })]) },
    { id: 'basket', r: 0.95, h: 1.1, value: 9, build: () => merge([cyl(0.75, 0.62, 0.6, '#c68a4a'), cyl(0.77, 0.77, 0.08, '#a8703a', { y: 0.6 }), box(1.5, 0.06, 0.06, '#a8703a', { y: 0.3 }), ring(0.6, 0.05, '#a8703a', { y: 0.65, rz: 0, ry: 0 }), box(1.4, 0.04, 1.4, '#e8434f', { y: 0.62 })]) },
    { id: 'watermelon', r: 0.9, h: 0.8, value: 10, build: () => merge([ball(0.75, '#3c8f3a', { y: 0.55 }, 1.15, 0.75, 0.85), ...Array.from({ length: 5 }, (_, i) => box(0.06, 0.02, 1.2, '#2c6e2a', { x: -0.5 + i * 0.25, y: 1.1 }))]) },
    { id: 'cake', r: 0.95, h: 1.3, value: 12, build: () => merge([cyl(0.85, 0.85, 0.45, '#f7b2c8'), cyl(0.62, 0.62, 0.4, '#fff3f8', { y: 0.45 }), ring(0.85, 0.06, '#ffffff', { rx: Math.PI / 2, y: 0.45 }), ...Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * Math.PI * 2; return cyl(0.03, 0.03, 0.25, '#7fc8f8', { x: Math.cos(a) * 0.35, y: 0.85, z: Math.sin(a) * 0.35 }); }), ball(0.12, '#e8334f', { y: 0.95 })]) },
    { id: 'grill', r: 1.2, h: 1.5, value: 18, metal: true, build: () => merge([ball(0.65, '#2a2b38', { y: 1.0 }, 1, 0.55, 1), box(1.3, 0.06, 1.3, '#555a6e', { y: 1.0 }), ...[[-0.4, -0.4], [0.4, -0.4], [0, 0.45]].map(([x, z]) => cyl(0.04, 0.04, 1.0, '#555a6e', { x, z })), cyl(0.05, 0.05, 0.15, '#c9ccd8', { y: 1.35 })]) },
    { id: 'cooler', r: 1.2, h: 1.0, value: 16, build: () => merge([box(1.6, 0.8, 1.0, '#3d7bf0'), box(1.66, 0.18, 1.06, '#f4f4f8', { y: 0.8 }), box(0.6, 0.08, 0.1, '#f4f4f8', { y: 1.0 })]) },
    { id: 'umbrella', r: 2.3, h: 3.2, value: 40, build: () => merge([cyl(0.05, 0.05, 2.8, '#f4f4f8'), cone(2.1, 0.8, '#ff5d7a', { y: 2.5 }, 8), cone(2.12, 0.79, '#ffffff', { y: 2.49, ry: Math.PI / 8 }, 8).scale(1, 1, 1), ball(0.1, '#ffffff', { y: 3.3 })]) },
    { id: 'table', r: 2.6, h: 1.2, value: 55, build: () => merge([box(3.6, 0.12, 1.4, '#b9773f', { y: 1.0 }), box(3.6, 0.1, 0.5, '#a8692f', { y: 0.5, z: 1.1 }), box(3.6, 0.1, 0.5, '#a8692f', { y: 0.5, z: -1.1 }), box(0.12, 1.0, 2.6, '#8a5a2c', { x: -1.4, rx: 0 }), box(0.12, 1.0, 2.6, '#8a5a2c', { x: 1.4 }), box(3.0, 0.02, 1.2, '#ff5d7a', { y: 1.12 })]) },
    { id: 'bigtree', r: 1.7, h: 6, value: 70, build: () => merge([cyl(0.35, 0.5, 2.6, '#8a5a3c'), ball(1.7, '#3f9d4a', { y: 3.8 }), ball(1.2, '#4fb35a', { x: 0.9, y: 4.6, z: 0.4 }), ball(1.1, '#358a40', { x: -0.9, y: 4.3, z: -0.5 })]) },
    { id: 'icecream', r: 0.25, h: 0.55, value: 0.9, build: () => merge([cone(0.12, 0.32, '#e9b36a', { y: 0.32, rx: Math.PI }), ball(0.14, '#ff9fc6', { y: 0.4 }), ball(0.12, '#fff3d6', { y: 0.53 }), ball(0.04, '#e8334f', { y: 0.65 })]) },
    { id: 'lemonade', r: 0.4, h: 0.8, value: 2, build: () => merge([cyl(0.26, 0.3, 0.6, '#fff27a'), cyl(0.27, 0.27, 0.08, '#ffffff', { y: 0.6 }), ring(0.14, 0.035, '#fff27a', { x: 0.3, y: 0.32 }), ...[[-0.1, 0.05], [0.08, -0.08]].map(([x, z]) => ball(0.06, '#9be37a', { x, y: 0.7, z }))]) },
    { id: 'radio', r: 0.5, h: 0.6, value: 2.6, build: () => merge([box(0.85, 0.45, 0.3, '#ff7a59'), cyl(0.13, 0.13, 0.04, '#2a2b38', { x: -0.22, y: 0.22, z: 0.16, rx: Math.PI / 2 }), cyl(0.13, 0.13, 0.04, '#2a2b38', { x: 0.22, y: 0.22, z: 0.16, rx: Math.PI / 2 }), box(0.6, 0.05, 0.05, '#c9ccd8', { y: 0.55 }), cyl(0.015, 0.015, 0.5, '#c9ccd8', { x: 0.3, y: 0.6, rz: -0.4 })]) },
    { id: 'beachball', r: 0.55, h: 0.9, value: 3.2, build: () => merge([ball(0.45, '#ffffff', { y: 0.45 }, 1, 1, 1, 24), ...[0, 1, 2].map((i) => ball(0.452, ['#ff5d7a', '#4cc3ff', '#ffd34d'][i], { y: 0.45 }, 0.35, 1, 1, 24).rotateY((i * Math.PI) / 3).translate(0, 0, 0))]) },
  ] as KindSpec[],

  layout(seed: number, size: number): Layout {
    const rng = mulberry32(seed);
    const K = (id: string) => PICNIC.kinds.findIndex((k) => k.id === id);
    const out: Placement[] = [];
    const ground: GroundShape[] = [];
    const add = (id: string, x: number, z: number, rot = rng() * Math.PI * 2) => out.push({ kind: K(id), x, z, rot });
    // new decorations use their own random numbers, so the original layout stays exactly the same
    const rng2 = mulberry32(seed * 7 + 3);
    const add2 = (id: string, x: number, z: number, rot = rng2() * Math.PI * 2) => out.push({ kind: K(id), x, z, rot });
    const half = size / 2 - 3;
    const R = () => (rng() * 2 - 1) * half;
    // a winding stone path and a pond
    ground.push({ t: 'line', x1: -size / 2, z1: R() * 0.3, x2: size / 2, z2: R() * 0.3, color: '#e3d6b8', width: 3 });
    const px = R() * 0.6;
    const pz = R() * 0.6;
    ground.push({ t: 'circle', x: px, z: pz, r: size * 0.08 + 1.2, color: '#5a9c4a' });
    ground.push({ t: 'circle', x: px, z: pz, r: size * 0.08, color: '#6fb6e8' });
    const foods = ['berry', 'berry', 'grapes', 'cookie', 'candy', 'cupcake', 'apple', 'donut', 'juice', 'sandwich', 'cheese', 'pie', 'teapot'];
    // picnic blankets covered with food
    const blankets = Math.max(3, Math.round((size * size) / 260));
    const colors: [string, string][] = [['#ff5d7a', '#fff3f6'], ['#4cc3ff', '#f2fbff'], ['#ffd34d', '#fffaf0'], ['#8fd16a', '#f6fff0']];
    for (let b = 0; b < blankets; b++) {
      const bx = R() * 0.85;
      const bz = R() * 0.85;
      if (Math.hypot(bx - px, bz - pz) < size * 0.08 + 4) continue;
      const w = 5 + rng() * 2;
      const d = 4 + rng() * 2;
      const [c1, c2] = pick(rng, colors);
      ground.push({ t: 'check', x: bx, z: bz, w, d, c1, c2, cell: 0.8 });
      if (rng() < 0.6) add('basket', bx + w / 2 - 1, bz - d / 2 + 1);
      if (rng() < 0.4) add(rng() < 0.5 ? 'cake' : 'watermelon', bx - w / 2 + 1.1, bz + d / 2 - 1.1);
      if (rng2() < 0.5) add2('radio', bx - w / 2 + 0.8, bz - d / 2 + 0.7);
      if (rng2() < 0.5) add2('beachball', bx + w / 2 + 1, bz + (rng2() - 0.5) * d);
      for (let k = 0; k < 4; k++) add2(rng2() < 0.6 ? 'icecream' : 'lemonade', bx + (rng2() - 0.5) * (w - 0.8), bz + (rng2() - 0.5) * (d - 0.8));
      for (let k = 0; k < 14; k++) add(pick(rng, foods), bx + (rng() - 0.5) * (w - 0.8), bz + (rng() - 0.5) * (d - 0.8));
    }
    // things around the park
    const extras = Math.round((size * size) / 90);
    for (let k = 0; k < extras; k++) {
      const x = R();
      const z = R();
      if (Math.hypot(x - px, z - pz) < size * 0.08 + 1) continue;
      const r = rng();
      if (r < 0.32) add(pick(rng, ['berry', 'apple', 'candy', 'grapes', 'cookie']), x, z);
      else if (r < 0.42) add('cooler', x, z);
      else if (r < 0.5) add('grill', x, z);
      else if (r < 0.6) add('umbrella', x, z);
      else if (r < 0.7) add('table', x, z, (Math.floor(rng() * 2) * Math.PI) / 2);
      else if (r < 0.82) {
        add('bigtree', x, z);
        for (let a = 0; a < 3; a++) add('apple', x + (rng() - 0.5) * 4, z + (rng() - 0.5) * 4);
      } else add(pick(rng, ['sandwich', 'pie', 'teapot', 'juice', 'donut']), x, z);
    }
    return { placements: out, ground };
  },
};
