import { describe, expect, it } from 'vitest';
import { TELESCOPE_MS } from '../packRules';
import { unoDeckSize } from '../packs';
import {
  act,
  countCards,
  ctx,
  effectsOf,
  expectError,
  FILLER_HANDS,
  handIds,
  handOf,
  rigged,
  topId,
  turnOf,
  type SettingsOverrides,
} from '../testing/fixtures';
import { getUnoPlayerView } from '../views';

const eclipse = (houseRules: SettingsOverrides['houseRules'] = {}): SettingsOverrides => ({
  packs: { eclipse: true },
  houseRules: { drawUntilPlayable: false, ...houseRules },
});
const DECK = unoDeckSize({ eclipse: true, supernova: false, orbit: false });
const [F1, F2, F3, F4] = FILLER_HANDS;

describe('Eclipse: respostas ao acúmulo', () => {
  const stacked = (p2: string[], settings = eclipse()) =>
    act(
      rigged({
        hands: [['pink-drawTwo-a', 'eclipse-reflect-pink', ...F1], [...p2, 'yellow-4-a'], F3],
        top: 'pink-5-a',
        settings,
      }),
      { type: 'playCard', playerId: 'p1', cardId: 'pink-drawTwo-a' },
    );

  it('o Refletor devolve o acúmulo para quem jogou a carta de compra, e a vez vai para ele', () => {
    const state = act(stacked(['eclipse-reflect-cyan']), {
      type: 'playCard',
      playerId: 'p2',
      cardId: 'eclipse-reflect-cyan',
    });
    expect(turnOf(state)).toMatchObject({
      currentId: 'p1',
      drawPenalty: 2,
      penaltyFrom: 'p2',
      color: 'cyan',
    });
    expect(topId(state)).toBe('eclipse-reflect-cyan');
    expect(countCards(state)).toBe(DECK);
  });

  it('pingue-pongue: quem recebeu o acúmulo de volta pode refletir de novo', () => {
    const reflected = act(stacked(['eclipse-reflect-cyan']), {
      type: 'playCard',
      playerId: 'p2',
      cardId: 'eclipse-reflect-cyan',
    });
    const back = act(reflected, {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'eclipse-reflect-pink',
    });
    expect(turnOf(back)).toMatchObject({ currentId: 'p2', drawPenalty: 2, penaltyFrom: 'p1' });
  });

  it('o Desvio passa o acúmulo para o próximo, a partir de quem desviou', () => {
    const state = act(stacked(['eclipse-deflect-yellow']), {
      type: 'playCard',
      playerId: 'p2',
      cardId: 'eclipse-deflect-yellow',
    });
    expect(turnOf(state)).toMatchObject({ currentId: 'p3', drawPenalty: 2, penaltyFrom: 'p2' });
  });

  it('o Anular zera o acúmulo e a vez segue com a cor escolhida', () => {
    const state = act(stacked(['eclipse-nullify-a']), {
      type: 'playCard',
      playerId: 'p2',
      cardId: 'eclipse-nullify-a',
      color: 'yellow',
    });
    expect(turnOf(state)).toMatchObject({ currentId: 'p3', drawPenalty: 0, color: 'yellow' });
    expect(handOf(state, 'p2')).toHaveLength(1);
  });

  it('com Acumular desligada, o acúmulo espera só as respostas do Eclipse', () => {
    const state = stacked(
      ['eclipse-deflect-yellow', 'cyan-drawTwo-a'],
      eclipse({ stacking: false }),
    );
    expect(turnOf(state)).toMatchObject({ currentId: 'p2', drawPenalty: 2 });
    expectError(
      state,
      { type: 'playCard', playerId: 'p2', cardId: 'cyan-drawTwo-a' },
      'penalty-pending',
    );
    const deflected = act(state, {
      type: 'playCard',
      playerId: 'p2',
      cardId: 'eclipse-deflect-yellow',
    });
    expect(turnOf(deflected)).toMatchObject({ currentId: 'p3', drawPenalty: 2 });
  });

  it('sem acúmulo, Refletor e Desvio são cartas comuns e o Anular é um coringa simples', () => {
    const state = rigged({
      hands: [['eclipse-reflect-pink', 'eclipse-nullify-a', ...F1], F2, F3],
      top: 'pink-5-a',
      settings: eclipse(),
    });
    const reflected = act(state, {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'eclipse-reflect-pink',
    });
    expect(turnOf(reflected)).toMatchObject({ currentId: 'p2', drawPenalty: 0, color: 'pink' });
    const wild = act(state, {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'eclipse-nullify-a',
      color: 'cyan',
    });
    expect(turnOf(wild)).toMatchObject({ currentId: 'p2', color: 'cyan' });
  });

  it('responder com Refletor encerra o Desafio do +4', () => {
    const state = act(
      rigged({
        hands: [['wildDrawFour-a', ...F1], ['eclipse-reflect-cyan', 'yellow-4-a'], F3],
        top: 'pink-5-a',
        settings: eclipse({ wildDrawFourChallenge: true }),
      }),
      { type: 'playCard', playerId: 'p1', cardId: 'wildDrawFour-a', color: 'cyan' },
    );
    expect(turnOf(state).drawFourChallenge).not.toBeNull();
    const reflected = act(state, {
      type: 'playCard',
      playerId: 'p2',
      cardId: 'eclipse-reflect-cyan',
    });
    expect(turnOf(reflected)).toMatchObject({ currentId: 'p1', drawPenalty: 4 });
    expectError(reflected, { type: 'challengeDrawFour', playerId: 'p1' }, 'nothing-to-challenge');
  });
});

