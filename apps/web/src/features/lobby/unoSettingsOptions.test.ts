import { DEFAULT_UNO_SETTINGS, isValidUnoSettings } from '@cah/engine-uno';
import { describe, expect, it } from 'vitest';
import { UNO_TARGET_OPTIONS, UNO_TURN_OPTIONS } from './unoSettingsOptions';

describe('opções de regras do SUN', () => {
  it('toda meta de pontos oferecida é aceita pelo motor', () => {
    expect(UNO_TARGET_OPTIONS).toHaveLength(19);
    for (const targetScore of UNO_TARGET_OPTIONS) {
      expect(isValidUnoSettings({ ...DEFAULT_UNO_SETTINGS, targetScore })).toBe(true);
    }
  });

  it('todo tempo por vez oferecido é aceito pelo motor', () => {
    for (const turnSeconds of UNO_TURN_OPTIONS) {
      expect(isValidUnoSettings({ ...DEFAULT_UNO_SETTINGS, turnSeconds })).toBe(true);
    }
  });

  it('os valores padrão aparecem entre as opções', () => {
    expect(UNO_TARGET_OPTIONS).toContain(DEFAULT_UNO_SETTINGS.targetScore);
    expect(UNO_TURN_OPTIONS).toContain(DEFAULT_UNO_SETTINGS.turnSeconds);
  });
});
