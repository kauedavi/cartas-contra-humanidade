import { describe, expect, it } from 'vitest';
import {
  ROOM_CODE_LENGTH,
  generateRoomCode,
  isValidRoomCode,
  normalizeRoomCode,
} from './room-code';

describe('código da sala', () => {
  it('gera códigos válidos e sem caracteres ambíguos', () => {
    for (let i = 0; i < 200; i++) {
      const code = generateRoomCode();
      expect(code).toHaveLength(ROOM_CODE_LENGTH);
      expect(isValidRoomCode(code)).toBe(true);
      expect(code).not.toMatch(/[01OIL]/);
    }
  });

  it('normaliza o que o jogador digitou', () => {
    expect(normalizeRoomCode(' kx7-pq ')).toBe('KX7PQ');
  });

  it.each(['ABC', 'ABCDEF', 'ABCD0', 'abcde'])('recusa código inválido: %s', (code) => {
    expect(isValidRoomCode(code)).toBe(false);
  });
});
