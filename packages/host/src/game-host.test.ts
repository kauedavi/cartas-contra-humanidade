import { PROTOCOL_VERSION } from '@cah/protocol';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ROOM, identityFor, setupRoom, viewOf, type TestPlayer } from './testing/setup';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const namesOf = (player: TestPlayer) => viewOf(player.session).players.map((p) => p.name);

describe('entrar na sala', () => {
  it('o jogador entra e todos veem a lista atualizada', () => {
    const { host, join } = setupRoom();
    const ana = join(identityFor('Ana'));

    expect(ana.session.getSnapshot()).toMatchObject({ status: 'connected', playerId: 'id-Ana' });
    expect(namesOf(ana)).toEqual(['Anfitrião', 'Ana']);
    expect(viewOf(host).players).toHaveLength(2);
  });

  it.each([
    ['nome repetido', 'anfitrião', 'name-taken'],
    ['nome vazio', '   ', 'invalid-name'],
  ])('recusa %s', (_, name, reason) => {
    const { join } = setupRoom();
    const player = join({ ...identityFor('X'), name });
    expect(player.session.getSnapshot()).toMatchObject({ status: 'rejected', rejection: reason });
  });

  it('recusa quando a sala está cheia', () => {
    const { join } = setupRoom();
    for (let i = 1; i <= 9; i++) join(identityFor(`J${i}`));
    expect(join(identityFor('Extra')).session.getSnapshot().rejection).toBe('room-full');
  });

  it('recusa quem tenta usar o id de outro jogador sem o token', () => {
    const { join } = setupRoom();
    join(identityFor('Ana'));
    const impostor = join({ ...identityFor('Ana', 'outro-token-qualquer'), name: 'Falsa' });
    expect(impostor.session.getSnapshot().rejection).toBe('bad-token');
  });

  it('diz no welcome e na visão qual jogo a sala roda', () => {
    const { network } = setupRoom();
    const raw = network.connect(ROOM);
    const received: unknown[] = [];
    raw.onMessage((data) => received.push(data));
    raw.send({ v: PROTOCOL_VERSION, type: 'hello', identity: identityFor('Ana') });
    expect(received[0]).toMatchObject({ type: 'welcome', playerId: 'id-Ana', game: 'cah' });
    expect(received).toContainEqual(
      expect.objectContaining({ type: 'state', view: expect.objectContaining({ game: 'cah' }) }),
    );
  });

  it('recusa versão diferente do protocolo', () => {
    const { network } = setupRoom();
    const raw = network.connect(ROOM);
    const received: unknown[] = [];
    raw.onMessage((data) => received.push(data));
    raw.send({ v: PROTOCOL_VERSION + 1, type: 'hello' });
    expect(received).toEqual([
      { v: PROTOCOL_VERSION, type: 'rejected', reason: 'version-mismatch' },
    ]);
  });
});

describe('partida pela rede', () => {
  function startedRoom() {
    const room = setupRoom();
    const players = [room.join(identityFor('Ana')), room.join(identityFor('Bia'))];
    room.host.command({ type: 'startGame' });
    const sessions = [room.host, ...players.map((p) => p.session)];
    return { ...room, players, sessions };
  }

  it('cada jogador recebe só a própria mão', () => {
    const { players, host } = startedRoom();
    const anaView = viewOf(players[0]!.session);
    expect(anaView.phase.kind).toBe('playing');
    expect(anaView.hand).toHaveLength(10);
    expect(JSON.stringify(anaView)).not.toContain(JSON.stringify(viewOf(host).hand[0]));
  });

  it('uma rodada inteira acontece com as jogadas enviadas pela rede', () => {
    const { sessions } = startedRoom();
    const phase = viewOf(sessions[0]!).phase;
    if (phase.kind !== 'playing') throw new Error('fase inesperada');

    const czar = sessions.find((s) => s.getSnapshot().playerId === phase.czarId)!;
    for (const session of sessions.filter((s) => s !== czar)) {
      session.send({ game: 'cah', type: 'playCards', cardIds: [viewOf(session).hand[0]!.id] });
    }
    expect(viewOf(czar).phase.kind).toBe('judging');

    czar.send({ game: 'cah', type: 'revealNext' });
    czar.send({ game: 'cah', type: 'revealNext' });
    czar.send({ game: 'cah', type: 'chooseWinner', answerIndex: 0 });

    for (const session of sessions) expect(viewOf(session).phase.kind).toBe('roundOver');
    expect(viewOf(sessions[0]!).players.reduce((sum, p) => sum + p.score, 0)).toBe(1);
  });

  it('jogada inválida volta como erro só para quem a fez', () => {
    const { sessions } = startedRoom();
    const phase = viewOf(sessions[0]!).phase;
    if (phase.kind !== 'playing') throw new Error('fase inesperada');
    const czar = sessions.find((s) => s.getSnapshot().playerId === phase.czarId)!;

    czar.send({ game: 'cah', type: 'playCards', cardIds: [viewOf(czar).hand[0]!.id] });
    expect(czar.getSnapshot().lastError).toBe('czar-cannot-play');
  });

  it('o prazo estoura sozinho e a próxima rodada começa depois do resultado', () => {
    const { host } = startedRoom();
    vi.advanceTimersByTime(60_000 + 100); // ninguém jogou: cartas aleatórias
    expect(viewOf(host).phase.kind).toBe('judging');

    vi.advanceTimersByTime(60_000 + 100); // o Czar não escolheu
    expect(viewOf(host).phase.kind).toBe('roundOver');

    vi.advanceTimersByTime(7_000 + 100);
    expect(viewOf(host).phase).toMatchObject({ kind: 'playing', roundNumber: 2 });
  });
});

