import type { UnoColor } from './cards';
import type { PlayerId } from './players';

/**
 * Efeitos dos pacotes (seção 2.7) que continuam valendo depois da jogada: ficam "na mesa", em
 * cima de um jogador ou da mesa inteira, e aparecem na visão de todos (menos o Telescópio).
 *
 * "Uma volta" (Gravidade, Sol Nascente, Lua Cheia e Mão Aberta) dura até a vez voltar para quem
 * jogou a carta (`ownerId`), ou até ela passar pelo lugar dele, se ele caiu ou foi pulado.
 */
export type UnoEffect =
  /** Congelar: `playerId` perde as próximas `turns` vezes. */
  | { readonly kind: 'frozen'; readonly playerId: PlayerId; readonly turns: number }
  /** Mira: `playerId` perde a próxima vez. */
  | { readonly kind: 'marked'; readonly playerId: PlayerId }
  /** Trava de Cor: na vez de `playerId` só vale a cor `color` (nem coringas). */
  | { readonly kind: 'colorLock'; readonly playerId: PlayerId; readonly color: UnoColor }
  /** Mão Aberta: a mão de `playerId` fica à vista de todos durante a volta de `ownerId`. */
  | { readonly kind: 'openHand'; readonly playerId: PlayerId; readonly ownerId: PlayerId }
  /** Telescópio: só `viewerId` vê a mão de `playerId`, até o horário `until`. */
  | {
      readonly kind: 'peek';
      readonly viewerId: PlayerId;
      readonly playerId: PlayerId;
      readonly until: number;
    }
  /** Satélite: nas próximas `turns` vezes de `playerId`, cada carta de ação jogada custa 1 compra. */
  | { readonly kind: 'satellite'; readonly playerId: PlayerId; readonly turns: number }
  /** Escudo Orbital: bloqueia o próximo ataque contra `playerId`. */
  | { readonly kind: 'shield'; readonly playerId: PlayerId }
  /** Gravidade: ninguém joga cartas sem cor durante a volta de `ownerId`. */
  | { readonly kind: 'gravity'; readonly ownerId: PlayerId }
  /** Sol Nascente: a cor `color` entra sobre qualquer carta durante a volta de `ownerId`. */
  | { readonly kind: 'risingSun'; readonly ownerId: PlayerId; readonly color: UnoColor }
  /** Cometa: `playerId` compra 1 no começo de cada vez dele, até jogar uma carta de ação. */
  | { readonly kind: 'comet'; readonly playerId: PlayerId }
  /** Lua Cheia: cada número combina com `9 − ele` durante a volta de `ownerId`. */
  | { readonly kind: 'fullMoon'; readonly ownerId: PlayerId }
  /**
   * Constelação: missão de `playerId`, jogar a cor `color` nas próximas vezes dele. `progress`
   * conta as vezes cumpridas; `isAwaiting` diz que a vez atual é dele e ainda não foi cumprida.
   */
  | {
      readonly kind: 'constellation';
      readonly playerId: PlayerId;
      readonly color: UnoColor;
      readonly progress: number;
      readonly isAwaiting: boolean;
    }
  /** Apagão Solar: a cor atual está escondida; só `ownerId` (quem jogou) a conhece. */
  | { readonly kind: 'blackout'; readonly ownerId: PlayerId };

export type UnoEffectKind = UnoEffect['kind'];
export type UnoEffectOf<K extends UnoEffectKind> = Extract<UnoEffect, { readonly kind: K }>;

/** Os efeitos que todos veem: todos menos o Telescópio, que é só de quem espiou. */
export type UnoPublicEffect = Exclude<UnoEffect, { readonly kind: 'peek' }>;

/** Efeitos que duram "uma volta" de quem jogou a carta. */
const ROUND_EFFECT_KINDS: ReadonlySet<UnoEffectKind> = new Set([
  'gravity',
  'risingSun',
  'fullMoon',
  'openHand',
]);

/**
 * O "lugar" de um efeito na mesa: dois efeitos com o mesmo lugar não convivem (o novo renova o
 * antigo). Cada jogador tem no máximo um efeito de cada tipo; a Trava, o Cometa e os efeitos da
 * mesa (Gravidade, Sol Nascente, Lua Cheia e Apagão) são únicos.
 */
function slotOf(effect: UnoEffect): string {
  switch (effect.kind) {
    case 'frozen':
    case 'marked':
    case 'openHand':
    case 'satellite':
    case 'shield':
    case 'constellation':
      return `${effect.kind}:${effect.playerId}`;
    case 'peek':
      return `peek:${effect.viewerId}`;
    case 'colorLock':
    case 'comet':
    case 'gravity':
    case 'risingSun':
    case 'fullMoon':
    case 'blackout':
      return effect.kind;
  }
}

/** Os efeitos com `effect` no lugar de outro do mesmo tipo (renova a duração). */
export function withEffect(effects: readonly UnoEffect[], effect: UnoEffect): readonly UnoEffect[] {
  const slot = slotOf(effect);
  return [...effects.filter((other) => slotOf(other) !== slot), effect];
}

/** O efeito do tipo `kind` (em cima de `playerId`, quando informado), se houver. */
export function findEffect<K extends UnoEffectKind>(
  effects: readonly UnoEffect[],
  kind: K,
  playerId?: PlayerId,
): UnoEffectOf<K> | undefined {
  return effects.find(
    (effect): effect is UnoEffectOf<K> =>
      effect.kind === kind && (playerId === undefined || subjectOf(effect) === playerId),
  );
}

/** Em cima de quem o efeito está (`null` nos efeitos da mesa). */
export function subjectOf(effect: UnoEffect): PlayerId | null {
  switch (effect.kind) {
    case 'gravity':
    case 'risingSun':
    case 'fullMoon':
    case 'blackout':
      return null;
    case 'peek':
      return effect.viewerId;
    default:
      return effect.playerId;
  }
}

/** Quem jogou a carta de um efeito de "uma volta" (`null` nos outros). */
export function roundOwnerOf(effect: UnoEffect): PlayerId | null {
  if (!ROUND_EFFECT_KINDS.has(effect.kind)) return null;
  return 'ownerId' in effect ? effect.ownerId : null;
}

/** Os jogadores que o efeito menciona: em cima de quem está, quem jogou e quem é espiado. */
export function playersOf(effect: UnoEffect): readonly PlayerId[] {
  const ids = [
    subjectOf(effect),
    'ownerId' in effect ? effect.ownerId : null,
    effect.kind === 'peek' ? effect.playerId : null,
  ];
  return ids.filter((id): id is PlayerId => id !== null);
}

/** O efeito menciona o jogador (em cima dele, jogado por ele ou espiando-o)? */
export function involvesPlayer(effect: UnoEffect, playerId: PlayerId): boolean {
  return playersOf(effect).includes(playerId);
}

/** Só os efeitos públicos (sem o Telescópio). */
export function publicEffects(effects: readonly UnoEffect[]): readonly UnoPublicEffect[] {
  return effects.filter((effect): effect is UnoPublicEffect => effect.kind !== 'peek');
}
