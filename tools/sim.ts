// Balance check: a greedy bot plays every level and a few races. Run: npm run sim
import { Game } from '../src/core/game.ts';
import { LEVELS, RACE, starsFor } from '../src/core/levels.ts';
import { WORLDS } from '../src/worlds/index.ts';

const DT = 1 / 30;

for (const l of LEVELS) {
  const w = WORLDS[l.world];
  if (!w) continue;
  const layout = w.layout(l.seed, l.size);
  const g = new Game(w.kinds, layout.placements, { size: l.size, time: l.time, bots: 0, seed: l.seed });
  g.player.bot = true; // let the bot brain drive the player
  const marks: string[] = [];
  let next = 30;
  while (!g.over) {
    g.step(DT, 0, 0);
    g.drainEvents();
    if (g.time >= next) {
      marks.push(`${Math.round(g.progress * 100)}%`);
      next += 30;
    }
  }
  const kinds = new Set(g.objs.filter((o) => o.state === 2).map((o) => w.kinds[o.kind].id));
  const biggest = w.kinds.filter((k) => kinds.has(k.id)).sort((a, b) => b.r - a.r)[0]?.id;
  console.log(
    `${String(l.id).padStart(2)} ${l.name.padEnd(12)} ${String(g.objs.length).padStart(4)} objects  eaten ${String(Math.round(g.progress * 100)).padStart(3)}%  ${'★'.repeat(starsFor(l, g.progress)).padEnd(3)}  r=${g.player.r.toFixed(1)}  biggest: ${biggest}  [${marks.join(' ')}]`,
  );
}

for (const [id, w] of Object.entries(WORLDS)) {
  if (!w) continue;
  const wins = [0, 0, 0, 0, 0];
  for (let s = 0; s < 6; s++) {
    const layout = w.layout(500 + s, RACE.size);
    const g = new Game(w.kinds, layout.placements, { size: RACE.size, time: RACE.time, bots: RACE.bots, seed: 500 + s });
    g.player.bot = true;
    while (!g.over) {
      g.step(DT, 0, 0);
      g.drainEvents();
    }
    const ranked = [...g.holes].sort((a, b) => b.score - a.score);
    wins[ranked.indexOf(g.player)]++;
  }
  console.log(`race ${id.padEnd(7)} player finishing places (bot-driven): ${wins.map((n, i) => `#${i + 1}:${n}`).join(' ')}`);
}
