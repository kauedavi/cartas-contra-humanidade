/**
 * Partidas inteiras jogadas só por bots, pela rede em memória e com o anfitrião de verdade.
 * As partidas não têm prazo: se um bot mandar jogadas erradas ou travar, nada anda sozinho,
 * a partida não termina e o teste falha.
 */
import { createRemoteSession } from '@cah/client';
import type { Deck } from '@cah/engine';
import { DEFAULT_UNO_SETTINGS, type UnoSettings } from '@cah/engine-uno';
import { createSeededRandom } from '@cah/game-kit';
import { cahGame, createGameHost, unoGame, type GameAdapter } from '@cah/host';
import { createMemoryNetwork } from '@cah/net';
import type { GameSession, IntentError } from '@cah/protocol';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createBot } from './bot';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const ROOM = 'BOTS1';
const THINKING_MS = 10;
/** Tempo máximo de partida (no relógio falso): passou disso, algum bot travou. */
const MAX_MATCH_MS = 3_600_000;

const TEST_DECK: Deck = {
  id: 'test',
  name: 'Teste',
  language: 'pt-BR',
  black: Array.from({ length: 30 }, (_, i) => ({
    id: `b${i}`,
    text: i % 3 === 0 ? `Pergunta ${i}: ___ e ___.` : `Pergunta ${i}: ___.`,
    pick: i % 3 === 0 ? 2 : 1,
  })),
  white: Array.from({ length: 300 }, (_, i) => ({ id: `w${i}`, text: `Resposta ${i}` })),
};

/** Sala em memória onde todos (inclusive o anfitrião) são bots. Guarda as jogadas recusadas. */
function botRoom<State, Action>(game: GameAdapter<State, Action>, botCount: number) {
  const network = createMemoryNetwork();
  const host = createGameHost({
    transport: network.createHost(ROOM),
    game,
    host: { playerId: 'bot-0', name: 'Bot 0' },
    random: createSeededRandom(3),
  });
  const sessions: GameSession[] = [host];
  for (let i = 1; i <= botCount; i++) {
    sessions.push(
      createRemoteSession({
        transport: network.connect(ROOM),
        roomCode: ROOM,
        identity: {
          playerId: `bot-${i}`,
          token: `token-do-bot-${i}`.padEnd(16, '-'),
          name: `Bot ${i}`,
        },
      }),
    );
  }
  const rejections: IntentError[] = [];
  for (const [i, session] of sessions.entries()) {
    session.subscribe(() => {
      const { lastError } = session.getSnapshot();
      if (lastError) rejections.push(lastError);
    });
    createBot({ session, thinkingTime: () => THINKING_MS, random: createSeededRandom(100 + i) });
  }
  return { host, rejections };
}

/** Avança o relógio falso até a partida acabar (ou falha, se ela não acabar). */
function playUntilGameOver(host: GameSession): void {
  for (let elapsed = 0; host.getSnapshot().view?.phase.kind !== 'gameOver'; elapsed += 100) {
    if (elapsed > MAX_MATCH_MS) throw new Error('A partida dos bots nunca terminou');
    vi.advanceTimersByTime(100);
  }
}

/** SUN com todas as regras da casa ligadas, sem prazo e numa mão só. */
const ALL_HOUSE_RULES: UnoSettings = {
  ...DEFAULT_UNO_SETTINGS,
  scoring: 'singleHand',
  turnSeconds: null,
  houseRules: {
    stacking: true,
    drawUntilPlayable: true,
    jumpIn: true,
    sevenZero: true,
    wildDrawFourChallenge: true,
    mirror: true,
    drawSequence: true,
  },
};

describe('partida só de bots', () => {
  it('SUN com todas as regras da casa: termina, e quase nenhuma jogada é recusada', () => {
    const { host, rejections } = botRoom(unoGame({ settings: ALL_HOUSE_RULES }), 4);
    host.command({ type: 'startGame' });

    playUntilGameOver(host);
    // Duas recusas são esperadas: dois bots apertando "Pegou!" ao mesmo tempo (vale o primeiro).
    expect(rejections.filter((error) => error !== 'nothing-to-catch')).toEqual([]);
  });

  it('SUN com todas as regras e os três pacotes: termina, sem jogadas recusadas', () => {
    const packs = { eclipse: true, supernova: true, orbit: true };
    const { host, rejections } = botRoom(unoGame({ settings: { ...ALL_HOUSE_RULES, packs } }), 4);
    host.command({ type: 'startGame' });

    playUntilGameOver(host);
    expect(rejections.filter((error) => error !== 'nothing-to-catch')).toEqual([]);
  });

  it('SUN com as regras padrão, por pontos', () => {
    const { host, rejections } = botRoom(
      unoGame({ settings: { ...DEFAULT_UNO_SETTINGS, targetScore: 100, turnSeconds: null } }),
      3,
    );
    host.command({ type: 'startGame' });

    playUntilGameOver(host);
    expect(rejections.filter((error) => error !== 'nothing-to-catch')).toEqual([]);
  });

  it.each(['standard', 'godIsDead'] as const)('CAH no estilo %s: termina sem recusas', (style) => {
    const game = cahGame({ decks: [TEST_DECK] });
    const { host, rejections } = botRoom(game, 3);
    const view = host.getSnapshot().view;
    if (view?.game !== 'cah') throw new Error('A sala deveria rodar o CAH');
    host.command({
      type: 'updateSettings',
      game: 'cah',
      settings: {
        ...view.settings,
        ruleStyle: style,
        pointsToWin: 3,
        playTimeLimitSec: null,
        judgeTimeLimitSec: null,
      },
    });
    host.command({ type: 'startGame' });

    playUntilGameOver(host);
    expect(rejections).toEqual([]);
  });
});
