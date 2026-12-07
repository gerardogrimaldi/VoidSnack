// Moon base: pebbles and crystals → astronauts and crates → rovers and dishes → domes, labs and rockets.
import { mulberry32, pick } from '../core/rng.ts';
import { ball, box, cone, cyl, merge, ring, wheel } from './geo.ts';
import type { GroundShape, KindSpec, Layout, Placement, WorldDef } from './types.ts';

export const SPACE: WorldDef = {
  id: 'space',
  name: 'Moon Base',
  emoji: '🌙',
  sky: '#0c0b22',
  ground: '#6f6d86',
  speckle: '#5f5d75',
  sun: '#f4f6ff',
  sunIntensity: 2.5,
  ambient: '#7f8cff',
  starry: true,
  kinds: [
    { id: 'pebble', r: 0.2, h: 0.2, value: 0.5, build: () => merge([ball(0.15, '#a8a6bb', { y: 0.08 }, 1.2, 0.7, 1, 8)]) },
    { id: 'crystal', r: 0.26, h: 0.6, value: 1, build: () => merge([cone(0.12, 0.55, '#6ef0ff', {}, 5), cone(0.08, 0.35, '#b28bff', { x: 0.12, z: 0.05, rz: -0.4 }, 5), cone(0.07, 0.3, '#6ef0ff', { x: -0.1, rz: 0.4 }, 5)]) },
    { id: 'rock', r: 0.5, h: 0.55, value: 2, build: () => merge([ball(0.42, '#9896ad', { y: 0.25 }, 1.1, 0.7, 0.9, 7), ball(0.25, '#a8a6bb', { x: 0.3, y: 0.15, z: 0.1 }, 1, 0.7, 1, 6)]) },
    { id: 'crate', r: 0.42, h: 0.6, value: 2, build: () => merge([box(0.55, 0.55, 0.55, '#e6e9f2'), box(0.57, 0.1, 0.57, '#ff8a3d', { y: 0.22 }), box(0.2, 0.2, 0.02, '#4cc3ff', { y: 0.3, z: 0.28 })]) },
    {
      id: 'astronaut', r: 0.38, h: 1.0, value: 2.5,
      build: () => merge([box(0.38, 0.42, 0.26, '#f4f4f8', { y: 0.35 }), box(0.3, 0.32, 0.12, '#dfe3ee', { y: 0.38, z: -0.18 }), ball(0.2, '#f4f4f8', { y: 0.9 }), ball(0.15, '#2a2f6a', { y: 0.9, z: 0.08 }, 1, 0.8, 0.8), box(0.12, 0.35, 0.14, '#f4f4f8', { x: -0.1 }), box(0.12, 0.35, 0.14, '#f4f4f8', { x: 0.1 }), box(0.1, 0.32, 0.1, '#f4f4f8', { x: -0.26, y: 0.4 }), box(0.1, 0.32, 0.1, '#f4f4f8', { x: 0.26, y: 0.4 })]),
    },
    { id: 'beacon', r: 0.32, h: 1.3, value: 2, build: () => merge([cyl(0.18, 0.24, 0.2, '#555a6e'), cyl(0.04, 0.04, 1.0, '#c9ccd8'), ball(0.12, '#ff4d5e', { y: 1.15 })]) },
    { id: 'antenna', r: 0.45, h: 2.6, value: 4, metal: true, build: () => merge([cyl(0.3, 0.35, 0.2, '#555a6e'), cyl(0.05, 0.05, 2.2, '#c9ccd8'), ring(0.25, 0.03, '#c9ccd8', { y: 1.6, rx: Math.PI / 2 }), ring(0.18, 0.03, '#c9ccd8', { y: 2.0, rx: Math.PI / 2 }), ball(0.08, '#4cc3ff', { y: 2.4 })]) },
    { id: 'drill', r: 1.0, h: 2.6, value: 10, metal: true, build: () => merge([box(1.4, 0.3, 1.4, '#555a6e'), ...[[-0.55, -0.55], [0.55, -0.55], [0, 0.6]].map(([x, z]) => cyl(0.06, 0.06, 2.4, '#ffb703', { x, z })), box(0.5, 0.5, 0.5, '#ffb703', { y: 1.8 }), cone(0.18, 0.6, '#c9ccd8', { y: 0.3, rx: Math.PI })]) },
    {
      id: 'rover', r: 1.4, h: 1.3, value: 14, metal: true,
      build: () => merge([box(1.5, 0.35, 2.2, '#e6e9f2', { y: 0.55 }), box(1.1, 0.4, 0.9, '#4cc3ff', { y: 0.9, z: 0.3 }), box(1.2, 0.04, 1.0, '#2a2f6a', { y: 1.0, z: -0.6, rx: -0.3 }), cyl(0.03, 0.03, 0.8, '#c9ccd8', { x: 0.6, y: 0.9, z: -0.8 }), ...[-0.85, 0, 0.85].flatMap((z) => [wheel(0.3, 0.25, { x: -0.88, z }), wheel(0.3, 0.25, { x: 0.88, z })])]),
    },
    {
      id: 'solar', r: 1.6, h: 1.6, value: 18, metal: true,
      build: () => merge([cyl(0.06, 0.08, 1.0, '#c9ccd8'), box(2.6, 0.06, 1.4, '#22306a', { y: 1.1, rx: 0.35 }), ...Array.from({ length: 4 }, (_, i) => box(0.04, 0.07, 1.4, '#9fb6ff', { x: -0.975 + i * 0.65, y: 1.1, rx: 0.35 }))]),
    },
    {
      id: 'dish', r: 1.5, h: 2.6, value: 20, metal: true,
      build: () => merge([cyl(0.4, 0.5, 0.4, '#555a6e'), cyl(0.12, 0.12, 1.1, '#c9ccd8', { y: 0.4 }), ball(1.1, '#e6e9f2', { y: 1.9, rx: -0.7 }, 1, 0.35, 1), cyl(0.03, 0.03, 0.9, '#c9ccd8', { y: 1.9, rx: -0.7 }), ball(0.08, '#ff4d5e', { y: 2.55, z: 0.5 })]),
    },
    { id: 'tank', r: 1.25, h: 2.8, value: 20, metal: true, build: () => merge([cyl(0.9, 0.9, 2.2, '#f4f4f8', { y: 0.2 }, 20), ball(0.9, '#f4f4f8', { y: 2.4 }, 1, 0.45, 1, 20), cyl(0.92, 0.92, 0.3, '#ff8a3d', { y: 1.2 }, 20), ...[0, 1, 2].map((i) => box(0.12, 0.3, 0.12, '#555a6e', { x: Math.cos((i * 2 * Math.PI) / 3) * 0.7, z: Math.sin((i * 2 * Math.PI) / 3) * 0.7 }))]) },
    {
      id: 'radar', r: 1.8, h: 7, value: 90, metal: true,
      build: () => merge([cyl(1.0, 1.4, 0.6, '#555a6e'), ...[0, 1, 2, 3].map((i) => cyl(0.08, 0.12, 6, '#c9ccd8', { x: Math.cos((i * Math.PI) / 2) * 0.8, z: Math.sin((i * Math.PI) / 2) * 0.8 })), box(1.8, 0.2, 1.8, '#c9ccd8', { y: 6 }), box(2.8, 1.0, 0.12, '#e6e9f2', { y: 6.3 }), ball(0.15, '#4cc3ff', { y: 7.0 })]),
    },
    {
      id: 'dome', r: 3.1, h: 3.4, value: 120,
      build: () => merge([cyl(2.8, 2.8, 0.4, '#c9ccd8', {}, 32), ball(2.6, '#9fe0ff', { y: 0.4 }, 1, 1.05, 1, 28), ...Array.from({ length: 6 }, (_, i) => ring(2.62, 0.05, '#e6e9f2', { y: 0.4, ry: (i * Math.PI) / 6 })), box(1.2, 1.4, 1.4, '#e6e9f2', { z: 2.6 }), box(0.8, 1.0, 0.05, '#2a2f6a', { y: 0.1, z: 3.31 })]),
    },
    {
      id: 'lab', r: 3.3, h: 3.0, value: 130, metal: true,
      build: () => merge([cyl(1.3, 1.3, 5.2, '#f4f4f8', { rz: Math.PI / 2, y: 1.5, x: 2.6 }, 24), ...[-2, -0.7, 0.7, 2].map((x) => ring(1.32, 0.06, '#ff8a3d', { x, y: 1.5, ry: Math.PI / 2 })), ...[-1.8, 0, 1.8].map((x) => box(0.6, 0.35, 0.05, '#4cc3ff', { x, y: 1.8, z: 1.28 })), box(4.6, 0.3, 1.8, '#555a6e', { y: 0 }), cyl(0.06, 0.06, 1.5, '#c9ccd8', { x: 1.5, y: 2.6 })]),
    },
    {
      id: 'rocket', r: 2.2, h: 12, value: 220, metal: true,
      build: () => merge([cyl(1.0, 1.1, 7.5, '#f4f4f8', { y: 1.2 }, 24), cone(1.0, 2.6, '#e8434f', { y: 8.7 }, 24), cyl(1.12, 1.12, 0.4, '#e8434f', { y: 3 }, 24), ball(0.4, '#4cc3ff', { y: 6.5, z: 0.95 }, 1, 1, 0.3), ...[0, 1, 2, 3].map((i) => box(0.12, 2.2, 1.0, '#e8434f', { y: 0.2, x: Math.cos((i * Math.PI) / 2 + Math.PI / 4) * 1.15, z: Math.sin((i * Math.PI) / 2 + Math.PI / 4) * 1.15, ry: -((i * Math.PI) / 2 + Math.PI / 4) })), cone(0.8, 1.2, '#3b3d4d', { y: 0.2, rx: Math.PI })]),
    },
    { id: 'alien', r: 0.35, h: 0.9, value: 2.2, build: () => merge([ball(0.3, '#7ef07a', { y: 0.32 }, 1, 1.1, 1), ball(0.1, '#ffffff', { x: -0.11, y: 0.42, z: 0.24 }), ball(0.1, '#ffffff', { x: 0.11, y: 0.42, z: 0.24 }), ball(0.05, '#1d2b3a', { x: -0.11, y: 0.42, z: 0.32 }), ball(0.05, '#1d2b3a', { x: 0.11, y: 0.42, z: 0.32 }), cyl(0.02, 0.02, 0.3, '#5fd65a', { y: 0.65, x: 0.1, rz: -0.3 }), ball(0.06, '#ff9de2', { y: 0.82, x: 0.17 })]) },
    { id: 'flag', r: 0.3, h: 1.7, value: 2, build: () => merge([cyl(0.03, 0.03, 1.6, '#e6e9f2'), box(0.7, 0.42, 0.03, '#4cc3ff', { x: 0.36, y: 1.18 }), ball(0.08, '#ffd34d', { x: 0.36, y: 1.39 }, 1, 1, 0.3)]) },
    { id: 'satellite', r: 1.1, h: 1.6, value: 9, metal: true, build: () => merge([box(0.7, 0.7, 0.7, '#ffd34d', { y: 0.5 }), box(1.5, 0.04, 0.6, '#22306a', { x: -1.1, y: 0.85 }), box(1.5, 0.04, 0.6, '#22306a', { x: 1.1, y: 0.85 }), cone(0.35, 0.3, '#e6e9f2', { y: 1.2, rx: Math.PI }), cyl(0.15, 0.2, 0.5, '#555a6e')]) },
    { id: 'megacrystal', r: 1.2, h: 2.4, value: 12, build: () => merge([cone(0.5, 2.2, '#8ef6ff', {}, 6), cone(0.35, 1.5, '#c6a2ff', { x: 0.5, z: 0.2, rz: -0.35 }, 6), cone(0.32, 1.3, '#8ef6ff', { x: -0.5, z: -0.1, rz: 0.4 }, 6), cone(0.25, 1.0, '#ff9de2', { z: 0.5, rx: 0.4 }, 6)]) },
  ] as KindSpec[],

  layout(seed: number, size: number): Layout {
    const rng = mulberry32(seed);
    const K = (id: string) => SPACE.kinds.findIndex((k) => k.id === id);
    const out: Placement[] = [];
    const ground: GroundShape[] = [];
    const add = (id: string, x: number, z: number, rot = rng() * Math.PI * 2) => out.push({ kind: K(id), x, z, rot });
    // new decorations use their own random numbers, so the original layout stays exactly the same
    const rng2 = mulberry32(seed * 7 + 3);
    const add2 = (id: string, x: number, z: number, rot = rng2() * Math.PI * 2) => out.push({ kind: K(id), x, z, rot });
    const half = size / 2 - 3;
    const R = () => (rng() * 2 - 1) * half;
    // craters, with crystals and rocks inside
    const craters = Math.round((size * size) / 500);
    for (let c = 0; c < craters; c++) {
      const x = R();
      const z = R();
      const r = 2 + rng() * 4;
      ground.push({ t: 'circle', x, z, r: r + 0.6, color: '#86849c' });
      ground.push({ t: 'circle', x, z, r, color: '#55536b' });
      for (let k = 0; k < 4 + r; k++) {
        const a = rng() * Math.PI * 2;
        const d = rng() * r * 0.8;
        add(rng() < 0.6 ? 'crystal' : 'rock', x + Math.cos(a) * d, z + Math.sin(a) * d);
      }
      if (r > 3.5) add2('megacrystal', x, z);
    }
    // bases: glowing paths join a few modules
    const bases = Math.max(2, Math.round((size * size) / 1100));
    const hubs: [number, number][] = [];
    for (let b = 0; b < bases; b++) {
      const x = R() * 0.8;
      const z = R() * 0.8;
      hubs.push([x, z]);
      ground.push({ t: 'circle', x, z, r: 7, color: '#9a98ae' });
      const big = pick(rng, ['dome', 'dome', 'lab', 'rocket', 'radar']);
      if (big === 'rocket') {
        ground.push({ t: 'circle', x, z, r: 3.4, color: '#3b3d4d' });
        ground.push({ t: 'circle', x, z, r: 2.6, color: '#ffd34d' });
        ground.push({ t: 'circle', x, z, r: 2.3, color: '#3b3d4d' });
      }
      add(big, x, z, big === 'lab' ? rng() * Math.PI : 0);
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2 + rng();
        add(pick(rng, ['tank', 'solar', 'dish', 'drill', 'antenna']), x + Math.cos(a) * 5.2, z + Math.sin(a) * 5.2);
      }
      for (let k = 0; k < 7; k++) add(pick(rng, ['crate', 'crate', 'astronaut', 'beacon', 'astronaut']), x + (rng() - 0.5) * 12, z + (rng() - 0.5) * 12);
      add2('flag', x + 3.5, z - 3.5, 0);
      for (let k = 0; k < 3; k++) add2('alien', x + (rng2() - 0.5) * 12, z + (rng2() - 0.5) * 12);
      if (rng2() < 0.6) add2('satellite', x - 6, z + 6);
    }
    for (let i = 1; i < hubs.length; i++) {
      ground.push({ t: 'line', x1: hubs[i - 1][0], z1: hubs[i - 1][1], x2: hubs[i][0], z2: hubs[i][1], color: '#6ef0ff', width: 0.35, dash: 1.2 });
    }
    // solar farms
    const farms = Math.max(1, Math.round(size / 40));
    for (let f = 0; f < farms; f++) {
      const x = R() * 0.7;
      const z = R() * 0.7;
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) add('solar', x + i * 3.4, z + j * 3.2, 0);
    }
    // the rest of the moon
    const extras = Math.round((size * size) / 40);
    for (let k = 0; k < extras; k++) {
      const r = rng();
      add(r < 0.45 ? 'pebble' : r < 0.6 ? 'rock' : r < 0.7 ? 'crystal' : r < 0.78 ? 'crate' : r < 0.84 ? 'astronaut' : r < 0.9 ? 'rover' : r < 0.95 ? 'beacon' : 'antenna', R(), R());
      if (rng2() < 0.08) add2(rng2() < 0.7 ? 'alien' : 'satellite', (rng2() * 2 - 1) * half, (rng2() * 2 - 1) * half);
    }
    return { placements: out, ground };
  },
};
