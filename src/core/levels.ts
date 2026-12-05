import type { WorldId } from '../worlds/types.ts';

export interface LevelDef {
  id: number;
  world: WorldId;
  name: string;
  seed: number;
  /** map width in meters */
  size: number;
  /** seconds */
  time: number;
  /** share of the map's food you need for 1, 2 and 3 stars */
  stars: [number, number, number];
}

export const LEVELS: LevelDef[] = [
  { id: 1, world: 'city', name: 'Main Street', seed: 11, size: 48, time: 90, stars: [0.35, 0.55, 0.75] },
  { id: 2, world: 'city', name: 'Downtown', seed: 12, size: 70, time: 110, stars: [0.35, 0.55, 0.75] },
  { id: 3, world: 'city', name: 'Skyline', seed: 13, size: 92, time: 130, stars: [0.35, 0.55, 0.75] },
  { id: 4, world: 'picnic', name: 'Snack Time', seed: 21, size: 44, time: 90, stars: [0.35, 0.55, 0.75] },
  { id: 5, world: 'picnic', name: 'Big Picnic', seed: 22, size: 62, time: 110, stars: [0.35, 0.55, 0.75] },
  { id: 6, world: 'picnic', name: 'The Feast', seed: 23, size: 80, time: 130, stars: [0.35, 0.55, 0.75] },
  { id: 7, world: 'farm', name: 'Henhouse', seed: 31, size: 50, time: 90, stars: [0.35, 0.55, 0.75] },
  { id: 8, world: 'farm', name: 'Fields', seed: 32, size: 70, time: 110, stars: [0.35, 0.55, 0.75] },
  { id: 9, world: 'farm', name: 'Big Farm', seed: 33, size: 90, time: 130, stars: [0.35, 0.55, 0.75] },
  { id: 10, world: 'space', name: 'Moon Base', seed: 41, size: 50, time: 90, stars: [0.35, 0.55, 0.75] },
  { id: 11, world: 'space', name: 'Crater Town', seed: 42, size: 70, time: 110, stars: [0.35, 0.55, 0.75] },
  { id: 12, world: 'space', name: 'Launch Day', seed: 43, size: 92, time: 130, stars: [0.35, 0.55, 0.75] },
];

/** races: you against 4 bot holes for 2 minutes, biggest score wins */
export const RACE = { size: 84, time: 120, bots: 4 };

export function starsFor(level: LevelDef, progress: number): number {
  return level.stars.filter((s) => progress >= s).length;
}

// ---- saved progress ----

const KEY = 'voidsnack.v1';

export interface Save {
  stars: Record<number, number>;
  best: Record<number, number>;
  race: Partial<Record<WorldId, number>>;
}

export function loadSave(): Save {
  try {
    return { stars: {}, best: {}, race: {}, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return { stars: {}, best: {}, race: {} };
  }
}

export function writeSave(s: Save): void {
  localStorage.setItem(KEY, JSON.stringify(s));
}

/** levels open one after another: clear a level (1 star) to open the next */
export function unlocked(s: Save, id: number): boolean {
  return id === 1 || (s.stars[id - 1] ?? 0) > 0;
}
