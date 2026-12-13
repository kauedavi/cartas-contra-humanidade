import type { EmoteId } from '@cah/customization';
import type { SocialSendResult } from '@cah/protocol';
import type { SoundId } from '@/shared/audio';

/** Por que a mensagem ou o emote não foi enviado. */
export const SEND_PROBLEM_TEXT: Readonly<Record<Exclude<SocialSendResult, 'sent'>, string>> = {
  empty: 'Escreva alguma coisa antes de enviar.',
  'too-fast': 'Calma! Espere um pouquinho antes de mandar outro.',
  offline: 'Sem conexão com o anfitrião agora.',
};

/** Alguns emotes têm som próprio; os outros fazem o "boing" padrão. */
const EMOTE_SOUNDS: Partial<Record<EmoteId, SoundId>> = { clap: 'clap', slam: 'slam' };

export function emoteSound(emote: EmoteId): SoundId {
  return EMOTE_SOUNDS[emote] ?? 'emote';
}
