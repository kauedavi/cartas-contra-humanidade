import { WRONG_GAME } from '@cah/protocol';
import { describe, expect, it } from 'vitest';
import { GAME_ERROR_TEXT, UNO_ERROR_TEXT } from '@/shared/text/messages';
import { adminErrorText } from './useAdminCommand';

describe('texto da recusa no painel de admin', () => {
  it('usa a explicação do jogo da sala, mesmo quando o motivo tem o mesmo nome nos dois', () => {
    expect(adminErrorText('card-unavailable', 'uno')).toBe(UNO_ERROR_TEXT['card-unavailable']);
    expect(adminErrorText('card-unavailable', 'cah')).toBe(GAME_ERROR_TEXT['card-unavailable']);
  });

  it('explica comandos de outro jogo', () => {
    expect(adminErrorText(WRONG_GAME, 'uno')).toMatch(/não vale/);
  });
});
