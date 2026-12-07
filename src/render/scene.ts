// The 3D view: one instanced mesh per object kind, a painted ground with real holes cut into it,
// soft shadows, filmic tone mapping and a camera that pulls back as you grow.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Game, Hole } from '../core/game.ts';
import type { GroundShape, Layout, WorldDef } from '../worlds/types.ts';
import { makeWater } from './water.ts';

const MAX_HOLES = 6;
/** beach around the play area */
const MARGIN = 5;
const ISLAND_ROUND = 6;
const SEA_Y = -0.9;

interface HoleView {
  group: THREE.Group;
  wall: THREE.Mesh;
  rim: THREE.Mesh;
  glow: THREE.Mesh;
  label: HTMLDivElement | null;
  pulse: number;
}

export class Scene3D {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(38, 1, 0.5, 600);
  private sun = new THREE.DirectionalLight('#ffffff', 2.5);
  private hemi = new THREE.HemisphereLight('#ffffff', '#5a6a4a', 0.9);

  private meshes: THREE.InstancedMesh[] = [];
  /** for each object: which mesh and which instance slot */
  private slot: { mesh: number; index: number }[] = [];
  private lastState: Uint8Array = new Uint8Array(0);
  private ground: THREE.Mesh | null = null;
  private holeUniform = { value: Array.from({ length: MAX_HOLES }, () => new THREE.Vector3(0, 0, -1)) };
  private holes: HoleView[] = [];
  private stars: THREE.Points | null = null;
  private island: THREE.Mesh | null = null;
  private water: ReturnType<typeof makeWater> | null = null;
  private time = 0;
  /** progress ring around the player's hole */
  private gauge: THREE.Mesh;
  private gaugeU = {
    uProgress: { value: 0 },
    uMarks: { value: new THREE.Vector3(-1, -1, -1) },
    uColor: { value: new THREE.Color('#4cc3ff') },
    uColor2: { value: new THREE.Color('#b06bff') },
  };
  private gaugeLabel: HTMLDivElement;
  /** shockwaves from size-ups */
  private waves: { mesh: THREE.Mesh; t: number; r: number }[] = [];
  private gaugeFlash = 0;
  private camDist = 20;
  private camTarget = new THREE.Vector3();
  private shake = 0;
  private labelLayer: HTMLElement;
  private tmpM = new THREE.Matrix4();
  private tmpQ = new THREE.Quaternion();
  private tmpQ2 = new THREE.Quaternion();
  private tmpV = new THREE.Vector3();
  private tmpS = new THREE.Vector3(1, 1, 1);
  private axisY = new THREE.Vector3(0, 1, 0);

  constructor(canvas: HTMLCanvasElement, labelLayer: HTMLElement) {
    this.labelLayer = labelLayer;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // neutral grading keeps the toy colors true (ACES greyed them out)
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.5;
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.sun, this.sun.target, this.hemi);