describe('Eclipse: cartas com alvo', () => {
  const table = (p1: string[], p2 = ['cyan-1-a', 'cyan-2-a', 'cyan-3-a', 'cyan-4-a']) =>
    rigged({ hands: [p1, p2, F3], top: 'pink-5-a', settings: eclipse() });

  it('o Assalto pega 2 cartas sorteadas do alvo', () => {
    const before = table(['eclipse-heist-pink', 'yellow-9-a']);
    const state = act(before, {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'eclipse-heist-pink',
      targetId: 'p2',
    });
    expect(handOf(state, 'p1')).toHaveLength(3);
    expect(handOf(state, 'p2')).toHaveLength(2);
    const stolen = handIds(state, 'p1').filter((id) => id !== 'yellow-9-a');
    expect(stolen.every((id) => handIds(before, 'p2').includes(id))).toBe(true);
    expect(turnOf(state).lastPlay?.notes).toEqual([{ kind: 'stole', count: 2 }]);
    expect(turnOf(state).lastPlay?.targetId).toBe('p2');
    expect(countCards(state)).toBe(DECK);
  });

  it('o Assalto nunca zera o alvo: de quem tem 1 carta não pega nada', () => {
    const fromTwo = act(table(['eclipse-heist-pink', 'yellow-9-a'], ['cyan-1-a', 'cyan-2-a']), {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'eclipse-heist-pink',
      targetId: 'p2',
    });
    expect(handOf(fromTwo, 'p2')).toHaveLength(1);
    const fromOne = act(table(['eclipse-heist-pink', 'yellow-9-a'], ['cyan-1-a']), {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'eclipse-heist-pink',
      targetId: 'p2',
    });
    expect(handIds(fromOne, 'p2')).toEqual(['cyan-1-a']);
  });

  it('quem ficou com 1 carta por causa do Assalto não pode ser pego', () => {
    const state = act(
      table(['eclipse-heist-pink', 'yellow-9-a'], ['cyan-1-a', 'cyan-2-a', 'cyan-3-a']),
      {
        type: 'playCard',
        playerId: 'p1',
        cardId: 'eclipse-heist-pink',
        targetId: 'p2',
      },
    );
    expect(handOf(state, 'p2')).toHaveLength(1);
    expectError(
      state,
      { type: 'catchLastCard', playerId: 'p3', targetId: 'p2' },
      'nothing-to-catch',
    );
  });

  it('cartas com alvo exigem um outro jogador da mão, conectado', () => {
    const state = table(['eclipse-heist-pink', 'yellow-9-a']);
    const play = { type: 'playCard', playerId: 'p1', cardId: 'eclipse-heist-pink' } as const;
    expectError(state, play, 'target-required');
    expectError(state, { ...play, targetId: 'p1' }, 'invalid-target');
    const offline = act(state, { type: 'setConnected', playerId: 'p3', connected: false });
    expectError(offline, { ...play, targetId: 'p3' }, 'invalid-target');
    expectError(
      state,
      { type: 'playCard', playerId: 'p1', cardId: 'yellow-9-a', targetId: 'p2' },
      'target-not-allowed',
    );
  });

  it('o Presente de Grego dá ao alvo as 2 cartas escolhidas', () => {
    const state = act(table(['eclipse-gift-pink', 'yellow-7-a', 'yellow-8-a', 'yellow-9-a']), {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'eclipse-gift-pink',
      targetId: 'p2',
      giftIds: ['yellow-7-a', 'yellow-9-a'],
    });
    expect(handIds(state, 'p1')).toEqual(['yellow-8-a']);
    expect(handIds(state, 'p2')).toEqual(expect.arrayContaining(['yellow-7-a', 'yellow-9-a']));
    expect(handOf(state, 'p2')).toHaveLength(6);
    expect(turnOf(state).lastPlay?.notes).toEqual([{ kind: 'gave', count: 2 }]);
    // Ficou com 1 carta por escolha própria, sem avisar: pode ser pego.
    expect(turnOf(state).lastCardRisk).toBe('p1');
  });

  it('o Presente de Grego nunca zera a mão de quem dá e exige a quantidade certa', () => {
    const three = table(['eclipse-gift-pink', 'yellow-7-a', 'yellow-8-a']);
    const play = {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'eclipse-gift-pink',
      targetId: 'p2',
    } as const;
    expectError(three, { ...play, giftIds: ['yellow-7-a', 'yellow-8-a'] }, 'invalid-gift');
    expectError(three, { ...play, giftIds: [] }, 'invalid-gift');
    expectError(three, { ...play, giftIds: ['cyan-1-a'] }, 'invalid-gift');
    const gave = act(three, { ...play, giftIds: ['yellow-8-a'] });
    expect(handIds(gave, 'p1')).toEqual(['yellow-7-a']);
    const two = act(table(['eclipse-gift-pink', 'yellow-7-a']), play);
    expect(handIds(two, 'p1')).toEqual(['yellow-7-a']);
    expectError(
      table(['pink-9-a', 'yellow-7-a']),
      { type: 'playCard', playerId: 'p1', cardId: 'pink-9-a', giftIds: ['yellow-7-a'] },
      'invalid-gift',
    );
  });

  it('com pacotes, dá para avisar "SUN!" antes de um Presente que deixa 1 carta', () => {
    const state = table(['eclipse-gift-pink', 'yellow-7-a', 'yellow-8-a', 'yellow-9-a']);
    const called = act(state, { type: 'callLastCard', playerId: 'p1' });
    const gave = act(called, {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'eclipse-gift-pink',
      targetId: 'p2',
      giftIds: ['yellow-7-a', 'yellow-9-a'],
    });
    expect(turnOf(gave).lastCardRisk).toBeNull();
    expect(gave.players[0]?.calledLastCard).toBe(true);
  });

  it('o Telescópio mostra a mão do alvo só para quem jogou, por 10 segundos', () => {
    const state = act(
      table(['eclipse-telescope-pink', 'yellow-9-a']),
      { type: 'playCard', playerId: 'p1', cardId: 'eclipse-telescope-pink', targetId: 'p2' },
      ctx(1000),
    );
    const mine = getUnoPlayerView(state, 'p1').phase;
    const theirs = getUnoPlayerView(state, 'p3').phase;
    if (mine.kind !== 'turn' || theirs.kind !== 'turn') throw new Error('fora da vez');
    expect(mine.peek).toEqual({
      playerId: 'p2',
      cards: handOf(state, 'p2'),
      until: 1000 + TELESCOPE_MS,
    });
    expect(theirs.peek).toBeNull();
    expect(theirs.effects).toEqual([]);
    expect(theirs.lastPlay).toMatchObject({ playedBy: 'p1', targetId: 'p2' });

    expectError(state, { type: 'expireEffects' }, 'deadline-not-reached', ctx(5000));
    const expired = act(state, { type: 'expireEffects' }, ctx(1000 + TELESCOPE_MS));
    expect(effectsOf(expired)).toEqual([]);
  });

  it('a Mira faz o alvo perder a próxima vez dele, mesmo longe', () => {
    const four = rigged({
      hands: [['eclipse-crosshair-pink', ...F1], ['pink-1-a', ...F2], F3, F4],
      top: 'pink-5-a',
      settings: eclipse(),
    });
    const marked = act(four, {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'eclipse-crosshair-pink',
      targetId: 'p3',
    });
    expect(turnOf(marked).currentId).toBe('p2');
    expect(effectsOf(marked)).toEqual([{ kind: 'marked', playerId: 'p3' }]);
    const skipped = act(marked, { type: 'playCard', playerId: 'p2', cardId: 'pink-1-a' });
    expect(turnOf(skipped).currentId).toBe('p4');
    expect(effectsOf(skipped)).toEqual([]);
  });

  it('a Mira no próximo jogador funciona como um Pular', () => {
    const state = act(table(['eclipse-crosshair-pink', 'yellow-9-a']), {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'eclipse-crosshair-pink',
      targetId: 'p2',
    });
    expect(turnOf(state).currentId).toBe('p3');
  });
});

