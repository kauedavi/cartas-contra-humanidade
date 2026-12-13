import { loadAudioSettings, saveAudioSettings, type AudioSettings } from './audioSettings';
import { startMusic } from './music';
import { playRecipe, type SoundId } from './sounds';

/**
 * Áudio do jogo: um único `AudioContext`, com um volume para os efeitos e outro para a música.
 *
 * Os navegadores só liberam o som depois que a pessoa interage com a página (clique ou
 * tecla): até lá o contexto fica "suspenso" e os efeitos são simplesmente pulados.
 */

interface Engine {
  readonly context: AudioContext;
  readonly effects: GainNode;
  readonly music: GainNode;
}

let engine: Engine | null = null;
let settings = loadAudioSettings();
const listeners = new Set<() => void>();
let isMusicWanted = false;
let stopMusic: (() => void) | null = null;

function getEngine(): Engine | null {
  if (engine) return engine;
  if (typeof AudioContext === 'undefined') return null;
  const context = new AudioContext();
  const effects = context.createGain();
  const music = context.createGain();
  effects.connect(context.destination);
  music.connect(context.destination);
  engine = { context, effects, music };
  applyVolumes(engine);
  if (context.state !== 'running') waitForGesture(context);
  return engine;
}

function waitForGesture(context: AudioContext): void {
  const events = ['pointerdown', 'keydown'] as const;
  const unlock = () => {
    for (const event of events) window.removeEventListener(event, unlock);
    void context.resume().then(syncMusic);
  };
  for (const event of events) window.addEventListener(event, unlock);
}

/** O ouvido percebe volume de forma não linear: o quadrado deixa o controle mais natural. */
function applyVolumes({ effects, music }: Engine): void {
  effects.gain.value = settings.effects ** 2;
  music.gain.value = settings.music ** 2;
}

function syncMusic(): void {
  const shouldPlay = isMusicWanted && settings.isMusicOn && settings.music > 0;
  if (!shouldPlay) {
    stopMusic?.();
    stopMusic = null;
    return;
  }
  const current = getEngine();
  if (stopMusic || !current || current.context.state !== 'running') return;
  stopMusic = startMusic(current.context, current.music);
}

/** Toca um efeito sonoro agora (se o som já estiver liberado). */
export function playSound(id: SoundId): void {
  const current = getEngine();
  if (!current || current.context.state !== 'running' || settings.effects === 0) return;
  playRecipe(id, {
    context: current.context,
    output: current.effects,
    at: current.context.currentTime,
  });
}

/** Liga ou desliga a música ambiente (ela só toca se o jogador não a desligou). */
export function setMusicWanted(isWanted: boolean): void {
  isMusicWanted = isWanted;
  if (isWanted) getEngine();
  syncMusic();
}

export function getAudioSettings(): AudioSettings {
  return settings;
}

export function subscribeAudioSettings(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function updateAudioSettings(patch: Partial<AudioSettings>): void {
  settings = { ...settings, ...patch };
  saveAudioSettings(settings);
  if (engine) applyVolumes(engine);
  syncMusic();
  for (const listener of [...listeners]) listener();
}
