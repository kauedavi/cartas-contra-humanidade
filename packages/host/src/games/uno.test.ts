import { DEFAULT_SETTINGS } from '@cah/engine';
import {
  DEFAULT_UNO_SETTINGS,
  LAST_CARD_PENALTY,
  NO_PACKS,
  TELESCOPE_MS,
  UNO_HAND_SIZE,
  canPlayCard,
  isWild,
  needsSwapTarget,
  playContextOfView,
  type UnoSettings,
} from '@cah/engine-uno';
import { createSeededRandom } from '@cah/game-kit';
import { PROTOCOL_VERSION, type GameSession, type UnoView } from '@cah/protocol';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGameHost } from '../game-host';
import { ROOM, identityFor, setupRoomWith, viewOf } from '../testing/setup';
import { unoGame } from './uno';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const TURN_MS = 30_000;
const GRACE_MS = 10_000;
const RESULT_MS = 7_000;
const MARGIN_MS = 100;
/** Bem mais jogadas do que uma mão precisa: se passar disso, o teste falha em vez de travar. */
const MAX_PLAYS = 2_000;
/**
 * Tempo entre uma jogada e outra. Ninguém joga dezenas de vezes no mesmo instante: com o relógio
 * parado, o limite de mensagens do anfitrião passaria a recusar as jogadas de uma mão longa.
 */
const THINK_MS = 100;

function unoView(session: GameSession): UnoView {
  const view = viewOf(session);
  if (view.game !== 'uno') throw new Error('A sala deveria rodar o SUN');
  return view;
}

function turnOf(session: GameSession) {
  const { phase } = unoView(session);
  if (phase.kind !== 'turn') throw new Error(`Fase inesperada: ${phase.kind}`);
  return phase;
}

const handSizeOf = (session: GameSession, playerId: string) =>
  unoView(session).players.find((p) => p.id === playerId)?.handSize;

/**
 * Jogada simples do jogador da vez: a primeira carta que serve (coringa vira ciano; a troca de
 * mão vai com o primeiro outro jogador ativo), sem gritar "SUN!"; sem carta que sirva, compra
 * (ou passa, se já comprou).
 */
function playSimpleTurn(session: GameSession): void {
  const view = unoView(session);
  const turn = turnOf(session);
  const options = turn.drawnCardId
    ? view.hand.filter((card) => card.id === turn.drawnCardId)
    : view.hand;
  const context = playContextOfView(view);
  const card = context ? options.find((c) => canPlayCard(c, context)) : undefined;
  if (card) {
    const needsTarget = needsSwapTarget(view.settings.houseRules, card);
    const target = view.players.find((p) => p.id !== view.playerId && p.status === 'active');
    session.send({
      game: 'uno',
      type: 'playCard',
      cardId: card.id,
      color: isWild(card) ? 'cyan' : undefined,
      targetId: needsTarget ? target?.id : undefined,
    });
  } else {
    session.send({ game: 'uno', type: turn.drawnCardId ? 'passTurn' : 'drawCard' });
  }
}

/** Sala do SUN com o anfitrião e os jogadores `names`, já em partida (sorte fixa). */
function unoRoom(names = ['Ana', 'Bia'], settings: Partial<UnoSettings> = {}) {
  const room = setupRoomWith(unoGame({ settings: { ...DEFAULT_UNO_SETTINGS, ...settings } }), {
    random: createSeededRandom(7),
  });
  const players = names.map((name) => room.join(identityFor(name)));
  room.host.command({ type: 'startGame' });
  const sessions = [room.host, ...players.map((p) => p.session)];
  const sessionOf = (playerId: string) => {
    const session = sessions.find((s) => s.getSnapshot().playerId === playerId);
    if (!session) throw new Error(`Sessão de ${playerId} não encontrada`);
    return session;
  };
  const current = () => sessionOf(turnOf(room.host).currentId);
  /** Joga até `done` ser verdade (conferido antes de cada jogada). */
  const playUntil = (done: () => boolean) => {
    for (let plays = 0; !done(); plays++) {
      if (plays > MAX_PLAYS) throw new Error('A condição esperada nunca aconteceu');
      playSimpleTurn(current());
      vi.advanceTimersByTime(THINK_MS);
    }
  };
  return { ...room, players, sessions, sessionOf, current, playUntil };
}

