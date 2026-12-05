// The 3D view: one instanced mesh per object kind, a painted ground with real holes cut into it,
// soft shadows, filmic tone mapping and a camera that pulls back as you grow.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Game, Hole } from '../core/game.ts';
import type { GroundShape, Layout, WorldDef } from '../worlds/types.ts';

const MAX_HOLES = 6;
const MARGIN = 30;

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
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.35;
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.sun, this.sun.target, this.hemi);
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
    if (world.starry) this.addStars();

    // one instanced mesh per kind, shared materials
    const matte = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0 });
    const shiny = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.25 });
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
    // the map's edge: a soft darker border so you can see where it ends
    const grad = ctx.createRadialGradient(res / 2, res / 2, (size / 2) * px * 1.0, res / 2, res / 2, (ext / 2) * px * 1.25);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, res, res);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0 });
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
    const geo = new THREE.PlaneGeometry(ext, ext, 1, 1);
    geo.rotateX(-Math.PI / 2);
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
    gr.addColorStop(0, 'rgba(255,255,255,0.55)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g2.fillStyle = gr;
    g2.fillRect(0, 0, 256, 1);
    const glowGeo = new THREE.RingGeometry(1.05, 1.5, 96, 1);
    // map the ring's radius onto the gradient
    const uv = glowGeo.attributes.uv;
    const p = glowGeo.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (Math.hypot(p.getX(i), p.getY(i)) - 1.05) / 0.45, 0.5);
    glowGeo.rotateX(-Math.PI / 2);
    const glow = new THREE.Mesh(
      glowGeo,
      new THREE.MeshBasicMaterial({ color: h.color, map: new THREE.CanvasTexture(gc), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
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
      if (ob.state === 0 && ob.wobble > 0) {
        // too big: a little shake on the rim
        tilt = Math.sin(performance.now() / 40 + ob.id) * 0.06 * (ob.wobble / 0.25);
        ax = 1;
        az = 0;
      }
      if (tilt !== 0) {
        this.tmpV.set(ax, 0, az).normalize();
        this.tmpQ2.setFromAxisAngle(this.tmpV, tilt);
        this.tmpQ.premultiply(this.tmpQ2);
      }
      this.tmpV.set(ob.x, ob.y, ob.z);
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

    // name tags in races
    const w = this.renderer.domElement.clientWidth;
    const hgt = this.renderer.domElement.clientHeight;
    game.holes.forEach((h, i) => {
      const lab = this.holes[i].label;
      if (!lab) return;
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
