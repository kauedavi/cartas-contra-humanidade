import type { SunColor } from '../palette';

/**
 * Faces das cartas dos pacotes (seção 2.7 do plano), no mesmo formato da carta do motor (sem o
 * id): a cena não conhece as regras, só o desenho de cada tipo.
 */

/** Cartas coloridas dos pacotes: uma cópia por cor. */
export type PackColorKind =
  | 'reflect'
  | 'deflect'
  | 'heist'
  | 'gift'
  | 'telescope'
  | 'crosshair'
  | 'echo'
  | 'drawSix'
  | 'freeze'
  | 'solarFlare'
  | 'duel'
  | 'openHand'
  | 'satellite'
  | 'gravity'
  | 'fullMoon'
  | 'constellation';

/** Cartas sem cor dos pacotes: quem joga escolhe a cor, como no coringa. */
export type PackWildKind =
  | 'nullify'
  | 'colorLock'
  | 'drawTen'
  | 'meteorShower'
  | 'doubler'
  | 'blackHole'
  | 'solarTax'
  | 'orbitalShield'
  | 'risingSun'
  | 'comet'
  | 'solarBlackout';

export type PackKind = PackColorKind | PackWildKind;

export type PackFace =
  { readonly kind: PackColorKind; readonly color: SunColor } | { readonly kind: PackWildKind };
