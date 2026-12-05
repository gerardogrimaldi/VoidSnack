import './style.css';
import { Game, sizeProgress } from './core/game.ts';
import { LEVELS, RACE, loadSave, starsFor, unlocked, writeSave } from './core/levels.ts';
import type { LevelDef } from './core/levels.ts';
import { Scene3D } from './render/scene.ts';
import { WORLDS, WORLD_ORDER } from './worlds/index.ts';
import type { WorldDef, WorldId } from './worlds/types.ts';

const app = document.getElementById('app')!;
app.innerHTML = `
  <canvas id="view"></canvas>
  <div id="labels"></div>
  <div id="pops"></div>
  <div id="stick" class="stick"><i></i></div>

  <div id="hud" class="hud">
    <button class="chip" id="pauseBtn" aria-label="Pause">II</button>
    <div class="hud-mid">
      <div class="bar"><div class="fill" id="fill"></div><i class="mark" id="m1"></i><i class="mark" id="m2"></i><i class="mark" id="m3"></i></div>
      <div class="hud-sub"><span id="hudName"></span><span id="pct"></span></div>
    </div>
    <div class="clock" id="clock">0:00</div>
  </div>
  <div id="board" class="board"></div>
  <div id="sizeup" class="sizeup"></div>

  <div id="menu" class="screen show">
    <div class="menu-inner">
      <h1 class="logo">Void<span>Snack</span></h1>
      <p class="tag">Be the hole. Eat the world.</p>
      <div class="menu-btns">
        <button class="big" id="goLevels">Levels</button>
        <button class="big alt" id="goRace">Race</button>
      </div>
      <p class="how">Drag anywhere to move. Swallow small things to grow, then bigger ones.</p>
    </div>
  </div>

  <div id="levels" class="screen">
    <div class="list-head"><button class="back" data-back>‹</button><h2>Levels</h2></div>
    <div class="worlds" id="worldList"></div>
  </div>

  <div id="races" class="screen">
    <div class="list-head"><button class="back" data-back>‹</button><h2>Race</h2></div>
    <p class="sub">You against 4 hungry holes for 2 minutes. Bigger holes can swallow smaller ones!</p>
    <div class="race-grid" id="raceList"></div>
  </div>

  <div id="end" class="overlay">
    <div class="panel">
      <h2 id="endTitle"></h2>
      <div id="endBody"></div>
      <button class="big" id="endNext"></button>
      <button class="big alt" id="endRetry">Play again</button>
      <button class="link" id="endMenu">Menu</button>
    </div>
  </div>
  <div id="paused" class="overlay">
    <div class="panel">
      <h2>Paused</h2>
      <button class="big" id="resume">Resume</button>
      <button class="link" id="quit">Quit</button>
    </div>
  </div>
`;

const $ = (id: string) => document.getElementById(id)!;
const canvas = $('view') as HTMLCanvasElement;
const view = new Scene3D(canvas, $('labels'));
let save = loadSave();

type Mode = { kind: 'level'; level: LevelDef } | { kind: 'race'; world: WorldId };
let game: Game | null = null;
let mode: Mode | null = null;
let world: WorldDef | null = null;
let state: 'menu' | 'play' | 'paused' | 'end' = 'menu';

