import { useMemo, useState } from 'react';
import {
  exchangeCardOf,
  isWild,
  needsSwapTarget,
  type UnoCard,
  type UnoColor,
} from '@cah/engine-uno';
import type { GameSession, UnoView } from '@cah/protocol';
import { isTypingTarget, useWindowKeys } from '@/shared/ui';
import { canStartChain, draftCards, followerIds } from './playDraft';
import {
  canCallSun,
  canChallenge,
  catchTargetId,
  playableCardIds,
  turnActions,
} from './unoMatchView';

/**
 * Jogada sendo montada: as cartas escolhidas e o que falta decidir. `chain` = escolhendo as
 * cartas que vão junto (Espelho/Sequência); `color` = cor do coringa; `target` = alvo da troca
 * de mão (7 ou Troca de Deck). A Troca de Deck passa pelas duas: primeiro a cor, depois o alvo.
 */
interface Draft {
  readonly ids: readonly string[];
  readonly step: 'chain' | 'color' | 'target';
  /** Cor já escolhida, guardada enquanto falta o alvo. */
  readonly color?: UnoColor;
}

/**
 * Jogadas do jogador local no SUN: jogar (com a escolha de cor dos coringas, do alvo da troca e das
 * cartas que vão junto), comprar, passar, gritar "SUN!", "Pegou!" e desafiar o +4. Cada ação
 * só existe (não é `undefined`) quando faz sentido agora.
 * Atalhos: C compra, P passa, S grita "SUN!", D desafia o +4, Esc desiste da jogada (RUV-7).
 */
export function useUnoPlay(session: GameSession, view: UnoView) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const playableIds = useMemo(() => playableCardIds(view), [view]);
  // Se a vez acabou (prazo, por exemplo) com uma escolha aberta, ela some sozinha.
  const cards = draft ? draftCards(view, draft.ids, playableIds) : null;
  const step = cards ? draft?.step : undefined;
  const chain = step === 'chain' ? cards : null;
  const { canDraw, canPass } = turnActions(view);
  const targetId = catchTargetId(view);
  const rules = view.settings.houseRules;

  function send(played: readonly UnoCard[], extra: { color?: UnoColor; targetId?: string } = {}) {
    const [lead, ...rest] = played;
    setDraft(null);
    if (!lead) return;
    session.send({
      game: 'uno',
      type: 'playCard',
      cardId: lead.id,
      ...(rest.length > 0 ? { chainIds: rest.map((card) => card.id) } : {}),
      ...extra,
    });
  }

  /** Abre a escolha que falta (cor ou alvo) ou envia a jogada. */
  function submit(played: readonly UnoCard[], color?: UnoColor) {
    const last = played.at(-1);
    const exchange = exchangeCardOf(rules, played);
    const ids = played.map((card) => card.id);
    if (color === undefined && last && isWild(last)) return setDraft({ ids, step: 'color' });
    if (exchange && needsSwapTarget(rules, exchange)) {
      return setDraft({ ids, step: 'target', ...(color ? { color } : {}) });
    }
    send(played, color ? { color } : {});
  }

  /** Clique numa carta da mão: joga, começa uma jogada de várias cartas ou mexe nela. */
  function play(card: UnoCard) {
    if (chain) return toggleInChain(chain, card);
    if (!playableIds.has(card.id)) return;
    if (canStartChain(view, card)) return setDraft({ ids: [card.id], step: 'chain' });
    submit([card]);
  }

  /** Carta já escolhida sai (com as que vinham depois dela); carta que pode vir em seguida entra. */
  function toggleInChain(current: readonly UnoCard[], card: UnoCard) {
    const ids = current.map((c) => c.id);
    const index = ids.indexOf(card.id);
    if (index === 0) return setDraft(null);
    if (index > 0) return setDraft({ ids: ids.slice(0, index), step: 'chain' });
    if (followerIds(view, current).has(card.id)) {
      setDraft({ ids: [...ids, card.id], step: 'chain' });
    }
  }

  const cancel = () => setDraft(null);
  const draw = canDraw ? () => session.send({ game: 'uno', type: 'drawCard' }) : undefined;
  const pass = canPass ? () => session.send({ game: 'uno', type: 'passTurn' }) : undefined;
  const callSun = canCallSun(view, chain?.length ?? 1)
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
      if (isTypingTarget(event.target)) return;
      if (chain && event.key === 'Escape') return cancel();
      if (step === 'color' || step === 'target') return;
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
    /** Na montagem de uma jogada: as cartas escolhidas e as que podem vir em seguida. */
    playableIds: chain ? chainCardIds(view, chain) : playableIds,
    play,
    /** Jogada de várias cartas em montagem (Espelho/Sequência), com as cartas na ordem. */
    chain: chain ? { cards: chain, onConfirm: () => submit(chain), onCancel: cancel } : null,
    /** O coringa (a última carta da jogada) esperando a cor. */
    wildCard: step === 'color' ? (cards?.at(-1) ?? null) : null,
    chooseColor: (color: UnoColor) => {
      if (cards) submit(cards, color);
    },
    cancelColor: cancel,
    /** O 7 ou a Troca de Deck (a carta da jogada que troca de mão) esperando o alvo da troca. */
    swapCard: step === 'target' && cards ? exchangeCardOf(rules, cards) : null,
    chooseTarget: (swapWithId: string) => {
      const color = draft?.color;
      if (cards) send(cards, { targetId: swapWithId, ...(color ? { color } : {}) });
    },
    cancelTarget: cancel,
    draw,
    pass,
    callSun,
    challenge,
    catchTarget: targetId && catchLastCard ? { targetId, onCatch: catchLastCard } : null,
  };
}

function chainCardIds(view: UnoView, chain: readonly UnoCard[]): ReadonlySet<string> {
  return new Set([...chain.map((card) => card.id), ...followerIds(view, chain)]);
}