describe('Eclipse: Eco', () => {
  const echoOn = (top: string, settings = eclipse(), p1: string[] = []) =>
    rigged({
      hands: [['eclipse-echo-pink', ...p1, ...F1], F2, F3, F4],
      top,
      settings,
    });

  it('sobre um +2 é outro +2', () => {
    const state = act(echoOn('pink-drawTwo-a'), {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'eclipse-echo-pink',
    });
    expect(turnOf(state)).toMatchObject({ currentId: 'p2', drawPenalty: 2, penaltyFloor: 2 });
    expect(turnOf(state).lastPlay?.notes).toEqual([{ kind: 'echoed', cardKind: 'drawTwo' }]);
  });

  it('sobre um Inverter vira o sentido de novo; sobre um Pular, pula', () => {
    const reversed = act(echoOn('pink-reverse-a'), {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'eclipse-echo-pink',
    });
    expect(turnOf(reversed)).toMatchObject({ currentId: 'p4', direction: -1 });
    const skipped = act(echoOn('pink-skip-a'), {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'eclipse-echo-pink',
    });
    expect(turnOf(skipped).currentId).toBe('p3');
  });

  it('sobre um Assalto faz outro Assalto, com alvo novo', () => {
    const state = echoOn('eclipse-heist-cyan', eclipse(), []);
    const colored = { ...state, phase: { ...turnOf(state), color: 'pink' as const } };
    expectError(
      colored,
      { type: 'playCard', playerId: 'p1', cardId: 'eclipse-echo-pink' },
      'target-required',
    );
    const robbed = act(colored, {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'eclipse-echo-pink',
      targetId: 'p3',
    });
    expect(handOf(robbed, 'p3')).toHaveLength(1);
    expect(handOf(robbed, 'p1')).toHaveLength(5);
  });

  it('não copia a Troca de Deck: vale só pela cor', () => {
    const state = rigged({
      hands: [['eclipse-echo-pink', ...F1], F2],
      top: 'deckSwap-a',
      color: 'pink',
      settings: eclipse(),
    });
    expect(turnOf(state).topEffect).toBeNull();
    const played = act(state, { type: 'playCard', playerId: 'p1', cardId: 'eclipse-echo-pink' });
    expect(handOf(played, 'p1')).toHaveLength(3);
    expect(turnOf(played).lastPlay?.notes).toEqual([{ kind: 'echoed', cardKind: null }]);
  });

  it('Eco sobre Eco repete o efeito que o primeiro repetiu', () => {
    const first = act(echoOn('pink-skip-a', eclipse(), ['eclipse-echo-cyan']), {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'eclipse-echo-pink',
    });
    expect(turnOf(first)).toMatchObject({ currentId: 'p3', topEffect: 'skip' });
  });

  it('no Espelho, cada Eco repete o efeito da carta anterior da jogada', () => {
    const state = rigged({
      hands: [['pink-skip-a', 'eclipse-echo-pink', ...F1], F2, F3, F4],
      top: 'pink-5-a',
      settings: eclipse({ mirror: true }),
    });
    const played = act(state, {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'pink-skip-a',
      chainIds: ['eclipse-echo-pink'],
    });
    expect(turnOf(played).currentId).toBe('p4');
  });

  it('cartas com alvo não entram no Espelho, nem um Eco que repetiria um alvo', () => {
    const state = rigged({
      hands: [['eclipse-heist-pink', 'pink-3-a', ...F1], F2],
      top: 'pink-5-a',
      settings: eclipse({ mirror: true }),
    });
    expectError(
      state,
      {
        type: 'playCard',
        playerId: 'p1',
        cardId: 'eclipse-heist-pink',
        targetId: 'p2',
        chainIds: ['pink-3-a'],
      },
      'chain-not-allowed',
    );
  });
});

