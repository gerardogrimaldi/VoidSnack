import { CITY } from './city.ts';
import { PICNIC } from './picnic.ts';
import { FARM } from './farm.ts';
import { SPACE } from './space.ts';
import type { WorldDef, WorldId } from './types.ts';

export const WORLDS: Partial<Record<WorldId, WorldDef>> = {
  city: CITY,
  picnic: PICNIC,
  farm: FARM,
  space: SPACE,
};

export const WORLD_ORDER: WorldId[] = ['city', 'picnic', 'farm', 'space'];
