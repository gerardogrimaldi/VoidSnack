// Stylized sea around the island: lagoon color by the beach, deep blue far out,
// waves rolling in, foam on the shore, soft shimmer and small glints. Same look as TerraTrail.
import * as THREE from 'three';

const vert = /* glsl */ `
varying vec3 vW;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vW = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const frag = /* glsl */ `
uniform float uTime;
uniform float uHalf;     // half size of the island (square)
uniform float uRound;    // corner radius
uniform vec3 uCam;
uniform vec2 uFog;       // near, far
uniform vec3 uFogColor;
varying vec3 vW;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
// distance outside a rounded square centered at the origin
float sdRound(vec2 p, float h, float r) {
  vec2 q = abs(p) - vec2(h - r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  vec2 p = vW.xz;
  float sd = sdRound(p, uHalf, uRound);
  if (sd < -1.0) discard; // under the island: never show through the holes
  float dist = max(0.0, sd);
  float wob = noise(p * 0.3 + uTime * 0.15) * 1.0 - 0.5;
  float d = max(0.0, dist + wob);

  vec3 shallow = vec3(0.50, 0.93, 0.93);
  vec3 mid = vec3(0.30, 0.80, 0.96);
  vec3 deep = vec3(0.20, 0.58, 0.93);
  vec3 col = mix(shallow, mid, smoothstep(0.5, 6.0, d));
  col = mix(col, deep, smoothstep(6.0, 24.0, d));

  float c1 = noise(p * 0.9 + vec2(uTime * 0.25, uTime * 0.1));
  float c2 = noise(p * 1.15 - vec2(uTime * 0.12, uTime * 0.22) + 7.0);
  float caustic = smoothstep(0.75, 0.95, 1.0 - abs(c1 - c2) * 2.5);
  col += vec3(1.0) * caustic * 0.1 * (1.0 - smoothstep(4.0, 20.0, d) * 0.6);

  float w = fract(d * 0.22 + uTime * 0.3);
  float band = smoothstep(0.0, 0.06, w) * (1.0 - smoothstep(0.1, 0.22, w));
  col = mix(col, vec3(1.0), band * (1.0 - smoothstep(2.0, 12.0, d)) * 0.7);

  float edge = 0.9 + 0.3 * sin(uTime * 1.6 + noise(p * 0.5) * 6.0);
  col = mix(col, vec3(1.0), (1.0 - smoothstep(edge * 0.9, edge * 1.5, d)) * 0.9);

  vec2 cell = floor(p * 0.7);
  float h = hash(cell);
  float tw = max(0.0, sin(uTime * 2.5 + h * 40.0));
  float dotm = 1.0 - smoothstep(0.03, 0.09, length(fract(p * 0.7) - 0.5));
  col += step(0.93, h) * dotm * tw * 0.6 * smoothstep(3.0, 8.0, d);

  // match the scene fog so the sea fades into the sky like the ground does
  float fd = distance(uCam, vW);
  col = mix(col, uFogColor, smoothstep(uFog.x, uFog.y, fd));
  gl_FragColor = vec4(col, 1.0);
}`;

export function makeWater(half: number, round: number, y: number) {
  const uniforms = {
    uTime: { value: 0 },
    uHalf: { value: half },
    uRound: { value: round },
    uCam: { value: new THREE.Vector3() },
    uFog: { value: new THREE.Vector2(60, 160) },
    uFogColor: { value: new THREE.Color('#ffffff') },
  };
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({ uniforms, vertexShader: vert, fragmentShader: frag, toneMapped: false }),
  );
  mesh.position.y = y;
  return { mesh, uniforms };
}
