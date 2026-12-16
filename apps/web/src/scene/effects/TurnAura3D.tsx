import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  Color,
  CylinderGeometry,
  DoubleSide,
  MathUtils,
  ShaderMaterial,
  type Mesh,
} from 'three';
import { NOISE_GLSL } from './glsl';
import { uniform } from './uniform';

const AURA_HEIGHT = 1.7;
/** Faixas na altura: a casca ondula, então precisa de vértices no meio do caminho. */
const AURA_SEGMENTS = 14;
/** Casca de luz justa ao boneco (com as mãos), um pouco mais alta que a cabeça. */
const AURA_GEOMETRY = new CylinderGeometry(
  0.36,
  0.44,
  AURA_HEIGHT,
  48,
  AURA_SEGMENTS,
  true,
).translate(0, AURA_HEIGHT / 2, 0);
/** Quão rápido a aura acende e apaga, e troca de cor. */
const FADE_SPEED = 4;
const COLOR_SPEED = 6;
/** Abaixo disso a aura está apagada e nem é desenhada. */
const MIN_VISIBLE = 0.01;

/*
 * A casca ondula (mais no alto; a base fica parada no chão): o contorno da aura tremula como
 * fogo, em vez de parecer um tubo.
 */
const VERTEX = /* glsl */ `
uniform float uTime;
varying vec2 vUv;
varying vec3 vLocal;
varying vec3 vViewNormal;
varying vec3 vViewDir;
void main() {
  vUv = uv;
  vec3 p = position;
  float angle = atan(p.z, p.x);
  float wobble = sin(p.y * 5.0 - uTime * 3.0 + angle * 3.0) * 0.5
    + sin(p.y * 9.0 - uTime * 4.7 + angle * 5.0) * 0.5;
  p.xz *= 1.0 + 0.1 * wobble * smoothstep(0.0, 0.5, p.y);
  vLocal = p;
  vec4 viewPosition = modelViewMatrix * vec4(p, 1.0);
  vViewNormal = normalize(normalMatrix * normal);
  vViewDir = normalize(-viewPosition.xyz);
  gl_Position = projectionMatrix * viewPosition;
}
`;

/*
 * A borda da casca (vista de lado) brilha mais: parece um contorno de luz em volta do boneco.
 * Fiapos de ruído sobem, abrem falhas no contorno e recortam o topo em labaredas.
 */
const FRAGMENT = /* glsl */ `
uniform vec3 uColor;
uniform float uTime;
uniform float uOpacity;
varying vec2 vUv;
varying vec3 vLocal;
varying vec3 vViewNormal;
varying vec3 vViewDir;
${NOISE_GLSL}
void main() {
  float facing = abs(dot(normalize(vViewNormal), normalize(vViewDir)));
  float rim = pow(1.0 - facing, 2.0);
  float height = vUv.y;
  vec2 flow = vec2(vLocal.x * 6.0 + vLocal.z * 4.0, vLocal.y * 3.5 - uTime * 1.6);
  float wisps = fbm(flow);
  float tongues = 1.0 - smoothstep(0.2, 0.95, height + (wisps - 0.5) * 0.8);
  float base = smoothstep(0.0, 0.06, height);
  float breakup = smoothstep(0.3, 0.75, wisps);
  float glow = (0.1 + rim * 1.4 * (0.35 + breakup)) * base * tongues * (0.5 + wisps) * uOpacity;
  gl_FragColor = vec4(uColor, clamp(glow, 0.0, 1.0));
  #include <colorspace_fragment>
}
`;

/**
 * Material da aura com o próprio estado (tempo, opacidade e cor). `update` avança um quadro e
 * devolve a opacidade: o componente só chama, sem mexer nos uniforms por fora.
 */
function createAura() {
  const uniforms = {
    uColor: uniform(new Color()),
    uTime: uniform(0),
    uOpacity: uniform(0),
  };
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
  });
  const target = new Color();
  let hasColor = false;

  function update(delta: number, color: string, isActive: boolean, isAnimated: boolean): number {
    if (isAnimated) uniforms.uTime.value += delta;
    uniforms.uOpacity.value = MathUtils.damp(
      uniforms.uOpacity.value,
      isActive ? 1 : 0,
      FADE_SPEED,
      delta,
    );
    target.set(color);
    // Na primeira vez a cor já nasce certa; depois, muda aos poucos (coringa trocando a cor).
    if (hasColor) uniforms.uColor.value.lerp(target, 1 - Math.exp(-COLOR_SPEED * delta));
    else uniforms.uColor.value.copy(target);
    hasColor = true;
    return uniforms.uOpacity.value;
  }

  return { material, update };
}

interface TurnAura3DProps {
  /** Cor da aura (no SUN, a cor atual da mesa). */
  color: string;
  /** Acesa? A aura acende e apaga aos poucos, então pode ficar montada em todos os lugares. */
  isActive: boolean;
  /** Com movimento reduzido, os fiapos param de subir (a luz continua). */
  isAnimated: boolean;
}

/**
 * Aura de luz em volta do boneco de quem está na vez: uma casca brilhante com fiapos subindo,
 * na cor pedida. Fica no grupo do lugar, com a base no chão.
 */
export function TurnAura3D({ color, isActive, isAnimated }: TurnAura3DProps) {
  const aura = useMemo(() => createAura(), []);
  useEffect(() => () => aura.material.dispose(), [aura]);
  const mesh = useRef<Mesh>(null);

  useFrame((_, delta) => {
    const opacity = aura.update(delta, color, isActive, isAnimated);
    if (mesh.current) mesh.current.visible = opacity > MIN_VISIBLE;
  });

  return (
    <mesh
      ref={mesh}
      geometry={AURA_GEOMETRY}
      material={aura.material}
      visible={false}
      renderOrder={1}
    />
  );
}
