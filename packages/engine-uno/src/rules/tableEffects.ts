import { shuffle } from '@cah/game-kit';
import type { UnoCard } from '../cards';
import { withEffect, type UnoEffect } from '../effects';
import { METEOR_DRAW, SOLAR_TAX_HAND } from '../packRules';
import { isInHand, type PlayerId, type UnoPlayer } from '../players';
import type { ActionContext } from '../state';
import type { PlayedEffect, PreparedPlay } from './prepare';
import { addNotes, blockedByShield, drawFor, updateEffects, type Resolution } from './resolution';
import { seatsWalked } from './turn';

/** O efeito de uma carta sem alvo de pacote. */
export type TableHandler = (
  res: Resolution,
  effect: PlayedEffect,
  play: PreparedPlay,
  ctx: ActionContext,
) => Resolution;

/** Os outros jogadores da mão (mesmo quem caiu), na ordem da vez a partir de quem jogou. */
function othersInHand(res: Resolution, playerId: PlayerId): readonly UnoPlayer[] {
  const { state, turn } = res;
  const seats = seatsWalked(state, playerId, playerId, turn.direction);
  return seats.flatMap((id) => {
    const player = state.players.find((p) => p.id === id);
    return player && id !== playerId && isInHand(player) ? [player] : [];
  });
}

/** Cada um dos outros compra `countOf(ele)`; o Escudo Orbital protege só o dono. */
function othersDraw(
  res: Resolution,
  playerId: PlayerId,
  countOf: (player: UnoPlayer) => number,
  ctx: ActionContext,
): Resolution {
  return othersInHand(res, playerId).reduce((current, player) => {
    const count = countOf(player);
    if (count <= 0) return current;
    return blockedByShield(current, player.id) ?? drawFor(current, player.id, count, ctx);
  }, res);
}

/** Chuva de Meteoros: todos os outros compram 3 (não é acúmulo: ninguém responde). */
const meteorShower: TableHandler = (res, _effect, play, ctx) =>
  othersDraw(res, play.player.id, () => METEOR_DRAW, ctx);

/** Imposto Solar: os outros com menos de 4 cartas compram até ficar com 4. */
const solarTax: TableHandler = (res, _effect, play, ctx) =>
  othersDraw(res, play.player.id, (player) => SOLAR_TAX_HAND - player.hand.length, ctx);

/** Efeito que fica na mesa (renova o do mesmo tipo). */
const lasting =
  (effectOf: (effect: PlayedEffect, playerId: PlayerId) => UnoEffect): TableHandler =>
  (res, effect, play) =>
    updateEffects(res, (effects) => withEffect(effects, effectOf(effect, play.player.id)));

/**
 * Buraco Negro: junta as mãos de todos (mesmo de quem caiu), embaralha e redistribui em partes
 * iguais. As que sobram na divisão vão para os jogadores depois de quem jogou, nunca para ele.
 * Atravessa o Escudo Orbital. Todos precisam avisar "SUN!" de novo, e ninguém pode ser pego.
 */
const blackHole: TableHandler = (res, _effect, play, ctx) => {
  const { state } = res;
  const playerId = play.player.id;
  const seated = state.players.filter(isInHand);
  if (seated.length === 0) return res;
  const pool = shuffle(
    seated.flatMap((player) => player.hand),
    ctx.random,
  );
  const share = Math.floor(pool.length / seated.length);
  const leftover = pool.length - share * seated.length;
  const extraIds = new Set(
    othersInHand(res, playerId)
      .slice(0, leftover)
      .map((player) => player.id),
  );
  let rest: readonly UnoCard[] = pool;
  const players = state.players.map((player) => {
    if (!isInHand(player)) return player;
    const size = share + (extraIds.has(player.id) ? 1 : 0);
    const hand = rest.slice(0, size);
    rest = rest.slice(size);
    return { ...player, hand, calledLastCard: false };
  });
  // As mãos provisórias da migração (seção 4.4) deixam de existir: todas foram misturadas.
  return addNotes(
    { ...res, state: { ...state, players, placeholderHands: [] }, handsMixed: true },
    { kind: 'blackHole' },
  );
};

/** O que cada carta sem alvo dos pacotes faz quando fica na mesa (seção 2.7). */
export const TABLE_HANDLERS = {
  meteorShower,
  solarTax,
  blackHole,
  orbitalShield: lasting((_effect, playerId) => ({ kind: 'shield', playerId })),
  gravity: lasting((_effect, ownerId) => ({ kind: 'gravity', ownerId })),
  risingSun: lasting((effect, ownerId) => ({ kind: 'risingSun', ownerId, color: effect.color })),
  fullMoon: lasting((_effect, ownerId) => ({ kind: 'fullMoon', ownerId })),
  solarBlackout: lasting((_effect, ownerId) => ({ kind: 'blackout', ownerId })),
  constellation: lasting((effect, playerId) => ({
    kind: 'constellation',
    playerId,
    color: effect.color,
    progress: 0,
    isAwaiting: false,
  })),
} as const satisfies Readonly<Record<string, TableHandler>>;
