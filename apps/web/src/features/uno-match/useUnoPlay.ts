import { useMemo, useState } from 'react';
import { isWild, needsSwapTarget, type UnoCard, type UnoColor } from '@cah/engine-uno';
import type { GameSession, UnoView } from '@cah/protocol';
import { isTypingTarget, useWindowKeys } from '@/shared/ui';
import {
  canCallSun,
  canChallenge,
  catchTargetId,
  playableCardIds,
  turnActions,
} from './unoMatchView';

/**
 * Jogadas do jogador local no SUN: jogar (com a escolha de cor dos coringas e do alvo do 7),
 * comprar, passar, gritar "SUN!", "Pegou!" e desafiar o +4. Cada ação só existe (não é
 * `undefined`) quando faz sentido agora.
 * Atalhos: C compra, P passa, S grita "SUN!", D desafia o +4 (RUV-7).
 */
export function useUnoPlay(session: GameSession, view: UnoView) {
  const [wildCardId, setWildCardId] = useState<string | null>(null);
  const [swapCardId, setSwapCardId] = useState<string | null>(null);
  const playableIds = useMemo(() => playableCardIds(view), [view]);
  // Se a vez acabou (prazo, por exemplo) com uma escolha aberta, ela some sozinha.
  const pendingCard = (id: string | null) =>
    view.hand.find((card) => card.id === id && playableIds.has(card.id)) ?? null;
  const wildCard = pendingCard(wildCardId);
  const swapCard = pendingCard(swapCardId);
  const { canDraw, canPass } = turnActions(view);
  const targetId = catchTargetId(view);

  function play(card: UnoCard) {
    if (isWild(card)) return setWildCardId(card.id);
    if (needsSwapTarget(view.settings.houseRules, card)) return setSwapCardId(card.id);
    session.send({ game: 'uno', type: 'playCard', cardId: card.id });
  }

  function chooseColor(color: UnoColor) {
    if (wildCard) session.send({ game: 'uno', type: 'playCard', cardId: wildCard.id, color });
    setWildCardId(null);
  }

  function chooseTarget(swapWithId: string) {
    if (swapCard) {
      session.send({ game: 'uno', type: 'playCard', cardId: swapCard.id, targetId: swapWithId });
    }
    setSwapCardId(null);
  }

  const draw = canDraw ? () => session.send({ game: 'uno', type: 'drawCard' }) : undefined;
  const pass = canPass ? () => session.send({ game: 'uno', type: 'passTurn' }) : undefined;
  const callSun = canCallSun(view)
    ? () => session.send({ game: 'uno', type: 'callLastCard' })
    : undefined;
  const challenge = canChallenge(view)
    ? () => session.send({ game: 'uno', type: 'challengeDrawFour' })
    : undefined;
  const catchLastCard = targetId
    ? () => session.send({ game: 'uno', type: 'catchLastCard', targetId })
    : undefined;

  useWindowKeys({
    onKeyDown(event) {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (wildCard || swapCard || isTypingTarget(event.target)) return;
      const shortcuts: Record<string, (() => void) | undefined> = {
        c: draw,
        p: pass,
        s: callSun,
        d: challenge,
      };
      const shortcut = shortcuts[event.key.toLowerCase()];
      if (!shortcut) return;
      event.preventDefault();
      shortcut();
    },
  });

  return {
    playableIds,
    play,
    wildCard,
    chooseColor,
    cancelColor: () => setWildCardId(null),
    swapCard,
    chooseTarget,
    cancelTarget: () => setSwapCardId(null),
    draw,
    pass,
    callSun,
    challenge,
    catchTarget: targetId && catchLastCard ? { targetId, onCatch: catchLastCard } : null,
  };
}
