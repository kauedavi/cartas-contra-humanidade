import {
  BLACKOUT_MISS_PENALTY,
  CONSTELLATION_DRAW,
  CONSTELLATION_GOAL,
  type UnoPlayNote,
  type UnoPublicEffect,
} from '@cah/engine-uno';
import type { UnoView } from '@cah/protocol';
import { nameOf } from '@/shared/match';
import { COLOR_INFO, KIND_NAME } from '@/shared/text/sunCards';
import type { TurnPhase } from './unoMatchView';

/**
 * Textos dos efeitos dos pacotes (seção 2.7) para a mesa: o que está "em órbita" (efeitos que
 * ficam na mesa), o que a última jogada causou e a tentativa errada no Apagão Solar. Só
 * apresentação: os efeitos vêm prontos do anfitrião.
 */

export interface EffectLine {
  /** Chave estável (tipo e jogador): o mesmo efeito mantém a mesma linha. */
  readonly key: string;
  readonly icon: string;
  readonly text: string;
}

/** Os pares da Lua Cheia: cada número combina com 9 menos ele. */
const FULL_MOON_PAIRS = '0↔9, 1↔8, 2↔7, 3↔6, 4↔5';

/** "Você" para o próprio jogador; o nome para os outros. */
function who(view: UnoView, playerId: string): string {
  return playerId === view.playerId ? 'Você' : nameOf(view.players, playerId);
}

function colorName(color: keyof typeof COLOR_INFO): string {
  return `${COLOR_INFO[color].icon} ${COLOR_INFO[color].label}`;
}

const plural = (count: number, one: string, many: string) => (count === 1 ? one : many);

function effectLine(view: UnoView, effect: UnoPublicEffect): Omit<EffectLine, 'key'> {
  switch (effect.kind) {
    case 'frozen':
      return {
        icon: '❄',
        text: `${who(view, effect.playerId)}: congelado, perde mais ${effect.turns} ${plural(effect.turns, 'vez', 'vezes')}`,
      };
    case 'marked':
      return { icon: '🎯', text: `${who(view, effect.playerId)}: na Mira, perde a próxima vez` };
    case 'colorLock':
      return {
        icon: '🔒',
        text: `Trava de Cor: ${who(view, effect.playerId)} só pode jogar ${colorName(effect.color)}`,
      };
    case 'openHand':
      return { icon: '👁', text: `Mão Aberta: a mão de ${who(view, effect.playerId)} está à vista` };
    case 'satellite':
      return {
        icon: '🛰',
        text: `Satélite em ${who(view, effect.playerId)}: carta de ação custa 1 compra (${effect.turns} ${plural(effect.turns, 'vez', 'vezes')})`,
      };
    case 'shield':
      return { icon: '🛡', text: `${who(view, effect.playerId)}: Escudo Orbital pronto` };
    case 'gravity':
      return { icon: '⬇', text: 'Gravidade: ninguém joga cartas sem cor nesta volta' };
    case 'risingSun':
      return {
        icon: '🌅',
        text: `Sol Nascente: ${colorName(effect.color)} entra sobre qualquer carta nesta volta`,
      };
    case 'comet':
      return {
        icon: '☄',
        text: `Cometa com ${who(view, effect.playerId)}: compra 1 a cada vez até jogar uma carta de ação`,
      };
    case 'fullMoon':
      return { icon: '🌕', text: `Lua Cheia: os números se invertem (${FULL_MOON_PAIRS})` };
    case 'constellation': {
      const stars = '★'.repeat(effect.progress) + '☆'.repeat(CONSTELLATION_GOAL - effect.progress);
      return {
        icon: '✦',
        text: `Constelação de ${who(view, effect.playerId)} (${colorName(effect.color)}): ${stars}`,
      };
    }
    case 'blackout':
      return {
        icon: '🌑',
        text: `Apagão Solar: cor escondida (só ${who(view, effect.ownerId)} sabe)`,
      };
  }
}

/** Uma linha por efeito na mesa, na ordem em que o anfitrião manda. */
export function effectLines(view: UnoView, turn: TurnPhase): readonly EffectLine[] {
  return turn.effects.map((effect) => {
    const subject = 'playerId' in effect ? effect.playerId : effect.ownerId;
    return { key: `${effect.kind}-${subject}`, ...effectLine(view, effect) };
  });
}

/** O que uma jogada com carta de pacote causou (legenda da última jogada). */
export function noteText(view: UnoView, note: UnoPlayNote, playedBy: string): string {
  switch (note.kind) {
    case 'shielded':
      return `🛡 O Escudo Orbital de ${who(view, note.playerId)} bloqueou o ataque`;
    case 'drew':
      return `${who(view, note.playerId)} comprou ${note.count}`;
    case 'stole':
      return `${who(view, playedBy)} roubou ${note.count} ${plural(note.count, 'carta', 'cartas')}`;
    case 'gave':
      return `${who(view, playedBy)} deu ${note.count} ${plural(note.count, 'carta', 'cartas')} de presente`;
    case 'echoed':
      return note.cardKind === null || note.cardKind === 'number'
        ? 'O Eco não tinha efeito para repetir'
        : `O Eco repetiu: ${KIND_NAME[note.cardKind]}`;
    case 'duel':
      return note.loserId === null
        ? '⚔ Duelo empatado: ninguém compra'
        : `⚔ ${who(view, note.loserId)} perdeu o Duelo`;
    case 'constellation':
      return note.isComplete
        ? `✦ A Constelação se completou: todos os outros compram ${CONSTELLATION_DRAW}`
        : '✦ A Constelação se apagou';
    case 'comet':
      return note.playerId === null
        ? '☄ O Cometa se desfez num Escudo Orbital'
        : `☄ O Cometa passou para ${who(view, note.playerId)}`;
    case 'blackHole':
      return '🕳 Buraco Negro: todas as mãos foram redistribuídas';
  }
}

/** Apagão Solar: quem errou a cor escondida (e comprou 2). */
export function missText(view: UnoView, turn: TurnPhase): string | null {
  if (!turn.miss) return null;
  return `🌑 ${who(view, turn.miss.playerId)} errou a cor escondida e comprou ${BLACKOUT_MISS_PENALTY}`;
}