describe('conexão', () => {
  it('quem cai e volta mantém o lugar e a mão', () => {
    const { host, join } = setupRoom();
    const ana = join(identityFor('Ana'));
    join(identityFor('Bia'));
    host.command({ type: 'startGame' });
    const hand = viewOf(ana.session).hand;

    ana.transport.simulateDrop();
    expect(ana.session.getSnapshot().status).toBe('reconnecting');
    expect(viewOf(host).players.find((p) => p.id === 'id-Ana')?.connected).toBe(false);

    ana.transport.simulateReconnect();
    expect(ana.session.getSnapshot().status).toBe('connected');
    expect(viewOf(ana.session).hand).toEqual(hand);
    expect(viewOf(host).players.find((p) => p.id === 'id-Ana')?.connected).toBe(true);
  });

  it('quem perdeu as credenciais recupera o lugar pelo nome', () => {
    const { host, join } = setupRoom();
    const ana = join(identityFor('Ana'));
    ana.transport.simulateDrop();

    const again = join({
      ...identityFor('Ana', 'token-novo-depois-de-fechar'),
      playerId: 'novo-id',
    });
    expect(again.session.getSnapshot()).toMatchObject({ status: 'connected', playerId: 'id-Ana' });
    expect(again.onIdentityChange).toEqual(['id-Ana']);
    expect(viewOf(host).players).toHaveLength(2);
  });

  it('a mesma pessoa em outra aba substitui a conexão antiga', () => {
    const { join } = setupRoom();
    const first = join(identityFor('Ana'));
    const second = join(identityFor('Ana'));
    expect(first.session.getSnapshot().rejection).toBe('replaced');
    expect(second.session.getSnapshot().status).toBe('connected');
  });

  it('no lobby, quem cai e não volta é removido depois do tempo de tolerância', () => {
    const { host, join } = setupRoom({ timing: { lobbyGraceMs: 5_000 } });
    join(identityFor('Ana')).transport.simulateDrop();
    expect(viewOf(host).players).toHaveLength(2);
    vi.advanceTimersByTime(5_001);
    expect(viewOf(host).players).toHaveLength(1);
  });

  it('quem caiu na partida e não volta perde o lugar depois que a sala volta ao lobby', () => {
    const { host, join } = setupRoom({ timing: { lobbyGraceMs: 5_000 } });
    const ana = join(identityFor('Ana'));
    join(identityFor('Bia'));
    join(identityFor('Caio'));
    host.command({ type: 'startGame' });
    ana.transport.simulateDrop();
    vi.advanceTimersByTime(5_001); // na partida, o lugar fica guardado

    host.command({ type: 'resetToLobby' });
    expect(viewOf(host).players.map((p) => p.name)).toContain('Ana');
    vi.advanceTimersByTime(5_001);
    expect(viewOf(host).players.map((p) => p.name)).toEqual(['Anfitrião', 'Bia', 'Caio']);
  });

  it('quem caiu na partida e volta a tempo continua no lobby', () => {
    const { host, join } = setupRoom({ timing: { lobbyGraceMs: 5_000 } });
    const ana = join(identityFor('Ana'));
    join(identityFor('Bia'));
    join(identityFor('Caio'));
    host.command({ type: 'startGame' });
    ana.transport.simulateDrop();
    host.command({ type: 'resetToLobby' });

    ana.transport.simulateReconnect();
    vi.advanceTimersByTime(5_001);
    expect(viewOf(host).players.find((p) => p.name === 'Ana')?.connected).toBe(true);
  });

  it('sair da sala libera o lugar', () => {
    const { host, join } = setupRoom();
    join(identityFor('Ana')).session.leave();
    expect(viewOf(host).players.map((p) => p.name)).toEqual(['Anfitrião']);
  });

  it('o anfitrião pode expulsar um jogador', () => {
    const { host, join } = setupRoom();
    const ana = join(identityFor('Ana'));
    host.command({ type: 'kick', playerId: 'id-Ana' });
    expect(ana.session.getSnapshot().rejection).toBe('kicked');
    expect(viewOf(host).players).toHaveLength(1);
  });

  it('quando o anfitrião fecha a sala, os jogadores são avisados', () => {
    const { host, join } = setupRoom();
    const ana = join(identityFor('Ana'));
    host.leave();
    expect(ana.session.getSnapshot()).toMatchObject({
      status: 'closed',
      closeReason: 'connection-lost',
    });
  });
});

