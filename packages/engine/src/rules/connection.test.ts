import { describe, expect, it } from 'vitest';
import { HAND_SIZE } from '../settings';
import {
  act,
  countCards,
  currentRound,
  expectError,
  handOf,
  playAll,
  playRound,
  revealAll,
  startedGame,
} from '../testing/fixtures';

const game = startedGame(4);
const round = currentRound(game);
const [first, second, third] = round.participants as [string, string, string];

const play = (state: typeof game, playerId: string) =>
  act(state, { type: 'playCards', playerId, cardIds: [handOf(state, playerId)[0]!.id] });

describe('queda de conexão', () => {
  it('mantém mão e pontos de quem caiu', () => {
    const state = act(game, { type: 'setConnected', playerId: first, connected: false });
    expect(handOf(state, first)).toEqual(handOf(game, first));
    expect(state.players.find((p) => p.id === first)?.connected).toBe(false);
  });

  it('não espera quem caiu: se os outros já jogaram, abre o julgamento', () => {
    const state = play(play(game, second), third);
    expect(state.phase.kind).toBe('playing');
    const after = act(state, { type: 'setConnected', playerId: first, connected: false });
    expect(after.phase.kind).toBe('judging');
  });

  it('se o Czar cai, a rodada recomeça com outro Czar e as cartas voltam para a mão', () => {
    const played = play(game, first);
    const state = act(played, { type: 'setConnected', playerId: round.czarId!, connected: false });

    expect(state.phase.kind).toBe('playing');
    expect(currentRound(state).czarId!).not.toBe(round.czarId!);
    expect(currentRound(state).submissions).toHaveLength(0);
    expect(handOf(state, first)).toHaveLength(HAND_SIZE);
    expect(countCards(state)).toEqual(countCards(game));
  });

  it('com menos de 3 conectados, espera por jogadores e volta quando alguém reconecta', () => {
    let state = startedGame(3);
    const czar = currentRound(state).czarId!;
    state = act(state, { type: 'setConnected', playerId: czar, connected: false });
    expect(state.phase.kind).toBe('waitingForPlayers');

    state = act(state, { type: 'setConnected', playerId: czar, connected: true });
    expect(state.phase.kind).toBe('playing');
  });

  it('quem reconecta durante a rodada ainda pode jogar', () => {
    let state = act(game, { type: 'setConnected', playerId: first, connected: false });
    state = act(state, { type: 'setConnected', playerId: first, connected: true });
    state = play(state, first);
    expect(currentRound(state).submissions.map((s) => s.playerId)).toContain(first);
  });

  it('recusa jogador desconhecido', () => {
    expectError(
      game,
      { type: 'setConnected', playerId: 'x', connected: false },
      'player-not-found',
    );
  });
});

describe('entrada no meio da partida', () => {
  it('quem entra espera a rodada acabar e então recebe a mão', () => {
    let state = act(game, { type: 'addPlayer', playerId: 'novo', name: 'Novato' });
    expect(state.players.find((p) => p.id === 'novo')).toMatchObject({ status: 'waiting' });
    expect(round.participants).not.toContain('novo');

    state = act(playRound(state), { type: 'startNextRound' });
    const novo = state.players.find((p) => p.id === 'novo');
    expect(novo).toMatchObject({ status: 'active' });
    expect(novo?.hand).toHaveLength(HAND_SIZE);
  });
});

describe('saída definitiva', () => {
  it('remove o jogador e descarta as cartas dele, sem perder nenhuma carta', () => {
    const played = play(game, first);
    const state = act(played, { type: 'removePlayer', playerId: first });

    expect(state.players.map((p) => p.id)).not.toContain(first);
    expect(currentRound(state).submissions).toHaveLength(0);
    expect(countCards(state)).toEqual(countCards(game));
  });

  it('durante o julgamento, retira a resposta e ajusta as reveladas', () => {
    const judging = revealAll(playAll(game));
    const state = act(judging, { type: 'removePlayer', playerId: first });
    expect(state.phase).toMatchObject({ kind: 'judging', revealedCount: 2 });
    if (state.phase.kind === 'judging') expect(state.phase.order).not.toContain(first);
  });

  it('no lobby, só remove', () => {
    const lobby = act(game, { type: 'resetToLobby' });
    const state = act(lobby, { type: 'removePlayer', playerId: first });
    expect(state.players).toHaveLength(3);
  });
});
