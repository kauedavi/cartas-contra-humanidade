import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { DoubleSide, MathUtils, type Group } from 'three';
import { cardBackTexture, type CardBack } from '../cardTexture';
import { HELD_CARD_GEOMETRY } from './bodyGeometry';
import { HELD_CARDS_POINT, TABLE_CARDS_POINT } from './dimensions';
import type { AvatarRig } from './rig/avatarRig';

/** Mais que isso não muda o visual e só pesa na cena. */
const MAX_VISIBLE_CARDS = 10;
/** Abertura total do leque (radianos) e o máximo entre duas cartas vizinhas. */
const FAN_SPREAD = 1.3;
const MAX_FAN_STEP = 0.16;
/** Na mão, o leque inclina para o rosto do boneco; na mesa, fica deitado. */
const HELD_TILT = -0.5;
const TABLE_TILT = -Math.PI / 2;
/** Quanto a carta "em foco" sobe no leque. */
const HOVER_LIFT = 0.06;
const HOVER_SPEED = 10;
const CARD_GAP = 0.0025;

interface HeldCardsProps {
  rig: AvatarRig;
  count: number;
  /** Verso das cartas (CAH ou SUN). */
  back: CardBack;
  /** Carta que o jogador está olhando (sobe no leque), lida a cada quadro. */
  readHover: () => number | null;
}

/**
 * As cartas do jogador vistas de fora (só o verso): um leque nas mãos quando ele está
 * olhando a mão, ou um montinho na mesa quando ele as larga. A transição é contínua.
 */
export function HeldCards({ rig, count, back, readHover }: HeldCardsProps) {
  const pile = useRef<Group>(null);
  const cards = useRef<(Group | null)[]>([]);
  const lifts = useRef<(Group | null)[]>([]);
  const visible = Math.min(count, MAX_VISIBLE_CARDS);
  const step = Math.min(MAX_FAN_STEP, FAN_SPREAD / Math.max(1, visible));

  useFrame((_, delta) => {
    const inHand = rig.pose.cardsInHand;
    const hover = inHand > 0.5 ? readHover() : null;
    if (pile.current) {
      pile.current.position.set(
        MathUtils.lerp(TABLE_CARDS_POINT[0], HELD_CARDS_POINT[0], inHand),
        MathUtils.lerp(TABLE_CARDS_POINT[1], HELD_CARDS_POINT[1], inHand),
        MathUtils.lerp(TABLE_CARDS_POINT[2], HELD_CARDS_POINT[2], inHand),
      );
      pile.current.rotation.x = MathUtils.lerp(TABLE_TILT, HELD_TILT, inHand);
    }
    for (let index = 0; index < visible; index += 1) {
      // A carta 0 fica na esquerda do boneco (+X), como na tela de quem segura.
      const fanAngle = -((visible - 1) / 2 - index) * step;
      const messyAngle = Math.sin(index * 2.4) * 0.06;
      cards.current[index]?.rotation.set(0, 0, MathUtils.lerp(messyAngle, fanAngle, inHand));
      const lift = lifts.current[index];
      if (lift) {
        const target = hover === index ? HOVER_LIFT : 0;
        lift.position.y = MathUtils.damp(lift.position.y, target, HOVER_SPEED, delta);
      }
    }
  });

  if (visible === 0) return null;
  return (
    <group ref={pile} position={TABLE_CARDS_POINT} rotation-x={TABLE_TILT}>
      {Array.from({ length: visible }, (_, index) => (
        <group
          key={index}
          ref={(group) => {
            cards.current[index] = group;
          }}
          position-z={index * CARD_GAP}
        >
          <group
            ref={(group) => {
              lifts.current[index] = group;
            }}
          >
            <mesh geometry={HELD_CARD_GEOMETRY}>
              <meshStandardMaterial map={cardBackTexture(back)} roughness={0.8} side={DoubleSide} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}
