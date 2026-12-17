import { DEFAULT_UNO_SETTINGS, type UnoCard } from '@cah/engine-uno';
import type { UnoView } from '@cah/protocol';
import { describe, expect, it } from 'vitest';
import { effectLines, missText, noteText } from './packEffects';
import type { TurnPhase } from './unoMatchView';

const pink7: UnoCard = { id: 'pink-7-a', kind: 'number', color: 'pink', value: 7 };

function view(turn: Partial<TurnPhase> = {}): UnoView & { phase: TurnPhase } {
  return {
    game: 'uno',
    playerId: 'ana',
    hand: [],
    players: [
      {
        id: 'ana',
        name: 'Ana',
        score: 0,
        status: 'active',
        connected: true,
        handSize: 3,
        calledLastCard: false,
      },
      {
        id: 'bia',
        name: 'Bia',
        score: 0,
        status: 'active',
        connected: true,
        handSize: 4,
        calledLastCard: false,
      },
    ],
    settings: DEFAULT_UNO_SETTINGS,
    handNumber: 1,
    drawPileSize: 80,
    phase: {
      kind: 'turn',
      currentId: 'ana',
      direction: 1,
      color: 'pink',
      topCard: pink7,
      deadline: null,
      drawPenalty: 0,
      penaltyFloor: 0,
      penaltyFrom: null,
      lastCardRisk: null,
      drawFourBy: null,
      drawnCardId: null,
      lastPlay: null,
      topEffect: null,
      effects: [],
      revealedHands: [],
      peek: null,
      miss: null,
      ...turn,
    },
  };
}

describe('textos dos efeitos na mesa', () => {
  it('uma linha por efeito, com quem é o alvo e quanto falta', () => {
    const table = view({
      effects: [
        { kind: 'frozen', playerId: 'bia', turns: 2 },
        { kind: 'shield', playerId: 'ana' },
        { kind: 'constellation', playerId: 'bia', color: 'cyan', progress: 1, isAwaiting: false },
      ],
    });
    const lines = effectLines(table, table.phase);
    expect(lines.map((line) => line.key)).toEqual([
      'frozen-bia',
      'shield-ana',
      'constellation-bia',
    ]);
    expect(lines[0]?.text).toBe('Bia: congelado, perde mais 2 vezes');
    expect(lines[1]?.text).toBe('Você: Escudo Orbital pronto');
    expect(lines[2]?.text).toContain('★☆☆');
  });

  it('a Lua Cheia mostra a tabela invertida', () => {
    const table = view({ effects: [{ kind: 'fullMoon', ownerId: 'bia' }] });
    expect(effectLines(table, table.phase)[0]?.text).toContain('2↔7');
  });

  it('as notas contam o que a jogada causou', () => {
    const table = view();
    expect(noteText(table, { kind: 'stole', count: 2 }, 'bia')).toBe('Bia roubou 2 cartas');
    expect(noteText(table, { kind: 'duel', flips: [], loserId: 'ana' }, 'bia')).toBe(
      '⚔ Você perdeu o Duelo',
    );
    expect(noteText(table, { kind: 'echoed', cardKind: 'heist' }, 'bia')).toBe(
      'O Eco repetiu: Assalto',
    );
    expect(noteText(table, { kind: 'comet', playerId: null }, 'bia')).toContain('Escudo');
  });

  it('a tentativa errada no Apagão aparece para todos', () => {
    const table = view({ miss: { playerId: 'bia', card: pink7 } });
    expect(missText(table, table.phase)).toBe('🌑 Bia errou a cor escondida e comprou 2');
    expect(missText(view(), view().phase)).toBeNull();
  });
});
