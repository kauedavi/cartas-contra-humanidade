/**
 * Volumes do jogo (RA-02): música e efeitos separados, de 0 a 1. Ficam salvos no navegador.
 */
export interface AudioSettings {
  readonly effects: number;
  readonly music: number;
  /** A música é opcional: dá para desligar sem perder o volume escolhido. */
  readonly isMusicOn: boolean;
}

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  effects: 0.8,
  music: 0.35,
  isMusicOn: true,
};

const STORAGE_KEY = 'cah:audio';

/** Lê as configurações salvas; o que estiver faltando ou estragado volta ao padrão. */
export function parseAudioSettings(data: unknown): AudioSettings {
  if (typeof data !== 'object' || data === null) return DEFAULT_AUDIO_SETTINGS;
  const read = (key: keyof AudioSettings) => (key in data ? Reflect.get(data, key) : undefined);
  const effects = read('effects');
  const music = read('music');
  const isMusicOn = read('isMusicOn');
  return {
    effects: isVolume(effects) ? effects : DEFAULT_AUDIO_SETTINGS.effects,
    music: isVolume(music) ? music : DEFAULT_AUDIO_SETTINGS.music,
    isMusicOn: typeof isMusicOn === 'boolean' ? isMusicOn : DEFAULT_AUDIO_SETTINGS.isMusicOn,
  };
}

function isVolume(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1;
}

export function loadAudioSettings(): AudioSettings {
  try {
    return parseAudioSettings(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null'));
  } catch {
    return DEFAULT_AUDIO_SETTINGS;
  }
}

export function saveAudioSettings(settings: AudioSettings): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}
