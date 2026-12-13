import { lazy, Suspense } from 'react';
import type { Skin } from '@cah/customization';
import type { PlayerId, PublicPlayer } from '@cah/engine';
import { isWebGLAvailable } from '@/scene/lite';
import { playerSkin } from '@/shared/skin';
import { expressionWith, handEmoteOf, type SocialActivity } from '@/shared/social';
import { usePrefersReducedMotion } from '@/shared/ui';
import styles from './LobbyLineup.module.css';

// O 3D (Three.js) é pesado: só é baixado quando o lobby aparece, não na tela inicial.
const AvatarShowcase = lazy(() =>
  import('@/scene').then((module) => ({ default: module.AvatarShowcase })),
);

const HAS_WEBGL = isWebGLAvailable();

interface LobbyLineupProps {
  players: readonly PublicPlayer[];
  skins: Readonly<Record<PlayerId, Skin>>;
  /** Emotes e balões de chat em andamento (os bonecos do lobby também reagem). */
  activity: SocialActivity;
}

/** Os bonecos de todos na sala, lado a lado (pré-visualização do RF-03). */
export function LobbyLineup({ players, skins, activity }: LobbyLineupProps) {
  const isReducedMotion = usePrefersReducedMotion();
  if (!HAS_WEBGL) return null;
  const avatars = players.map((player, index) => {
    const skin = playerSkin(skins, player.id, index);
    const emote = activity.emotes[player.id];
    return {
      id: player.id,
      skin,
      label: player.name,
      expression: expressionWith(emote, player.connected ? skin.face.defaultExpression : 'sleepy'),
      emote: handEmoteOf(emote),
      bubble: activity.bubbles[player.id] ?? null,
    };
  });

  return (
    <Suspense fallback={<div className={styles.lineup} />}>
      <AvatarShowcase
        className={styles.lineup}
        avatars={avatars}
        motion={isReducedMotion ? 'still' : 'sway'}
        description={`Bonecos dos jogadores: ${players.map((p) => p.name).join(', ')}.`}
      />
    </Suspense>
  );
}
