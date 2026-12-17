import type { UnoCard } from '@cah/engine-uno';
import type { UnoView } from '@cah/protocol';
import type { SoundId } from '@/shared/audio';
import { gotDeckSwapFromPile } from './deckSwapLuck';
import { SUN_SHOUT, shoutsBetween } from './table/tableEvents';
import { topCardOf } from './table/unoTableLayout';

/** Som extra de cada carta especial, além da batida na mesa (RUV-10). */
const CARD_SOUNDS: Partial<Readonly<Record<UnoCard['kind'], SoundId>>> = {
  skip: 'skip',
  reverse: 'reverse',
  drawTwo: 'drawPenalty',
  wildDrawFour: 'drawPenalty',
  deckSwap: 'reverse',
  // Eclipse: respostas ao acúmulo soam como o Inverter; ataques com alvo, como o Pular.
  reflect: 'reverse',
  deflect: 'reverse',
  nullify: 'slam',
  heist: 'skip',
  crosshair: 'skip',
  colorLock: 'slam',
  // Supernova: tudo o que faz comprar soa como castigo.
  drawSix: 'drawPenalty',
  drawTen: 'drawPenalty',
  doubler: 'drawPenalty',
  meteorShower: 'drawPenalty',
  solarTax: 'drawPenalty',
  freeze: 'skip',
  blackHole: 'shuffle',
  solarFlare: 'slam',
  duel: 'flip',
  // Órbita
  orbitalShield: 'slam',
  comet: 'skip',
  solarBlackout: 'flip',
};

/**
 * Sons causados pela mudança de uma visão do SUN para a seguinte.
 * `previous` é `null` quando a partida acabou de aparecer na tela.
 */
export function unoSoundsBetween(previous: UnoView | null, next: UnoView): SoundId[] {
  const sounds = tableSoundsBetween(previous, next);
  // A risada do fantasma só toca para quem tirou a Troca de Deck do monte.
  return gotDeckSwapFromPile(previous, next) ? [...sounds, 'ghostLaugh'] : sounds;
}

function tableSoundsBetween(previous: UnoView | null, next: UnoView): SoundId[] {
  const sounds = new Set<SoundId>();
  const isNewHand = previous?.handNumber !== next.handNumber;
  if (isNewHand && next.phase.kind === 'turn') sounds.add('shuffle');
  if (!previous || isNewHand) return [...sounds];

  if (next.hand.length > previous.hand.length) sounds.add('draw');
  const top = topCardOf(next);
  if (top && top.id !== topCardOf(previous)?.id) {
    sounds.add('play');
    const extra = CARD_SOUNDS[top.kind];
    if (extra) sounds.add(extra);
  }
  for (const shout of shoutsBetween(previous, next)) {
    // Os outros gritos são de quem levou cartas: pego sem avisar ou perdeu um desafio do +4.
    sounds.add(shout.text === SUN_SHOUT ? 'sunCall' : 'caught');
  }
  if (next.phase.kind !== previous.phase.kind) {
    if (next.phase.kind === 'handOver') sounds.add('handWin');
    if (next.phase.kind === 'gameOver') sounds.add('victory');
  }
  return [...sounds];
}
