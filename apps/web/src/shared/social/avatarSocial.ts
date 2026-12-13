import { emoteById, isHandEmote, type ExpressionId, type HandEmoteId } from '@cah/customization';
import type { EmoteAim } from '@cah/protocol';
import type { ActiveEmote } from './socialActivity';

/** Gesto de mão que o boneco deve fazer (mesmo formato do `AvatarEmote` da cena). */
export interface HandGestureEmote {
  readonly key: number;
  readonly id: HandEmoteId;
  readonly aim: EmoteAim;
}

/** O gesto do emote, se for um emote de mão. */
export function handEmoteOf(active: ActiveEmote | undefined): HandGestureEmote | null {
  if (!active || !isHandEmote(active.emote)) return null;
  return { key: active.key, id: active.emote, aim: active.aim };
}

/** Durante um emote, a cara do emote vale mais que a expressão automática. */
export function expressionWith(
  active: ActiveEmote | undefined,
  automatic: ExpressionId,
): ExpressionId {
  return active ? emoteById(active.emote).expression : automatic;
}
