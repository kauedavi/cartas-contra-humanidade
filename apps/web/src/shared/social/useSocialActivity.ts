import type { GameSession } from '@cah/protocol';
import { useMemo, useSyncExternalStore } from 'react';
import { createSocialActivity, type SocialActivity } from './socialActivity';

/** Emotes e balões de chat em andamento de cada jogador (re-renderiza quando mudam). */
export function useSocialActivity(session: GameSession): SocialActivity {
  const activity = useMemo(() => createSocialActivity(session), [session]);
  return useSyncExternalStore(activity.subscribe, activity.getSnapshot);
}
