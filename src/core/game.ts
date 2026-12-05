// VoidSnack rules: holes roam the map; anything small enough that slides over a hole tips in
// and falls, feeding it. Bigger holes can swallow smaller ones in races. No rendering here.
import { mulberry32 } from './rng.ts';

export interface KindStats {
  r: number;
  h: number;
  value: number;
}

export interface Obj {
  id: number;
  kind: number;
  x: number;
  z: number;
  rot: number;
  r: number;
  h: number;
  value: number;
  /** 0 standing, 1 falling, 2 gone */
  state: 0 | 1 | 2;
  y: number;
  vy: number;
  /** tilt while falling (radians) and its direction */
  tilt: number;
  tx: number;
  tz: number;
  /** too big for the hole it's over: wobbles */
  wobble: number;
  by: number;
}

export interface Hole {
  id: number;
  name: string;
  color: string;
  bot: boolean;
  x: number;
  z: number;
  vx: number;
  vz: number;
  r: number;
  /** total value eaten (sets the size) */
  eaten: number;
  /** size step (0 = starting size) */
  size: number;
  /** score shown in races (eaten, plus holes swallowed) */
  score: number;
  /** seconds until it comes back after being swallowed (0 = alive) */
  down: number;
  /** bot steering */
  aimX: number;
  aimZ: number;
  think: number;
}

export type GameEvent =
  | { type: 'eat'; hole: number; obj: number; value: number; x: number; z: number }
  | { type: 'gulp'; hole: number; victim: number }
  | { type: 'grow'; hole: number; size: number }
  | { type: 'end' };

export const START_R = 0.85;
/** hole radius from what it has eaten */
export function radiusFor(eaten: number): number {
  return START_R + 0.08 * Math.sqrt(eaten);
}

/** the hole grows in steps: food needed to reach size step k */
export function sizeThreshold(k: number): number {
  return k <= 0 ? 0 : Math.round(7 * Math.pow(k, 1.8));
}

/** which size step this much food buys */
export function sizeLevel(eaten: number): number {
  let k = 0;
  while (eaten >= sizeThreshold(k + 1)) k++;
  return k;
}

/** how far into the current size step (0..1): what the ring around the hole shows */
export function sizeProgress(eaten: number): number {
  const k = sizeLevel(eaten);
  const a = sizeThreshold(k);
  return (eaten - a) / (sizeThreshold(k + 1) - a);
}

const CELL = 4;
const BOT_NAMES = ['Munchy', 'Gobbler', 'Chompy', 'Nomster', 'Slurp'];
const BOT_COLORS = ['#ff5d7a', '#ffd34d', '#8fd16a', '#b06bff', '#ff8a3d'];

export interface GameOptions {
  size: number;
  time: number;
  bots: number;
  seed: number;
}

export class Game {
  readonly size: number;
  readonly objs: Obj[];
  readonly holes: Hole[];
  readonly totalValue: number;
  time: number;
  readonly timeLimit: number;
  over = false;
  events: GameEvent[] = [];
  private rng: () => number;
  private grid = new Map<number, Obj[]>();

  constructor(kinds: KindStats[], placements: { kind: number; x: number; z: number; rot: number }[], o: GameOptions) {
    this.size = o.size;
    this.time = 0;
    this.timeLimit = o.time;
    this.rng = mulberry32(o.seed ^ 0x5eed);
    this.objs = placements.map((p, id) => {
      const k = kinds[p.kind];
      return { id, kind: p.kind, x: p.x, z: p.z, rot: p.rot, r: k.r, h: k.h, value: k.value, state: 0, y: 0, vy: 0, tilt: 0, tx: 0, tz: 0, wobble: 0, by: -1 };
    });
    this.totalValue = this.objs.reduce((a, b) => a + b.value, 0);
    for (const ob of this.objs) {
      const key = this.key(ob.x, ob.z);
      const list = this.grid.get(key);
      if (list) list.push(ob);
      else this.grid.set(key, [ob]);
    }
    const [px, pz] = this.openSpot(0, 0);
    this.holes = [this.makeHole(0, 'You', '#4cc3ff', false, px, pz)];
    for (let i = 0; i < o.bots; i++) {
      const a = (i / o.bots) * Math.PI * 2 + 0.6;
      const d = this.size * 0.3;
      const [bx, bz] = this.openSpot(Math.cos(a) * d, Math.sin(a) * d);
      this.holes.push(this.makeHole(i + 1, BOT_NAMES[i % BOT_NAMES.length], BOT_COLORS[i % BOT_COLORS.length], true, bx, bz));
    }
  }

