import { midiToHz, playNoise, playTone, type Slot } from './synth';

/**
 * Música ambiente (RA-02): um "lo-fi" tranquilo gerado na hora, sem arquivo de áudio.
 * A partitura (`barNotes`) é uma conta determinística a partir do número do compasso;
 * o tocador agenda os compassos um pouco antes de chegarem.
 */

export type Instrument = 'pad' | 'bass' | 'kick' | 'snare' | 'hat' | 'pluck';

export interface MusicNote {
  readonly instrument: Instrument;
  /** Em que tempo do compasso a nota começa (0 a 3,5). */
  readonly beat: number;
  /** Nota MIDI (instrumentos de percussão não usam). */
  readonly note: number;
}

export const BPM = 76;
export const BEATS_PER_BAR = 4;
const SECONDS_PER_BEAT = 60 / BPM;

/** Cmaj7 → Am7 → Dm7 → G7, um acorde por compasso. */
const PROGRESSION: readonly (readonly number[])[] = [
  [60, 64, 67, 71],
  [57, 60, 64, 67],
  [62, 65, 69, 72],
  [55, 59, 62, 65],
];
/** Escala pentatônica de dó (a melodia nunca "desafina" com os acordes). */
const MELODY_SCALE = [72, 74, 76, 79, 81, 84];
/** Chance de cada colcheia ter uma nota da melodia. */
const MELODY_DENSITY = 0.28;

export function chordOf(bar: number): readonly number[] {
  return PROGRESSION[bar % PROGRESSION.length] ?? PROGRESSION[0] ?? [];
}

/** As notas de um compasso. */
export function barNotes(bar: number): MusicNote[] {
  const chord = chordOf(bar);
  const root = chord[0] ?? 60;
  const notes: MusicNote[] = [
    ...chord.map((note) => ({ instrument: 'pad' as const, beat: 0, note })),
    { instrument: 'bass', beat: 0, note: root - 24 },
    { instrument: 'bass', beat: 2.5, note: root - 24 },
    { instrument: 'kick', beat: 0, note: 0 },
    { instrument: 'kick', beat: 2.5, note: 0 },
    { instrument: 'snare', beat: 1, note: 0 },
    { instrument: 'snare', beat: 3, note: 0 },
  ];
  for (let eighth = 0; eighth < BEATS_PER_BAR * 2; eighth += 1) {
    const beat = eighth / 2;
    if (eighth % 2 === 1) notes.push({ instrument: 'hat', beat, note: 0 });
    if (hash(bar, eighth) < MELODY_DENSITY) {
      const note = MELODY_SCALE[Math.floor(hash(bar, eighth + 100) * MELODY_SCALE.length)];
      if (note !== undefined) notes.push({ instrument: 'pluck', beat, note });
    }
  }
  return notes;
}

function playNote(slot: Slot, { instrument, note }: MusicNote): void {
  const beat = SECONDS_PER_BEAT;
  switch (instrument) {
    case 'pad':
      return playTone(slot, {
        wave: 'triangle',
        from: midiToHz(note),
        duration: beat * BEATS_PER_BAR,
        gain: 0.03,
        attack: 0.5,
        lowpass: 900,
      });
    case 'bass':
      return playTone(slot, {
        from: midiToHz(note),
        duration: beat * 1.8,
        gain: 0.14,
        attack: 0.02,
      });
    case 'kick':
      return playTone(slot, { from: 120, to: 45, duration: 0.22, gain: 0.2 });
    case 'snare':
      return playNoise(slot, {
        duration: 0.14,
        gain: 0.04,
        filter: 'bandpass',
        from: 1800,
        q: 0.7,
      });
    case 'hat':
      return playNoise(slot, { duration: 0.03, gain: 0.02, filter: 'highpass', from: 7000 });
    case 'pluck':
      return playTone(slot, {
        wave: 'triangle',
        from: midiToHz(note),
        duration: beat * 0.9,
        gain: 0.045,
        lowpass: 2200,
      });
  }
}

/** Quanto tempo antes os compassos são agendados (o navegador toca no instante exato). */
const LOOKAHEAD_S = 0.6;
const SCHEDULER_INTERVAL_MS = 150;

/** Toca a música em `output` até `stop`. */
export function startMusic(context: BaseAudioContext, output: AudioNode): () => void {
  const barSeconds = SECONDS_PER_BEAT * BEATS_PER_BAR;
  const startAt = context.currentTime + 0.1;
  let nextBar = 0;

  function schedule(): void {
    while (startAt + nextBar * barSeconds < context.currentTime + LOOKAHEAD_S) {
      const barStart = startAt + nextBar * barSeconds;
      for (const note of barNotes(nextBar)) {
        playNote({ context, output, at: barStart + note.beat * SECONDS_PER_BEAT }, note);
      }
      nextBar += 1;
    }
  }

  schedule();
  const timer = setInterval(schedule, SCHEDULER_INTERVAL_MS);
  return () => clearInterval(timer);
}

/** Número pseudoaleatório em [0, 1) a partir de dois inteiros (a mesma partitura sempre). */
function hash(a: number, b: number): number {
  let value = Math.imul(a + 1, 0x9e3779b1) ^ Math.imul(b + 7, 0x85ebca77);
  value = Math.imul(value ^ (value >>> 15), 0x2c1b3c6d);
  value ^= value >>> 13;
  return (value >>> 0) / 4294967296;
}
