import { describe, expect, it } from 'vitest';
import { canFollowInPlay, canPlayCard, isIdenticalCard, isMirrorMatch } from './playable';
import { card, playContext, settingsWith } from './testing/fixtures';

const top = card('pink-5-a');

describe('canPlayCard: regra de descarte (RU-04)', () => {
  it('aceita a mesma cor, o mesmo número e coringas', () => {
    expect(canPlayCard(card('pink-9-a'), playContext(top, 'pink'))).toBe(true);
    expect(canPlayCard(card('cyan-5-a'), playContext(top, 'pink'))).toBe(true);
    expect(canPlayCard(card('wild-a'), playContext(top, 'pink'))).toBe(true);
    expect(canPlayCard(card('wildDrawFour-a'), playContext(top, 'pink'))).toBe(true);
  });

  it('recusa cor e número diferentes', () => {
    expect(canPlayCard(card('cyan-4-a'), playContext(top, 'pink'))).toBe(false);
    expect(canPlayCard(card('cyan-skip-a'), playContext(top, 'pink'))).toBe(false);
  });

  it('aceita o mesmo símbolo em outra cor (também nas cartas de pacote)', () => {
    const skip = card('pink-skip-a');
    expect(canPlayCard(card('cyan-skip-a'), playContext(skip, 'pink'))).toBe(true);
    expect(canPlayCard(card('cyan-reverse-a'), playContext(skip, 'pink'))).toBe(false);
    const echo = card('eclipse-echo-pink');
    expect(canPlayCard(card('eclipse-echo-cyan'), playContext(echo, 'pink'))).toBe(true);
  });

  it('depois de um coringa, vale só a cor escolhida', () => {
    const wild = card('wild-a');
    expect(canPlayCard(card('yellow-1-a'), playContext(wild, 'yellow'))).toBe(true);
    expect(canPlayCard(card('pink-1-a'), playContext(wild, 'yellow'))).toBe(false);
  });

  it('o Dobro só entra com acúmulo pendente; o Anular vira coringa simples', () => {
    expect(canPlayCard(card('supernova-doubler-a'), playContext(top, 'pink'))).toBe(false);
    expect(canPlayCard(card('eclipse-nullify-a'), playContext(top, 'pink'))).toBe(true);
  });
});

describe('canPlayCard: acúmulo (RUC-1 e a escada do Supernova)', () => {
  const drawTwo = card('pink-drawTwo-a');
  const drawFour = card('wildDrawFour-a');

  it('clássico: +2 sobre +2 e +4 sobre qualquer um, nunca +2 sobre +4', () => {
    const onTwo = playContext(drawTwo, 'pink', { drawPenalty: 2 });
    const onFour = playContext(drawFour, 'pink', { drawPenalty: 4 });
    expect(canPlayCard(card('cyan-drawTwo-a'), onTwo)).toBe(true);
    expect(canPlayCard(card('wildDrawFour-b'), onTwo)).toBe(true);
    expect(canPlayCard(card('wildDrawFour-b'), onFour)).toBe(true);
    expect(canPlayCard(card('pink-drawTwo-b'), onFour)).toBe(false);
    expect(canPlayCard(card('pink-9-a'), onTwo)).toBe(false);
    expect(canPlayCard(card('wild-a'), onTwo)).toBe(false);
    expect(canPlayCard(card('deckSwap-a'), onFour)).toBe(false);
  });

  it('a escada: responde com uma carta de compra igual ou maior que a última', () => {
    const onSix = playContext(card('supernova-drawSix-pink'), 'pink', { drawPenalty: 8 });
    expect(onSix.penaltyFloor).toBe(6);
    expect(canPlayCard(card('cyan-drawTwo-a'), onSix)).toBe(false);
    expect(canPlayCard(card('wildDrawFour-a'), onSix)).toBe(false);
    expect(canPlayCard(card('supernova-drawSix-cyan'), onSix)).toBe(true);
    expect(canPlayCard(card('supernova-drawTen-a'), onSix)).toBe(true);
  });

  it('com a Sequência, qualquer carta de compra responde qualquer outra', () => {
    const onTen = playContext(card('supernova-drawTen-a'), 'pink', {
      drawPenalty: 10,
      stack: 'mixed',
    });
    expect(canPlayCard(card('cyan-drawTwo-a'), onTen)).toBe(true);
  });

  it('Refletor, Desvio, Anular e Dobro respondem em qualquer cor, até sem Acumular', () => {
    const off = playContext(drawFour, 'pink', { drawPenalty: 4, stack: 'off' });
    expect(canPlayCard(card('eclipse-reflect-cyan'), off)).toBe(true);
    expect(canPlayCard(card('eclipse-deflect-yellow'), off)).toBe(true);
    expect(canPlayCard(card('eclipse-nullify-a'), off)).toBe(true);
    expect(canPlayCard(card('supernova-doubler-a'), off)).toBe(true);
    expect(canPlayCard(card('wildDrawFour-b'), off)).toBe(false);
    expect(canPlayCard(card('eclipse-echo-pink'), off)).toBe(false);
  });
});

