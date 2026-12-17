import { createSeededRandom } from '@cah/engine';
import {
  DEFAULT_UNO_SETTINGS,
  FREEZE_TURNS,
  GIFT_SIZE,
  MAX_DRAW_PENALTY,
  UNO_MAX_DECK_SIZE,
  applyUnoAction,
  createUnoDeck,
  createUnoGame,
  getUnoPlayerView,
  type UnoAction,
  type UnoGameState,
  type UnoSettings,
} from '@cah/engine-uno';
import { describe, expect, it } from 'vitest';
import {
  PROTOCOL_VERSION,
  encodeMessage,
  parseClientMessage,
  parseHostMessage,
  type ClientMessage,
} from './messages';
import type { UnoView } from './schemas/uno';

const identity = { playerId: 'p1', token: 'segredo-com-16-caracteres', name: 'Ana' };
const ctx = { now: 1000, random: createSeededRandom(3) };

function run(state: UnoGameState, action: UnoAction): UnoGameState {
  const result = applyUnoAction(state, action, ctx);
  if (!result.ok) throw new Error(result.error);
  return result.state;
}

/** A visão como o anfitrião a envia: a do motor, marcada com o jogo da sala. */
const unoView = (state: UnoGameState, playerId: string): UnoView => ({
  ...getUnoPlayerView(state, playerId),
  game: 'uno',
});

const ALL_PACKS = { eclipse: true, supernova: true, orbit: true };
const WITH_PACKS: UnoSettings = { ...DEFAULT_UNO_SETTINGS, packs: ALL_PACKS };

function startedGame(settings = DEFAULT_UNO_SETTINGS): UnoGameState {
  let state = createUnoGame(settings);
  for (const name of ['Ana', 'Bia', 'Caio']) {
    state = run(state, { type: 'addPlayer', playerId: name, name });
  }
  return run(state, { type: 'startGame' });
}

const stateMessage = (view: unknown) => ({ v: PROTOCOL_VERSION, type: 'state', view, hostNow: 0 });

describe('jogadas do SUN', () => {
  it.each<ClientMessage>([
    { type: 'intent', intent: { game: 'uno', type: 'playCard', cardId: 'pink-7-a' } },
    { type: 'intent', intent: { game: 'uno', type: 'playCard', cardId: 'wild-a', color: 'cyan' } },
    {
      type: 'intent',
      intent: {
        game: 'uno',
        type: 'playCard',
        cardId: 'deckSwap-a',
        color: 'purple',
        targetId: 'p2',
      },
    },
    { type: 'intent', intent: { game: 'uno', type: 'drawCard' } },
    { type: 'intent', intent: { game: 'uno', type: 'passTurn' } },
    { type: 'intent', intent: { game: 'uno', type: 'callLastCard' } },
    { type: 'intent', intent: { game: 'uno', type: 'catchLastCard', targetId: 'p2' } },
    {
      type: 'intent',
      intent: { game: 'uno', type: 'playCard', cardId: 'cyan-7-a', targetId: 'p3' },
    },
    { type: 'intent', intent: { game: 'uno', type: 'challengeDrawFour' } },
    {
      type: 'intent',
      intent: { game: 'uno', type: 'playCard', cardId: 'pink-9-a', chainIds: ['pink-9-b'] },
    },
    {
      type: 'intent',
      intent: {
        game: 'uno',
        type: 'playCard',
        cardId: 'eclipse-gift-pink',
        targetId: 'p2',
        giftIds: ['pink-1-a', 'cyan-2-a'],
      },
    },
  ])('aceita $intent.type', (message) => {
    expect(parseClientMessage(encodeMessage(message))).toEqual({ ok: true, message });
  });

  it.each([
    ['cor que não existe', { game: 'uno', type: 'playCard', cardId: 'wild-a', color: 'red' }],
    ['carta sem id', { game: 'uno', type: 'playCard' }],
    ['"Pegou!" sem dizer quem', { game: 'uno', type: 'catchLastCard' }],
    ['alvo da troca vazio', { game: 'uno', type: 'playCard', cardId: 'cyan-7-a', targetId: '' }],
    [
      'cartas junto que não são lista',
      { game: 'uno', type: 'playCard', cardId: 'a', chainIds: 'b' },
    ],
    [
      'cartas junto além do maior baralho',
      {
        game: 'uno',
        type: 'playCard',
        cardId: 'a',
        chainIds: Array(UNO_MAX_DECK_SIZE + 1).fill('b'),
      },
    ],
    [
      'presentes demais',
      {
        game: 'uno',
        type: 'playCard',
        cardId: 'eclipse-gift-pink',
        targetId: 'p2',
        giftIds: Array(GIFT_SIZE + 1).fill('b'),
      },
    ],
    ['fim do Telescópio pedido por um jogador', { game: 'uno', type: 'expireEffects' }],
    ['jogada do CAH marcada como SUN', { game: 'uno', type: 'revealNext' }],
    ['jogada do SUN marcada como CAH', { game: 'cah', type: 'drawCard' }],
  ])('recusa jogada inválida: %s', (_, intent) => {
    const data = { v: PROTOCOL_VERSION, type: 'intent', intent };
    expect(parseClientMessage(data)).toEqual({ ok: false, reason: 'invalid' });
  });

  it('aceita no hello uma mão do tamanho do maior baralho, mas não maior', () => {
    const ids = createUnoDeck(ALL_PACKS).map((card) => card.id);
    const hello = (hand: string[]) => ({ v: PROTOCOL_VERSION, type: 'hello', identity, hand });
    expect(parseClientMessage(hello(ids)).ok).toBe(true);
    expect(parseClientMessage(hello([...ids, 'extra']))).toEqual({ ok: false, reason: 'invalid' });
  });
});

