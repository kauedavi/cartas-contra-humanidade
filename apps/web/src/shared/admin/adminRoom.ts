import { createBot, type Bot } from '@cah/bots';
import { DECKS } from '@cah/cards';
import { createRemoteSession } from '@cah/client';
import { randomizeSkin, starterSkin, type Skin } from '@cah/customization';
import type { PlayerId } from '@cah/engine';
import { createGameHost, roomGame } from '@cah/host';
import { createMemoryNetwork } from '@cah/net';
import type { GameSession, GameView, HostSession, JoinRejection } from '@cah/protocol';
import { ADMIN_ROOM_CODE, BOT_NAMES, BOT_SPEEDS, INITIAL_BOTS, type BotSpeed } from './settings';

/** Um bot na sala: a sessão de jogador dele e o "cérebro" que joga por ele. */
interface BotSeat {
  readonly id: PlayerId;
  readonly name: string;
  readonly session: GameSession;
  readonly bot: Bot;
}

/** O que a interface mostra da sala de admin (muda só ao entrar/sair bot ou mudar a velocidade). */
export interface AdminRoomState {
  readonly bots: readonly { readonly id: PlayerId; readonly name: string }[];
  readonly speed: BotSpeed;
}

/**
 * Sala de testes (código `ADM23`): roda inteira neste navegador, numa rede em memória (sem
 * internet e sem ninguém de fora), com bots no lugar dos amigos. O anfitrião aceita as
 * ferramentas de teste (`devTools`), como dar qualquer carta para alguém.
 */
export interface AdminRoom {
  /** A sessão do anfitrião (você). Sair dela também desliga os bots. */
  readonly session: HostSession;
  getState(): AdminRoomState;
  subscribe(listener: () => void): () => void;
  /** Põe mais um bot na mesa; devolve o motivo se o anfitrião recusar (ex.: sala cheia). */
  addBot(): JoinRejection | null;
  removeBot(botId: PlayerId): void;
  setSpeed(speed: BotSpeed): void;
  /** O que um bot está vendo (a mão dele, para conferir nos testes); `null` se não for bot. */
  botView(botId: PlayerId): GameView | null;
}

interface AdminRoomOptions {
  readonly identity: { readonly playerId: PlayerId; readonly name: string };
  readonly skin: Skin;
  readonly random?: () => number;
}

/** Cria a sala de admin já com alguns bots (o CAH precisa de 3 jogadores para começar). */
export function createAdminRoom({
  identity,
  skin,
  random = Math.random,
}: AdminRoomOptions): AdminRoom {
  const network = createMemoryNetwork();
  const host = createGameHost({
    transport: network.createHost(ADMIN_ROOM_CODE),
    game: roomGame({ decks: DECKS }),
    host: { ...identity, skin },
    devTools: true,
  });
  const seats = new Map<PlayerId, BotSeat>();
  const listeners = new Set<() => void>();
  let speed: BotSpeed = 'normal';
  let createdCount = 0;
  let state = buildState();

  function buildState(): AdminRoomState {
    return { bots: [...seats.values()].map(({ id, name }) => ({ id, name })), speed };
  }

  function changed(): void {
    state = buildState();
    for (const listener of [...listeners]) listener();
  }

  /** Tempo de pensar com uma variação, para os bots não jogarem todos no mesmo ritmo. */
  function thinkingTime(): number | null {
    const base = BOT_SPEEDS[speed];
    return base === null ? null : Math.round(base * (0.6 + random() * 0.8));
  }

  /** O primeiro nome da lista que ninguém na mesa está usando (bots entram e saem). */
  function freeBotName(count: number): string {
    const taken = new Set(host.getSnapshot().view?.players.map((p) => p.name));
    return BOT_NAMES.find((name) => !taken.has(name)) ?? `🤖 Bot ${count}`;
  }

  function addBot(): JoinRejection | null {
    createdCount += 1;
    const id = `bot-${createdCount}`;
    const name = freeBotName(createdCount);
    const session = createRemoteSession({
      transport: network.connect(ADMIN_ROOM_CODE),
      roomCode: ADMIN_ROOM_CODE,
      identity: { playerId: id, token: `${id}-token-de-teste`.padEnd(16, '-'), name },
      skin: randomizeSkin(starterSkin(random), random),
    });
    // A rede em memória é síncrona: a resposta do anfitrião já chegou.
    const { status, rejection } = session.getSnapshot();
    if (status === 'rejected') {
      session.leave();
      return rejection ?? 'invalid-identity';
    }
    seats.set(id, { id, name, session, bot: createBot({ session, thinkingTime, random }) });
    changed();
    return null;
  }

  function removeBot(botId: PlayerId): void {
    const seat = seats.get(botId);
    if (!seat) return;
    seat.bot.dispose();
    seat.session.leave();
    seats.delete(botId);
    changed();
  }

  for (let i = 0; i < INITIAL_BOTS; i++) addBot();

  return {
    session: {
      ...host,
      leave() {
        for (const seat of seats.values()) seat.bot.dispose();
        seats.clear();
        host.leave();
      },
    },
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    addBot,
    removeBot,
    setSpeed(next) {
      speed = next;
      for (const seat of seats.values()) seat.bot.wake();
      changed();
    },
    botView: (botId) => seats.get(botId)?.session.getSnapshot().view ?? null,
  };
}
