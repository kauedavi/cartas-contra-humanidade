import type { ExpressionId } from '@cah/customization';

/**
 * Cada expressão do catálogo é uma combinação de olhos, sobrancelhas, boca e extras
 * (lágrimas, rubor...). O tipo obriga a ter TODAS: expressão nova sem rosto não compila.
 */

export type EyeStyle =
  | 'round'
  | 'wide'
  | 'terrified'
  | 'happy'
  | 'closed'
  | 'squint'
  | 'half'
  | 'side'
  | 'heart'
  | 'cross'
  | 'spiral'
  | 'star';

export type BrowStyle = 'none' | 'angry' | 'sad' | 'raised' | 'skeptical';

export type MouthStyle =
  | 'neutral'
  | 'flat'
  | 'smile'
  | 'grin'
  | 'laugh'
  | 'smirk'
  | 'frown'
  | 'open'
  | 'small-open'
  | 'wavy'
  | 'teeth'
  | 'tongue'
  | 'cat'
  | 'scream';

export type FaceExtra = 'tears' | 'tear-streams' | 'blush' | 'vein' | 'sweat' | 'zzz' | 'sparkles';

export interface ExpressionFace {
  readonly eyes: EyeStyle;
  readonly brows: BrowStyle;
  readonly mouth: MouthStyle;
  readonly extras: readonly FaceExtra[];
}

const face = (
  eyes: EyeStyle,
  brows: BrowStyle,
  mouth: MouthStyle,
  extras: readonly FaceExtra[] = [],
): ExpressionFace => ({ eyes, brows, mouth, extras });

export const EXPRESSION_FACES: Record<ExpressionId, ExpressionFace> = {
  neutral: face('round', 'none', 'neutral'),
  happy: face('happy', 'none', 'smile'),
  laughing: face('happy', 'raised', 'laugh'),
  'crying-laughing': face('squint', 'raised', 'laugh', ['tears']),
  smirk: face('half', 'skeptical', 'smirk'),
  'in-love': face('heart', 'none', 'smile', ['blush']),
  angry: face('round', 'angry', 'frown'),
  furious: face('wide', 'angry', 'teeth', ['vein']),
  shocked: face('wide', 'raised', 'open'),
  desperate: face('terrified', 'sad', 'scream', ['sweat', 'tear-streams']),
  disgusted: face('squint', 'angry', 'tongue'),
  sad: face('round', 'sad', 'frown'),
  crying: face('closed', 'sad', 'wavy', ['tear-streams']),
  bored: face('half', 'none', 'flat'),
  sleepy: face('closed', 'none', 'small-open', ['zzz']),
  suspicious: face('side', 'skeptical', 'flat'),
  smug: face('half', 'raised', 'cat'),
  blushing: face('happy', 'sad', 'wavy', ['blush', 'sweat']),
  dead: face('cross', 'none', 'tongue'),
  confused: face('spiral', 'skeptical', 'wavy'),
  starstruck: face('star', 'none', 'grin', ['sparkles']),
};
