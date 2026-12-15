import { createRemoteSession } from '@cah/client';
import type { Skin } from '@cah/customization';
import type { Deck, GameAction, GameState } from '@cah/engine';
import { createMemoryNetwork, type MemoryClientTransport } from '@cah/net';
import type { GameSession, GameView, PlayerIdentity } from '@cah/protocol';
import type { GameAdapter } from '../game-adapter';
import { createGameHost, type GameHostOptions } from '../game-host';
import { cahGame } from '../games/cah';

export const ROOM = 'SALA1';

export const TEST_DECK: Deck = {
  id: 'test',
  name: 'Teste',
  language: 'pt-BR',
  black: Array.from({ length: 10 }, (_, i) => ({
    id: `b${i}`,
    text: `Pergunta ${i}: ___.`,
    pick: 1,
  })),
  white: Array.from({ length: 200 }, (_, i) => ({ id: `w${i}`, text: `Resposta ${i}` })),
};

export const identityFor = (name: string, token = `token-secreto-de-${name}`): PlayerIdentity => ({
  playerId: `id-${name}`,
  token: token.padEnd(16, '-'),
  name,
});

export interface TestPlayer {
  readonly transport: MemoryClientTransport;
  readonly session: GameSession;
  readonly onIdentityChange: string[];
}

export type RoomOptions<State, Action> = Partial<
  Omit<GameHostOptions<State, Action>, 'transport' | 'game' | 'host'>
> & { hostSkin?: Skin };

/** Monta uma sala do CAH em memória com o anfitrião "Anfitrião". */
export function setupRoom(options: RoomOptions<GameState, GameAction> = {}) {
  return setupRoomWith(testGame(), options);
}

/** Monta uma sala em memória do jogo `game`, com o anfitrião "Anfitrião". */
export function setupRoomWith<State, Action>(
  game: GameAdapter<State, Action>,
  { hostSkin, ...overrides }: RoomOptions<State, Action> = {},
) {
  const network = createMemoryNetwork();
  const transport = network.createHost(ROOM);
  const host = createGameHost({
    transport,
    game,
    host: { playerId: 'host', name: 'Anfitrião', skin: hostSkin },
    ...overrides,
  });

  function join(identity: PlayerIdentity, skin?: Skin): TestPlayer {
    const clientTransport = network.connect(ROOM);
    const onIdentityChange: string[] = [];
    const session = createRemoteSession({
      transport: clientTransport,
      roomCode: ROOM,
      identity,
      skin,
      onIdentityChange: (id) => onIdentityChange.push(id),
    });
    return { transport: clientTransport, session, onIdentityChange };
  }

  return { network, transport, host, join };
}

/** O CAH com o baralho de teste. */
export const testGame = () => cahGame({ decks: [TEST_DECK] });

export function viewOf(session: GameSession): GameView {
  const { view } = session.getSnapshot();
  if (!view) throw new Error('Sessão ainda sem visão da partida');
  return view;
}
