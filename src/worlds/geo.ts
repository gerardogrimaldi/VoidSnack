// Tiny modeling kit: every object is built from simple shapes with baked vertex colors,
// then merged into one geometry so a whole kind of object draws in a single call.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type Part = THREE.BufferGeometry;

/** bake a flat color, a touch darker toward the bottom (soft contact shading, reads as HD) */
function paint(g: THREE.BufferGeometry, color: string | number): THREE.BufferGeometry {
  const c = new THREE.Color(color);
  g.computeBoundingBox();
  const bb = g.boundingBox!;
  const span = Math.max(1e-4, bb.max.y - bb.min.y);
  const pos = g.attributes.position;
  const n = pos.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const t = (pos.getY(i) - bb.min.y) / span;
    const k = 0.84 + 0.16 * Math.min(1, t * 1.6);
    arr[i * 3] = c.r * k;
    arr[i * 3 + 1] = c.g * k;
    arr[i * 3 + 2] = c.b * k;
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}

interface Place {
  x?: number;
  y?: number;
  z?: number;
  rx?: number;
  ry?: number;
  rz?: number;
}

function place(g: THREE.BufferGeometry, p: Place): THREE.BufferGeometry {
  if (p.rx) g.rotateX(p.rx);
  if (p.rz) g.rotateZ(p.rz);
  if (p.ry) g.rotateY(p.ry);
  g.translate(p.x ?? 0, p.y ?? 0, p.z ?? 0);
  return g;
}

/** a box sitting with its bottom at y (unless p.y is the center: pass center=true) */
export function box(w: number, h: number, d: number, color: string, p: Place = {}, bevel = -1): Part {
  // rounded edges catch the light; tiny parts (window panes, stripes) get a tiny radius
  const r = bevel >= 0 ? bevel : Math.min(0.22, Math.min(w, h, d) * 0.22);
  const g = r > 0.004 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d);
  g.translate(0, h / 2, 0);
  return place(paint(g, color), p);
}

/** a cylinder standing on y */
export function cyl(rTop: number, rBottom: number, h: number, color: string, p: Place = {}, seg = 20): Part {
  const g = new THREE.CylinderGeometry(rTop, rBottom, h, seg);
  g.translate(0, h / 2, 0);
  return place(paint(g, color), p);
}

/** a sphere centered at p */
export function ball(r: number, color: string, p: Place = {}, sx = 1, sy = 1, sz = 1, seg = 18): Part {
  const g = new THREE.SphereGeometry(r, seg, Math.max(8, Math.floor(seg * 0.75)));
  g.scale(sx, sy, sz);
  return place(paint(g, color), p);
}

/** a cone standing on y */
export function cone(r: number, h: number, color: string, p: Place = {}, seg = 16): Part {
  const g = new THREE.ConeGeometry(r, h, seg);
  g.translate(0, h / 2, 0);
  return place(paint(g, color), p);
}

/** a torus (wheels, rings) */
export function ring(r: number, tube: number, color: string, p: Place = {}, seg = 20): Part {
  const g = new THREE.TorusGeometry(r, tube, 8, seg);
  return place(paint(g, color), p);
}

/** a wheel lying on its side (axis along X), centered on p.x: put left and right wheels at -x and +x */
export function wheel(r: number, w: number, p: Place = {}): Part[] {
  return [cyl(r, r, w, '#22232e', { ...p, rz: Math.PI / 2, y: (p.y ?? r), x: (p.x ?? 0) + w / 2 }, 14), cyl(r * 0.55, r * 0.55, w * 1.05, '#c9ccd8', { ...p, rz: Math.PI / 2, y: (p.y ?? r), x: (p.x ?? 0) + (w * 1.05) / 2 }, 10)];
}

/** a triangular prism (a gable or a pitched roof block): base width w, height h, length d along z, bottom at y */
export function gable(w: number, h: number, d: number, color: string, p: Place = {}): Part {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(0, h);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
  g.translate(0, 0, -d / 2);
  return place(paint(g, color), p);
}

export function merge(parts: (Part | Part[])[]): THREE.BufferGeometry {
  const flat = parts.flat().map((g) => (g.index ? g.toNonIndexed() : g));
  for (const g of flat) {
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  }
  const out = mergeGeometries(flat, false)!;
  out.computeBoundingSphere();
  return out;
}

/** a grid of window panes on one face of a building (z = front face) */
export function windows(
  w: number, h: number, cols: number, rows: number, y0: number, face: number, color: string, depth = 0.06,
): Part[] {
  const out: Part[] = [];
  const cw = w / cols;
  const rh = h / rows;
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const x = -w / 2 + cw * (c + 0.5);
      out.push(box(cw * 0.55, rh * 0.55, depth, color, { x, y: y0 + rh * r + rh * 0.22, z: face }));
    }
  }
  return out;
}
