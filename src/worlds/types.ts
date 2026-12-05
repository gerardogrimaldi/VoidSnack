import type * as THREE from 'three';

export type WorldId = 'city' | 'picnic' | 'farm' | 'space';

export interface KindSpec {
  id: string;
  /** footprint radius: the hole must be wider than this to swallow it */
  r: number;
  /** height (for falling and camera) */
  h: number;
  /** how much it feeds the hole */
  value: number;
  build: () => THREE.BufferGeometry;
  /** shiny (cars, metal) */
  metal?: boolean;
}

export interface Placement {
  kind: number;
  x: number;
  z: number;
  rot: number;
}

/** flat shapes painted onto the ground texture */
export type GroundShape =
  | { t: 'rect'; x: number; z: number; w: number; d: number; color: string; round?: number }
  | { t: 'circle'; x: number; z: number; r: number; color: string }
  | { t: 'line'; x1: number; z1: number; x2: number; z2: number; color: string; width: number; dash?: number }
  | { t: 'check'; x: number; z: number; w: number; d: number; c1: string; c2: string; cell: number };

export interface Layout {
  placements: Placement[];
  ground: GroundShape[];
}

export interface WorldDef {
  id: WorldId;
  name: string;
  emoji: string;
  /** background + fog color */
  sky: string;
  /** base ground color and a speckle color for texture */
  ground: string;
  speckle: string;
  sun: string;
  sunIntensity: number;
  ambient: string;
  /** dark sky with stars (space) */
  starry?: boolean;
  kinds: KindSpec[];
  layout(seed: number, size: number): Layout;
}

export function kindIndex(world: { kinds: KindSpec[] }, id: string): number {
  const i = world.kinds.findIndex((k) => k.id === id);
  if (i < 0) throw new Error(`no kind ${id}`);
  return i;
}
