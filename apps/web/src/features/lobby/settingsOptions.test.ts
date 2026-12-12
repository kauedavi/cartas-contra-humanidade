import { DEFAULT_SETTINGS, isValidSettings } from '@cah/engine';
import { describe, expect, it } from 'vitest';
import {
  POINTS_OPTIONS,
  TIME_LIMIT_OPTIONS,
  timeLimitFromValue,
  timeLimitLabel,
  timeLimitToValue,
} from './settingsOptions';

describe('opções de configuração', () => {
  it('toda meta de pontos oferecida é aceita pelo motor', () => {
    for (const pointsToWin of POINTS_OPTIONS) {
      expect(isValidSettings({ ...DEFAULT_SETTINGS, pointsToWin })).toBe(true);
    }
  });

  it('todo tempo-limite oferecido é aceito pelo motor', () => {
    for (const limit of TIME_LIMIT_OPTIONS) {
      const settings = { ...DEFAULT_SETTINGS, playTimeLimitSec: limit, judgeTimeLimitSec: limit };
      expect(isValidSettings(settings)).toBe(true);
    }
  });

  it('os valores padrão aparecem entre as opções', () => {
    expect(POINTS_OPTIONS).toContain(DEFAULT_SETTINGS.pointsToWin);
    expect(TIME_LIMIT_OPTIONS).toContain(DEFAULT_SETTINGS.playTimeLimitSec);
    expect(TIME_LIMIT_OPTIONS).toContain(DEFAULT_SETTINGS.judgeTimeLimitSec);
  });
});

describe('tempo-limite no <select>', () => {
  it('ida e volta preserva o valor', () => {
    for (const limit of TIME_LIMIT_OPTIONS) {
      expect(timeLimitFromValue(timeLimitToValue(limit))).toBe(limit);
    }
  });

  it('texto inesperado vira "sem limite"', () => {
    expect(timeLimitFromValue('abc')).toBeNull();
  });

  it('descreve o tempo em português', () => {
    expect(timeLimitLabel(null)).toBe('Sem limite');
    expect(timeLimitLabel(60)).toBe('60 segundos');
  });
});
