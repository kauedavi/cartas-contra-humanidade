import { DEFAULT_SKIN } from '@cah/customization';
import { UNO_MAX_DECK_SIZE } from '@cah/engine-uno';
import {
  DEFAULT_SETTINGS,
  MIN_WHITE_CARDS,
  applyAction,
  createGame,
  createSeededRandom,
  getPlayerView,
  type Deck,
  type GameAction,
  type GameState,
} from '@cah/engine';
import { describe, expect, it } from 'vitest';
import {
  PROTOCOL_VERSION,
  encodeMessage,
  parseClientMessage,
  parseHostMessage,
  type ClientMessage,
} from './messages';

const identity = { playerId: 'p1', token: 'segredo-com-16-caracteres', name: 'Ana' };

describe('mensagens do jogador', () => {
  it.each<ClientMessage>([
    { type: 'hello', identity },
    { type: 'hello', identity, hand: ['w1', 'w2'] },
    { type: 'intent', intent: { game: 'cah', type: 'playCards', cardIds: ['w1', 'w2'] } },
    { type: 'intent', intent: { game: 'cah', type: 'vote', answerIndex: 1 } },
    { type: 'intent', intent: { game: 'cah', type: 'rebootHand', cardIds: ['w1', 'w7'] } },
    { type: 'intent', intent: { game: 'cah', type: 'swapHand', cardIds: ['w1', 'w2', 'w3'] } },
    { type: 'intent', intent: { game: 'cah', type: 'revealNext' } },
    { type: 'intent', intent: { game: 'cah', type: 'chooseWinner', answerIndex: 2 } },
    { type: 'setSkin', skin: { ...DEFAULT_SKIN, hat: 'pirate' } },
    { type: 'presence', presence: { lookX: 0.5, lookY: -1, hands: 'holding', hover: 3 } },
    { type: 'chat', text: 'kkkkkk' },
    { type: 'emote', emote: 'middle-finger', aim: { yaw: -1.2, pitch: 0.3 } },
    { type: 'leave' },
  ])('aceita $type', (message) => {
    expect(parseClientMessage(encodeMessage(message))).toEqual({ ok: true, message });
  });

  it.each([
    ['sem versão', { type: 'leave' }],
    ['tipo desconhecido', { v: PROTOCOL_VERSION, type: 'hackear' }],
    ['token curto', { v: PROTOCOL_VERSION, type: 'hello', identity: { ...identity, token: 'x' } }],
    [
      'cartas demais',
      {
        v: PROTOCOL_VERSION,
        type: 'intent',
        intent: { game: 'cah', type: 'playCards', cardIds: ['1', '2', '3', '4'] },
      },
    ],
    [
      'troca de mais de 3 cartas',
      {
        v: PROTOCOL_VERSION,
        type: 'intent',
        intent: { game: 'cah', type: 'swapHand', cardIds: ['w1', 'w2', 'w3', 'w4'] },
      },
    ],
    [
      'troca sem cartas',
      {
        v: PROTOCOL_VERSION,
        type: 'intent',
        intent: { game: 'cah', type: 'rebootHand', cardIds: [] },
      },
    ],
    [
      'mão maior que o baralho do SUN na migração',
      {
        v: PROTOCOL_VERSION,
        type: 'hello',
        identity,
        hand: Array.from({ length: UNO_MAX_DECK_SIZE + 1 }, (_, i) => `w${i}`),
      },
    ],
    [
      'voto negativo',
      {
        v: PROTOCOL_VERSION,
        type: 'intent',
        intent: { game: 'cah', type: 'vote', answerIndex: -1 },
      },
    ],
    [
      'resposta negativa',
      {
        v: PROTOCOL_VERSION,
        type: 'intent',
        intent: { game: 'cah', type: 'chooseWinner', answerIndex: -1 },
      },
    ],
    [
      'skin com chapéu desconhecido',
      { v: PROTOCOL_VERSION, type: 'setSkin', skin: { ...DEFAULT_SKIN, hat: 'chapeu-hacker' } },
    ],
    [
      'presença fora do limite',
      {
        v: PROTOCOL_VERSION,
        type: 'presence',
        presence: { lookX: 2, lookY: 0, hands: 'holding', hover: null },
      },
    ],
    [
      'presença com estado de mãos desconhecido',
      {
        v: PROTOCOL_VERSION,
        type: 'presence',
        presence: { lookX: 0, lookY: 0, hands: 'dançando', hover: null },
      },
    ],
    ['chat vazio', { v: PROTOCOL_VERSION, type: 'chat', text: '' }],
    ['chat longo demais', { v: PROTOCOL_VERSION, type: 'chat', text: 'a'.repeat(201) }],
    [
      'emote desconhecido',
      { v: PROTOCOL_VERSION, type: 'emote', emote: 'dancinha', aim: { yaw: 0, pitch: 0 } },
    ],
    ['emote sem mira', { v: PROTOCOL_VERSION, type: 'emote', emote: 'wave' }],
    [
      'mira fora do limite',
      { v: PROTOCOL_VERSION, type: 'emote', emote: 'wave', aim: { yaw: 9, pitch: 0 } },
    ],
    [
      'intenção sem dizer o jogo',
      { v: PROTOCOL_VERSION, type: 'intent', intent: { type: 'revealNext' } },
    ],
    [
      'intenção de um jogo desconhecido',
      { v: PROTOCOL_VERSION, type: 'intent', intent: { game: 'xadrez', type: 'revealNext' } },
    ],
    ['não é objeto', 'olá'],
  ])('recusa mensagem inválida: %s', (_, data) => {
    expect(parseClientMessage(data)).toEqual({ ok: false, reason: 'invalid' });
  });

  it('identifica versão diferente do protocolo', () => {
    expect(parseClientMessage({ v: PROTOCOL_VERSION + 1, type: 'leave' })).toEqual({
      ok: false,
      reason: 'version-mismatch',
    });
  });
});