describe('SUN pela rede', () => {
  it('diz no welcome e na visão que a sala roda o SUN', () => {
    const { network } = setupRoomWith(unoGame());
    const raw = network.connect(ROOM);
    const received: unknown[] = [];
    raw.onMessage((data) => received.push(data));
    raw.send({ v: PROTOCOL_VERSION, type: 'hello', identity: identityFor('Ana') });
    expect(received[0]).toMatchObject({ type: 'welcome', game: 'uno' });
    expect(received).toContainEqual(
      expect.objectContaining({ type: 'state', view: expect.objectContaining({ game: 'uno' }) }),
    );
  });

  it('cada jogador recebe 7 cartas e só vê a própria mão', () => {
    const { sessions } = unoRoom();
    const [host, ana, bia] = sessions.map(unoView);
    for (const view of [host!, ana!, bia!]) expect(view.hand).toHaveLength(UNO_HAND_SIZE);

    const seenByAna = JSON.stringify(ana);
    for (const card of [...host!.hand, ...bia!.hand]) {
      expect(seenByAna).not.toContain(`"${card.id}"`);
    }
    expect(ana!.players.map((p) => p.handSize)).toEqual([7, 7, 7]);
  });

  it('a vez anda com as jogadas enviadas pela rede', () => {
    const { host, current, playUntil } = unoRoom();
    const first = turnOf(host).currentId;
    playUntil(() => turnOf(host).currentId !== first);
    expect(current().getSnapshot().playerId).not.toBe(first);
  });

  it('jogada fora da vez volta como erro só para quem a fez', () => {
    const { host, sessions } = unoRoom();
    const { currentId } = turnOf(host);
    const [waiting, other] = sessions.filter((s) => s.getSnapshot().playerId !== currentId);
    waiting!.send({ game: 'uno', type: 'drawCard' });
    expect(waiting!.getSnapshot().lastError).toBe('not-your-turn');
    expect(other!.getSnapshot().lastError).toBeNull();
    expect(turnOf(host).currentId).toBe(currentId);
  });

  it('o prazo da vez estoura sozinho: o jogador compra e a vez passa', () => {
    const { host } = unoRoom();
    const { currentId } = turnOf(host);
    vi.advanceTimersByTime(TURN_MS + MARGIN_MS);
    expect(turnOf(host).currentId).not.toBe(currentId);
    expect(handSizeOf(host, currentId)).toBeGreaterThan(UNO_HAND_SIZE);
  });

  it('sem tempo por vez, a vez espera o jogador', () => {
    const { host } = unoRoom(['Ana', 'Bia'], { turnSeconds: null });
    const { currentId } = turnOf(host);
    vi.advanceTimersByTime(10 * 60_000);
    expect(turnOf(host).currentId).toBe(currentId);
  });

  it('a próxima mão começa sozinha depois do resultado', () => {
    const { host, playUntil } = unoRoom(['Ana', 'Bia'], { targetScore: 1000 });
    playUntil(() => unoView(host).phase.kind !== 'turn');
    expect(unoView(host).phase.kind).toBe('handOver');

    vi.advanceTimersByTime(RESULT_MS + MARGIN_MS);
    expect(unoView(host)).toMatchObject({ handNumber: 2, phase: { kind: 'turn' } });
  });
});

describe('"SUN!" e "Pegou!" pela rede', () => {
  it('quando dois apertam "Pegou!", só o primeiro vale', () => {
    const { host, sessions, sessionOf, playUntil } = unoRoom();
    playUntil(() => turnOf(host).lastCardRisk !== null);
    const targetId = turnOf(host).lastCardRisk!;
    const [first, second] = sessions.filter((s) => s.getSnapshot().playerId !== targetId);

    first!.send({ game: 'uno', type: 'catchLastCard', targetId });
    second!.send({ game: 'uno', type: 'catchLastCard', targetId });

    expect(handSizeOf(host, targetId)).toBe(1 + LAST_CARD_PENALTY);
    expect(first!.getSnapshot().lastError).toBeNull();
    expect(second!.getSnapshot().lastError).toBe('nothing-to-catch');
    expect(unoView(sessionOf(targetId)).hand).toHaveLength(1 + LAST_CARD_PENALTY);
  });
});

