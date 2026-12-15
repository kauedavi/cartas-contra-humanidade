import { useMemo, useState } from 'react';
import { isWild, type UnoCard, type UnoColor } from '@cah/engine-uno';
import type { GameSession, UnoView } from '@cah/protocol';
import { isTypingTarget, useWindowKeys } from '@/shared/ui';
import { canCallSun, catchTargetId, playableCardIds, turnActions } from './unoMatchView';

/**
 * Jogadas do jogador local no SUN: jogar (com a escolha de cor dos coringas), comprar, passar,
 * gritar "SUN!" e "Pegou!". Cada ação só existe (não é `undefined`) quando faz sentido agora.
 * Atalhos: C compra, P passa, S grita "SUN!" (RUV-7).
 */
export function useUnoPlay(session: GameSession, view: UnoView) {
  const [wildCardId, setWildCardId] = useState<string | null>(null);
  const playableIds = useMemo(() => playableCardIds(view), [view]);
  // Se a vez acabou (prazo, por exemplo) com a escolha de cor aberta, ela some sozinha.
  const wildCard =
    view.hand.find((card) => card.id === wildCardId && playableIds.has(card.id)) ?? null;
  const { canDraw, canPass } = turnActions(view);
  const targetId = catchTargetId(view);

  function play(card: UnoCard) {
    if (isWild(card)) return setWildCardId(card.id);
    session.send({ game: 'uno', type: 'playCard', cardId: card.id });
  }

  function chooseColor(color: UnoColor) {
    if (wildCard) session.send({ game: 'uno', type: 'playCard', cardId: wildCard.id, color });
    setWildCardId(null);
  }

  const draw = canDraw ? () => session.send({ game: 'uno', type: 'drawCard' }) : undefined;
  const pass = canPass ? () => session.send({ game: 'uno', type: 'passTurn' }) : undefined;
  const callSun = canCallSun(view)
    ? () => session.send({ game: 'uno', type: 'callLastCard' })
    : undefined;
  const catchLastCard = targetId
    ? () => session.send({ game: 'uno', type: 'catchLastCard', targetId })
    : undefined;

  useWindowKeys({
    onKeyDown(event) {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (wildCard || isTypingTarget(event.target)) return;
      const shortcuts: Record<string, (() => void) | undefined> = { c: draw, p: pass, s: callSun };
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
    draw,
    pass,
    callSun,
    catchTarget: targetId && catchLastCard ? { targetId, onCatch: catchLastCard } : null,
  };
}
