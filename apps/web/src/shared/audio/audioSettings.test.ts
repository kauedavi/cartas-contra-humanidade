import { describe, expect, it } from 'vitest';
import { DEFAULT_AUDIO_SETTINGS, parseAudioSettings } from './audioSettings';

describe('configurações de som', () => {
  it('aceita configurações válidas', () => {
    const settings = { effects: 0.2, music: 0, isMusicOn: false };
    expect(parseAudioSettings(settings)).toEqual(settings);
  });

  it('volta ao padrão no que estiver faltando ou estragado', () => {
    expect(parseAudioSettings({ effects: 7, music: 'alto' })).toEqual(DEFAULT_AUDIO_SETTINGS);
    expect(parseAudioSettings({ effects: 0.1 })).toEqual({
      ...DEFAULT_AUDIO_SETTINGS,
      effects: 0.1,
    });
  });

  it('ignora lixo', () => {
    expect(parseAudioSettings(null)).toEqual(DEFAULT_AUDIO_SETTINGS);
    expect(parseAudioSettings('volume máximo')).toEqual(DEFAULT_AUDIO_SETTINGS);
  });
});
