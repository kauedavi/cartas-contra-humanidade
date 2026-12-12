import { DEFAULT_SKIN, type Skin } from '@cah/customization';
import { PROTOCOL_VERSION } from '@cah/protocol';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ROOM, identityFor, setupRoom } from './testing/setup';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const PHOTO = 'data:image/webp;base64,UklGRkAAAABXRUJQVlA4IDQAAAA=';
const pirate: Skin = { ...DEFAULT_SKIN, hat: 'pirate', bodyColor: '#e63946' };
const wizard: Skin = { ...DEFAULT_SKIN, hat: 'wizard' };

/** Conta as mensagens de skin que um jogador "cru" (sem sessão) recebe. */
function rawPlayer(network: ReturnType<typeof setupRoom>['network'], name: string) {
  const raw = network.connect(ROOM);
  const skins: unknown[] = [];
  raw.onMessage((data) => {
    if (typeof data === 'object' && data !== null && 'type' in data && data.type === 'skin') {
      skins.push(data);
    }
  });
  raw.send({ v: PROTOCOL_VERSION, type: 'hello', identity: identityFor(name) });
  const setSkin = (skin: unknown) => raw.send({ v: PROTOCOL_VERSION, type: 'setSkin', skin });
  return { raw, skins, setSkin };
}

describe('skins dos jogadores', () => {
  it('a skin de quem entra chega ao anfitrião e aos outros jogadores', () => {
    const { host, join } = setupRoom();
    const ana = join(identityFor('Ana'));
    join(identityFor('Bia'), pirate);

    expect(host.getSnapshot().skins['id-Bia']).toEqual(pirate);
    expect(ana.session.getSnapshot().skins['id-Bia']).toEqual(pirate);
  });

  it('quem chega depois recebe as skins de todos, inclusive a do anfitrião', () => {
    const { host, join } = setupRoom({ hostSkin: wizard });
    join(identityFor('Ana'), pirate);
    const late = join(identityFor('Bia'));

    expect(late.session.getSnapshot().skins).toEqual({ host: wizard, 'id-Ana': pirate });
    expect(host.getSnapshot().skins.host).toEqual(wizard);
  });

  it('trocar a skin no editor avisa todo mundo', () => {
    const { host, join } = setupRoom();
    const ana = join(identityFor('Ana'), pirate);
    ana.session.setSkin(wizard);
    host.setSkin(pirate);

    expect(host.getSnapshot().skins['id-Ana']).toEqual(wizard);
    expect(ana.session.getSnapshot().skins.host).toEqual(pirate);
  });

  it('a foto desligada não é enviada pela rede', () => {
    const { host, join } = setupRoom();
    const hidden = {
      ...DEFAULT_SKIN,
      face: { ...DEFAULT_SKIN.face, image: PHOTO, showImage: false },
    };
    join(identityFor('Ana'), hidden);
    expect(host.getSnapshot().skins['id-Ana']?.face.image).toBeNull();
  });

  it('quem cai e volta reenvia a skin, sem repetir o aviso para os outros', () => {
    const { network, join } = setupRoom();
    const ana = join(identityFor('Ana'), pirate);
    const watcher = rawPlayer(network, 'Bia');
    const before = watcher.skins.length;

    ana.transport.simulateDrop();
    ana.transport.simulateReconnect();
    expect(ana.session.getSnapshot().skins['id-Ana']).toEqual(pirate);
    expect(watcher.skins).toHaveLength(before);
  });

  it('a skin de quem sai da sala é esquecida', () => {
    const { host, join } = setupRoom();
    const ana = join(identityFor('Ana'), pirate);
    ana.session.leave();
    expect(host.getSnapshot().skins).not.toHaveProperty('id-Ana');
  });
});

describe('proteções das skins', () => {
  it('ignora skin inválida', () => {
    const { host, network } = setupRoom();
    const player = rawPlayer(network, 'Ana');
    player.setSkin({ ...DEFAULT_SKIN, hat: 'chapeu-hacker' });
    player.setSkin({
      ...DEFAULT_SKIN,
      face: { ...DEFAULT_SKIN.face, image: 'https://x.com/a.png' },
    });
    expect(host.getSnapshot().skins).not.toHaveProperty('id-Ana');
  });

  it('ignora skin de quem ainda não se identificou', () => {
    const { host, network } = setupRoom();
    network.connect(ROOM).send({ v: PROTOCOL_VERSION, type: 'setSkin', skin: pirate });
    expect(Object.keys(host.getSnapshot().skins)).toHaveLength(0);
  });

  it('limita trocas de skin seguidas', () => {
    const { host, network } = setupRoom();
    const player = rawPlayer(network, 'Ana');
    const colors = ['#000001', '#000002', '#000003', '#000004', '#000005', '#000006'];
    for (const bodyColor of colors) player.setSkin({ ...DEFAULT_SKIN, bodyColor });
    expect(host.getSnapshot().skins['id-Ana']?.bodyColor).toBe('#000004');

    vi.advanceTimersByTime(4_000);
    player.setSkin({ ...DEFAULT_SKIN, bodyColor: '#000007' });
    expect(host.getSnapshot().skins['id-Ana']?.bodyColor).toBe('#000007');
  });
});
