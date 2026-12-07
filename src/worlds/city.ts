// Cozy toy city: street props → cars → houses → towers.
import { mulberry32, pick } from '../core/rng.ts';
import { ball, box, cone, cyl, merge, ring, wheel, windows } from './geo.ts';
import type { GroundShape, KindSpec, Layout, Placement, WorldDef } from './types.ts';

function car(body: string, roof: string): () => ReturnType<typeof merge> {
  return () =>
    merge([
      box(1.7, 0.55, 3.4, body, { y: 0.32 }),
      box(1.5, 0.5, 1.8, roof, { y: 0.87, z: -0.15 }),
      box(1.42, 0.38, 1.7, '#9fd8ff', { y: 0.93, z: -0.15 }),
      box(1.72, 0.12, 3.42, '#2a2b38', { y: 0.3 }),
      box(0.35, 0.14, 0.05, '#fff6c4', { x: -0.55, y: 0.6, z: 1.7 }),
      box(0.35, 0.14, 0.05, '#fff6c4', { x: 0.55, y: 0.6, z: 1.7 }),
      box(0.35, 0.12, 0.05, '#ff4d5e', { x: -0.55, y: 0.6, z: -1.71 }),
      box(0.35, 0.12, 0.05, '#ff4d5e', { x: 0.55, y: 0.6, z: -1.71 }),
      wheel(0.34, 0.28, { x: -0.92, z: 1.05 }),
      wheel(0.34, 0.28, { x: 0.92, z: 1.05 }),
      wheel(0.34, 0.28, { x: -0.92, z: -1.05 }),
      wheel(0.34, 0.28, { x: 0.92, z: -1.05 }),
    ]);
}

function house(wall: string, roof: string): () => ReturnType<typeof merge> {
  return () =>
    merge([
      box(3.2, 2.4, 3.2, wall),
      box(3.4, 0.2, 3.4, '#e9e4dc', { y: 2.35 }),
      cone(2.6, 1.6, roof, { y: 2.5, ry: Math.PI / 4 }, 4),
      box(0.8, 1.3, 0.08, '#6b3f2a', { z: 1.62 }),
      box(0.12, 0.12, 0.1, '#ffd34d', { x: 0.25, y: 0.65, z: 1.66 }),
      ...windows(3, 1, 2, 1, 1.15, 1.62, '#ffe7a3'),
      ...windows(3, 1, 2, 1, 1.15, -1.62, '#ffe7a3'),
      box(0.4, 0.9, 0.4, '#8a5a44', { x: 0.9, y: 3.1, z: -0.4 }),
    ]);
}

