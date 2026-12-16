import { Color, Group, MathUtils, Mesh, PointLight, Points, type Camera } from 'three';
import {
  FLAME_GEOMETRY,
  GLOW_GEOMETRY,
  createFlameMaterial,
  createGlowMaterial,
  createSparks,
} from './flameMaterials';

/**
 * Altura da chama em metros: a menor (acúmulo pequeno) e quanto cresce até ficar cheia. A cheia
 * (0,45 m) para abaixo da linha entre os olhos de quem joga e o rosto de quem está do outro lado.
 */
const MIN_HEIGHT = 0.18;
const GROWTH = 0.27;
const WIDTH_RATIO = 0.8;
/** O brilho redondo na mesa é um pouco mais largo que a chama é alta. */
const GLOW_RATIO = 1.1;
/** Quão rápido a chama cresce, apaga e troca de cor. */
const GROW_SPEED = 3;
const COLOR_SPEED = 5;
/** Abaixo disso (em metros) a chama está apagada e nem é desenhada. */
const MIN_VISIBLE = 0.005;
/** Tamanho das faíscas (pixels a 1 m de distância, antes da densidade de pixels da tela). */
const SPARK_SCALE = 9;
/** Luz do fogo no quarto, com a chama cheia (a luminária da mesa tem 28). */
const LIGHT_INTENSITY = 3;
const LIGHT_DISTANCE = 3.5;
/** A luz fica no meio da chama, não na base. */
const LIGHT_LIFT = 0.25;
/** O brilho na mesa fica logo acima das cartas, para não "piscar" com elas. */
const GLOW_LIFT = 0.002;

/** Como a chama deve estar agora (o efeito chega lá aos poucos). */
export interface FlameLook {
  /** Cor de fora da chama e cor do miolo (mais clara). */
  readonly color: string;
  readonly coreColor: string;
  /** De 0 (apagada) a 1 (cheia). */
  readonly strength: number;
  /** Brilho: acima de 1 a cor estoura para o claro (chama "forte"). */
  readonly intensity: number;
  /** Com movimento reduzido, o fogo fica parado (continua aceso). */
  readonly isAnimated: boolean;
}

/**
 * A chama montada em objetos do Three.js: fogo, brilho na mesa, faíscas e luz, num grupo com a
 * base em (0, 0, 0). `update` avança um quadro; `dispose` libera a memória de vídeo.
 */
export function createFlameEffect() {
  const flame = createFlameMaterial();
  const glow = createGlowMaterial();
  const sparks = createSparks();

  const fire = new Mesh(FLAME_GEOMETRY, flame.material);
  fire.renderOrder = 2;
  const glowDisc = new Mesh(GLOW_GEOMETRY, glow.material);
  glowDisc.position.y = GLOW_LIFT;
  glowDisc.renderOrder = 1;
  const sparkPoints = new Points(sparks.geometry, sparks.material);
  // As faíscas se mexem no shader: a caixa calculada pelo Three.js não vale para elas.
  sparkPoints.frustumCulled = false;
  sparkPoints.renderOrder = 3;
  const light = new PointLight(0xffffff, 0, LIGHT_DISTANCE);
  light.position.y = LIGHT_LIFT;
  const group = new Group();
  group.add(glowDisc, fire, sparkPoints, light);

  const targets = { outer: new Color(), core: new Color() };
  let size = 0;
  setLit(false);

  function setLit(isLit: boolean): void {
    fire.visible = isLit;
    glowDisc.visible = isLit;
    sparkPoints.visible = isLit;
  }

  function update(
    delta: number,
    time: number,
    camera: Camera,
    pixelRatio: number,
    look: FlameLook,
  ) {
    const clock = look.isAnimated ? time : 0;
    const goal = look.strength > 0 ? MIN_HEIGHT + Math.min(1, look.strength) * GROWTH : 0;
    size = MathUtils.damp(size, goal, GROW_SPEED, delta);
    const isLit = size > MIN_VISIBLE;
    setLit(isLit);
    const flicker = look.isAnimated
      ? 1 + Math.sin(clock * 13) * 0.04 + Math.sin(clock * 7.3) * 0.05
      : 1;

    const blend = 1 - Math.exp(-COLOR_SPEED * delta);
    const outer = flame.uniforms.uColor.value.lerp(targets.outer.set(look.color), blend);
    flame.uniforms.uCore.value.lerp(targets.core.set(look.coreColor), blend);
    flame.uniforms.uTime.value = clock;
    flame.uniforms.uIntensity.value = look.intensity * flicker;
    glow.uniforms.uColor.value.copy(outer);
    glow.uniforms.uOpacity.value = Math.min(1, size * 2) * flicker;
    sparks.uniforms.uColor.value.copy(outer);
    sparks.uniforms.uTime.value = clock;
    sparks.uniforms.uHeight.value = size;
    sparks.uniforms.uAmount.value = look.isAnimated ? look.strength : 0;
    sparks.uniforms.uPointScale.value = SPARK_SCALE * pixelRatio;

    // Só gira em volta do eixo vertical: a chama continua "em pé" vista de qualquer lugar.
    fire.rotation.y = Math.atan2(
      camera.position.x - group.position.x,
      camera.position.z - group.position.z,
    );
    fire.scale.set(
      Math.max(MIN_VISIBLE, size * WIDTH_RATIO),
      Math.max(MIN_VISIBLE, size * flicker),
      1,
    );
    glowDisc.scale.setScalar(Math.max(MIN_VISIBLE, size * GLOW_RATIO));
    light.color.copy(outer);
    light.intensity = isLit ? (size / (MIN_HEIGHT + GROWTH)) * LIGHT_INTENSITY * flicker : 0;
  }

  function dispose(): void {
    flame.material.dispose();
    glow.material.dispose();
    sparks.material.dispose();
    sparks.geometry.dispose();
  }

  return { group, update, dispose };
}