function resize(): void {
  view.resize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', resize);
resize();

// ---- input: drag anywhere, the hole follows your drag direction ----

const stick = { on: false, ox: 0, oy: 0, x: 0, y: 0, id: -1 };
const keys = new Set<string>();
canvas.addEventListener('pointerdown', (e) => {
  stick.on = true;
  stick.id = e.pointerId;
  stick.ox = stick.x = e.clientX;
  stick.oy = stick.y = e.clientY;
  canvas.setPointerCapture(e.pointerId);
  const s = $('stick');
  s.style.left = `${e.clientX}px`;
  s.style.top = `${e.clientY}px`;
  s.classList.add('on');
});
canvas.addEventListener('pointermove', (e) => {
  if (!stick.on || e.pointerId !== stick.id) return;
  stick.x = e.clientX;
  stick.y = e.clientY;
  // the base follows if you drag far, so you never run out of room
  const dx = stick.x - stick.ox;
  const dy = stick.y - stick.oy;
  const d = Math.hypot(dx, dy);
  if (d > 70) {
    stick.ox = stick.x - (dx / d) * 70;
    stick.oy = stick.y - (dy / d) * 70;
  }
  const s = $('stick');
  s.style.left = `${stick.ox}px`;
  s.style.top = `${stick.oy}px`;
  ($('stick').firstElementChild as HTMLElement).style.transform = `translate(${stick.x - stick.ox}px, ${stick.y - stick.oy}px)`;
});
const up = (e: PointerEvent) => {
  if (e.pointerId !== stick.id) return;
  stick.on = false;
  $('stick').classList.remove('on');
};
canvas.addEventListener('pointerup', up);
canvas.addEventListener('pointercancel', up);
window.addEventListener('keydown', (e) => {
  keys.add(e.key.toLowerCase());
  if (e.key === 'Escape' || e.key === 'p') togglePause();
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

function steer(): [number, number] {
  if (stick.on) {
    const dx = stick.x - stick.ox;
    const dy = stick.y - stick.oy;
    const d = Math.hypot(dx, dy);
    if (d < 6) return [0, 0];
    const s = Math.min(1, d / 55);
    return [(dx / d) * s, (dy / d) * s];
  }
  let x = 0;
  let z = 0;
  if (keys.has('a') || keys.has('arrowleft')) x--;
  if (keys.has('d') || keys.has('arrowright')) x++;
  if (keys.has('w') || keys.has('arrowup')) z--;
  if (keys.has('s') || keys.has('arrowdown')) z++;
  return [x, z];
}

// ---- screens ----

function show(id: string): void {
  for (const s of document.querySelectorAll('.screen')) s.classList.toggle('show', s.id === id);
  for (const o of document.querySelectorAll('.overlay')) o.classList.remove('show');
  $('hud').classList.toggle('show', id === 'play');
  $('board').classList.toggle('show', id === 'play' && mode?.kind === 'race');
}

function fmt(t: number): string {
  const s = Math.ceil(t);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function starHtml(n: number): string {
  return [0, 1, 2].map((i) => `<i class="${i < n ? 'on' : ''}">★</i>`).join('');
}

function renderLevels(): void {
  const list = $('worldList');
  list.innerHTML = '';
  for (const wid of WORLD_ORDER) {
    const levels = LEVELS.filter((l) => l.world === wid);
    const wdef = WORLDS[wid];
    const sec = document.createElement('section');
    sec.className = `world w-${wid}`;
    sec.innerHTML = `<h3>${wdef ? `${wdef.emoji} ${wdef.name}` : wid}</h3><div class="lv-row"></div>`;
    const row = sec.querySelector('.lv-row')!;
    for (const l of levels) {
      const b = document.createElement('button');
      const open = unlocked(save, l.id) && !!wdef;
      b.className = `lv ${open ? '' : 'locked'}`;
      b.innerHTML = `<b>${l.id}</b><span>${l.name}</span><em>${open ? starHtml(save.stars[l.id] ?? 0) : wdef ? '🔒' : 'soon'}</em>`;
      b.disabled = !open;
      b.addEventListener('click', () => startLevel(l));
      row.appendChild(b);
    }
    list.appendChild(sec);
  }
}

function renderRaces(): void {
  const list = $('raceList');
  list.innerHTML = '';
  for (const wid of WORLD_ORDER) {
    const wdef = WORLDS[wid];
    const b = document.createElement('button');
    b.className = `race w-${wid}`;
    const best = save.race[wid];
    b.innerHTML = `<b>${wdef?.emoji ?? '❔'}</b><span>${wdef?.name ?? 'Coming soon'}</span><em>${best ? `Best: #${best}` : ''}</em>`;
    b.disabled = !wdef;
    b.addEventListener('click', () => startRace(wid));
    list.appendChild(b);
  }
}

function begin(w: WorldDef, size: number, time: number, bots: number, seed: number, name: string): void {
  world = w;
  const layout = w.layout(seed, size);
  game = new Game(w.kinds, layout.placements, { size, time, bots, seed });
  view.load(w, layout, game);
  $('hudName').textContent = name;
  const lv = mode?.kind === 'level' ? mode.level : null;
  for (const [i, id] of ['m1', 'm2', 'm3'].entries()) {
    const m = $(id);
    m.style.display = lv ? '' : 'none';
    if (lv) m.style.left = `${lv.stars[i] * 100}%`;
  }
  $('fill').style.width = '0%';
  state = 'play';
  show('play');
}

function startLevel(l: LevelDef): void {
  const w = WORLDS[l.world];
  if (!w) return;
  mode = { kind: 'level', level: l };
  begin(w, l.size, l.time, 0, l.seed, `${l.id}. ${l.name}`);
}

function startRace(wid: WorldId): void {
  const w = WORLDS[wid];
  if (!w) return;
  mode = { kind: 'race', world: wid };
  begin(w, RACE.size, RACE.time, RACE.bots, 1000 + Math.floor(Math.random() * 9999), `${w.emoji} Race`);
}

function finish(): void {
  if (!game || !mode) return;
  state = 'end';
  const body = $('endBody');
  const next = $('endNext');
  if (mode.kind === 'level') {
    const l = mode.level;
    const pct = game.progress;
    const stars = starsFor(l, pct);
    save.best[l.id] = Math.max(save.best[l.id] ?? 0, pct);
    save.stars[l.id] = Math.max(save.stars[l.id] ?? 0, stars);
    writeSave(save);
    $('endTitle').textContent = stars > 0 ? (stars === 3 ? 'Delicious!' : 'Level clear!') : 'Still hungry…';
    body.innerHTML = `<div class="stars-big">${starHtml(stars)}</div><p class="big-num">${Math.round(pct * 100)}%</p><p class="sub">of ${l.name} eaten</p>`;
    const nl = LEVELS.find((x) => x.id === l.id + 1);
    const canNext = !!nl && stars > 0 && !!WORLDS[nl.world];
    next.style.display = canNext ? '' : 'none';
    next.textContent = 'Next level';
    next.onclick = () => nl && startLevel(nl);
  } else {
    const ranked = [...game.holes].sort((a, b) => b.score - a.score);
    const place = ranked.findIndex((h) => !h.bot) + 1;
    const best = save.race[mode.world];
    if (!best || place < best) save.race[mode.world] = place;
    writeSave(save);
    $('endTitle').textContent = place === 1 ? 'You win! 🏆' : `You finished #${place}`;
    body.innerHTML = `<ol class="rank">${ranked.map((h) => `<li class="${h.bot ? '' : 'me'}"><i style="background:${h.color}"></i>${h.name}<b>${Math.round(h.score)}</b></li>`).join('')}</ol>`;
    next.style.display = 'none';
  }
  setTimeout(() => $('end').classList.add('show'), 600);
}

function togglePause(): void {
  if (state === 'play') {
    state = 'paused';
    $('paused').classList.add('show');
  } else if (state === 'paused') {
    state = 'play';
    $('paused').classList.remove('show');
  }
}

function toMenu(): void {
  state = 'menu';
  show('menu');
}

$('goLevels').addEventListener('click', () => {
  renderLevels();
  show('levels');
});
$('goRace').addEventListener('click', () => {
  renderRaces();
  show('races');
});
for (const b of document.querySelectorAll('[data-back]')) b.addEventListener('click', toMenu);
$('pauseBtn').addEventListener('click', togglePause);
$('resume').addEventListener('click', togglePause);
$('quit').addEventListener('click', toMenu);
$('endMenu').addEventListener('click', toMenu);
$('endRetry').addEventListener('click', () => {
  if (mode?.kind === 'level') startLevel(mode.level);
  else if (mode) startRace(mode.world);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && state === 'play') togglePause();
});

// ---- floating "+10" popups ----

function popup(x: number, z: number, text: string, color: string): void {
  const [sx, sy, ok] = view.toScreen(x, 0.5, z);
  if (!ok) return;
  const layer = $('pops');
  if (layer.childElementCount > 24) layer.firstElementChild?.remove();
  const d = document.createElement('div');
  d.className = 'pop';
  d.textContent = text;
  d.style.left = `${sx}px`;
  d.style.top = `${sy}px`;
  d.style.color = color;
  layer.appendChild(d);
  setTimeout(() => d.remove(), 900);
}

// ---- size-up banner ----

function sizeBanner(size: number): void {
  const b = $('sizeup');
  b.innerHTML = `<b>SIZE UP!</b><span>Size ${size}</span>`;
  b.classList.remove('show');
  void b.offsetWidth;
  b.classList.add('show');
}

// ---- loop ----

let last = performance.now();
function frame(t: number): void {
  const dt = Math.min(0.05, (t - last) / 1000);
  last = t;
  if (game && state === 'play') {
    const [mx, mz] = steer();
    game.step(dt, mx, mz);
    for (const e of game.drainEvents()) {
      if (e.type === 'eat') {
        view.pulse(e.hole, Math.min(2, e.value / 10));
        if (e.hole === 0) {
          popup(e.x, e.z, `+${Math.round(e.value)}`, '#ffffff');
          if (e.value >= 40) view.shakeCamera(Math.min(1.2, e.value / 120));
          navigator.vibrate?.(e.value >= 40 ? 25 : 6);
        }
      } else if (e.type === 'gulp') {
        const a = game.holes[e.hole];
        const b = game.holes[e.victim];
        popup(b.x, b.z, `${a.name} ate ${b.name}!`, a.color);
        view.shakeCamera(0.8);
      } else if (e.type === 'grow') {
        const h = game.holes[e.hole];
        view.sizeUp(e.hole, h.x, h.z, h.r);
        if (e.hole === 0) {
          sizeBanner(e.size + 1);
          view.shakeCamera(0.5);
          navigator.vibrate?.([30, 40, 30]);
        }
      } else if (e.type === 'end') finish();
    }
    // HUD
    $('clock').textContent = fmt(game.timeLeft);
    $('clock').classList.toggle('low', game.timeLeft < 10);
    if (mode?.kind === 'level') {
      $('fill').style.width = `${Math.min(100, game.progress * 100)}%`;
      $('pct').textContent = `${Math.round(game.progress * 100)}%`;
      view.setGauge(sizeProgress(game.player.eaten), null, `Size ${game.player.size + 1}`);
    } else {
      const ranked = [...game.holes].sort((a, b) => b.score - a.score);
      $('fill').style.width = `${Math.min(100, (game.player.score / Math.max(1, ranked[0].score)) * 100)}%`;
      $('pct').textContent = `#${ranked.indexOf(game.player) + 1}`;
      view.setGauge(sizeProgress(game.player.eaten), null, `Size ${game.player.size + 1}`);
      $('board').innerHTML = ranked
        .map((h, i) => `<div class="${h.bot ? '' : 'me'}"><span>${i + 1}</span><i style="background:${h.color}"></i>${h.name}<b>${Math.round(h.score)}</b></div>`)
        .join('');
    }
  }
  if (game && world) view.render(game, state === 'play' ? dt : 0);
  requestAnimationFrame(frame);
}

// testing helpers: ?level=3 or ?race=city jumps straight in
const params = new URLSearchParams(location.search);
const qLevel = Number(params.get('level'));
const qRace = params.get('race') as WorldId | null;
if (qLevel && LEVELS[qLevel - 1]) startLevel(LEVELS[qLevel - 1]);
else if (qRace && WORLDS[qRace]) startRace(qRace);
else show('menu');
// ?grow=300 starts the player already big (testing)
const started = game as Game | null;
if (started && Number(params.get('grow'))) started.player.eaten = Number(params.get('grow'));
requestAnimationFrame(frame);