describe('visão do SUN', () => {
  it('aceita a visão real do motor no lobby e durante a vez', () => {
    const lobby = createUnoGame();
    for (const view of [unoView(lobby, 'Ana'), unoView(startedGame(), 'Ana')]) {
      const message = { type: 'state' as const, view, hostNow: 1000 };
      expect(parseHostMessage(encodeMessage(message))).toEqual({ ok: true, message });
    }
  });

  it('aceita a Troca de Deck na mão', () => {
    const view = unoView(startedGame(), 'Ana');
    const swap = createUnoDeck().find((card) => card.kind === 'deckSwap');
    const message = { type: 'state' as const, view: { ...view, hand: [swap!] }, hostNow: 0 };
    expect(parseHostMessage(encodeMessage(message))).toEqual({ ok: true, message });
  });

  it('aceita a última jogada com as cartas', () => {
    const view = unoView(startedGame(), 'Ana');
    if (view.phase.kind !== 'turn') throw new Error('fase inesperada');
    const lastPlay = { playedBy: 'Bia', cards: [view.phase.topCard] };
    const message = {
      type: 'state' as const,
      hostNow: 0,
      view: { ...view, phase: { ...view.phase, lastPlay } },
    };
    expect(parseHostMessage(encodeMessage(message))).toEqual({ ok: true, message });
  });

  it('aceita o fim da mão com as cartas que sobraram', () => {
    const view = unoView(startedGame(), 'Ana');
    if (view.phase.kind !== 'turn') throw new Error('fase inesperada');
    const message = {
      type: 'state' as const,
      hostNow: 0,
      view: {
        ...view,
        phase: {
          kind: 'handOver' as const,
          winnerId: 'Ana',
          points: 42,
          cometHolderId: 'Caio',
          topCard: view.phase.topCard,
          hands: [{ playerId: 'Bia', cards: view.hand }],
        },
      },
    };
    expect(parseHostMessage(encodeMessage(message))).toEqual({ ok: true, message });
  });

  it('aceita cartas dos pacotes, efeitos na mesa, mãos à vista e as anotações da jogada', () => {
    const view = unoView(startedGame(WITH_PACKS), 'Ana');
    if (view.phase.kind !== 'turn') throw new Error('fase inesperada');
    const top = view.phase.topCard;
    const packCards = createUnoDeck(ALL_PACKS).filter((card) => card.id.startsWith('orbit-'));
    const phase: UnoView['phase'] = {
      ...view.phase,
      color: null,
      drawPenalty: 12,
      penaltyFloor: 6,
      penaltyFrom: 'Bia',
      topEffect: 'drawSix',
      effects: [
        { kind: 'frozen', playerId: 'Bia', turns: FREEZE_TURNS },
        { kind: 'shield', playerId: 'Ana' },
        { kind: 'blackout', ownerId: 'Caio' },
        { kind: 'constellation', playerId: 'Ana', color: 'pink', progress: 2, isAwaiting: true },
      ],
      revealedHands: [{ playerId: 'Bia', cards: packCards }],
      peek: { playerId: 'Caio', cards: view.hand, until: 5000 },
      miss: { playerId: 'Bia', card: top },
      lastPlay: {
        playedBy: 'Caio',
        cards: [top],
        targetId: 'Bia',
        notes: [
          { kind: 'drew', playerId: 'Bia', count: 5 },
          {
            kind: 'duel',
            flips: [
              { playerId: 'Caio', cards: [top] },
              { playerId: 'Bia', cards: [top] },
            ],
            loserId: 'Bia',
          },
          { kind: 'echoed', cardKind: null },
          { kind: 'comet', playerId: null },
          { kind: 'blackHole' },
        ],
      },
    };
    const message = {
      type: 'state' as const,
      hostNow: 0,
      view: { ...view, hand: packCards, phase },
    };
    expect(parseHostMessage(encodeMessage(message))).toEqual({ ok: true, message });
  });

  it.each<[string, (view: UnoView) => unknown]>([
    [
      'número fora de 0 a 9',
      (v) => ({ ...v, hand: [{ id: 'x', kind: 'number', color: 'pink', value: 10 }] }),
    ],
    ['carta de ação sem cor', (v) => ({ ...v, hand: [{ id: 'x', kind: 'skip' }] })],
    ['tipo de carta que não existe', (v) => ({ ...v, hand: [{ id: 'x', kind: 'handSteal' }] })],
    ['cor que não existe', (v) => ({ ...v, hand: [{ id: 'x', kind: 'reverse', color: 'red' }] })],
    [
      'mão maior que o maior baralho',
      (v) => ({ ...v, hand: Array(UNO_MAX_DECK_SIZE + 1).fill(v.hand[0]) }),
    ],
    ['sentido inválido', (v) => ({ ...v, phase: { ...v.phase, direction: 2 } })],
    [
      'regras da casa de antes da versão 12',
      (v) => ({
        ...v,
        settings: { ...v.settings, houseRules: { stacking: true, drawUntilPlayable: true } },
      }),
    ],
    [
      'regras da casa de antes da versão 13 (sem Espelho e Sequência)',
      (v) => {
        const { stacking, drawUntilPlayable, jumpIn, sevenZero, wildDrawFourChallenge } =
          v.settings.houseRules;
        const houseRules = {
          stacking,
          drawUntilPlayable,
          jumpIn,
          sevenZero,
          wildDrawFourChallenge,
        };
        return { ...v, settings: { ...v.settings, houseRules } };
      },
    ],
    [
      'última jogada sem cartas',
      (v) => ({ ...v, phase: { ...v.phase, lastPlay: { playedBy: 'Ana', cards: [] } } }),
    ],
    ['desafio do +4 sem dizer quem jogou', (v) => ({ ...v, phase: { ...v.phase, drawFourBy: 3 } })],
    [
      'regras sem as regras da casa',
      (v) => ({ ...v, settings: { ...v.settings, houseRules: undefined } }),
    ],
    [
      'regras de antes da versão 15 (sem os pacotes)',
      ({ settings: { packs: _packs, ...settings }, ...v }) => ({ ...v, settings }),
    ],
    [
      'acúmulo acima do teto de 40',
      (v) => ({ ...v, phase: { ...v.phase, drawPenalty: MAX_DRAW_PENALTY + 1 } }),
    ],
    [
      'efeito que não existe',
      (v) => ({ ...v, phase: { ...v.phase, effects: [{ kind: 'curse', playerId: 'Ana' }] } }),
    ],
    [
      'Congelar com vezes demais',
      (v) => ({
        ...v,
        phase: {
          ...v.phase,
          effects: [{ kind: 'frozen', playerId: 'Bia', turns: FREEZE_TURNS + 1 }],
        },
      }),
    ],
    [
      'Telescópio na lista de efeitos que todos veem',
      (v) => ({
        ...v,
        phase: {
          ...v.phase,
          effects: [{ kind: 'peek', viewerId: 'Ana', playerId: 'Bia', until: 1 }],
        },
      }),
    ],
    [
      'Telescópio sem prazo',
      (v) => ({ ...v, phase: { ...v.phase, peek: { playerId: 'Bia', cards: [] } } }),
    ],
    [
      'anotação que não existe',
      (v) => ({
        ...v,
        phase: {
          ...v.phase,
          lastPlay: { playedBy: 'Ana', cards: [v.hand[0]], notes: [{ kind: 'nuke' }] },
        },
      }),
    ],
    [
      'fim da mão sem dizer quem ficou com o Cometa',
      (v) => ({
        ...v,
        phase: { kind: 'handOver', winnerId: 'Ana', points: 0, topCard: v.hand[0], hands: [] },
      }),
    ],
    ['sem o jogo da sala', ({ game: _game, ...v }) => v],
  ])('recusa visão adulterada: %s', (_, tamper) => {
    const data = stateMessage(tamper(unoView(startedGame(), 'Ana')));
    expect(parseHostMessage(data)).toEqual({ ok: false, reason: 'invalid' });
  });

  it('aceita welcome do SUN e os erros do motor do SUN', () => {
    for (const message of [
      { type: 'welcome' as const, playerId: 'p1', hostId: 'h1', game: 'uno' as const },
      { type: 'intentRejected' as const, error: 'not-your-turn' as const },
      { type: 'intentRejected' as const, error: 'wrong-game' as const },
    ]) {
      expect(parseHostMessage(encodeMessage(message))).toEqual({ ok: true, message });
    }
  });
});
