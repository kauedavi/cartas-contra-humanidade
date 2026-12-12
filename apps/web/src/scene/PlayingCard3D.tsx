import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import { DoubleSide, MathUtils, PlaneGeometry, type Group } from 'three';
import { FLIP_DURATION_S, FLIP_HEIGHT, flipPose } from './cardFlip';
import { cardBackTexture, type CardColor } from './cardTexture';
import { readCssToken } from './cssTokens';
import type { Vec3 } from './seating';
import { useCardFaceTexture } from './useTexture';

/** Proporção 5:7: uma carta de largura 1 tem altura 1,4 (o componente escala pela largura). */
const CARD_GEOMETRY = new PlaneGeometry(1, 1.4);
const OUTLINE_GEOMETRY = new PlaneGeometry(1.08, 1.48);

/** Quão rápido a carta chega ao destino (maior = mais rápido). */
const MOVE_SPEED = 6;
/** Altura de onde a carta "cai" na mesa ao aparecer. */
const DROP_HEIGHT = 0.6;
/** Quanto a carta sobe quando está em destaque. */
const LIFT_HEIGHT = 0.08;
/** Afasta as cartas empilhadas umas das outras (cartas "Escolha 2/3"). */
const STACK_OFFSET = 0.05;

export interface PlayingCard3DProps {
  color: CardColor;
  /** Texto da frente; vazio para cartas que ninguém pode ver ainda. */
  text: string;
  footer?: string;
  /** Centro da carta deitada na mesa. */
  position: Vec3;
  /** Giro em torno do eixo vertical (para quem a carta fica "de pé" para leitura). */
  rotationY: number;
  /** Largura da carta, em metros. */
  width: number;
  isFaceUp: boolean;
  /** Carta em destaque: sobe um pouco e ganha contorno colorido. */
  isHighlighted?: boolean;
  /** Quantas cartas formam esta pilha (respostas de "Escolha 2" ou "Escolha 3"). */
  stackSize?: number;
  /** De onde a carta sai ao aparecer (ex.: a mão de quem jogou). Sem isso, ela cai do alto. */
  from?: Vec3;
  /** Segundos escondida antes de aparecer e começar a ir para o lugar. */
  delayS?: number;
  /** Com `onSelect`, a carta é clicável (o cursor vira "mãozinha"). */
  onSelect?: () => void;
}

/**
 * Carta deitada na mesa, que desliza ao mudar de posição e, ao mudar de face,
 * sobe, vira no ar e desce de volta.
 */
export function PlayingCard3D({
  color,
  text,
  footer,
  position,
  rotationY,
  width,
  isFaceUp,
  isHighlighted = false,
  stackSize = 1,
  from,
  delayS = 0,
  onSelect,
}: PlayingCard3DProps) {
  const root = useRef<Group>(null);
  const lifter = useRef<Group>(null);
  const flip = useRef<Group>(null);
  const face = useCardFaceTexture(color, text, footer);
  // Posição inicial fixa (a origem pedida ou um pouco acima do destino, caindo na mesa).
  // Ela não muda depois, para o React não sobrescrever a animação a cada renderização.
  const [initial] = useState((): { position: Vec3; rotationY: number; flip: number } => ({
    position: from ?? [position[0], position[1] + DROP_HEIGHT, position[2]],
    rotationY,
    flip: isFaceUp ? 0 : Math.PI,
  }));
  const [accent] = useState(() => readCssToken('--color-card-highlight', '#ff006e'));
  // Virada em andamento: de qual giro saiu, para qual vai e quanto já andou (1 = parada).
  const flipState = useRef({ from: initial.flip, to: initial.flip, progress: 1 });
  const waited = useRef(0);

  useFrame((_, delta) => {
    const group = root.current;
    if (!group || !lifter.current || !flip.current) return;
    waited.current += delta;
    group.visible = waited.current >= delayS;
    if (!group.visible) return;
    const lift = isHighlighted ? LIFT_HEIGHT : 0;
    group.position.x = MathUtils.damp(group.position.x, position[0], MOVE_SPEED, delta);
    group.position.y = MathUtils.damp(group.position.y, position[1] + lift, MOVE_SPEED, delta);
    group.position.z = MathUtils.damp(group.position.z, position[2], MOVE_SPEED, delta);
    group.rotation.y = MathUtils.damp(group.rotation.y, rotationY, MOVE_SPEED, delta);

    const state = flipState.current;
    const flipTarget = isFaceUp ? 0 : Math.PI;
    if (flipTarget !== state.to) {
      state.from = flip.current.rotation.y;
      state.to = flipTarget;
      state.progress = 0;
    }
    state.progress = Math.min(1, state.progress + delta / FLIP_DURATION_S);
    const pose = flipPose(state.progress);
    flip.current.rotation.y = state.from + (state.to - state.from) * pose.turn;
    lifter.current.position.y = pose.lift * FLIP_HEIGHT;
  });

  useClickableCursor(onSelect !== undefined);

  function handleClick(event: ThreeEvent<MouseEvent>) {
    if (!onSelect) return;
    event.stopPropagation();
    onSelect();
  }

  function handlePointerOver(event: ThreeEvent<PointerEvent>) {
    if (!onSelect) return;
    event.stopPropagation();
    setCursor('pointer');
  }

  return (
    <group
      ref={root}
      position={initial.position}
      rotation-y={initial.rotationY}
      scale={width}
      onClick={handleClick}
      onPointerOver={handlePointerOver}
      onPointerOut={() => setCursor('auto')}
    >
      {/* Deita a carta na mesa (a frente olha para cima); `lifter` a ergue durante a virada. */}
      <group ref={lifter} rotation-x={-Math.PI / 2}>
        <group ref={flip} rotation-y={initial.flip}>
          <mesh geometry={CARD_GEOMETRY} position-z={0.004}>
            <meshStandardMaterial map={face} roughness={0.8} />
          </mesh>
          <mesh geometry={CARD_GEOMETRY} position-z={-0.004} rotation-y={Math.PI}>
            <meshStandardMaterial map={cardBackTexture(color)} roughness={0.8} />
          </mesh>
          {isHighlighted && (
            <mesh geometry={OUTLINE_GEOMETRY}>
              <meshBasicMaterial color={accent} side={DoubleSide} />
            </mesh>
          )}
          {Array.from({ length: stackSize - 1 }, (_, index) => (
            <mesh
              key={index}
              geometry={CARD_GEOMETRY}
              position={[
                STACK_OFFSET * (index + 1),
                -STACK_OFFSET * (index + 1),
                -0.01 * (index + 1),
              ]}
              rotation-y={Math.PI}
            >
              <meshStandardMaterial
                map={cardBackTexture(color)}
                roughness={0.8}
                side={DoubleSide}
              />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}

/** Troca o cursor do mouse sobre a cena 3D (o canvas não tem CSS por objeto). */
function setCursor(cursor: 'pointer' | 'auto') {
  document.body.style.cursor = cursor;
}

/** Garante que o cursor volte ao normal se a carta clicável sumir com o mouse em cima. */
function useClickableCursor(isClickable: boolean) {
  useEffect(() => {
    if (!isClickable) return;
    return () => setCursor('auto');
  }, [isClickable]);
}