describe('proteções', () => {
  it('limita mensagens em excesso (spam)', () => {
    const { network } = setupRoom();
    const raw = network.connect(ROOM);
    let rejections = 0;
    raw.onMessage((data) => {
      if (typeof data === 'object' && data !== null && 'type' in data) {
        if (data.type === 'intentRejected') rejections++;
      }
    });
    raw.send({ v: PROTOCOL_VERSION, type: 'hello', identity: identityFor('Spam') });
    for (let i = 0; i < 200; i++) {
      raw.send({
        v: PROTOCOL_VERSION,
        type: 'intent',
        intent: { game: 'cah', type: 'revealNext' },
      });
    }
    expect(rejections).toBeLessThan(35);
    expect(rejections).toBeGreaterThan(0);
  });

  it('ignora jogadas de quem ainda não se identificou', () => {
    const { network, host } = setupRoom();
    const raw = network.connect(ROOM);
    raw.send({ v: PROTOCOL_VERSION, type: 'leave' });
    expect(viewOf(host).players).toHaveLength(1);
  });

  it('calcula a diferença de relógio entre jogador e anfitrião', () => {
    const { join } = setupRoom({ now: () => 50_000 });
    const ana = join(identityFor('Ana'));
    const offset = ana.session.getSnapshot().clockOffsetMs;
    expect(offset).toBe(50_000 - Date.now());
  });
});

describe('ferramentas de teste (sala de admin)', () => {
  /** Uma carta branca do baralho de teste que não está na mão de ninguém. */
  const freeCard = (handIds: readonly string[]) =>
    Array.from({ length: 200 }, (_, i) => `w${i}`).find((id) => !handIds.includes(id))!;

  function startedRoom(devTools: boolean) {
    const room = setupRoom({ devTools });
    room.join(identityFor('Ana'));
    room.join(identityFor('Bia'));
    room.host.command({ type: 'startGame' });
    return room;
  }

  it('numa sala normal, dar carta é ignorado', () => {
    const { host } = startedRoom(false);
    const before = viewOf(host).hand;
    const cardId = freeCard(before.map((c) => c.id));
    host.command({ type: 'grantCard', playerId: 'host', cardId });
    expect(viewOf(host).hand).toEqual(before);
  });

  it('na sala de admin, a carta entra na mão (inclusive na de outro jogador)', () => {
    const { host, join } = startedRoom(true);
    const ana = join(identityFor('Ana'));
    const anaHand = viewOf(ana.session).hand.map((c) => c.id);
    const hostHand = viewOf(host).hand.map((c) => c.id);
    const cardId = freeCard([...anaHand, ...hostHand]);

    host.command({ type: 'grantCard', playerId: 'id-Ana', cardId });
    expect(viewOf(ana.session).hand.map((c) => c.id)).toEqual([...anaHand, cardId]);
  });
});