describe('conexão no SUN', () => {
  it('a vez pula quem está desconectado (RU-21)', () => {
    const { host, players, playUntil } = unoRoom(['Ana', 'Bia', 'Caio'], { turnSeconds: null });
    const dropped = players.find(
      (p) => p.session.getSnapshot().playerId !== turnOf(host).currentId,
    )!;
    const droppedId = dropped.session.getSnapshot().playerId;
    dropped.transport.simulateDrop();

    const visited = new Set<string>();
    let plays = 0;
    playUntil(() => {
      const { phase } = unoView(host);
      if (phase.kind !== 'turn') return true;
      visited.add(phase.currentId);
      return ++plays > 30;
    });
    expect(visited.size).toBeGreaterThan(1);
    expect(visited).not.toContain(droppedId);
  });

  it('quem cai na própria vez tem 10 s para voltar; depois a vez é pulada sem comprar (RU-22)', () => {
    const { host, players, playUntil } = unoRoom(['Ana', 'Bia'], { turnSeconds: null });
    const ana = players[0]!;
    // Sem acúmulo pendente: quem perde a vez com +2/+4 pendente paga a compra.
    playUntil(() => turnOf(host).currentId === 'id-Ana' && turnOf(host).drawPenalty === 0);
    const cards = handSizeOf(host, 'id-Ana');

    ana.transport.simulateDrop();
    vi.advanceTimersByTime(GRACE_MS - 1_000);
    expect(turnOf(host).currentId).toBe('id-Ana');

    vi.advanceTimersByTime(1_000 + MARGIN_MS);
    expect(turnOf(host).currentId).not.toBe('id-Ana');
    expect(handSizeOf(host, 'id-Ana')).toBe(cards);
  });

  it('com menos de 2 conectados a mão pausa e continua quando alguém volta (RU-23)', () => {
    const { host, players } = unoRoom(['Ana']);
    const ana = players[0]!;
    const hand = unoView(ana.session).hand;

    ana.transport.simulateDrop();
    expect(unoView(host).phase.kind).toBe('waitingForPlayers');

    ana.transport.simulateReconnect();
    expect(unoView(host).phase.kind).toBe('turn');
    expect(unoView(ana.session).hand).toEqual(hand);
  });

  it('quem entra no meio da mão assiste e espera a próxima (RU-20)', () => {
    const { host, join } = unoRoom();
    const caio = join(identityFor('Caio'));
    const view = unoView(caio.session);
    expect(view.phase.kind).toBe('turn');
    expect(view.hand).toEqual([]);
    expect(unoView(host).players.find((p) => p.name === 'Caio')).toMatchObject({
      status: 'waiting',
      handSize: 0,
    });
  });
});

