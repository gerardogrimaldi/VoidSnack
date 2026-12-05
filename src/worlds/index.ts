import { CITY } from './city.ts';
import { PICNIC } from './picnic.ts';
import type { WorldDef, WorldId } from './types.ts';

export const WORLDS: Partial<Record<WorldId, WorldDef>> = {
  city: CITY,
  picnic: PICNIC,
};

export const WORLD_ORDER: WorldId[] = ['city', 'picnic', 'farm', 'space'];