  /** the nearest spot to (x, z) with nothing big around, so a hole never starts inside a building */
  private openSpot(x: number, z: number): [number, number] {
    const clear = (cx: number, cz: number) =>
      this.near(cx, cz, 3, []).every((o) => o.r < START_R * 0.8 || Math.hypot(o.x - cx, o.z - cz) > o.r + START_R + 1.2);
    for (let ring = 0; ring < 30; ring++) {
      const steps = Math.max(1, ring * 6);
      for (let k = 0; k < steps; k++) {
        const a = (k / steps) * Math.PI * 2;
        const cx = x + Math.cos(a) * ring * 1.5;
        const cz = z + Math.sin(a) * ring * 1.5;
        if (Math.abs(cx) < this.size / 2 - 2 && Math.abs(cz) < this.size / 2 - 2 && clear(cx, cz)) return [cx, cz];
      }
    }
    return [x, z];
  }

  private makeHole(id: number, name: string, color: string, bot: boolean, x: number, z: number): Hole {
    return { id, name, color, bot, x, z, vx: 0, vz: 0, r: START_R, eaten: 0, size: 0, score: 0, down: 0, aimX: x, aimZ: z, think: 0 };
  }

  private key(x: number, z: number): number {
    const cx = Math.floor(x / CELL) + 1000;
    const cz = Math.floor(z / CELL) + 1000;
    return cx * 4096 + cz;
  }

  get player(): Hole {
    return this.holes[0];
  }

  /** share of the map's value the player has eaten (0..1) */
  get progress(): number {
    return this.player.eaten / this.totalValue;
  }

  get timeLeft(): number {
    return Math.max(0, this.timeLimit - this.time);
  }

  /** objects near a point (standing ones only) */
  private near(x: number, z: number, r: number, out: Obj[]): Obj[] {
    out.length = 0;
    const pad = r + 4; // biggest footprint
    for (let cx = Math.floor((x - pad) / CELL); cx <= Math.floor((x + pad) / CELL); cx++) {
      for (let cz = Math.floor((z - pad) / CELL); cz <= Math.floor((z + pad) / CELL); cz++) {
        const list = this.grid.get((cx + 1000) * 4096 + cz + 1000);
        if (list) for (const ob of list) if (ob.state === 0) out.push(ob);
      }
    }
    return out;
  }

  speedFor(h: Hole): number {
    return 6 + h.r * 0.9;
  }

  /** (mx, mz): the player's steering, length 0..1 */
  step(dt: number, mx: number, mz: number): void {
    if (this.over) return;
    this.time += dt;
    const buf: Obj[] = [];
    const half = this.size / 2;

    for (const h of this.holes) {
      if (h.down > 0) {
        h.down -= dt;
        if (h.down <= 0) this.respawn(h);
        continue;
      }
      let ix = mx;
      let iz = mz;
      if (h.bot) [ix, iz] = this.botSteer(h, dt);
      const m = Math.hypot(ix, iz);
      if (m > 1) {
        ix /= m;
        iz /= m;
      }
      // a little momentum so it glides
      const sp = this.speedFor(h);
      const k = 1 - Math.exp(-dt * 10);
      h.vx += (ix * sp - h.vx) * k;
      h.vz += (iz * sp - h.vz) * k;
      h.x = Math.max(-half + h.r, Math.min(half - h.r, h.x + h.vx * dt));
      h.z = Math.max(-half + h.r, Math.min(half - h.r, h.z + h.vz * dt));
      // a full ring of food buys the next size step: the hole swells up to it
      const lvl = sizeLevel(h.eaten);
      if (lvl > h.size) {
        h.size = lvl;
        this.events.push({ type: 'grow', hole: h.id, size: lvl });
      }
      const target = radiusFor(sizeThreshold(h.size));
      h.r += (target - h.r) * (1 - Math.exp(-dt * 6));

      // anything small enough over the hole starts to tip in
      for (const ob of this.near(h.x, h.z, h.r, buf)) {
        const d = Math.hypot(ob.x - h.x, ob.z - h.z);
        if (d > h.r + ob.r) continue;
        if (ob.r < h.r * 0.96 && d < h.r - ob.r * 0.35) {
          ob.state = 1;
          ob.by = h.id;
          ob.vy = 0;
          const dd = d || 1;
          ob.tx = (h.x - ob.x) / dd;
          ob.tz = (h.z - ob.z) / dd;
        } else if (d < h.r + ob.r * 0.5) {
          // too big: it leans into the hole and shakes, but can't fall in yet
          ob.wobble = 0.25;
          const dd = d || 1;
          ob.tx = (h.x - ob.x) / dd;
          ob.tz = (h.z - ob.z) / dd;
        }
      }
    }

    // falling things slide toward their hole's middle, tip over and drop
    for (const ob of this.objs) {
      if (ob.wobble > 0) ob.wobble = Math.max(0, ob.wobble - dt);
      if (ob.state !== 1) continue;
      const h = this.holes[ob.by];
      const dx = h.x - ob.x;
      const dz = h.z - ob.z;
      const d = Math.hypot(dx, dz);
      const pull = Math.min(d, (2.5 + h.r * 1.5) * dt);
      if (d > 0.001) {
        ob.x += (dx / d) * pull;
        ob.z += (dz / d) * pull;
        ob.tx = dx / d;
        ob.tz = dz / d;
      }
      ob.vy -= 30 * dt;
      ob.y += ob.vy * dt;
      ob.tilt = Math.min(1.5, ob.tilt + dt * 3.2);
      if (ob.y < -(ob.h + 3)) {
        ob.state = 2;
        h.eaten += ob.value;
        h.score += ob.value;
        this.events.push({ type: 'eat', hole: h.id, obj: ob.id, value: ob.value, x: ob.x, z: ob.z });
      }
    }

    // races: a clearly bigger hole that covers a smaller one swallows it
    for (const a of this.holes) {
      if (a.down > 0) continue;
      for (const b of this.holes) {
        if (a === b || b.down > 0 || a.r < b.r * 1.2) continue;
        if (Math.hypot(a.x - b.x, a.z - b.z) < a.r - b.r * 0.4) {
          a.eaten += b.eaten * 0.35 + 20;
          a.score += Math.round(b.score * 0.35 + 20);
          b.eaten *= 0.5;
          b.score = Math.round(b.score * 0.5);
          b.down = 2.5;
          this.events.push({ type: 'gulp', hole: a.id, victim: b.id });
        }
      }
    }

    if (this.time >= this.timeLimit || this.objs.every((o) => o.state === 2)) {
      this.over = true;
      this.events.push({ type: 'end' });
    }
  }

