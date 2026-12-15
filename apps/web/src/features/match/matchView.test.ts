import { DEFAULT_SETTINGS, type PhaseView, type PlayerView, type PublicPlayer } from '@cah/engine';
import { describe, expect, it } from 'vitest';
import {
  canReboot,
  czarIdOf,
  handSwapLabel,
  handSwapStatus,
  deadlineOf,
  nameOf,
  playButtonLabel,
  rankPlayers,
  roundRole,
  toggleCard,
  votingStatus,
  type JudgingPhase,
} from './matchView';

const player = (
  id: string,
  score = 0,
  status: PublicPlayer['status'] = 'active',
): PublicPlayer => ({
  id,
  name: id.toUpperCase(),
  score,
  status,
  connected: true,
  handSize: 10,
  lastHandSwapRound: null,
});

const blackCard = { id: 'b1', text: 'Eu gosto de ___.', pick: 1 } as const;

const playing: PhaseView = {
  kind: 'playing',
  roundNumber: 1,
  czarId: 'ana',
  blackCard,
  participants: ['bia', 'caio'],
  submittedIds: [],
  deadline: 1000,
  yourSubmission: null,
};

function viewOf(
  playerId: string,
  phase: PhaseView,
  players = [player('ana'), player('bia'), player('caio')],
): PlayerView {
  return { playerId, hand: [], players, settings: DEFAULT_SETTINGS, phase };
}

describe('roundRole', () => {
  it('reconhece o Czar', () => {
    expect(roundRole(viewOf('ana', playing))).toBe('czar');
  });

  it('quem participa da rodada é jogador', () => {
    expect(roundRole(viewOf('bia', playing))).toBe('player');
  });

  it('quem entrou no meio da rodada só assiste', () => {
    const players = [player('ana'), player('bia'), player('caio'), player('davi', 0, 'waiting')];
    expect(roundRole(viewOf('davi', playing, players))).toBe('spectator');
  });

  it('no julgamento, quem está esperando continua espectador', () => {
    const judging: PhaseView = {
      kind: 'judging',
      roundNumber: 1,
      czarId: 'ana',
      blackCard,
      deadline: null,
      answers: [null, null],
      revealedCount: 0,
      votedIds: [],
      canVote: false,
      yourAnswerIndex: null,
      yourVote: null,
    };
    const players = [player('ana'), player('bia'), player('davi', 0, 'waiting')];
    expect(roundRole(viewOf('bia', judging, players))).toBe('player');
    expect(roundRole(viewOf('davi', judging, players))).toBe('spectator');
  });
});

describe('czarIdOf e deadlineOf', () => {
  it('não há Czar nem prazo no lobby', () => {
    expect(czarIdOf({ kind: 'lobby' })).toBeNull();
    expect(deadlineOf({ kind: 'lobby' })).toBeNull();
  });

  it('lê o Czar e o prazo da rodada', () => {
    expect(czarIdOf(playing)).toBe('ana');
    expect(deadlineOf(playing)).toBe(1000);
  });
});

describe('rankPlayers', () => {
  it('ordena por pontos e mantém a ordem da mesa no empate', () => {
    const ranked = rankPlayers([player('ana', 1), player('bia', 3), player('caio', 1)]);
    expect(ranked.map((p) => p.id)).toEqual(['bia', 'ana', 'caio']);
  });
});

describe('nameOf', () => {
  it('usa um texto padrão para quem já saiu da sala', () => {
    expect(nameOf([player('ana')], 'ana')).toBe('ANA');
    expect(nameOf([player('ana')], 'zeca')).toBe('Alguém que saiu');
  });
});

describe('playButtonLabel', () => {
  it('avisa quantas cartas faltam, no singular e no plural', () => {
    expect(playButtonLabel(2)).toBe('Faltam 2 cartas');
    expect(playButtonLabel(1)).toBe('Falta 1 carta');
    expect(playButtonLabel(0)).toBe('Jogar');
  });
});

