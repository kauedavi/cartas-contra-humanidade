import { lazy, Suspense } from 'react';
import type { Skin } from '@cah/customization';
import type { PlayerId } from '@cah/engine';
import { isWebGLAvailable } from '@/scene/lite';
import { expressionWith, handEmoteOf, type SocialActivity } from '@/shared/social';
import { usePrefersReducedMotion } from '@/shared/ui';
import styles from './PlayerSpotlight.module.css';

// O 3D (Three.js) é pesado: só é baixado quando o lobby aparece, não na tela inicial.
const AvatarShowcase = lazy(() =>
  import('@/scene').then((module) => ({ default: module.AvatarShowcase })),
);

const HAS_WEBGL = isWebGLAvailable();

/** O que o lobby mostra de cada jogador (vale para os dois jogos). */
export interface LobbyPlayer {
  readonly id: PlayerId;
  readonly name: string;
  readonly connected: boolean;
}

interface PlayerSpotlightProps {
  player: LobbyPlayer;
  skin: Skin;
  isHost: boolean;
  /** Emotes e balões de chat em andamento (o boneco em destaque também reage). */
  activity: SocialActivity;
}

/** Um jogador em destaque: nome, selo de anfitrião e o boneco 3D grande, ocupando o espaço livre da coluna. */
export function PlayerSpotlight({ player, skin, isHost, activity }: PlayerSpotlightProps) {
  const isReducedMotion = usePrefersReducedMotion();
  const emote = activity.emotes[player.id];

  return (
    <div className={styles.spotlight}>
      <p className={styles.name}>{player.name}</p>
      <p className={styles.role}>{isHost && '👑 Anfitrião'}</p>
      <div className={styles.stage}>
        {HAS_WEBGL && (
          <Suspense fallback={<div className={styles.avatar} />}>
            <AvatarShowcase
              className={styles.avatar}
              avatars={[
                {
                  id: player.id,
                  skin,
                  expression: expressionWith(
                    emote,
                    player.connected ? skin.face.defaultExpression : 'sleepy',
                  ),
                  emote: handEmoteOf(emote),
                  bubble: activity.bubbles[player.id] ?? null,
                },
              ]}
              motion={isReducedMotion ? 'still' : 'sway'}
              description={`Boneco de ${player.name}.`}
            />
          </Suspense>
        )}
      </div>
    </div>
  );
}