const chat = { id: 1, playerId: 'p1', name: 'Ana', text: 'oi', sentAt: 1000 };

describe('mensagens do anfitrião', () => {
  const deck: Deck = {
    id: 't',
    name: 'Teste',
    language: 'pt-BR',
    black: [{ id: 'b1', text: '___ e ___.', pick: 2 }],
    white: Array.from({ length: MIN_WHITE_CARDS }, (_, i) => ({
      id: `w${i}`,
      text: `Resposta ${i}`,
    })),
  };
  const ctx = { now: 1000, random: createSeededRandom(1) };
  /** A visão como o anfitrião a envia: a do motor, marcada com o jogo da sala. */
  const cahView = (state: GameState, playerId: string) => ({
    ...getPlayerView(state, playerId),
    game: 'cah' as const,
  });
  const run = (state: GameState, action: GameAction) => {
    const result = applyAction(state, action, ctx);
    if (!result.ok) throw new Error(result.error);
    return result.state;
  };

  it('aceita a visão real produzida pelo motor', () => {
    let state = createGame([deck]);
    for (const name of ['Ana', 'Bia', 'Caio']) {
      state = run(state, { type: 'addPlayer', playerId: name, name });
    }
    state = run(state, { type: 'startGame' });

    const message = { type: 'state' as const, view: cahView(state, 'Ana'), hostNow: 1000 };
    expect(parseHostMessage(encodeMessage(message))).toEqual({ ok: true, message });
  });

  it('aceita a visão da votação e do resultado em "Deus Está Morto"', () => {
    let state = createGame([deck], { ...DEFAULT_SETTINGS, ruleStyle: 'godIsDead' });
    for (const name of ['Ana', 'Bia', 'Caio']) {
      state = run(state, { type: 'addPlayer', playerId: name, name });
    }
    state = run(state, { type: 'startGame' });
    for (const playerId of ['Ana', 'Bia', 'Caio']) {
      const hand = state.players.find((p) => p.id === playerId)?.hand ?? [];
      state = run(state, {
        type: 'playCards',
        playerId,
        cardIds: hand.slice(0, 2).map((c) => c.id),
      });
    }
    const judging = { type: 'state' as const, view: cahView(state, 'Ana'), hostNow: 1 };
    expect(parseHostMessage(encodeMessage(judging))).toEqual({ ok: true, message: judging });

    for (const playerId of ['Ana', 'Bia', 'Caio']) {
      const { phase } = state;
      if (phase.kind !== 'judging') break;
      const target = phase.order.findIndex((id) => id !== playerId);
      state = run(state, { type: 'vote', playerId, answerIndex: target });
    }
    const result = { type: 'state' as const, view: cahView(state, 'Ana'), hostNow: 2 };
    expect(result.view.phase.kind).toBe('roundOver');
    expect(parseHostMessage(encodeMessage(result))).toEqual({ ok: true, message: result });
  });

  it('aceita pacotes desativados nas regras e recusa lista inválida', () => {
    const view = cahView(createGame([deck]), 'Ana');
    const withDecks = (excludedDeckIds: unknown) => ({
      v: PROTOCOL_VERSION,
      type: 'state',
      view: { ...view, settings: { ...view.settings, excludedDeckIds } },
      hostNow: 0,
    });
    expect(parseHostMessage(withDecks(['caixa-azul'])).ok).toBe(true);
    for (const invalid of [undefined, [''], [42], Array.from({ length: 65 }, (_, i) => `p${i}`)]) {
      expect(parseHostMessage(withDecks(invalid))).toEqual({ ok: false, reason: 'invalid' });
    }
  });

  it('aceita o "Trocar cartas" com intervalo de 1 a 3 rodadas e recusa outros valores', () => {
    const view = cahView(createGame([deck]), 'Ana');
    const withHandSwap = (handSwap: unknown) => ({
      v: PROTOCOL_VERSION,
      type: 'state',
      view: {
        ...view,
        settings: { ...view.settings, houseRules: { ...view.settings.houseRules, handSwap } },
      },
      hostNow: 0,
    });
    expect(parseHostMessage(withHandSwap({ enabled: true, everyRounds: 3 })).ok).toBe(true);
    for (const invalid of [
      undefined,
      { enabled: true, everyRounds: 0 },
      { enabled: true, everyRounds: 4 },
      { enabled: 'sim', everyRounds: 1 },
    ]) {
      expect(parseHostMessage(withHandSwap(invalid))).toEqual({ ok: false, reason: 'invalid' });
    }
  });

  it('recusa welcome sem dizer quem é o anfitrião', () => {
    const data = { v: PROTOCOL_VERSION, type: 'welcome', playerId: 'p1', game: 'cah' };
    expect(parseHostMessage(data)).toEqual({ ok: false, reason: 'invalid' });
  });

  it('recusa welcome sem o jogo da sala ou com um jogo desconhecido', () => {
    const welcome = { v: PROTOCOL_VERSION, type: 'welcome', playerId: 'p1', hostId: 'h1' };
    expect(parseHostMessage(welcome)).toEqual({ ok: false, reason: 'invalid' });
    expect(parseHostMessage({ ...welcome, game: 'xadrez' })).toEqual({
      ok: false,
      reason: 'invalid',
    });
  });

  it('recusa visão sem o jogo da sala', () => {
    const view = getPlayerView(createGame([deck]), 'Ana'); // a do motor, sem o campo `game`
    const data = { v: PROTOCOL_VERSION, type: 'state', view, hostNow: 0 };
    expect(parseHostMessage(data)).toEqual({ ok: false, reason: 'invalid' });
  });

  it('recusa visão adulterada', () => {
    const data = { v: PROTOCOL_VERSION, type: 'state', view: { playerId: 'p1' }, hostNow: 0 };
    expect(parseHostMessage(data)).toEqual({ ok: false, reason: 'invalid' });
  });

  it('aceita rejeição e erro de jogada', () => {
    for (const message of [
      { type: 'rejected' as const, reason: 'room-full' as const },
      { type: 'intentRejected' as const, error: 'not-czar' as const },
      { type: 'welcome' as const, playerId: 'p1', hostId: 'h1', game: 'cah' as const },
      { type: 'skin' as const, playerId: 'p1', skin: DEFAULT_SKIN },
      {
        type: 'presence' as const,
        playerId: 'p1',
        presence: { lookX: 0, lookY: 0, hands: 'resting' as const, hover: null },
      },
      { type: 'chat' as const, message: chat },
      { type: 'chatHistory' as const, messages: [chat] },
      {
        type: 'emote' as const,
        playerId: 'p1',
        emote: 'face-laugh' as const,
        aim: { yaw: 0.5, pitch: -0.2 },
      },
    ]) {
      expect(parseHostMessage(encodeMessage(message))).toEqual({ ok: true, message });
    }
  });

  it('recusa histórico de chat com mensagem sem autor', () => {
    const data = {
      v: PROTOCOL_VERSION,
      type: 'chatHistory',
      messages: [{ ...chat, playerId: '' }],
    };
    expect(parseHostMessage(data)).toEqual({ ok: false, reason: 'invalid' });
  });
});
