import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { MathUtils, type Group } from 'three';
import { FINGER_GEOMETRY, PALM_GEOMETRY, THUMB_GEOMETRY } from './bodyGeometry';
import { fingerCurls, type FingerCurls, type HandGesture } from './rig/hands';
import { SkinMaterial } from './SkinMaterial';

type FingerName = Exclude<keyof FingerCurls, 'thumb'>;

/**
 * Três dedos de desenho animado + o polegar: quatro dedos ao todo. O indicador fica do lado
 * do polegar (+X). Cada dedo gira na base (`baseY`) para dobrar sobre a palma.
 */
const FINGERS: readonly { name: FingerName; x: number; baseY: number; tilt: number }[] = [
  { name: 'ring', x: -0.032, baseY: 0.063, tilt: 0.22 },
  { name: 'middle', x: 0, baseY: 0.073, tilt: 0 },
  { name: 'index', x: 0.032, baseY: 0.063, tilt: -0.22 },
];
/** Do centro do dedo até a base (metade do comprimento da cápsula). */
const FINGER_HALF = 0.037;
const THUMB_HALF = 0.031;
/** A palma começa um pouco acima do punho (o eixo Y da mão aponta para os dedos). */
const PALM_Y = 0.045;
/** Giro do dedo totalmente dobrado (passa de 90° para parecer um punho fechado). */
const CURL_ANGLE = 2.1;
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
  const fingers = useRef<Partial<Record<FingerName, Group | null>>>({});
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
      const finger = fingers.current[name];
      if (finger) finger.rotation.x = curls.current[name] * CURL_ANGLE;
    }
    if (thumb.current) poseThumb(thumb.current, curls.current.thumb);
  });

  return (
    <group>
      <mesh geometry={PALM_GEOMETRY} position-y={PALM_Y} scale={[1, 1.05, 0.6]}>
        <SkinMaterial color={color} opacity={opacity} roughness={0.5} />
      </mesh>
      {FINGERS.map(({ name, x, baseY, tilt }) => (
        <group key={name} position={[x, baseY, 0]} rotation-z={tilt}>
          <group
            ref={(group) => {
              fingers.current[name] = group;
            }}
          >
            <mesh geometry={FINGER_GEOMETRY} position-y={FINGER_HALF}>
              <SkinMaterial color={color} opacity={opacity} roughness={0.5} />
            </mesh>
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

/** Polegar: 0 = normal, 1 = dobrado sobre a palma, -1 = esticado para fora (joinha). */
function poseThumb(thumb: Group, curl: number): void {
  const spread =
    curl >= 0
      ? MathUtils.lerp(THUMB.spread, THUMB.tucked, curl)
      : MathUtils.lerp(THUMB.spread, THUMB.extended, -curl);
  thumb.rotation.set(Math.max(0, curl) * 0.9, 0, spread);
}
