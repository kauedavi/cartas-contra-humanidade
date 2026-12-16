import {
  AdditiveBlending,
  BufferAttribute,
  NormalBlending,
  BufferGeometry,
  CircleGeometry,
  Color,
  DoubleSide,
  PlaneGeometry,
  ShaderMaterial,
} from 'three';
import { seeded } from '../sunCard/kit';
import { NOISE_GLSL, UV_VERTEX_GLSL } from './glsl';
import { uniform } from './uniform';

/**
 * Materiais da chama do acúmulo: o fogo (um plano virado para a câmera), o brilho redondo na
 * mesa e as faíscas subindo. O brilho e as faíscas somam luz ao que está atrás (mistura
 * aditiva); o fogo não, porque somado ao feltro roxo o vermelho viraria rosa.
 */

/** Plano 1 × 1 com a base em y = 0 (a chama cresce para cima a partir da pilha). */
export const FLAME_GEOMETRY = new PlaneGeometry(1, 1).translate(0, 0.5, 0);
/** Disco de raio 1 deitado na mesa. */
export const GLOW_GEOMETRY = new CircleGeometry(1, 40).rotateX(-Math.PI / 2);
/** Faíscas desenhadas no máximo (com a chama cheia). */
const SPARK_COUNT = 48;
const SPARK_SEED = 2026;

/*
 * Fogo: o ruído sobe com o tempo e entorta a chama para os lados (mais no alto). A chama é
 * larga embaixo e fina em cima; o miolo puxa para a cor clara.
 */
const FLAME_FRAGMENT = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uCore;
uniform float uTime;
uniform float uIntensity;
varying vec2 vUv;
${NOISE_GLSL}
void main() {
  float y = vUv.y;
  float x = (vUv.x - 0.5) * 2.0;
  float shapeNoise = fbm(vec2(x * 1.5, y * 2.5 - uTime * 2.4));
  float tongues = fbm(vec2(x * 3.0 + 4.0, y * 4.0 - uTime * 3.6));
  float sway = (shapeNoise - 0.5) * 0.9 * y;
  float halfWidth = mix(0.85, 0.08, pow(y, 0.8));
  float body = 1.0 - smoothstep(0.25, 1.0, abs(x + sway) / halfWidth);
  float tip = 1.0 - smoothstep(0.45, 1.0, y + (tongues - 0.5) * 0.5);
  float base = smoothstep(0.0, 0.1, y);
  float flame = clamp(body * tip * base * (0.7 + tongues * 0.6), 0.0, 1.0);
  // Miolo claro só no pé da chama; o resto fica na cor (o brilho forte satura a própria cor).
  float core = smoothstep(0.8, 1.0, flame) * (1.0 - smoothstep(0.1, 0.55, y));
  vec3 color = mix(uColor * uIntensity, uCore, core);
  gl_FragColor = vec4(color, clamp(flame * 1.3, 0.0, 1.0));
  #include <colorspace_fragment>
}
`;

const GLOW_FRAGMENT = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
varying vec2 vUv;
void main() {
  float r = length(vUv - 0.5) * 2.0;
  float a = pow(max(0.0, 1.0 - r), 2.0) * uOpacity * 0.6;
  gl_FragColor = vec4(uColor, a);
  #include <colorspace_fragment>
}
`;

/*
 * Faíscas: cada uma nasce na base, sobe e some; a posição vem só do tempo (nada é calculado
 * no processador). `aSeed` = (fase, lado x, lado z, velocidade). `uAmount` (0 a 1) diz quantas
 * aparecem: com mais acúmulo, mais faíscas.
 */
const SPARKS_VERTEX = /* glsl */ `
attribute vec4 aSeed;
uniform float uTime;
uniform float uHeight;
uniform float uAmount;
uniform float uPointScale;
varying float vLife;
varying float vShown;
void main() {
  float life = fract(aSeed.x + uTime * (0.35 + aSeed.w * 0.5));
  float spread = uHeight * 0.35 * (0.4 + life);
  vec3 p = vec3(
    aSeed.y * spread + sin(life * 8.0 + aSeed.x * 40.0) * 0.03,
    life * uHeight * 1.6,
    aSeed.z * spread
  );
  vLife = life;
  vShown = step(fract(aSeed.x * 7.13), uAmount);
  vec4 viewPosition = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = uPointScale * (1.0 - life * 0.5) / max(0.1, -viewPosition.z);
  gl_Position = projectionMatrix * viewPosition;
}
`;

const SPARKS_FRAGMENT = /* glsl */ `
uniform vec3 uColor;
varying float vLife;
varying float vShown;
void main() {
  if (vShown < 0.5) discard;
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  float a = (1.0 - d * 2.0) * (1.0 - vLife);
  gl_FragColor = vec4(mix(uColor, vec3(1.0), 0.35), a);
  #include <colorspace_fragment>
}
`;

/** Transparente e sem escrever profundidade: o que está atrás continua aparecendo. */
const TRANSLUCENT = { transparent: true, depthWrite: false } as const;

export function createFlameMaterial() {
  const uniforms = {
    uColor: uniform(new Color()),
    uCore: uniform(new Color()),
    uTime: uniform(0),
    uIntensity: uniform(1),
  };
  const material = new ShaderMaterial({
    ...TRANSLUCENT,
    blending: NormalBlending,
    uniforms,
    vertexShader: UV_VERTEX_GLSL,
    fragmentShader: FLAME_FRAGMENT,
    side: DoubleSide,
  });
  return { material, uniforms };
}

export function createGlowMaterial() {
  const uniforms = { uColor: uniform(new Color()), uOpacity: uniform(0) };
  const material = new ShaderMaterial({
    ...TRANSLUCENT,
    blending: AdditiveBlending,
    uniforms,
    vertexShader: UV_VERTEX_GLSL,
    fragmentShader: GLOW_FRAGMENT,
  });
  return { material, uniforms };
}

export function createSparks() {
  const random = seeded(SPARK_SEED);
  const seeds = new Float32Array(SPARK_COUNT * 4);
  for (let index = 0; index < SPARK_COUNT; index += 1) {
    seeds.set([random(), random() * 2 - 1, random() * 2 - 1, random()], index * 4);
  }
  const geometry = new BufferGeometry();
  // As posições de verdade saem do shader; esta só existe porque o Three.js exige.
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(SPARK_COUNT * 3), 3));
  geometry.setAttribute('aSeed', new BufferAttribute(seeds, 4));
  const uniforms = {
    uColor: uniform(new Color()),
    uTime: uniform(0),
    uHeight: uniform(0),
    uAmount: uniform(0),
    uPointScale: uniform(1),
  };
  const material = new ShaderMaterial({
    ...TRANSLUCENT,
    blending: AdditiveBlending,
    uniforms,
    vertexShader: SPARKS_VERTEX,
    fragmentShader: SPARKS_FRAGMENT,
  });
  return { geometry, material, uniforms };
}