describe('regras e comandos do SUN', () => {
  it('o anfitrião muda as regras no lobby e todos veem', () => {
    const { host, join } = setupRoomWith(unoGame());
    const ana = join(identityFor('Ana'));
    const settings = { ...DEFAULT_UNO_SETTINGS, turnSeconds: 60 };
    host.command({ type: 'updateSettings', game: 'uno', settings });
    expect(unoView(ana.session).settings).toEqual(settings);
  });

  it('recusa jogadas e regras de outro jogo', () => {
    const { host, join } = setupRoomWith(unoGame());
    const ana = join(identityFor('Ana'));
    ana.session.send({ game: 'cah', type: 'revealNext' });
    expect(ana.session.getSnapshot().lastError).toBe('wrong-game');

    const before = unoView(host).settings;
    host.command({ type: 'updateSettings', game: 'cah', settings: DEFAULT_SETTINGS });
    expect(host.getSnapshot().lastError).toBe('wrong-game');
    expect(unoView(host).settings).toEqual(before);
  });

  it('na migração, a mão continua e cada um recupera as próprias cartas ao voltar (RU-24)', () => {
    const { network, players } = unoRoom(['Ana', 'Bia'], { turnSeconds: 45 });
    const [ana, bia] = players;
    const handOfAna = unoView(ana!.session).hand;
    const handOfBia = unoView(bia!.session).hand;
    const before = turnOf(ana!.session);
    const snapshot = ana!.session.getSnapshot();
    const restore = { view: viewOf(ana!.session), skins: snapshot.skins, chat: [] };
    network.crashHost(ROOM);
    ana!.session.leave();

    const newHost = createGameHost({
      transport: network.createHost(ROOM),
      game: unoGame(),
      host: { playerId: 'id-Ana', name: 'Ana' },
      restore,
    });
    expect(unoView(newHost).phase.kind).toBe('waitingForPlayers');
    bia!.transport.simulateReconnect();

    const view = unoView(bia!.session);
    expect(bia!.session.getSnapshot().hostId).toBe('id-Ana');
    expect(view.hand).toEqual(handOfBia);
    expect(unoView(newHost).hand).toEqual(handOfAna);
    expect(view.settings.turnSeconds).toBe(45);
    // O anfitrião antigo continua na mão (com a contagem de cartas), mas é pulado até voltar.
    expect(view.players.map((p) => [p.name, p.connected, p.handSize])).toEqual([
      ['Anfitrião', false, UNO_HAND_SIZE],
      ['Ana', true, handOfAna.length],
      ['Bia', true, handOfBia.length],
    ]);
    const after = turnOf(bia!.session);
    expect(after).toMatchObject({ color: before.color, topCard: before.topCard });
    expect(after.currentId).not.toBe('host');
    newHost.leave();
  });
});

describe('pacotes do SUN pela rede', () => {
  /** Sala de admin com o Eclipse ligado: o anfitrião dá a carta de pacote para quem tem a vez. */
  function eclipseRoom() {
    const packs = { ...NO_PACKS, eclipse: true };
    const room = setupRoomWith(unoGame({ settings: { ...DEFAULT_UNO_SETTINGS, packs } }), {
      random: createSeededRandom(7),
      devTools: true,
    });
    const bia = room.join(identityFor('Bia'));
    room.host.command({ type: 'startGame' });
    const sessions = [room.host, bia.session];
    const { currentId, color } = turnOf(room.host);
    if (color === null) throw new Error('A cor da mesa deveria estar à vista');
    const player = sessions.find((s) => s.getSnapshot().playerId === currentId);
    const other = sessions.find((s) => s !== player);
    if (!player || !other) throw new Error('Sessões não encontradas');
    const give = (kind: string) => {
      const cardId = `eclipse-${kind}-${color}`;
      room.host.command({ type: 'grantCard', playerId: currentId, cardId });
      return cardId;
    };
    return { player, other, otherId: unoView(other).playerId, give };
  }

  it('o Telescópio mostra a mão só para quem espiou e some sozinho depois de 10 s', () => {
    const { player, other, otherId, give } = eclipseRoom();
    player.send({ game: 'uno', type: 'playCard', cardId: give('telescope'), targetId: otherId });

    expect(turnOf(player).peek).toMatchObject({ playerId: otherId, cards: unoView(other).hand });
    expect(turnOf(other).peek).toBeNull();
    vi.advanceTimersByTime(TELESCOPE_MS + MARGIN_MS);
    expect(turnOf(player).peek).toBeNull();
    // O prazo da vez continua valendo depois do Telescópio.
    expect(turnOf(other).currentId).toBe(otherId);
  });

  it('o Presente de Grego leva pela rede as cartas escolhidas', () => {
    const { player, other, otherId, give } = eclipseRoom();
    const cardId = give('gift');
    const gifts = unoView(player)
      .hand.filter((card) => card.id !== cardId)
      .slice(0, 2)
      .map((card) => card.id);
    player.send({ game: 'uno', type: 'playCard', cardId, targetId: otherId, giftIds: gifts });

    expect(unoView(player).hand).toHaveLength(UNO_HAND_SIZE - 2);
    expect(unoView(other).hand.map((card) => card.id)).toEqual(expect.arrayContaining(gifts));
    expect(turnOf(other).lastPlay?.notes).toEqual([{ kind: 'gave', count: 2 }]);
  });
});