describe('canPlayCard: efeitos dos pacotes na mesa', () => {
  it('Trava de Cor: só a cor travada, nem coringas', () => {
    const locked = playContext(card('eclipse-colorLock-a'), 'cyan', { lockedColor: 'cyan' });
    expect(canPlayCard(card('cyan-2-a'), locked)).toBe(true);
    expect(canPlayCard(card('cyan-skip-a'), locked)).toBe(true);
    expect(canPlayCard(card('wild-a'), locked)).toBe(false);
    expect(canPlayCard(card('wildDrawFour-a'), locked)).toBe(false);
    expect(canPlayCard(card('pink-2-a'), locked)).toBe(false);
  });

  it('Gravidade: ninguém joga cartas sem cor, nem para responder ao acúmulo', () => {
    const heavy = playContext(top, 'pink', { isGravity: true });
    expect(canPlayCard(card('wild-a'), heavy)).toBe(false);
    expect(canPlayCard(card('pink-1-a'), heavy)).toBe(true);
    const stacked = playContext(card('pink-drawTwo-a'), 'pink', {
      drawPenalty: 2,
      isGravity: true,
    });
    expect(canPlayCard(card('wildDrawFour-a'), stacked)).toBe(false);
    expect(canPlayCard(card('cyan-drawTwo-a'), stacked)).toBe(true);
  });

  it('Sol Nascente: a cor escolhida entra sobre qualquer carta', () => {
    const sunny = playContext(top, 'pink', { risingColor: 'yellow' });
    expect(canPlayCard(card('yellow-skip-a'), sunny)).toBe(true);
    expect(canPlayCard(card('cyan-3-a'), sunny)).toBe(false);
  });

  it('Lua Cheia: cada número combina com 9 − ele, e números iguais deixam de combinar', () => {
    const moon = playContext(card('pink-2-a'), 'pink', { isFullMoon: true });
    expect(canPlayCard(card('cyan-7-a'), moon)).toBe(true);
    expect(canPlayCard(card('cyan-2-a'), moon)).toBe(false);
    expect(canPlayCard(card('pink-4-a'), moon)).toBe(true);
    const nine = playContext(card('pink-9-a'), 'pink', { isFullMoon: true });
    expect(canPlayCard(card('yellow-0-a'), nine)).toBe(true);
  });

  it('Apagão Solar: sem saber a cor, toda carta colorida pode ser tentada', () => {
    const dark = playContext(card('orbit-solarBlackout-a'), null);
    expect(canPlayCard(card('purple-8-a'), dark)).toBe(true);
    expect(canPlayCard(card('wild-a'), dark)).toBe(true);
  });
});

describe('Corte e Espelho com os pacotes (2.7.5)', () => {
  it('só o +6 corta, como o +2', () => {
    const six = card('supernova-drawSix-pink');
    expect(isIdenticalCard(card('supernova-drawSix-pink'), six)).toBe(true);
    const reflect = card('eclipse-reflect-pink');
    expect(isIdenticalCard(card('eclipse-reflect-pink'), reflect)).toBe(false);
  });

  it('no Espelho, só +6 e Eco entram', () => {
    expect(isMirrorMatch(card('eclipse-echo-pink'), card('pink-skip-a'))).toBe(true);
    expect(isMirrorMatch(card('supernova-drawSix-cyan'), card('supernova-drawSix-pink'))).toBe(
      true,
    );
    expect(isMirrorMatch(card('pink-3-a'), card('eclipse-heist-pink'))).toBe(false);
    expect(isMirrorMatch(card('orbit-gravity-pink'), card('pink-3-a'))).toBe(false);
  });

  it('na Sequência, +6 e +10 entram com +2 e +4', () => {
    const rules = settingsWith({ houseRules: { drawSequence: true } }).houseRules;
    expect(canFollowInPlay(card('supernova-drawTen-a'), card('pink-drawTwo-a'), rules)).toBe(true);
    expect(canFollowInPlay(card('supernova-drawSix-cyan'), card('wildDrawFour-a'), rules)).toBe(
      true,
    );
  });
});
