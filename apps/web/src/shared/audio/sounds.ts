import { midiToHz, playNoise, playTone, type Slot } from './synth';

/** Efeitos sonoros do jogo (RA-01). */
export type SoundId =
  | 'shuffle'
  | 'draw'
  | 'play'
  | 'flip'
  | 'point'
  | 'victory'
  | 'tick'
  | 'chat'
  | 'emote'
  | 'clap'
  | 'slam'
  | 'skip'
  | 'reverse'
  | 'drawPenalty'
  | 'sunCall'
  | 'caught'
  | 'handWin'
  | 'ghostLaugh';

/** Toca uma sequência de notas (MIDI), uma depois da outra. */
function arpeggio(slot: Slot, notes: readonly number[], step: number, gain: number): void {
  notes.forEach((note, index) => {
    playTone(
      { ...slot, at: slot.at + index * step },
      { wave: 'triangle', from: midiToHz(note), duration: step * 2.5, gain },
    );
  });
}

/** Como gerar cada som a partir dos instrumentos de `synth.ts`. */
const RECIPES: Readonly<Record<SoundId, (slot: Slot) => void>> = {
  // Cartas sendo embaralhadas: vários "tlec" rápidos.
  shuffle(slot) {
    for (let i = 0; i < 12; i += 1) {
      playNoise(
        { ...slot, at: slot.at + i * 0.04 + (i % 3) * 0.004 },
        { duration: 0.035, gain: 0.22, filter: 'bandpass', from: 2600 + (i % 4) * 400, q: 1.4 },
      );
    }
  },
  // Carta deslizando do monte.
  draw(slot) {
    playNoise(slot, {
      duration: 0.16,
      gain: 0.18,
      filter: 'bandpass',
      from: 900,
      to: 3200,
      q: 0.8,
    });
  },
  // Carta batendo na mesa.
  play(slot) {
    playNoise(slot, { duration: 0.07, gain: 0.45, filter: 'lowpass', from: 1800 });
    playTone(slot, { from: 150, to: 60, duration: 0.09, gain: 0.28 });
  },
  flip(slot) {
    playNoise(slot, { duration: 0.05, gain: 0.2, filter: 'highpass', from: 2200 });
    playTone(slot, { wave: 'triangle', from: 620, to: 940, duration: 0.07, gain: 0.08 });
  },
  point(slot) {
    arpeggio(slot, [72, 76, 79, 84], 0.08, 0.16);
  },
  victory(slot) {
    arpeggio(slot, [67, 72, 76, 79], 0.14, 0.18);
    for (const note of [72, 76, 79, 84]) {
      playTone(
        { ...slot, at: slot.at + 0.6 },
        { wave: 'triangle', from: midiToHz(note), duration: 1.2, gain: 0.1, attack: 0.02 },
      );
    }
  },
  // Relógio acabando.
  tick(slot) {
    playTone(slot, { wave: 'square', from: 1050, duration: 0.04, gain: 0.05, lowpass: 3000 });
  },
  // "Pop" de mensagem nova.
  chat(slot) {
    playTone(slot, { from: 520, to: 980, duration: 0.09, gain: 0.18 });
  },
  // "Boing" genérico de emote.
  emote(slot) {
    playTone(slot, { wave: 'triangle', from: 280, to: 620, duration: 0.16, gain: 0.16 });
    playTone({ ...slot, at: slot.at + 0.08 }, { from: 620, to: 420, duration: 0.12, gain: 0.08 });
  },
  clap(slot) {
    for (let i = 0; i < 4; i += 1) {
      playNoise(
        { ...slot, at: slot.at + i * 0.2 },
        { duration: 0.06, gain: 0.3, filter: 'bandpass', from: 1400, q: 0.9 },
      );
    }
  },
  // Soco na mesa.
  slam(slot) {
    for (let i = 0; i < 3; i += 1) {
      const at = slot.at + i * 0.52;
      playTone({ ...slot, at }, { from: 110, to: 42, duration: 0.25, gain: 0.5 });
      playNoise({ ...slot, at }, { duration: 0.12, gain: 0.3, filter: 'lowpass', from: 500 });
    }
  },
  // SUN: "bloqueado!" (Pular).
  skip(slot) {
    playNoise(slot, { duration: 0.12, gain: 0.2, filter: 'bandpass', from: 3000, to: 600, q: 1 });
    playTone(
      { ...slot, at: slot.at + 0.05 },
      { wave: 'square', from: 330, duration: 0.08, gain: 0.07, lowpass: 2000 },
    );
    playTone(
      { ...slot, at: slot.at + 0.15 },
      { wave: 'square', from: 220, duration: 0.12, gain: 0.07, lowpass: 2000 },
    );
  },
  // SUN: sobe e desce, como as setas girando (Inverter).
  reverse(slot) {
    playTone(slot, { wave: 'triangle', from: 300, to: 900, duration: 0.18, gain: 0.14 });
    playTone(
      { ...slot, at: slot.at + 0.18 },
      { wave: 'triangle', from: 900, to: 300, duration: 0.18, gain: 0.14 },
    );
  },
  // SUN: +2/+4, um "vuuum" grave de ameaça.
  drawPenalty(slot) {
    playTone(slot, {
      wave: 'sawtooth',
      from: 220,
      to: 70,
      duration: 0.45,
      gain: 0.12,
      lowpass: 900,
    });
    playTone(
      { ...slot, at: slot.at + 0.06 },
      { wave: 'sawtooth', from: 330, to: 105, duration: 0.4, gain: 0.08, lowpass: 900 },
    );
  },
  // SUN: o grito "SUN!" (fanfarra curta e brilhante).
  sunCall(slot) {
    arpeggio(slot, [76, 81, 88], 0.06, 0.16);
  },
  // SUN: "Pegou!" (campainha de erro).
  caught(slot) {
    playTone(slot, { wave: 'square', from: 160, duration: 0.32, gain: 0.08, lowpass: 1600 });
    playTone(
      { ...slot, at: slot.at + 0.02 },
      { wave: 'square', from: 170, duration: 0.3, gain: 0.06, lowpass: 1600 },
    );
  },
  // SUN: risada do fantasma da Troca de Deck ("rá-rá-rá" descendo, com um eco grave embaixo).
  ghostLaugh(slot) {
    playTone(slot, { from: 190, to: 85, duration: 1.3, gain: 0.07, attack: 0.15 });
    for (let i = 0; i < 6; i += 1) {
      const at = slot.at + 0.12 + i * 0.14;
      const pitch = 560 - i * 34;
      const voice = { from: pitch * 1.18, to: pitch * 0.82, duration: 0.11, attack: 0.01 };
      playTone({ ...slot, at }, { ...voice, wave: 'sawtooth', gain: 0.09, lowpass: 1700 });
      playTone(
        { ...slot, at },
        {
          ...voice,
          wave: 'square',
          from: voice.from / 2,
          to: voice.to / 2,
          gain: 0.04,
          lowpass: 900,
        },
      );
      playNoise(
        { ...slot, at },
        { duration: 0.08, gain: 0.06, filter: 'bandpass', from: 1300, q: 1.2 },
      );
    }
  },
  // SUN: alguém zerou a mão.
  handWin(slot) {
    arpeggio(slot, [72, 76, 79, 84, 88], 0.07, 0.16);
  },
};

export function playRecipe(id: SoundId, slot: Slot): void {
  RECIPES[id](slot);
}
