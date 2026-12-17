import { shuffle, type Pile, type RandomSource } from '@cah/game-kit';
import type { UnoCard } from '../cards';
import { withEffect, type UnoEffect } from '../effects';
import {
  DUEL_PENALTY,
  FREEZE_TURNS,
  HEIST_SIZE,
  SATELLITE_TURNS,
  TELESCOPE_MS,
} from '../packRules';
import { findPlayer, type PlayerId } from '../players';
import type { ActionContext } from '../state';
import { drawKeepingTop } from './deck';
import type { PreparedPlay } from './prepare';
import { addNotes, blockedByShield, drawFor, updateEffects, type Resolution } from './resolution';

/** O efeito de uma carta com alvo, já com o alvo conferido (`targetId`). */
export type TargetHandler = (
  res: Resolution,
  play: PreparedPlay,
  targetId: PlayerId,
  ctx: ActionContext,
) => Resolution;

/** Um ataque: o Escudo Orbital do alvo o bloqueia (e se gasta); senão, o efeito fica no alvo. */
const attack =
  (effectOf: (targetId: PlayerId) => UnoEffect): TargetHandler =>
  (res, _play, targetId) =>
    blockedByShield(res, targetId) ??
    updateEffects(res, (effects) => withEffect(effects, effectOf(targetId)));

/** Assalto: pega até 2 cartas sorteadas do alvo, sem nunca deixá-lo sem cartas. */
const heist: TargetHandler = (res, play, targetId, ctx) => {
  const blocked = blockedByShield(res, targetId);
  if (blocked) return blocked;
  const target = findPlayer(res.state.players, targetId);
  if (!target) return res;
  const count = Math.max(0, Math.min(HEIST_SIZE, target.hand.length - 1));
  const stolen = shuffle(target.hand, ctx.random).slice(0, count);
  return addNotes(moveCards(res, stolen, targetId, play.player.id), {
    kind: 'stole',
    count: stolen.length,
  });
};

/** Presente de Grego: as cartas escolhidas vão para o alvo (o escudo não protege de presentes). */
const gift: TargetHandler = (res, play, targetId) => {
  const giver = findPlayer(res.state.players, play.player.id);
  const gifts = play.gifts.filter((card) => giver?.hand.some((c) => c.id === card.id));
  return addNotes(moveCards(res, gifts, play.player.id, targetId), {
    kind: 'gave',
    count: gifts.length,
  });
};

/** Passa `cards` da mão de `fromId` para a de `toId` (quem recebe perde o "SUN!" avisado). */
function moveCards(
  res: Resolution,
  cards: readonly UnoCard[],
  fromId: PlayerId,
  toId: PlayerId,
): Resolution {
  if (cards.length === 0) return res;
  const ids = new Set(cards.map((card) => card.id));
  const players = res.state.players.map((player) => {
    if (player.id === fromId) return { ...player, hand: player.hand.filter((c) => !ids.has(c.id)) };
    if (player.id !== toId) return player;
    return { ...player, hand: [...player.hand, ...cards], calledLastCard: false };
  });
  return { ...res, state: { ...res.state, players } };
}

/** Telescópio: só quem jogou vê a mão do alvo, por 10 segundos. */
const telescope: TargetHandler = (res, play, targetId, ctx) =>
  updateEffects(res, (effects) =>
    withEffect(effects, {
      kind: 'peek',
      viewerId: play.player.id,
      playerId: targetId,
      until: ctx.now + TELESCOPE_MS,
    }),
  );

/** Mão Aberta: a mão do alvo fica à vista de todos durante a volta de quem jogou. */
const openHand: TargetHandler = (res, play, targetId) =>
  updateEffects(res, (effects) =>
    withEffect(effects, { kind: 'openHand', playerId: targetId, ownerId: play.player.id }),
  );

/** Cometa: vai para o alvo (sai de quem o tinha: só há um Cometa na mesa). */
const comet = attack((playerId) => ({ kind: 'comet', playerId }));

/**
 * Duelo: quem jogou e o alvo viram cartas do monte até sair um número; o menor compra 5 (empate:
 * ninguém). As cartas viradas aparecem para todos e vão para baixo do descarte, sem efeito.
 */
const duel: TargetHandler = (res, play, targetId, ctx) => {
  const mine = flipUntilNumber(res.state.pile, ctx.random);
  const theirs = flipUntilNumber(mine.pile, ctx.random);
  const flipped = [...mine.cards, ...theirs.cards];
  const pile: Pile<UnoCard> = {
    drawPile: theirs.pile.drawPile,
    discardPile: [...flipped, ...theirs.pile.discardPile],
  };
  const loserId = duelLoser(play.player.id, mine.cards, targetId, theirs.cards);
  const noted = addNotes(
    { ...res, state: { ...res.state, pile } },
    {
      kind: 'duel',
      flips: [
        { playerId: play.player.id, cards: mine.cards },
        { playerId: targetId, cards: theirs.cards },
      ],
      loserId,
    },
  );
  return loserId === null ? noted : drawFor(noted, loserId, DUEL_PENALTY, ctx);
};

function flipUntilNumber(
  pile: Pile<UnoCard>,
  random: RandomSource,
): { readonly pile: Pile<UnoCard>; readonly cards: readonly UnoCard[] } {
  let current = pile;
  const cards: UnoCard[] = [];
  for (;;) {
    const drawn = drawKeepingTop(current, 1, random);
    const [card] = drawn.cards;
    if (!card) return { pile: current, cards };
    current = drawn.pile;
    cards.push(card);
    if (card.kind === 'number') return { pile: current, cards };
  }
}

/** Quem tirou o número menor; `null` no empate (ou se o monte acabou sem números). */
function duelLoser(
  playerId: PlayerId,
  mine: readonly UnoCard[],
  targetId: PlayerId,
  theirs: readonly UnoCard[],
): PlayerId | null {
  const a = mine.at(-1);
  const b = theirs.at(-1);
  if (a?.kind !== 'number' || b?.kind !== 'number' || a.value === b.value) return null;
  return a.value < b.value ? playerId : targetId;
}

/** O que cada carta com alvo faz (seção 2.7). */
export const TARGET_HANDLERS = {
  heist,
  gift,
  telescope,
  crosshair: attack((playerId) => ({ kind: 'marked', playerId })),
  freeze: attack((playerId) => ({ kind: 'frozen', playerId, turns: FREEZE_TURNS })),
  duel,
  openHand,
  satellite: attack((playerId) => ({ kind: 'satellite', playerId, turns: SATELLITE_TURNS })),
  comet,
} as const satisfies Readonly<Record<string, TargetHandler>>;
