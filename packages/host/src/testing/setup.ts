import { createRemoteSession } from '@cah/client';
import type { Deck, GameSettings, PlayerView } from '@cah/engine';
import { createMemoryNetwork, type MemoryClientTransport } from '@cah/net';
import type { GameSession, PlayerIdentity } from '@cah/protocol';
import { createGameHost, type GameHostOptions } from '../game-host';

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

/** Monta uma sala em memória com o anfitrião "Anfitrião". */
export function setupRoom(
  overrides: Partial<Omit<GameHostOptions, 'transport' | 'decks' | 'host'>> & {
    settings?: GameSettings;
  } = {},
) {
  const network = createMemoryNetwork();
  const transport = network.createHost(ROOM);
  const host = createGameHost({
    transport,
    decks: [TEST_DECK],
    host: { playerId: 'host', name: 'Anfitrião' },
    ...overrides,
  });

  function join(identity: PlayerIdentity): TestPlayer {
    const clientTransport = network.connect(ROOM);
    const onIdentityChange: string[] = [];
    const session = createRemoteSession({
      transport: clientTransport,
      roomCode: ROOM,
      identity,
      onIdentityChange: (id) => onIdentityChange.push(id),
    });
    return { transport: clientTransport, session, onIdentityChange };
  }

  return { network, transport, host, join };
}

export function viewOf(session: GameSession): PlayerView {
  const { view } = session.getSnapshot();
  if (!view) throw new Error('Sessão ainda sem visão da partida');
  return view;
}
