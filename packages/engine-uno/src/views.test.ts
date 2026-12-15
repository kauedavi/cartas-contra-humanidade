import { describe, expect, it } from 'vitest';
import { act, rigged } from './testing/fixtures';
import { getUnoPlayerView } from './views';

const table = () =>
  rigged({
    hands: [
      ['pink-7-a', 'cyan-3-a'],
      ['yellow-1-a', 'yellow-2-a', 'wild-a'],
    ],
    top: 'pink-5-a',
    drawPile: ['pink-9-a'],
    settings: { houseRules: { stacking: true, drawUntilPlayable: false } },
  });

describe('visão de cada jogador (seção 2.6)', () => {
  it('mostra a própria mão e só a quantidade de cartas dos outros', () => {
    const view = getUnoPlayerView(table(), 'p1');
    expect(view.hand.map((c) => c.id)).toEqual(['pink-7-a', 'cyan-3-a']);
    expect(view.players.map((p) => p.handSize)).toEqual([2, 3]);
    expect(JSON.stringify(view)).not.toContain('yellow-1-a');
    expect(JSON.stringify(view)).not.toContain('pink-9-a');
  });

  it('mostra topo, cor, sentido, vez e tamanho do monte', () => {
    const view = getUnoPlayerView(table(), 'p2');
    expect(view.phase).toMatchObject({
      kind: 'turn',
      currentId: 'p1',
      color: 'pink',
      direction: 1,
      topCard: { id: 'pink-5-a' },
    });
    expect(view.drawPileSize).toBe(table().pile.drawPile.length);
  });

  it('a carta comprada só aparece para quem comprou', () => {
    const drawn = act(table(), { type: 'drawCard', playerId: 'p1' });
    expect(getUnoPlayerView(drawn, 'p1').phase).toMatchObject({ drawnCardId: 'pink-9-a' });
    expect(getUnoPlayerView(drawn, 'p2').phase).toMatchObject({ drawnCardId: null });
    expect(JSON.stringify(getUnoPlayerView(drawn, 'p2'))).not.toContain('pink-9-a');
  });

  it('no fim da mão, mostra as cartas que sobraram para a contagem', () => {
    const lastCard = rigged({
      hands: [['pink-7-a'], ['yellow-1-a', 'wild-a']],
      top: 'pink-5-a',
    });
    const state = act(lastCard, { type: 'playCard', playerId: 'p1', cardId: 'pink-7-a' });
    expect(getUnoPlayerView(state, 'p1').phase).toMatchObject({
      kind: 'handOver',
      winnerId: 'p1',
      points: 51,
      hands: [{ playerId: 'p2', cards: [{ id: 'yellow-1-a' }, { id: 'wild-a' }] }],
    });
  });
});