  private respawn(h: Hole): void {
    const half = this.size / 2 - 4;
    // come back somewhere away from the others
    let best = { x: 0, z: 0, d: -1 };
    for (let i = 0; i < 12; i++) {
      const x = (this.rng() * 2 - 1) * half;
      const z = (this.rng() * 2 - 1) * half;
      let d = Infinity;
      for (const o of this.holes) if (o !== h && o.down <= 0) d = Math.min(d, Math.hypot(o.x - x, o.z - z));
      if (d > best.d) best = { x, z, d };
    }
    h.x = best.x;
    h.z = best.z;
    h.vx = h.vz = 0;
    h.size = sizeLevel(h.eaten);
    h.r = radiusFor(sizeThreshold(h.size));
    h.down = 0;
  }

  /** bot brain: head for the juiciest food it can swallow, chase smaller holes, run from bigger ones */
  private botSteer(h: Hole, dt: number): [number, number] {
    h.think -= dt;
    if (h.think <= 0) {
      h.think = 0.35 + this.rng() * 0.3;
      let best = -1;
      let bx = h.x;
      let bz = h.z;
      const look = 18 + h.r * 3;
      for (const ob of this.near(h.x, h.z, look, [])) {
        if (ob.r >= h.r * 0.9) continue;
        const d = Math.hypot(ob.x - h.x, ob.z - h.z);
        if (d > look) continue;
        const s = ob.value / (d + 3);
        if (s > best) {
          best = s;
          bx = ob.x;
          bz = ob.z;
        }
      }
      for (const o of this.holes) {
        if (o === h || o.down > 0) continue;
        const d = Math.hypot(o.x - h.x, o.z - h.z);
        if (o.r > h.r * 1.2 && d < o.r + 8) {
          // flee
          bx = h.x - (o.x - h.x) * 3;
          bz = h.z - (o.z - h.z) * 3;
          best = Infinity;
        } else if (h.r > o.r * 1.25 && d < 14 && (o.score * 0.35 + 20) / (d + 3) > best) {
          best = (o.score * 0.35 + 20) / (d + 3);
          bx = o.x;
          bz = o.z;
        }
      }
      if (best < 0) {
        // nothing nearby: wander
        bx = (this.rng() * 2 - 1) * this.size * 0.4;
        bz = (this.rng() * 2 - 1) * this.size * 0.4;
      }
      h.aimX = bx;
      h.aimZ = bz;
    }
    const dx = h.aimX - h.x;
    const dz = h.aimZ - h.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.3) return [0, 0];
    const s = Math.min(1, d / 2) * 0.85;
    return [(dx / d) * s, (dz / d) * s];
  }

  drainEvents(): GameEvent[] {
    const e = this.events;
    this.events = [];
    return e;
  }
}
