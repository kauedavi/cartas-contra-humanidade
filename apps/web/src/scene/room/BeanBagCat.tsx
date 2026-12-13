import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { Group, Sprite, SpriteMaterial } from 'three';
import { Block } from './kit';
import { paintedTexture } from './paintTexture';
import { FLOOR_SPOTS } from './roomLayout';

const BAG_COLOR = '#2fa69c';
const BAG_HEIGHT = 0.55;
const CAT_COLOR = '#f29d38';
const CAT_STRIPE = '#c96f1c';
const CAT_BELLY = '#fbe3c0';
/** Respiração: quantas vezes por segundo e quanto o corpo "incha". */
const BREATH_SPEED = 1.6;
const BREATH_DEPTH = 0.05;
const TAIL_SWISH_SPEED = 0.7;
const ZZZ_RISE_SECONDS = 3;
const ZZZ_RISE_HEIGHT = 0.35;

/** Pufe (parede oeste) com um gato laranja dormindo enrolado em cima. */
export function BeanBagCat({ isAnimated }: { isAnimated: boolean }) {
  const { beanBag } = FLOOR_SPOTS;
  return (
    <group position={[beanBag.x, 0, beanBag.z]} rotation-y={0.6}>
      <Block
        shape="sphere"
        size={[1.15, BAG_HEIGHT * 1.6, 1.1]}
        position={[0, BAG_HEIGHT * 0.5, 0]}
        color={BAG_COLOR}
      />
      <Block
        shape="sphere"
        size={[0.9, 0.25, 0.75]}
        position={[0, BAG_HEIGHT * 0.98, 0.05]}
        color="#278c84"
      />
      <SleepingCat y={BAG_HEIGHT * 1.08} isAnimated={isAnimated} />
    </group>
  );
}

function SleepingCat({ isAnimated, y }: { isAnimated: boolean; y: number }) {
  const body = useRef<Group>(null);
  const tail = useRef<Group>(null);

  useFrame(({ clock }) => {
    if (!isAnimated) return;
    const time = clock.elapsedTime;
    body.current?.scale.setY(1 + Math.sin(time * BREATH_SPEED * Math.PI) * BREATH_DEPTH);
    if (tail.current) tail.current.rotation.y = Math.sin(time * TAIL_SWISH_SPEED) * 0.25;
  });

  return (
    <group position-y={y}>
      <group ref={body}>
        <Block shape="sphere" size={[0.46, 0.22, 0.34]} position={[0, 0.1, 0]} color={CAT_COLOR} />
        {[-0.08, 0.04, 0.16].map((x) => (
          <Block
            key={x}
            shape="sphere"
            size={[0.05, 0.215, 0.3]}
            position={[x, 0.11, 0]}
            color={CAT_STRIPE}
          />
        ))}
      </group>
      {/* Cabeça encostada na frente do corpo, de olhos fechados. */}
      <group position={[-0.2, 0.12, 0.1]} rotation-y={-0.5}>
        <Block shape="sphere" size={[0.2, 0.17, 0.19]} color={CAT_COLOR} />
        <Block
          shape="sphere"
          size={[0.09, 0.06, 0.05]}
          position={[0, -0.03, 0.085]}
          color={CAT_BELLY}
        />
        {[-1, 1].map((side) => (
          <group key={side}>
            <mesh position={[side * 0.055, 0.09, 0]} rotation-z={-side * 0.3} castShadow>
              <coneGeometry args={[0.035, 0.07, 4]} />
              <meshStandardMaterial color={CAT_COLOR} roughness={0.85} />
            </mesh>
            <Block
              size={[0.04, 0.006, 0.004]}
              position={[side * 0.045, 0.01, 0.095]}
              color="#3a2414"
            />
          </group>
        ))}
      </group>
      <group ref={tail} position={[0.15, 0.05, 0]}>
        <mesh rotation-x={Math.PI / 2} castShadow>
          <torusGeometry args={[0.2, 0.035, 8, 20, Math.PI * 0.9]} />
          <meshStandardMaterial color={CAT_STRIPE} roughness={0.85} />
        </mesh>
      </group>
      {isAnimated && <SnoreZzz />}
    </group>
  );
}

/** "Zzz" subindo e sumindo acima do gato, sem parar. */
function SnoreZzz() {
  const sprite = useRef<Sprite>(null);
  const material = useRef<SpriteMaterial>(null);

  useFrame(({ clock }) => {
    const progress = (clock.elapsedTime / ZZZ_RISE_SECONDS) % 1;
    sprite.current?.position.set(-0.25 - progress * 0.1, 0.3 + progress * ZZZ_RISE_HEIGHT, 0.1);
    if (material.current) material.current.opacity = Math.sin(progress * Math.PI);
  });

  return (
    <sprite ref={sprite} scale={[0.22, 0.14, 1]}>
      <spriteMaterial ref={material} map={zzzTexture()} transparent depthWrite={false} />
    </sprite>
  );
}

function zzzTexture() {
  return paintedTexture('zzz', { width: 128, height: 80 }, (context) => {
    context.fillStyle = '#ffffff';
    context.strokeStyle = '#3b2f57';
    context.lineWidth = 6;
    context.textBaseline = 'alphabetic';
    for (const [text, size, x, y] of [
      ['z', 28, 8, 72],
      ['Z', 38, 40, 58],
      ['z', 30, 84, 34],
    ] as const) {
      context.font = `900 ${size}px Arial, sans-serif`;
      context.strokeText(text, x, y);
      context.fillText(text, x, y);
    }
  });
}