describe('Eclipse: Trava de Cor', () => {
  const locked = (p2: string[], settings = eclipse()) =>
    act(
      rigged({
        hands: [['eclipse-colorLock-a', ...F1], [...p2, 'pink-9-a'], F3],
        top: 'pink-5-a',
        drawPile: ['wild-a', 'pink-1-a', 'cyan-9-a'],
        settings,
      }),
      { type: 'playCard', playerId: 'p1', cardId: 'eclipse-colorLock-a', color: 'cyan' },
    );

  it('o próximo jogador só pode jogar a cor travada, nem coringas', () => {
    const state = locked(['wild-b', 'cyan-3-a']);
    expect(effectsOf(state)).toEqual([{ kind: 'colorLock', playerId: 'p2', color: 'cyan' }]);
    expectError(
      state,
      { type: 'playCard', playerId: 'p2', cardId: 'wild-b', color: 'cyan' },
      'color-locked',
    );
    expectError(state, { type: 'playCard', playerId: 'p2', cardId: 'pink-9-a' }, 'color-locked');
    const played = act(state, { type: 'playCard', playerId: 'p2', cardId: 'cyan-3-a' });
    expect(effectsOf(played)).toEqual([]);
  });

  it('com Comprar até poder, compra até sair uma carta da cor travada', () => {
    const state = act(locked(['wild-b'], eclipse({ drawUntilPlayable: true })), {
      type: 'drawCard',
      playerId: 'p2',
    });
    expect(handIds(state, 'p2')).toEqual(['wild-b', 'pink-9-a', 'wild-a', 'pink-1-a', 'cyan-9-a']);
    expect(turnOf(state).drawnCardId).toBe('cyan-9-a');
  });

  it('só vale para a vez do próximo: quem compra e passa, solta a trava', () => {
    const state = act(locked(['wild-b']), { type: 'drawCard', playerId: 'p2' });
    expect(turnOf(state).currentId).toBe('p3');
    expect(effectsOf(state)).toEqual([]);
  });
});
