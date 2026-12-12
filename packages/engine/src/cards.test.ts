import { describe, expect, it } from 'vitest';
import { fillBlackCard, type BlackCard, type WhiteCard } from './cards';

const white = (text: string): WhiteCard => ({ id: text, text });
const joined = (black: BlackCard, answers: WhiteCard[]) =>
  fillBlackCard(black, answers)
    .map((segment) => segment.text)
    .join('');

describe('fillBlackCard', () => {
  it('preenche uma lacuna removendo o ponto final da resposta', () => {
    const black: BlackCard = { id: 'b1', text: 'Eu tenho 99 problemas mas ___ não é um.', pick: 1 };
    expect(joined(black, [white('Um pato.')])).toBe('Eu tenho 99 problemas mas Um pato não é um.');
  });

  it('preenche duas lacunas na ordem em que as respostas foram jogadas', () => {
    const black: BlackCard = { id: 'b2', text: 'O Óscar de ___ vai para ___.', pick: 2 };
    expect(joined(black, [white('melhor bigode'), white('Faustão')])).toBe(
      'O Óscar de melhor bigode vai para Faustão.',
    );
  });

  it('coloca a resposta no final quando a carta é uma pergunta', () => {
    const black: BlackCard = { id: 'b3', text: 'Que cheiro é esse?', pick: 1 };
    expect(joined(black, [white('Pizza de ontem.')])).toBe('Que cheiro é esse? Pizza de ontem');
  });

  it('junta duas respostas com "e" quando a pergunta pede 2', () => {
    const black: BlackCard = {
      id: 'b6',
      text: 'Qual a próxima dupla de super-herói/ajudante?',
      pick: 2,
    };
    expect(joined(black, [white('Faustão.'), white('Um pombo.')])).toBe(
      'Qual a próxima dupla de super-herói/ajudante? Faustão e Um pombo',
    );
  });

  it('marca os segmentos que vieram das respostas', () => {
    const black: BlackCard = { id: 'b4', text: '___ é vida.', pick: 1 };
    expect(fillBlackCard(black, [white('Coxinha')])).toEqual([
      { text: 'Coxinha', fromAnswer: true },
      { text: ' é vida.', fromAnswer: false },
    ]);
  });

  it('mantém a lacuna visível enquanto faltam respostas', () => {
    const black: BlackCard = { id: 'b5', text: '___ e ___.', pick: 2 };
    expect(joined(black, [white('Arroz')])).toBe('Arroz e ___.');
  });
});
