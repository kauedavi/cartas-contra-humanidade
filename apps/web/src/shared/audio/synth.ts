/**
 * Instrumentos mínimos para gerar sons na hora, com a Web Audio API do navegador:
 * um tom (oscilador com envelope) e um chiado (ruído filtrado). Assim o jogo não precisa
 * de arquivos de som nem de bibliotecas.
 */

/** Onde e quando tocar: o contexto de áudio, a saída e o instante (relógio do áudio, em s). */
export interface Slot {
  readonly context: BaseAudioContext;
  readonly output: AudioNode;
  readonly at: number;
}

/** Abaixo disso o volume é inaudível (rampas exponenciais não chegam a zero). */
const SILENCE = 0.0001;

export interface ToneOptions {
  readonly wave?: OscillatorType;
  /** Frequência no começo e no fim (Hz). Sem `to`, o tom fica parado. */
  readonly from: number;
  readonly to?: number;
  readonly duration: number;
  readonly gain: number;
  /** Tempo até o volume máximo (s). */
  readonly attack?: number;
  /** Corte de agudos (Hz), para sons mais macios. */
  readonly lowpass?: number;
}

export function playTone({ context, output, at }: Slot, options: ToneOptions): void {
  const { wave = 'sine', from, to = from, duration, gain, attack = 0.005, lowpass } = options;
  const oscillator = context.createOscillator();
  oscillator.type = wave;
  oscillator.frequency.setValueAtTime(from, at);
  if (to !== from) oscillator.frequency.exponentialRampToValueAtTime(to, at + duration);

  const amp = envelope(context, at, { gain, attack, duration });
  const destination = lowpass ? filterInto(context, output, 'lowpass', lowpass) : output;
  oscillator.connect(amp).connect(destination);
  oscillator.start(at);
  oscillator.stop(at + duration + 0.05);
}

export interface NoiseOptions {
  readonly duration: number;
  readonly gain: number;
  readonly filter: BiquadFilterType;
  /** Frequência do filtro no começo e no fim (Hz). */
  readonly from: number;
  readonly to?: number;
  readonly q?: number;
  readonly attack?: number;
}

export function playNoise({ context, output, at }: Slot, options: NoiseOptions): void {
  const { duration, gain, filter, from, to = from, q = 1, attack = 0.002 } = options;
  const source = context.createBufferSource();
  source.buffer = noiseBuffer(context);

  const shaper = context.createBiquadFilter();
  shaper.type = filter;
  shaper.Q.value = q;
  shaper.frequency.setValueAtTime(from, at);
  if (to !== from) shaper.frequency.exponentialRampToValueAtTime(to, at + duration);

  source
    .connect(shaper)
    .connect(envelope(context, at, { gain, attack, duration }))
    .connect(output);
  source.start(at);
  source.stop(at + duration + 0.05);
}

/** Volume que sobe rápido e cai até sumir no fim do som. */
function envelope(
  context: BaseAudioContext,
  at: number,
  { gain, attack, duration }: { gain: number; attack: number; duration: number },
): GainNode {
  const amp = context.createGain();
  amp.gain.setValueAtTime(SILENCE, at);
  amp.gain.exponentialRampToValueAtTime(Math.max(gain, SILENCE), at + attack);
  amp.gain.exponentialRampToValueAtTime(SILENCE, at + Math.max(duration, attack + 0.01));
  return amp;
}

function filterInto(
  context: BaseAudioContext,
  output: AudioNode,
  type: BiquadFilterType,
  frequency: number,
): BiquadFilterNode {
  const filter = context.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = frequency;
  filter.connect(output);
  return filter;
}

/** Um segundo de ruído branco, criado uma vez por contexto. */
const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();

function noiseBuffer(context: BaseAudioContext): AudioBuffer {
  const cached = noiseBuffers.get(context);
  if (cached) return cached;
  const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  noiseBuffers.set(context, buffer);
  return buffer;
}

/** Frequência (Hz) de uma nota MIDI (60 = dó central). */
export function midiToHz(note: number): number {
  return 440 * 2 ** ((note - 69) / 12);
}