describe('toggleCard', () => {
  it('marca as cartas na ordem em que foram tocadas', () => {
    expect(toggleCard(['a'], 'b', 2)).toEqual(['a', 'b']);
  });

  it('desmarca uma carta já escolhida', () => {
    expect(toggleCard(['a', 'b'], 'a', 2)).toEqual(['b']);
  });

  it('com "Escolha 1", tocar em outra carta troca a escolha', () => {
    expect(toggleCard(['a'], 'b', 1)).toEqual(['b']);
  });

  it('com "Escolha 2" completa, ignora uma terceira carta', () => {
    expect(toggleCard(['a', 'b'], 'c', 2)).toEqual(['a', 'b']);
  });
});

describe('canReboot (Reiniciar o Universo)', () => {
  const rebootOn = {
    ...DEFAULT_SETTINGS,
    houseRules: { ...DEFAULT_SETTINGS.houseRules, rebootTheUniverse: true },
  };
  const scored = [player('ana', 1), player('bia', 1), player('caio', 0)];
  const withRule = (playerId: string, phase: PhaseView, settings = rebootOn): PlayerView => ({
    ...viewOf(playerId, phase, scored),
    settings,
  });

  it('fica disponível para quem tem ponto e não precisa jogar agora', () => {
    expect(canReboot(withRule('ana', playing))).toBe(true);
  });

  it('não aparece durante a sua jogada, sem pontos ou com a regra desligada', () => {
    expect(canReboot(withRule('bia', playing))).toBe(false);
    expect(canReboot(withRule('caio', { ...playing, czarId: 'caio' }))).toBe(false);
    expect(canReboot(withRule('ana', playing, DEFAULT_SETTINGS))).toBe(false);
  });

  it('volta a aparecer depois que você jogou', () => {
    expect(canReboot(withRule('bia', { ...playing, submittedIds: ['bia'] }))).toBe(true);
  });
});

describe('handSwapStatus (Trocar cartas)', () => {
  const swapOn = (everyRounds: 1 | 2 | 3 = 1) => ({
    ...DEFAULT_SETTINGS,
    houseRules: { ...DEFAULT_SETTINGS.houseRules, handSwap: { enabled: true, everyRounds } },
  });
  const swapper = (lastHandSwapRound: number | null) => ({ ...player('bia'), lastHandSwapRound });
  const withSwaps = (me: PublicPlayer, settings = swapOn(), phase: PhaseView = playing) => ({
    ...viewOf('bia', phase, [player('ana'), me, player('caio')]),
    settings,
  });

  it('não aparece com a regra desligada nem fora de uma rodada', () => {
    expect(handSwapStatus(withSwaps(swapper(null), DEFAULT_SETTINGS))).toBeNull();
    expect(handSwapStatus(withSwaps(swapper(null), swapOn(), { kind: 'lobby' }))).toBeNull();
  });

  it('libera a troca de até 3 cartas', () => {
    const status = handSwapStatus(withSwaps(swapper(null)));
    expect(status).toEqual({ canSwap: true, nextRound: null });
    expect(handSwapLabel(status!)).toBe('Trocar até 3 cartas');
  });

  it('espera o intervalo escolhido e avisa a rodada em que libera', () => {
    const status = handSwapStatus(withSwaps(swapper(1), swapOn(2)));
    expect(status).toEqual({ canSwap: false, nextRound: 3 });
    expect(handSwapLabel(status!)).toBe('Trocar cartas (na rodada 3)');
  });

  it('com o intervalo cumprido, libera de novo', () => {
    expect(handSwapStatus(withSwaps(swapper(0), swapOn(1)))?.canSwap).toBe(true);
  });
});

describe('votingStatus (Deus Está Morto)', () => {
  const voting: JudgingPhase = {
    kind: 'judging',
    roundNumber: 1,
    czarId: null,
    blackCard,
    deadline: null,
    answers: [null, null],
    revealedCount: 2,
    votedIds: [],
    canVote: true,
    yourAnswerIndex: 0,
    yourVote: null,
  };

  it('pede o voto, confirma depois de votar e avisa quem só assiste', () => {
    expect(votingStatus(voting)).toContain('Vote');
    expect(votingStatus({ ...voting, yourVote: 1 })).toContain('Voto enviado');
    expect(votingStatus({ ...voting, canVote: false })).toContain('Todos estão votando');
  });
});