export const CITY: WorldDef = {
  id: 'city',
  name: 'Toy City',
  emoji: '🏙️',
  sky: '#a9d6ff',
  ground: '#6dbb63',
  speckle: '#5aa851',
  sun: '#fff1d6',
  sunIntensity: 2.6,
  ambient: '#bcd7ff',
  kinds: [
    { id: 'cone', r: 0.24, h: 0.6, value: 1, build: () => merge([box(0.5, 0.06, 0.5, '#ff7a1a'), cone(0.2, 0.6, '#ff8a2a', {}, 14), cyl(0.13, 0.15, 0.1, '#ffffff', { y: 0.28 }, 14)]) },
    { id: 'hydrant', r: 0.24, h: 0.65, value: 1.2, build: () => merge([cyl(0.16, 0.18, 0.5, '#e8333f'), ball(0.16, '#e8333f', { y: 0.5 }), cyl(0.06, 0.06, 0.42, '#c62532', { y: 0.33, rz: Math.PI / 2, x: 0.21 }), box(0.42, 0.06, 0.42, '#b0b4c4')]) },
    { id: 'trash', r: 0.3, h: 0.9, value: 1.5, build: () => merge([cyl(0.26, 0.22, 0.8, '#3c8f5a'), cyl(0.29, 0.29, 0.08, '#2c6e45', { y: 0.8 }), box(0.04, 0.5, 0.02, '#2c6e45', { y: 0.15, z: 0.25 })]) },
    { id: 'mailbox', r: 0.32, h: 1.2, value: 2, build: () => merge([cyl(0.06, 0.06, 0.6, '#555a6e'), box(0.45, 0.45, 0.6, '#3d6fd9', { y: 0.6 }), cyl(0.225, 0.225, 0.6, '#3d6fd9', { y: 1.05, rx: Math.PI / 2, z: -0.3 }, 16)]) },
    { id: 'bench', r: 0.75, h: 0.8, value: 3, build: () => merge([box(1.4, 0.08, 0.45, '#b9773f', { y: 0.42 }), box(1.4, 0.35, 0.07, '#b9773f', { y: 0.5, z: -0.2 }), box(0.08, 0.42, 0.4, '#3b3d4d', { x: -0.6 }), box(0.08, 0.42, 0.4, '#3b3d4d', { x: 0.6 })]) },
    { id: 'bush', r: 0.6, h: 0.9, value: 3, build: () => merge([ball(0.45, '#3f9d4a', { y: 0.4 }), ball(0.35, '#4fb35a', { x: 0.3, y: 0.35, z: 0.1 }), ball(0.32, '#358a40', { x: -0.3, y: 0.32, z: -0.05 })]) },
    { id: 'lamp', r: 0.3, h: 3.4, value: 3, build: () => merge([cyl(0.2, 0.24, 0.2, '#3b3d4d'), cyl(0.06, 0.08, 3, '#3b3d4d'), box(0.6, 0.08, 0.12, '#3b3d4d', { y: 3, x: 0.25 }), ball(0.16, '#fff3b0', { x: 0.5, y: 2.92 }), cone(0.22, 0.16, '#3b3d4d', { x: 0.5, y: 2.98 })]) },
    { id: 'tree', r: 0.95, h: 3.4, value: 8, build: () => merge([cyl(0.16, 0.22, 1.5, '#8a5a3c'), ball(0.95, '#3f9d4a', { y: 2.1 }), ball(0.7, '#4fb35a', { x: 0.45, y: 2.6, z: 0.2 }), ball(0.6, '#358a40', { x: -0.5, y: 2.4, z: -0.2 })]) },
    { id: 'car_red', r: 1.3, h: 1.3, value: 14, metal: true, build: car('#e8434f', '#d63a46') },
    { id: 'car_blue', r: 1.3, h: 1.3, value: 14, metal: true, build: car('#3d7bf0', '#336ad6') },
    { id: 'car_yellow', r: 1.3, h: 1.3, value: 14, metal: true, build: car('#ffc93c', '#f0b52a') },
    {
      id: 'van', r: 1.8, h: 2.2, value: 26, metal: true,
      build: () =>
        merge([
          box(1.9, 1.7, 3.0, '#f4f4f8', { y: 0.35, z: -0.6 }),
          box(1.9, 1.1, 1.3, '#f4f4f8', { y: 0.35, z: 1.5 }),
          box(1.8, 0.5, 0.06, '#9fd8ff', { y: 0.95, z: 2.16 }),
          box(1.92, 0.3, 3.0, '#ff7a1a', { y: 1.0, z: -0.6 }),
          box(1.92, 0.12, 4.3, '#2a2b38', { y: 0.3, z: 0 }),
          wheel(0.38, 0.3, { x: -1.02, z: 1.4 }), wheel(0.38, 0.3, { x: 1.02, z: 1.4 }),
          wheel(0.38, 0.3, { x: -1.02, z: -1.4 }), wheel(0.38, 0.3, { x: 1.02, z: -1.4 }),
        ]),
    },
    {
      id: 'bus', r: 2.9, h: 2.8, value: 45, metal: true,
      build: () =>
        merge([
          box(2.3, 2.1, 5.6, '#ffb703', { y: 0.4 }),
          box(2.32, 0.7, 5.5, '#9fd8ff', { y: 1.35 }),
          box(2.34, 0.12, 5.62, '#2a2b38', { y: 0.38 }),
          box(2.0, 0.1, 5.2, '#f0a500', { y: 2.5 }),
          box(0.4, 0.15, 0.05, '#fff6c4', { x: -0.7, y: 0.75, z: 2.81 }), box(0.4, 0.15, 0.05, '#fff6c4', { x: 0.7, y: 0.75, z: 2.81 }),
          wheel(0.45, 0.32, { x: -1.22, z: 1.9 }), wheel(0.45, 0.32, { x: 1.22, z: 1.9 }),
          wheel(0.45, 0.32, { x: -1.22, z: -1.9 }), wheel(0.45, 0.32, { x: 1.22, z: -1.9 }),
        ]),
    },
    { id: 'house_red', r: 2.15, h: 4.3, value: 60, build: house('#f6e6c8', '#d9534f') },
    { id: 'house_blue', r: 2.15, h: 4.3, value: 60, build: house('#e6f0ff', '#4a74c9') },
    {
      id: 'shop', r: 2.6, h: 3.6, value: 80,
      build: () =>
        merge([
          box(4, 3.2, 3.4, '#ffd9b8'),
          box(4.2, 0.25, 3.6, '#e9e4dc', { y: 3.2 }),
          box(3.4, 1.4, 0.06, '#9fd8ff', { y: 0.5, z: 1.71 }),
          ...Array.from({ length: 6 }, (_, i) => box(0.68, 0.1, 1.0, i % 2 ? '#ffffff' : '#e8434f', { x: -1.7 + i * 0.68, y: 2.2, z: 2.1, rx: -0.35 })),
          box(2.4, 0.5, 0.08, '#2c3e8f', { y: 2.65, z: 1.72 }),
        ]),
    },
    {
      id: 'apartment', r: 3.2, h: 9, value: 160,
      build: () =>
        merge([
          box(4.4, 8.6, 4.4, '#d8c3a5'),
          box(4.6, 0.4, 4.6, '#b9a283', { y: 8.6 }),
          ...windows(4, 7.6, 4, 6, 0.8, 2.21, '#9fd8ff'),
          ...windows(4, 7.6, 4, 6, 0.8, -2.21, '#9fd8ff'),
          ...windows(4, 7.6, 4, 6, 0.8, 2.21, '#9fd8ff').map((g) => g.rotateY(Math.PI / 2)),
          ...windows(4, 7.6, 4, 6, 0.8, 2.21, '#9fd8ff').map((g) => g.rotateY(-Math.PI / 2)),
          box(1.2, 1.2, 0.1, '#6b3f2a', { z: 2.22 }),
          box(1.2, 0.8, 1.2, '#9a8a74', { y: 9, x: 1 }),
        ]),
    },
    {
      id: 'tower', r: 3.9, h: 16, value: 300, metal: true,
      build: () =>
        merge([
          box(5.4, 15, 5.4, '#5d8fd6'),
          ...Array.from({ length: 7 }, (_, i) => box(5.5, 0.18, 5.5, '#e8eefc', { y: 1.8 + i * 2 })),
          box(4.4, 1.6, 4.4, '#4a76b8', { y: 15 }),
          cyl(0.08, 0.08, 2.2, '#c9ccd8', { y: 16.6 }),
          ball(0.18, '#ff4d5e', { y: 18.8 }),
        ]),
    },
    {
      id: 'bike', r: 0.55, h: 0.9, value: 2,
      build: () => merge([
        ring(0.32, 0.04, '#2a2b38', { y: 0.34, z: 0.5, ry: Math.PI / 2 }), ring(0.32, 0.04, '#2a2b38', { y: 0.34, z: -0.5, ry: Math.PI / 2 }),
        box(0.06, 0.06, 0.95, '#3cc4b0', { y: 0.55, rx: 0.15 }), box(0.06, 0.5, 0.06, '#3cc4b0', { y: 0.34, z: -0.15 }),
        box(0.22, 0.06, 0.3, '#2a2b38', { y: 0.85, z: -0.15 }), box(0.5, 0.05, 0.05, '#c9ccd8', { y: 0.85, z: 0.45 }),
      ]),
    },
    {
      id: 'planter', r: 0.55, h: 0.8, value: 2.5,
      build: () => merge([
        box(0.95, 0.45, 0.6, '#d98e5a'), box(0.85, 0.08, 0.5, '#6b4a2a', { y: 0.42 }),
        ...[[-0.3, 0], [0, 0.1], [0.3, -0.05], [-0.12, -0.12], [0.18, 0.15]].map(([x, z], i) => ball(0.13, ['#ff6f91', '#ffd34d', '#ffffff', '#b28dff', '#ff8a3d'][i], { x, y: 0.62, z })),
        ...[[-0.2, 0.1], [0.12, -0.1], [0.35, 0.12]].map(([x, z]) => ball(0.12, '#4fb35a', { x, y: 0.55, z }, 1, 0.7, 1)),
      ]),
    },
    {
      id: 'icecart', r: 1.1, h: 2.4, value: 9, metal: true,
      build: () => merge([
        box(1.6, 0.9, 0.9, '#ffffff', { y: 0.35 }), box(1.62, 0.25, 0.92, '#ff8ab5', { y: 0.95 }),
        ...[-0.4, 0, 0.4].map((x, i) => ball(0.14, ['#ffe3a3', '#ff8ab5', '#9be3c8'][i], { x, y: 1.32 })),
        wheel(0.3, 0.12, { x: -0.86, z: 0 }), wheel(0.3, 0.12, { x: 0.74, z: 0 }),
        cyl(0.04, 0.04, 1.4, '#c9ccd8', { y: 1.1, x: 0.6 }), cone(0.9, 0.45, '#7fd4ff', { y: 2.15, x: 0.6 }, 8), ball(0.07, '#ffffff', { y: 2.62, x: 0.6 }),
      ]),
    },
    {
      id: 'fountain', r: 2.1, h: 2.6, value: 34,
      build: () => merge([
        cyl(2.0, 2.0, 0.5, '#d9d2c3', {}, 32), cyl(1.75, 1.75, 0.52, '#6fc8ff', {}, 32),
        cyl(0.35, 0.45, 1.2, '#d9d2c3', { y: 0.5 }, 16), cyl(0.95, 0.75, 0.25, '#d9d2c3', { y: 1.6 }, 24), cyl(0.8, 0.8, 0.27, '#8fdcff', { y: 1.6 }, 24),
        cyl(0.15, 0.2, 0.6, '#d9d2c3', { y: 1.85 }, 12), ball(0.32, '#bfeeff', { y: 2.45 }, 1, 0.8, 1),
      ]),
    },
  ] as KindSpec[],

  layout(seed: number, size: number): Layout {
    const rng = mulberry32(seed);
    const K = (id: string) => CITY.kinds.findIndex((k) => k.id === id);
    const out: Placement[] = [];
    const ground: GroundShape[] = [];
    const add = (id: string, x: number, z: number, rot = rng() * Math.PI * 2) => out.push({ kind: K(id), x, z, rot });
    // new decorations use their own random numbers, so the original layout stays exactly the same
    const rng2 = mulberry32(seed * 7 + 3);
    const add2 = (id: string, x: number, z: number, rot = rng2() * Math.PI * 2) => out.push({ kind: K(id), x, z, rot });
    const ROAD = 6;
    const BLOCK = 16;
    const CELL = ROAD + BLOCK;
    const n = Math.max(2, Math.floor(size / CELL));
    const span = n * CELL;
    const o = -span / 2;
    // asphalt everywhere roads go, then blocks on top
    ground.push({ t: 'rect', x: 0, z: 0, w: span + ROAD, d: span + ROAD, color: '#4a4d5c' });
    for (let i = 0; i <= n; i++) {
      const p = o + i * CELL;
      ground.push({ t: 'line', x1: p, z1: o, x2: p, z2: o + span, color: '#f4f1e6', width: 0.18, dash: 1.4 });
      ground.push({ t: 'line', x1: o, z1: p, x2: o + span, z2: p, color: '#f4f1e6', width: 0.18, dash: 1.4 });
    }
    const center = (n - 1) / 2;
    const cars = ['car_red', 'car_blue', 'car_yellow'];
    for (let bx = 0; bx < n; bx++) {
      for (let bz = 0; bz < n; bz++) {
        const cx = o + bx * CELL + CELL / 2;
        const cz = o + bz * CELL + CELL / 2;
        ground.push({ t: 'rect', x: cx, z: cz, w: BLOCK, d: BLOCK, color: '#c9ccd6', round: 1.2 });
        const far = Math.max(Math.abs(bx - center), Math.abs(bz - center)) / Math.max(1, center);
        const r = rng();
        // downtown in the middle, houses and parks outside
        const type = far < 0.4 && n >= 3 ? (r < 0.6 ? 'tall' : 'shops') : r < 0.45 ? 'houses' : r < 0.75 ? 'park' : 'shops';
        const inner = BLOCK - 4;
        ground.push({ t: 'rect', x: cx, z: cz, w: inner, d: inner, color: type === 'park' ? '#7cc96e' : type === 'tall' ? '#d9d2c3' : '#8fd17f', round: 0.8 });
        // sidewalk props
        for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as [number, number][]) add('lamp', cx + sx * (BLOCK / 2 - 0.8), cz + sz * (BLOCK / 2 - 0.8), Math.atan2(-sx, -sz));
        for (let k = 0; k < 6; k++) {
          const side = Math.floor(rng() * 4);
          const t = (rng() - 0.5) * (BLOCK - 4);
          const e = BLOCK / 2 - 0.9;
          const [x, z] = side === 0 ? [cx + t, cz - e] : side === 1 ? [cx + t, cz + e] : side === 2 ? [cx - e, cz + t] : [cx + e, cz + t];
          add(pick(rng, ['hydrant', 'trash', 'trash', 'bench', 'mailbox', 'cone', 'bush']), x, z);
          if (rng2() < 0.45) add2(rng2() < 0.55 ? 'bike' : 'planter', x + (rng2() - 0.5) * 1.6, z + (rng2() - 0.5) * 1.6);
        }
        if (type === 'houses') {
          for (const [qx, qz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as [number, number][]) {
            add(rng() < 0.5 ? 'house_red' : 'house_blue', cx + qx * 3, cz + qz * 3, (Math.floor(rng() * 4) * Math.PI) / 2);
          }
          add('tree', cx, cz);
          add('bush', cx + 0.2, cz + 2.6);
        } else if (type === 'park') {
          ground.push({ t: 'circle', x: cx, z: cz, r: 2.8, color: '#d9d2c3' });
          add2('fountain', cx, cz, 0);
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2 + rng() * 0.4;
            add('tree', cx + Math.cos(a) * 4.4, cz + Math.sin(a) * 4.4);
          }
          for (let k = 0; k < 4; k++) {
            const a = (k / 4) * Math.PI * 2 + 0.4;
            add('bench', cx + Math.cos(a) * 2.9, cz + Math.sin(a) * 2.9, -a + Math.PI / 2);
          }
          for (let k = 0; k < 5; k++) add('bush', cx + (rng() - 0.5) * 10, cz + (rng() - 0.5) * 10);
        } else if (type === 'shops') {
          add('shop', cx - 3, cz - 2.6, 0);
          add('shop', cx + 3, cz + 2.6, Math.PI);
          add('tree', cx + 3.5, cz - 3.5);
          add('tree', cx - 3.5, cz + 3.5);
          add('bench', cx - 3, cz + 0.8, 0);
          add2('icecart', cx + 0.5, cz - 0.2);
          add2('planter', cx - 5.5, cz - 0.4, 0);
          add2('planter', cx + 5.5, cz + 0.4, 0);
        } else {
          add(rng() < 0.5 ? 'tower' : 'apartment', cx - 2.4, cz - 2.4, 0);
          add('apartment', cx + 2.6, cz + 2.6, Math.PI / 2);
          add('tree', cx + 3.6, cz - 3.4);
          add('tree', cx - 3.4, cz + 3.6);
        }
      }
    }
    // traffic: parked cars, vans and buses along the roads, and a few road works
    for (let i = 0; i <= n; i++) {
      const p = o + i * CELL;
      for (let j = 0; j < n; j++) {
        const s0 = o + j * CELL + ROAD / 2 + 1.5;
        for (let s = s0; s < s0 + BLOCK - 2; s += 4.6) {
          if (rng() < 0.42) {
            const id = rng() < 0.12 ? 'bus' : rng() < 0.2 ? 'van' : pick(rng, cars);
            const lane = rng() < 0.5 ? -1.5 : 1.5;
            if (rng() < 0.5) add(id, p + lane, s + 1.2, lane > 0 ? 0 : Math.PI);
            else add(id, s + 1.2, p + lane, lane > 0 ? Math.PI / 2 : -Math.PI / 2);
            if (id === 'bus') s += 3;
          }
        }
        if (rng() < 0.25) {
          const s = s0 + rng() * (BLOCK - 4);
          for (let c = 0; c < 4; c++) add('cone', p + (c - 1.5) * 0.9, s + (rng() - 0.5) * 0.4);
        }
      }
    }
    return { placements: out, ground };
  },
};
