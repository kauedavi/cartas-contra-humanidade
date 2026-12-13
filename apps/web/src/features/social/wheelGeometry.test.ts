import { describe, expect, it } from 'vitest';
import { slotAngle, slotAt } from './wheelGeometry';

describe('roda de emotes', () => {
  it('a primeira opção fica no alto e as outras seguem no sentido horário', () => {
    expect(slotAngle(0, 12)).toBe(0);
    expect(slotAngle(3, 12)).toBe(90);
  });

  it('aponta a opção na direção do mouse', () => {
    expect(slotAt(0, -100, 8, 20)).toBe(0); // para cima
    expect(slotAt(100, 0, 8, 20)).toBe(2); // para a direita
    expect(slotAt(0, 100, 8, 20)).toBe(4); // para baixo
    expect(slotAt(-100, 0, 8, 20)).toBe(6); // para a esquerda
    expect(slotAt(-10, -100, 8, 20)).toBe(0); // um pouco à esquerda do alto ainda é a primeira
  });

  it('perto do centro não aponta nenhuma (dá para desistir)', () => {
    expect(slotAt(5, 5, 8, 20)).toBeNull();
  });

  it('roda vazia não tem opção', () => {
    expect(slotAt(100, 0, 0, 20)).toBeNull();
  });
});
