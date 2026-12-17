import { useMemo, useState } from 'react';
import type { UnoCard, UnoColor } from '@cah/engine-uno';
import type { GameSession, UnoView } from '@cah/protocol';
import { isTypingTarget, useWindowKeys } from '@/shared/ui';
import { canStartChain, draftCards, followerIds } from './playDraft';
import {
  giftCountOf,
  nextPlayStep,
  remainingAfter,
  targetCardOf,
  targetNeedFor,
  type PlayChoices,
} from './playSteps';
import {
  canCallSun,
  canChallenge,
  catchTargetId,
  playableCardIds,
  targetsFor,
  turnActions,
} from './unoMatchView';

/**
 * Jogada sendo montada: as cartas escolhidas, o que já foi decidido e o passo atual. `chain` =
 * escolhendo as cartas que vão junto (Espelho/Sequência); `color` = cor do coringa; `target` =
 * alvo (troca de mão ou carta de pacote com alvo); `gift` = cartas do Presente de Grego.
 */
interface Draft {
  readonly ids: readonly string[];
  readonly step: 'chain' | 'color' | 'target' | 'gift';
  readonly choices: PlayChoices;
}

/**
 * Jogadas do jogador local no SUN: jogar (com a escolha de cor dos coringas, do alvo, dos
 * presentes e das cartas que vão junto), comprar, passar, gritar "SUN!", "Pegou!" e desafiar o
 * +4/+10. Cada ação só existe (não é `undefined`) quando faz sentido agora.
 * Atalhos: C compra, P passa, S grita "SUN!", D desafia, Esc desiste da jogada (RUV-7).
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

  function send(played: readonly UnoCard[], choices: PlayChoices) {
    const [lead, ...rest] = played;
    setDraft(null);
    if (!lead) return;
    session.send({
      game: 'uno',
      type: 'playCard',
      cardId: lead.id,
      ...(rest.length > 0 ? { chainIds: rest.map((card) => card.id) } : {}),
      ...(choices.color ? { color: choices.color } : {}),
      ...(choices.targetId ? { targetId: choices.targetId } : {}),
      ...(choices.giftIds && choices.giftIds.length > 0 ? { giftIds: [...choices.giftIds] } : {}),
    });
  }

  /** Abre a escolha que falta (cor, alvo ou presentes) ou envia a jogada. */
  function submit(played: readonly UnoCard[], choices: PlayChoices = {}) {
    const next = nextPlayStep(view, played, choices);
    if (next === 'ready') return send(played, choices);
    setDraft({ ids: played.map((card) => card.id), step: next, choices });
  }

  /** Junta uma escolha às já feitas e segue para o próximo passo. */
  function choose(extra: PlayChoices) {
    if (cards && draft) submit(cards, { ...draft.choices, ...extra });
  }

  /** Clique numa carta da mão: joga, começa uma jogada de várias cartas ou mexe nela. */
  function play(card: UnoCard) {
    if (chain) return toggleInChain(chain, card);
    if (!playableIds.has(card.id)) return;
    if (canStartChain(view, card)) return setDraft({ ids: [card.id], step: 'chain', choices: {} });
    submit([card]);
  }

  /** Carta já escolhida sai (com as que vinham depois dela); carta que pode vir em seguida entra. */
  function toggleInChain(current: readonly UnoCard[], card: UnoCard) {
    const ids = current.map((c) => c.id);
    const index = ids.indexOf(card.id);
    if (index === 0) return setDraft(null);
    if (index > 0) return setDraft({ ids: ids.slice(0, index), step: 'chain', choices: {} });
    if (followerIds(view, current).has(card.id)) {
      setDraft({ ids: [...ids, card.id], step: 'chain', choices: {} });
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
      if (step !== undefined && step !== 'chain') return;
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
    chooseColor: (color: UnoColor) => choose({ color }),
    /** A carta que pede um alvo (troca de mão ou carta de pacote), o efeito e quem pode ser. */
    targetRequest: step === 'target' && cards ? targetRequestOf(view, cards) : null,
    chooseTarget: (chosenId: string) => choose({ targetId: chosenId }),
    /** Presente de Grego: quantas cartas dar e de quais dá para escolher. */
    giftRequest:
      step === 'gift' && cards
        ? { count: giftCountOf(view, cards), options: remainingAfter(view, cards) }
        : null,
    chooseGifts: (giftIds: readonly string[]) => choose({ giftIds }),
    cancel,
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

function targetRequestOf(view: UnoView, cards: readonly UnoCard[]) {
  const target = targetCardOf(view, cards);
  return target ? { ...target, targets: targetsFor(view, targetNeedFor(view, cards)) } : null;
}
