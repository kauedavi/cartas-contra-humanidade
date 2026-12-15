import { describe, expect, it } from 'vitest';
import { createSeededRandom } from '@cah/game-kit';
import { getPlayerView } from '../views';
import {
  TEST_DECK,
  act,
  countCards,
  currentRound,
  handOf,
  lobbyWith,
  playAll,
  playRound,
  startedGame,
} from '../testing/fixtures';
import { restoreGame } from './restore';

const random = createSeededRandom(7);

describe('migração de anfitrião: restaurar a partida', () => {
  const game = playRound(startedGame(4, { pointsToWin: 5 }));
  const newHost = 'p2';
  const restored = restoreGame([TEST_DECK], getPlayerView(game, newHost), random);

  it('mantém jogadores, placar e regras; só o novo anfitrião fica conectado', () => {
    expect(restored.settings).toEqual(game.settings);
    expect(restored.players.map((p) => [p.id, p.score])).toEqual(
      game.players.map((p) => [p.id, p.score]),
    );
    expect(restored.players.filter((p) => p.connected).map((p) => p.id)).toEqual([newHost]);
  });

  it('mantém a rodada da última troca de cartas, para ninguém pular o intervalo', () => {
    const handSwap = { enabled: true, everyRounds: 2 } as const;
    const settings = { houseRules: { rebootTheUniverse: false, handSwap } };
    const start = startedGame(4, settings);
    const cardIds = handOf(start, 'p3')
      .slice(0, 2)
      .map((c) => c.id);
    const swapped = act(start, { type: 'swapHand', playerId: 'p3', cardIds });
    const state = restoreGame([TEST_DECK], getPlayerView(swapped, newHost), random);
    expect(state.players.find((p) => p.id === 'p3')?.lastHandSwapRound).toBe(1);
  });

  it('preserva a mão do novo anfitrião e refaz o baralho sem ela', () => {
    expect(handOf(restored, newHost)).toEqual(handOf(game, newHost));
    expect(countCards(restored)).toEqual({
      black: TEST_DECK.black.length,
      white: TEST_DECK.white.length,
    });
  });

  it('volta a usar todos os pacotes se a seleção recebida não existe aqui', () => {
    const view = getPlayerView(game, newHost);
    const unknown = { ...view, settings: { ...view.settings, excludedDeckIds: ['inventado'] } };
    expect(restoreGame([TEST_DECK], unknown, random).settings.excludedDeckIds).toEqual([]);
  });

  it('espera os jogadores voltarem e recomeça com uma rodada nova', () => {
    expect(restored.phase.kind).toBe('waitingForPlayers');
    const back = ['p1', 'p3'].reduce(
      (state, playerId) => act(state, { type: 'setConnected', playerId, connected: true }),
      restored,
    );
    expect(back.phase.kind).toBe('playing');
    expect(currentRound(back).number).toBe(currentRound(game).number + 1);
  });

  it('partida que já tinha acabado volta para o lobby com o placar zerado', () => {
    const lobby = restoreGame([TEST_DECK], getPlayerView(lobbyWith(3), 'p1'), random);
    expect(lobby.phase.kind).toBe('lobby');
    expect(lobby.players).toHaveLength(3);
  });

  it('devolve a mão de quem volta (o anfitrião restaura antes de marcar a volta)', () => {
    const before = handOf(game, 'p1');
    const state = ['p1', 'p3'].reduce((current, playerId) => {
      const cardIds = handOf(game, playerId).map((c) => c.id);
      const withHand = act(current, { type: 'restoreHand', playerId, cardIds });
      return act(withHand, { type: 'setConnected', playerId, connected: true });
    }, restored);

    expect(state.phase.kind).toBe('playing');
    expect(handOf(state, 'p1')).toEqual(before);
    expect(handOf(state, 'p3')).toEqual(handOf(game, 'p3'));
    expect(countCards(state)).toEqual(countCards(restored));
  });

  it('se o jogador já tinha recebido cartas, elas voltam para o monte', () => {
    const dealt = act(act(restored, { type: 'setConnected', playerId: 'p1', connected: true }), {
      type: 'setConnected',
      playerId: 'p3',
      connected: true,
    });
    const before = handOf(game, 'p1').map((c) => c.id);
    const state = act(dealt, { type: 'restoreHand', playerId: 'p1', cardIds: before });
    expect(handOf(state, 'p1')).toHaveLength(10);
    expect(countCards(state)).toEqual(countCards(dealt));
  });

  it('não entrega cartas que estão na mão de outro jogador', () => {
    const stolen = handOf(restored, newHost).map((c) => c.id);
    const state = act(restored, { type: 'restoreHand', playerId: 'p1', cardIds: stolen });
    expect(handOf(state, 'p1')).toEqual([]);
    expect(handOf(state, newHost)).toEqual(handOf(restored, newHost));
  });

  it('com a mão desconhecida, o jogador recebe cartas novas normalmente', () => {
    const judging = playAll(startedGame(3));
    const view = getPlayerView(judging, 'p1');
    const state = restoreGame([TEST_DECK], view, random);
    const back = ['p2', 'p3'].reduce(
      (current, playerId) => act(current, { type: 'setConnected', playerId, connected: true }),
      state,
    );
    expect(back.players.every((p) => p.hand.length === 10)).toBe(true);
  });
});
