import { idsOf, type ExpressionId } from './catalog';

/**
 * Catálogo de emotes (RE-01 a RE-03).
 *
 * Aqui ficam só os DADOS. A animação de cada emote de mão fica no front-end
 * (apps/web/src/scene/avatar/rig/emotePoses.ts), registrada pelo mesmo `id`.
 *
 * - de mão: o boneco faz um gesto (e larga as cartas na mesa, RE-07);
 * - de rosto: o boneco só troca de expressão por alguns segundos.
 */

interface EmoteSpec {
  readonly id: string;
  readonly label: string;
  /** Ícone mostrado na roda de emotes. */
  readonly icon: string;
  /** Expressão que o boneco faz durante o emote. */
  readonly expression: ExpressionId;
}

/** Emotes de mão (RE-02). */
export const HAND_EMOTES = [
  { id: 'thumbs-up', label: 'Joinha', icon: '👍', expression: 'happy' },
  { id: 'thumbs-down', label: 'Joinha para baixo', icon: '👎', expression: 'disgusted' },
  { id: 'clap', label: 'Aplausos', icon: '👏', expression: 'laughing' },
  { id: 'facepalm', label: 'Facepalm', icon: '🤦', expression: 'confused' },
  { id: 'wave', label: 'Acenar', icon: '👋', expression: 'happy' },
  { id: 'point', label: 'Apontar e rir', icon: '👉', expression: 'crying-laughing' },
  { id: 'slam', label: 'Socar a mesa', icon: '👊', expression: 'furious' },
  { id: 'chefs-kiss', label: 'Chef’s kiss', icon: '👌', expression: 'in-love' },
  { id: 'shrug', label: 'Dar de ombros', icon: '🤷', expression: 'confused' },
  { id: 'think', label: 'Pensativo', icon: '🤔', expression: 'suspicious' },
  { id: 'money', label: 'Contar dinheiro', icon: '💸', expression: 'smirk' },
  { id: 'middle-finger', label: 'Dedo do meio', icon: '🖕', expression: 'angry' },
] as const satisfies readonly EmoteSpec[];

/** Emotes de rosto (RE-03). */
export const FACE_EMOTES = [
  { id: 'face-laugh', label: 'Gargalhada', icon: '😂', expression: 'crying-laughing' },
  { id: 'face-furious', label: 'Furioso', icon: '😡', expression: 'furious' },
  { id: 'face-shocked', label: 'Chocado', icon: '😱', expression: 'shocked' },
  { id: 'face-love', label: 'Apaixonado', icon: '😍', expression: 'in-love' },
  { id: 'face-disgusted', label: 'Enojado', icon: '🤢', expression: 'disgusted' },
  { id: 'face-smug', label: 'Convencido', icon: '😏', expression: 'smug' },
  { id: 'face-crying', label: 'Chorando', icon: '😭', expression: 'crying' },
  { id: 'face-dead', label: 'Morri', icon: '💀', expression: 'dead' },
] as const satisfies readonly EmoteSpec[];

export type HandEmoteId = (typeof HAND_EMOTES)[number]['id'];
export type FaceEmoteId = (typeof FACE_EMOTES)[number]['id'];
export type EmoteId = HandEmoteId | FaceEmoteId;
export type EmoteKind = 'hand' | 'face';

export interface Emote extends EmoteSpec {
  readonly id: EmoteId;
  readonly kind: EmoteKind;
  /** Quanto tempo o emote dura. */
  readonly durationMs: number;
}

/** Duração de um gesto de mão. */
export const HAND_EMOTE_MS = 2600;
/** Duração de uma careta (emote de rosto). */
export const FACE_EMOTE_MS = 4000;

/** Todos os emotes, primeiro os de mão. */
export const EMOTES: readonly Emote[] = [
  ...HAND_EMOTES.map((emote) => ({ ...emote, kind: 'hand' as const, durationMs: HAND_EMOTE_MS })),
  ...FACE_EMOTES.map((emote) => ({ ...emote, kind: 'face' as const, durationMs: FACE_EMOTE_MS })),
];

/** Ids de todos os emotes (para o schema da rede). */
export const EMOTE_IDS = idsOf([...HAND_EMOTES, ...FACE_EMOTES]);

const BY_ID = new Map(EMOTES.map((emote) => [emote.id, emote]));

export function emoteById(id: EmoteId): Emote {
  const emote = BY_ID.get(id);
  if (!emote) throw new Error(`Emote desconhecido: ${id}`);
  return emote;
}

export function isHandEmote(id: EmoteId): id is HandEmoteId {
  return emoteById(id).kind === 'hand';
}
