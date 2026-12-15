import { HAND_EMOTE_MS, type ExpressionId, type HandEmoteId, type Skin } from '@cah/customization';
import { useFrame } from '@react-three/fiber';
import { useRef, useState } from 'react';
import type { Group } from 'three';
import type { CardBack } from '../cardTexture';
import { BeanBody } from './BeanBody';
import { Head } from './Head';
import { Hands } from './Hands';
import { HeldCards } from './HeldCards';
import { createAvatarRig } from './rig/avatarRig';
import type { Aim } from './rig/emoteAim';
import type { HandEmotePlayback } from './rig/emotePoses';
import type { AvatarPlace } from './rig/idleActions';
import { rigTargets, type AvatarLive, type RigInput } from './rig/rigTargets';
import { shakeOffset } from './rig/shake';

/** Emote de mão em andamento. `key` muda a cada emote novo (o mesmo gesto pode se repetir). */
export interface AvatarEmote {
  readonly key: number;
  readonly id: HandEmoteId;
  /** Para onde o gesto foi mirado (o boneco vira o corpo para lá). */
  readonly aim: Aim;
}

export interface AvatarProps {
  skin: Skin;
  /** Expressão atual (muda com os eventos do jogo; o padrão vem da skin). */
  expression: ExpressionId;
  /** Em pé (lobby, editor) ou à mesa da partida. */
  place?: AvatarPlace;
  isCelebrating?: boolean;
  /** Cartas na mão do jogador (aparecem só o verso, na mão ou na mesa). */
  cardCount?: number;
  /** Verso das cartas na mão (padrão: o branco do CAH). */
  cardBack?: CardBack;
  /**
   * O que o jogador está fazendo (olhar, mãos, carta em foco), lido a cada quadro,
   * sem re-renderizar. Sem isso, o boneco olha para a frente e larga as cartas na mesa.
   */
  readLive?: () => AvatarLive | null;
  /** Semente das ações à toa: bonecos diferentes fazem coisas diferentes. */
  seed?: number;
  /** Faz coisas à toa (coçar a cabeça, se espreguiçar...). Falso = só respira. */
  isFidgeting?: boolean;
  /** Meio transparente (ex.: jogador desconectado). */
  isDimmed?: boolean;
  /** Gesto de emote (RE-02): começa quando chega e dura `HAND_EMOTE_MS`. */
  emote?: AvatarEmote | null;
}

const DIMMED_OPACITY = 0.35;

/**
 * O boneco completo: corpo de feijão na cor da skin, cabeça com rosto, chapéu e acessório,
 * mãos flutuantes de quatro dedos e, à mesa, as cartas dele. A frente aponta para +Z.
 * A animação (olhar, mãos, ações à toa) é calculada pelo rig e só mexe em refs.
 */
export function Avatar({
  skin,
  expression,
  place = 'standing',
  isCelebrating = false,
  cardCount = 0,
  cardBack = 'white',
  readLive,
  seed = 0,
  isFidgeting = true,
  isDimmed = false,
  emote = null,
}: AvatarProps) {
  const opacity = isDimmed ? DIMMED_OPACITY : 1;
  const hasCards = place === 'table' && cardCount > 0;
  /** Quando (no relógio da cena) o emote atual começou. */
  const emoteStart = useRef<{ key: number; time: number } | null>(null);
  const inputAt = (time: number, playing: HandEmotePlayback | null = null): RigInput => ({
    place,
    isCelebrating,
    live: readLive?.() ?? null,
    hasCards,
    isFidgeting,
    time,
    seed,
    emote: playing,
  });

  /** Só chamado dentro do `useFrame`: marca o início do emote novo e calcula o andamento. */
  function emoteAt(time: number): HandEmotePlayback | null {
    if (!emote) return null;
    if (emoteStart.current?.key !== emote.key) emoteStart.current = { key: emote.key, time };
    const progress = (time - emoteStart.current.time) / (HAND_EMOTE_MS / 1000);
    return progress < 1 ? { id: emote.id, progress, aim: emote.aim } : null;
  }
  const [rig] = useState(() => createAvatarRig(rigTargets(inputAt(0))));
  const shaker = useRef<Group>(null);

  useFrame(({ clock }, delta) => {
    const time = clock.elapsedTime;
    rig.step(rigTargets(inputAt(time, emoteAt(time))), delta);
    if (!shaker.current) return;
    const shake = shakeOffset(rig.pose.shake, time);
    shaker.current.position.set(shake.x, shake.y, 0);
    shaker.current.rotation.z = shake.roll;
  });

  return (
    <group ref={shaker}>
      <BeanBody color={skin.bodyColor} opacity={opacity} rig={rig} />
      <Head skin={skin} expression={expression} opacity={opacity} rig={rig} />
      <Hands rig={rig} color={skin.handColor} opacity={opacity} />
      {hasCards && (
        <HeldCards
          rig={rig}
          count={cardCount}
          back={cardBack}
          readHover={() => readLive?.()?.hover ?? null}
        />
      )}
    </group>
  );
}
