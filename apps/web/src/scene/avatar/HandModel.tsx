import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { MathUtils, type Group } from 'three';
import {
  FINGER_BASE_GEOMETRY,
  FINGER_SEGMENTS,
  FINGER_TIP_GEOMETRY,
  PALM_GEOMETRY,
  THUMB_GEOMETRY,
} from './bodyGeometry';
import { fingerCurls, type FingerCurls, type HandGesture } from './rig/hands';
import { SkinMaterial } from './SkinMaterial';

type FingerName = Exclude<keyof FingerCurls, 'thumb'>;

/** As duas articulações de um dedo: na palma (base) e no meio (ponta). */
interface FingerJoints {
  base: Group | null;
  tip: Group | null;
}

/**
 * Três dedos de desenho animado + o polegar: quatro dedos ao todo. O indicador fica do lado
 * do polegar (+X). Cada dedo gira na base (`baseY`) e de novo na articulação do meio.
 */
const FINGERS: readonly { name: FingerName; x: number; baseY: number; tilt: number }[] = [
  { name: 'ring', x: -0.032, baseY: 0.063, tilt: 0.22 },
  { name: 'middle', x: 0, baseY: 0.073, tilt: 0 },
  { name: 'index', x: 0.032, baseY: 0.063, tilt: -0.22 },
];
/**
 * Posição das falanges. `BASE_START` é o centro da curva de baixo da base (um pouco dentro da
 * palma). A curva de cima da base e a de baixo da ponta ficam centradas na articulação, o
 * ponto onde a ponta gira: assim o dedo dobrado continua inteiro, sem emenda aparente.
 */
const BASE_START = 0.008;
const KNUCKLE_Y = BASE_START + FINGER_SEGMENTS.base.length;
const BASE_CENTER_Y = BASE_START + FINGER_SEGMENTS.base.length / 2;
const TIP_CENTER_Y = FINGER_SEGMENTS.tip.length / 2;
const THUMB_HALF = 0.031;
/** A palma começa um pouco acima do punho (o eixo Y da mão aponta para os dedos). */
const PALM_Y = 0.045;
/**
 * Giro de cada articulação com o dedo todo dobrado. A ponta dobra um pouco mais que a base,
 * como num dedo de verdade: juntas passam de 140° e as pontas encostam na palma (punho).
 */
const BASE_CURL_ANGLE = 1.2;
const TIP_CURL_ANGLE = 1.3;
/** Base do polegar (o centro fica onde sempre esteve) e o giro aberto, dobrado e esticado. */
const THUMB = { x: 0.03, y: 0.036, z: 0.015, spread: -1.1, tucked: -0.35, extended: -1.55 };
const CURL_SPEED = 14;

interface HandModelProps {
  color: string;
  opacity: number;
  /** Gesto atual, lido a cada quadro. Sem isso, a mão fica aberta. */
  readGesture?: () => HandGesture;
}

/**
 * Mão de quatro dedos, com o punho na origem, os dedos para +Y e a palma virada para +Z.
 * A mão esquerda é a direita espelhada (quem usa aplica `scale-x={-1}`).
 */
export function HandModel({ color, opacity, readGesture }: HandModelProps) {
  const fingers = useRef<Partial<Record<FingerName, FingerJoints>>>({});
  const thumb = useRef<Group>(null);
  const curls = useRef<FingerCurls>(fingerCurls('open'));

  useFrame((_, delta) => {
    if (!readGesture) return;
    const target = fingerCurls(readGesture());
    const current = curls.current;
    const step = (from: number, to: number) => MathUtils.damp(from, to, CURL_SPEED, delta);
    curls.current = {
      index: step(current.index, target.index),
      middle: step(current.middle, target.middle),
      ring: step(current.ring, target.ring),
      thumb: step(current.thumb, target.thumb),
    };
    for (const { name } of FINGERS) {
      const joints = fingers.current[name];
      if (joints) bendFinger(joints, curls.current[name]);
    }
    if (thumb.current) poseThumb(thumb.current, curls.current.thumb);
  });

  /** Guarda a articulação montada (ou desmontada) do dedo, para o `useFrame` dobrar. */
  const jointRef = (name: FingerName, joint: keyof FingerJoints) => (group: Group | null) => {
    const joints = (fingers.current[name] ??= { base: null, tip: null });
    joints[joint] = group;
  };

  return (
    <group>
      <mesh geometry={PALM_GEOMETRY} position-y={PALM_Y} scale={[1, 1.05, 0.6]}>
        <SkinMaterial color={color} opacity={opacity} roughness={0.5} />
      </mesh>
      {FINGERS.map(({ name, x, baseY, tilt }) => (
        <group key={name} position={[x, baseY, 0]} rotation-z={tilt}>
          <group ref={jointRef(name, 'base')}>
            <mesh geometry={FINGER_BASE_GEOMETRY} position-y={BASE_CENTER_Y}>
              <SkinMaterial color={color} opacity={opacity} roughness={0.5} />
            </mesh>
            <group ref={jointRef(name, 'tip')} position-y={KNUCKLE_Y}>
              <mesh geometry={FINGER_TIP_GEOMETRY} position-y={TIP_CENTER_Y}>
                <SkinMaterial color={color} opacity={opacity} roughness={0.5} />
              </mesh>
            </group>
          </group>
        </group>
      ))}
      <group ref={thumb} position={[THUMB.x, THUMB.y, THUMB.z]} rotation-z={THUMB.spread}>
        <mesh geometry={THUMB_GEOMETRY} position-y={THUMB_HALF}>
          <SkinMaterial color={color} opacity={opacity} roughness={0.5} />
        </mesh>
      </group>
    </group>
  );
}

/** Dobra as duas articulações de um dedo (0 = esticado, 1 = fechado no punho). */
function bendFinger({ base, tip }: FingerJoints, curl: number): void {
  if (base) base.rotation.x = curl * BASE_CURL_ANGLE;
  if (tip) tip.rotation.x = curl * TIP_CURL_ANGLE;
}

/** Polegar: 0 = normal, 1 = dobrado sobre a palma, -1 = esticado para fora (joinha). */
function poseThumb(thumb: Group, curl: number): void {
  const spread =
    curl >= 0
      ? MathUtils.lerp(THUMB.spread, THUMB.tucked, curl)
      : MathUtils.lerp(THUMB.spread, THUMB.extended, -curl);
  thumb.rotation.set(Math.max(0, curl) * 0.9, 0, spread);
}