    // a thin ring just outside the rim: fills clockwise from the top, yellow ticks at the star marks
    const gaugeGeo = new THREE.RingGeometry(1.36, 1.5, 160, 1).rotateX(-Math.PI / 2);
    this.gauge = new THREE.Mesh(
      gaugeGeo,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { ...this.gaugeU, uFlash: { value: 0 } },
        vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: `
          uniform float uProgress; uniform vec3 uMarks; uniform vec3 uColor; uniform vec3 uColor2; uniform float uFlash; varying vec2 vP;
          void main(){
            float a = atan(vP.x, -vP.y);
            if (a < 0.0) a += 6.2831853;
            float t = a / 6.2831853;
            vec4 c = vec4(0.06, 0.05, 0.16, 0.55);
            if (t < uProgress) c = vec4(mix(uColor, uColor2, t), 1.0);
            for (int i = 0; i < 3; i++) {
              float m = uMarks[i];
              if (m > 0.0 && abs(t - m) < 0.006) c = vec4(t < uProgress ? vec3(1.0) : vec3(1.0, 0.83, 0.3), 1.0);
            }
            c.rgb = mix(c.rgb, vec3(1.0), uFlash);
            c.a = max(c.a, uFlash);
            gl_FragColor = c;
          }`,
      }),
    );
    this.gauge.position.y = 0.04;
    this.gauge.renderOrder = 2;
    this.gauge.visible = false;
    this.scene.add(this.gauge);
    this.gaugeLabel = document.createElement('div');
    this.gaugeLabel.className = 'gauge-label';
    this.gaugeLabel.style.display = 'none';
    labelLayer.appendChild(this.gaugeLabel);
  }

  /** what the ring around your hole shows: 0..1, star marks (0..1), and the text under it */
  setGauge(progress: number, marks: number[] | null, text: string): void {
    this.gaugeU.uProgress.value = Math.max(0, Math.min(1, progress));
    const m = marks ?? [];
    this.gaugeU.uMarks.value.set(m[0] ?? -1, m[1] ?? -1, m[2] ?? -1);
    this.gaugeLabel.textContent = text;
    this.gauge.visible = true;
    this.gaugeLabel.style.display = '';
  }

  /** size-up: a bright shockwave rolls out from the rim and the ring flashes */
  sizeUp(holeId: number, x: number, z: number, r: number): void {
    const color = holeId === 0 ? '#9fe8ff' : '#ffffff';
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(1, 1.12, 96).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
    );
    mesh.position.set(x, 0.06, z);
    this.scene.add(mesh);
    this.waves.push({ mesh, t: 0, r });
    if (holeId === 0) this.gaugeFlash = 1;
    this.pulse(holeId, 4);
  }

  hideGauge(): void {
    this.gauge.visible = false;
    this.gaugeLabel.style.display = 'none';
  }

  resize(w: number, h: number): void {
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /** build a world: ground, every object, and one hole view per hole */
  load(world: WorldDef, layout: Layout, game: Game): void {
    this.clear();

    const sky = new THREE.Color(world.sky);
    this.scene.background = sky;
    this.scene.fog = new THREE.Fog(sky, 60, 160);
    this.sun.color.set(world.sun);
    this.sun.intensity = world.sunIntensity;
    this.hemi.color.set(world.ambient);
    this.hemi.groundColor.set(world.ground);
    this.hemi.intensity = world.starry ? 0.6 : 0.95;

    this.ground = this.makeGround(world, layout.ground, game.size);
    this.scene.add(this.ground);
    // the play area is an island: sandy cliffs under the ground, sea all around (space floats in the dark)
    const ext = game.size + MARGIN * 2;
    const shape = new THREE.Shape();
    const hh = ext / 2;
    const rr = ISLAND_ROUND;
    shape.moveTo(-hh + rr, -hh);
    shape.lineTo(hh - rr, -hh);
    shape.quadraticCurveTo(hh, -hh, hh, -hh + rr);
    shape.lineTo(hh, hh - rr);
    shape.quadraticCurveTo(hh, hh, hh - rr, hh);
    shape.lineTo(-hh + rr, hh);
    shape.quadraticCurveTo(-hh, hh, -hh, hh - rr);
    shape.lineTo(-hh, -hh + rr);
    shape.quadraticCurveTo(-hh, -hh, -hh + rr, -hh);
    const ig = new THREE.ExtrudeGeometry(shape, { depth: world.starry ? 6 : 3, bevelEnabled: true, bevelThickness: 0.4, bevelSize: 0.5, bevelSegments: 3, curveSegments: 8 });
    ig.rotateX(Math.PI / 2);
    // only the cliffs: its top would show through the holes cut in the ground
    const capOff = new THREE.MeshBasicMaterial({ visible: false });
    this.island = new THREE.Mesh(ig, [capOff, new THREE.MeshStandardMaterial({ color: world.starry ? '#5d5b72' : '#ecd29a', roughness: 0.85 })]);
    this.island.position.y = -0.45;
    this.island.receiveShadow = true;
    this.scene.add(this.island);
    if (!world.starry) {
      this.water = makeWater(hh + 0.5, rr, SEA_Y);
      this.water.uniforms.uFogColor.value.set(world.sky);
      this.scene.add(this.water.mesh);
    }
    if (world.starry) this.addStars();

    // one instanced mesh per kind, shared materials
    // toy plastic: soft sheen on everything, a glossy clear coat on cars and metal
    const matte = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.55, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.4 });
    const shiny = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.12, clearcoat: 1, clearcoatRoughness: 0.12 });
    const counts = world.kinds.map(() => 0);
    for (const ob of game.objs) counts[ob.kind]++;
    this.meshes = world.kinds.map((k, i) => {
      const m = new THREE.InstancedMesh(k.build(), k.metal ? shiny : matte, Math.max(1, counts[i]));
      m.count = counts[i];
      m.castShadow = true;
      m.receiveShadow = true;
      m.frustumCulled = false;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.scene.add(m);
      return m;
    });
    const fill = world.kinds.map(() => 0);
    this.slot = game.objs.map((ob) => ({ mesh: ob.kind, index: fill[ob.kind]++ }));
    this.lastState = new Uint8Array(game.objs.length).fill(255);
    for (const ob of game.objs) this.writeMatrix(ob);
    for (const m of this.meshes) m.instanceMatrix.needsUpdate = true;

    this.holes = game.holes.map((h) => this.makeHole(h, game.holes.length > 1));
    this.camDist = 18;
    this.camTarget.set(game.player.x, 0, game.player.z);
  }

  private clear(): void {
    for (const m of this.meshes) {
      m.geometry.dispose();
      this.scene.remove(m);
    }
    this.meshes = [];
    if (this.ground) {
      this.scene.remove(this.ground);
      (this.ground.material as THREE.MeshStandardMaterial).map?.dispose();
      this.ground.geometry.dispose();
      this.ground = null;
    }
    for (const h of this.holes) {
      this.scene.remove(h.group);
      h.label?.remove();
    }
    this.holes = [];
    if (this.stars) {
      this.scene.remove(this.stars);
      this.stars = null;
    }
    if (this.island) {
      this.scene.remove(this.island);
      this.island.geometry.dispose();
      this.island = null;
    }
    if (this.water) {
      this.scene.remove(this.water.mesh);
      this.water = null;
    }
  }

  // ---- ground ---------------------------------------------------------------

  private makeGround(world: WorldDef, shapes: GroundShape[], size: number): THREE.Mesh {
    const ext = size + MARGIN * 2;
    const res = 2048;
    const px = res / ext;
    const c = document.createElement('canvas');
    c.width = c.height = res;
    const ctx = c.getContext('2d')!;
    const X = (x: number) => (x + ext / 2) * px;
    ctx.fillStyle = world.ground;
    ctx.fillRect(0, 0, res, res);
    // fine speckle so the ground doesn't look flat
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    ctx.fillStyle = world.speckle;
    for (let i = 0; i < 26000; i++) {
      ctx.globalAlpha = 0.25 + rnd() * 0.5;
      ctx.fillRect(rnd() * res, rnd() * res, 1 + rnd() * 2.5, 1 + rnd() * 2.5);
    }
    ctx.globalAlpha = 1;
    // little grass / grain strokes everywhere (shapes paint over them)
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1, px * 0.06);
    for (let i = 0; i < (world.starry ? 0 : 9000); i++) {
      const gx = rnd() * res;
      const gy = rnd() * res;
      ctx.strokeStyle = rnd() < 0.7 ? world.speckle : 'rgba(255,255,255,0.35)';
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + (rnd() - 0.5) * px * 0.15, gy - px * (0.2 + rnd() * 0.2));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (world.starry) {
      for (let i = 0; i < 600; i++) {
        const r = px * (0.2 + rnd() * 0.6);
        const cx2 = rnd() * res;
        const cy2 = rnd() * res;
        ctx.fillStyle = 'rgba(40,38,60,0.18)';
        ctx.beginPath();
        ctx.arc(cx2, cy2, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.beginPath();
        ctx.arc(cx2 - r * 0.15, cy2 - r * 0.2, r * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // every painted shape casts a soft shadow, so paths and blocks look laid on top
    ctx.shadowColor = 'rgba(30,40,20,0.22)';
    ctx.shadowBlur = px * 0.5;
    ctx.shadowOffsetY = px * 0.15;
    for (const s of shapes) {
      if (s.t === 'rect') {
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.roundRect(X(s.x - s.w / 2), X(s.z - s.d / 2), s.w * px, s.d * px, (s.round ?? 0) * px);
        ctx.fill();
      } else if (s.t === 'circle') {
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(X(s.x), X(s.z), s.r * px, 0, Math.PI * 2);
        ctx.fill();
      } else if (s.t === 'line') {
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.width * px;
        ctx.setLineDash(s.dash ? [s.dash * px, s.dash * px] : []);
        ctx.beginPath();
        ctx.moveTo(X(s.x1), X(s.z1));
        ctx.lineTo(X(s.x2), X(s.z2));
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        const nx = Math.round(s.w / s.cell);
        const nz = Math.round(s.d / s.cell);
        for (let i = 0; i < nx; i++) {
          for (let j = 0; j < nz; j++) {
            ctx.fillStyle = (i + j) % 2 ? s.c1 : s.c2;
            ctx.fillRect(X(s.x - s.w / 2 + i * s.cell), X(s.z - s.d / 2 + j * s.cell), s.cell * px + 0.5, s.cell * px + 0.5);
          }
        }
      }
    }
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    // the map's edge: a sandy beach (a grey rim on the moon) with a soft inner line
    const beach = world.starry ? '#8d8ba3' : '#f6e3b4';
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, res, res);
    ctx.roundRect(X(-size / 2), X(-size / 2), size * px, size * px, 2.5 * px);
    ctx.fillStyle = beach;
    ctx.fill('evenodd');
    ctx.restore();
    // a crisp curb where the play area meets the beach
    ctx.strokeStyle = world.starry ? 'rgba(255,255,255,0.25)' : '#fff7e0';
    ctx.lineWidth = px * 0.35;
    ctx.beginPath();
    ctx.roundRect(X(-size / 2), X(-size / 2), size * px, size * px, 2.5 * px);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    const mat = new THREE.MeshStandardMaterial({ map: tex, color: '#f0f0ea', roughness: 0.95, metalness: 0 });
    const holes = this.holeUniform;
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uHoles = holes;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vWPos;\nuniform vec3 uHoles[${MAX_HOLES}];`)
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          float lip = 1.0;
          for (int i = 0; i < ${MAX_HOLES}; i++) {
            vec3 h = uHoles[i];
            if (h.z <= 0.0) continue;
            float d = distance(vWPos.xz, h.xy) - h.z;
            if (d < 0.0) discard;
            lip = min(lip, smoothstep(0.0, 0.45, d));
          }
          diffuseColor.rgb *= mix(0.45, 1.0, lip);`,
        );
    };
    const hh = ext / 2;
    const rr = ISLAND_ROUND;
    const gs = new THREE.Shape();
    gs.moveTo(-hh + rr, -hh);
    gs.lineTo(hh - rr, -hh);
    gs.quadraticCurveTo(hh, -hh, hh, -hh + rr);
    gs.lineTo(hh, hh - rr);
    gs.quadraticCurveTo(hh, hh, hh - rr, hh);
    gs.lineTo(-hh + rr, hh);
    gs.quadraticCurveTo(-hh, hh, -hh, hh - rr);
    gs.lineTo(-hh, -hh + rr);
    gs.quadraticCurveTo(-hh, -hh, -hh + rr, -hh);
    const geo = new THREE.ShapeGeometry(gs, 12);
    geo.rotateX(-Math.PI / 2);
    // texture coordinates from world position (canvas top = smallest z)
    const gp = geo.attributes.position;
    const guv = new Float32Array(gp.count * 2);
    for (let i = 0; i < gp.count; i++) {
      guv[i * 2] = (gp.getX(i) + hh) / ext;
      guv[i * 2 + 1] = 1 - (gp.getZ(i) + hh) / ext;
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(guv, 2));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    return mesh;
  }

  private addStars(): void {
    const n = 1500;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = Math.random() * 2 - 1;
      const a = Math.random() * Math.PI * 2;
      const r = 300;
      const s = Math.sqrt(1 - u * u);
      pos[i * 3] = Math.cos(a) * s * r;
      pos[i * 3 + 1] = Math.abs(u) * r * 0.9 + 20;
      pos[i * 3 + 2] = Math.sin(a) * s * r;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.stars = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: 1.4, sizeAttenuation: false, fog: false }));
    this.scene.add(this.stars);
  }

  // ---- holes ----------------------------------------------------------------

  private makeHole(h: Hole, labelled: boolean): HoleView {
    const group = new THREE.Group();
    // inner wall: glows with the hole's color near the rim and fades to black
    const wallGeo = new THREE.CylinderGeometry(1, 1, 1, 64, 1, true);
    wallGeo.translate(0, -0.5, 0);
    const wall = new THREE.Mesh(
      wallGeo,
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        uniforms: { uColor: { value: new THREE.Color(h.color) } },
        vertexShader: 'varying float vY; void main(){ vY = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader:
          'uniform vec3 uColor; varying float vY; void main(){ float t = pow(vY, 6.0); gl_FragColor = vec4(mix(vec3(0.01,0.0,0.03), uColor * 0.55, t), 1.0); }',
      }),
    );
    const floor = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#020106' }));
    floor.position.y = -1;
    wall.add(floor);
    const rim = new THREE.Mesh(new THREE.RingGeometry(1, 1.07, 96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: h.color, toneMapped: false }));
    rim.position.y = 0.03;
    // soft glow around the rim
    const gc = document.createElement('canvas');
    gc.width = 256;
    gc.height = 1;
    const g2 = gc.getContext('2d')!;
    const gr = g2.createLinearGradient(0, 0, 256, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0.5)');
    gr.addColorStop(0.35, 'rgba(255,255,255,0.18)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g2.fillStyle = gr;
    g2.fillRect(0, 0, 256, 1);
    const glowGeo = new THREE.RingGeometry(1.05, 1.32, 96, 1);
    // map the ring's radius onto the gradient
    const uv = glowGeo.attributes.uv;
    const p = glowGeo.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (Math.hypot(p.getX(i), p.getY(i)) - 1.05) / 0.27, 0.5);
    glowGeo.rotateX(-Math.PI / 2);
    const glow = new THREE.Mesh(
      glowGeo,
      new THREE.MeshBasicMaterial({ color: h.color, map: new THREE.CanvasTexture(gc), transparent: true, depthWrite: false }),
    );
    glow.position.y = 0.02;
    group.add(wall, rim, glow);
    this.scene.add(group);
    let label: HTMLDivElement | null = null;
    if (labelled) {
      label = document.createElement('div');
      label.className = 'hole-label';
      label.textContent = h.name;
      label.style.setProperty('--c', h.color);
      this.labelLayer.appendChild(label);
    }
    return { group, wall, rim, glow, label, pulse: 0 };
  }

  pulse(holeId: number, amount = 1): void {
    const v = this.holes[holeId];
    if (v) v.pulse = Math.min(1, v.pulse + amount * 0.25);
  }

  shakeCamera(amount: number): void {
    this.shake = Math.max(this.shake, amount);
  }

  // ---- per frame ------------------------------------------------------------

  private writeMatrix(ob: Game['objs'][number]): void {
    const s = this.slot[ob.id];
    const mesh = this.meshes[s.mesh];
    if (ob.state === 2) {
      this.tmpM.makeScale(0, 0, 0);
    } else {
      this.tmpQ.setFromAxisAngle(this.axisY, ob.rot);
      let tilt = ob.tilt;
      let ax = ob.tz;
      let az = -ob.tx;
      let sink = 0;
      if (ob.state === 0 && ob.wobble > 0) {
        // too big: it leans into the hole, sinks a little and shakes
        const k = ob.wobble / 0.25;
        tilt = (0.16 + Math.sin(performance.now() / 45 + ob.id) * 0.05) * k;
        sink = -0.25 * k;
      }
      if (tilt !== 0) {
        this.tmpV.set(ax, 0, az).normalize();
        this.tmpQ2.setFromAxisAngle(this.tmpV, tilt);
        this.tmpQ.premultiply(this.tmpQ2);
      }
      this.tmpV.set(ob.x, ob.y + sink, ob.z);
      this.tmpM.compose(this.tmpV, this.tmpQ, this.tmpS);
    }
    mesh.setMatrixAt(s.index, this.tmpM);
  }

  render(game: Game, dt: number): void {
    // objects that moved this frame
    const dirty = new Set<number>();
    for (const ob of game.objs) {
      const moving = ob.state === 1 || ob.wobble > 0;
      if (moving || this.lastState[ob.id] !== ob.state) {
        this.writeMatrix(ob);
        dirty.add(this.slot[ob.id].mesh);
        this.lastState[ob.id] = ob.state;
      }
    }
    for (const m of dirty) this.meshes[m].instanceMatrix.needsUpdate = true;

    // holes
    game.holes.forEach((h, i) => {
      const v = this.holes[i];
      const alive = h.down <= 0;
      v.group.visible = alive;
      v.pulse = Math.max(0, v.pulse - dt * 2.5);
      const r = h.r * (1 + v.pulse * 0.06);
      const depth = 6 + h.r * 4;
      v.group.position.set(h.x, 0, h.z);
      v.wall.scale.set(r, depth, r);
      v.rim.scale.set(r, 1, r);
      v.glow.scale.set(r, 1, r);
      if (i < MAX_HOLES) this.holeUniform.value[i].set(h.x, h.z, alive ? r : -1);
    });

    // camera: follow the player, pull back as it grows, fit narrow screens too
    const p = game.player;
    const narrow = Math.max(1, 1 / this.camera.aspect);
    const want = (19 + p.r * 8) * Math.pow(narrow, 0.45);
    this.camDist += (want - this.camDist) * (1 - Math.exp(-dt * 2));
    this.camTarget.x += (p.x - this.camTarget.x) * (1 - Math.exp(-dt * 8));
    this.camTarget.z += (p.z - this.camTarget.z) * (1 - Math.exp(-dt * 8));
    const el = (54 * Math.PI) / 180;
    this.shake = Math.max(0, this.shake - dt * 3);
    const sx = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
    const sz = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
    this.camera.position.set(this.camTarget.x + sx, Math.sin(el) * this.camDist, this.camTarget.z + Math.cos(el) * this.camDist + sz);
    this.camera.lookAt(this.camTarget.x + sx, 0, this.camTarget.z - this.camDist * 0.05 + sz);
    const fog = this.scene.fog as THREE.Fog;
    fog.near = this.camDist * 1.3;
    fog.far = this.camDist * 3.6;
    this.time += dt;
    if (this.water) {
      const u = this.water.uniforms;
      u.uTime.value = this.time;
      u.uCam.value.copy(this.camera.position);
      u.uFog.value.set(fog.near, fog.far);
    }

    // sun and its shadow box follow the view
    const box = this.camDist * 1.1;
    this.sun.position.set(this.camTarget.x - box * 0.6, box * 1.6, this.camTarget.z + box * 0.5);
    this.sun.target.position.set(this.camTarget.x, 0, this.camTarget.z - box * 0.1);
    const sc = this.sun.shadow.camera;
    sc.left = -box;
    sc.right = box;
    sc.top = box;
    sc.bottom = -box;
    sc.near = 1;
    sc.far = box * 5;
    sc.updateProjectionMatrix();

    // size-up shockwaves
    for (const wv of this.waves) {
      wv.t += dt / 0.7;
      const s = wv.r * (1 + wv.t * 1.6);
      wv.mesh.scale.set(s, 1, s);
      (wv.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - wv.t);
      if (wv.t >= 1) {
        this.scene.remove(wv.mesh);
        wv.mesh.geometry.dispose();
      }
    }
    this.waves = this.waves.filter((wv) => wv.t < 1);
    this.gaugeFlash = Math.max(0, this.gaugeFlash - dt * 2.5);
    ((this.gauge.material as THREE.ShaderMaterial).uniforms.uFlash as { value: number }).value = this.gaugeFlash;

    // the progress ring rides on the player's hole
    const w = this.renderer.domElement.clientWidth;
    const hgt = this.renderer.domElement.clientHeight;
    const pv = this.holes[0];
    if (pv && this.gauge.visible) {
      const r = p.r * (1 + pv.pulse * 0.06);
      this.gauge.position.x = p.x;
      this.gauge.position.z = p.z;
      this.gauge.scale.set(r, 1, r);
      this.tmpV.set(p.x, 0, p.z + r * 1.7 + 0.3).project(this.camera);
      this.gaugeLabel.style.transform = `translate(${((this.tmpV.x + 1) / 2) * w}px, ${((1 - this.tmpV.y) / 2) * hgt}px) translate(-50%, 0)`;
      this.gaugeLabel.style.visibility = p.down > 0 ? 'hidden' : '';
    }

    // name tags in races
    game.holes.forEach((h, i) => {
      const lab = this.holes[i].label;
      if (!lab || i === 0) {
        if (lab) lab.style.display = 'none';
        return;
      }
      this.tmpV.set(h.x, 0, h.z + h.r + 0.6).project(this.camera);
      lab.style.display = h.down > 0 || this.tmpV.z > 1 ? 'none' : '';
      lab.style.transform = `translate(${((this.tmpV.x + 1) / 2) * w}px, ${((1 - this.tmpV.y) / 2) * hgt}px) translate(-50%, 0)`;
      lab.textContent = `${h.name} · ${Math.round(h.score)}`;
    });

    this.renderer.render(this.scene, this.camera);
  }

  /** screen position of a world point (for floating "+10" popups) */
  toScreen(x: number, y: number, z: number): [number, number, boolean] {
    this.tmpV.set(x, y, z).project(this.camera);
    const w = this.renderer.domElement.clientWidth;
    const h = this.renderer.domElement.clientHeight;
    return [((this.tmpV.x + 1) / 2) * w, ((1 - this.tmpV.y) / 2) * h, this.tmpV.z < 1];
  }
}
