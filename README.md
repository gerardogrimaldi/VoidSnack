# VoidSnack

Be the hole. Eat the world. A 3D hole game for phones and the web: drag to move, swallow
anything smaller than you, grow in size steps, and eat your way up from cones and berries to
towers, barns and rockets.

Play online: https://gerardogrimaldi.com/VoidSnack/

- **Levels:** 12 levels across 4 worlds (Toy City, Picnic Park, Sunny Farm, Moon Base). Eat a
  share of the map before the clock runs out for 1–3 stars.
- **Race:** you against 4 bot holes for 2 minutes. A clearly bigger hole swallows a smaller one.

## Run it

```bash
npm install
npm run dev      # local server
npm run build    # production build in dist/
npm run sim      # a bot plays every level and some races (balance check)
```

## How it's built

- TypeScript + Vite + [Three.js](https://threejs.org/). No model files: every object is built
  from simple shapes in code (`src/worlds`), merged and drawn with instancing.
- `src/core`: the rules (holes, size steps, falling, bots), no rendering.
- `src/render/scene.ts`: the 3D view. The ground is a painted canvas texture; a small shader
  leaves out the pixels inside each hole, and a dark tube underneath makes it a real hole.
- Testing links: `?level=3`, `?race=farm`, `&grow=300` to start big.
