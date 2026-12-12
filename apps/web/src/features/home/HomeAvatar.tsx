import { lazy, Suspense } from 'react';
import type { Skin } from '@cah/customization';
import { isWebGLAvailable } from '@/scene/lite';
import { usePrefersReducedMotion } from '@/shared/ui';
import styles from './HomeAvatar.module.css';

// O 3D (Three.js) é pesado: baixado à parte, para a tela inicial aparecer antes.
const AvatarShowcase = lazy(() =>
  import('@/scene').then((module) => ({ default: module.AvatarShowcase })),
);

const HAS_WEBGL = isWebGLAvailable();

interface HomeAvatarProps {
  skin: Skin;
  /** Nome digitado, mostrado acima da cabeça (vazio = sem plaquinha). */
  name: string;
}

/** O boneco do jogador, grande, na tela inicial. Sem WebGL, não aparece. */
export function HomeAvatar({ skin, name }: HomeAvatarProps) {
  const isReducedMotion = usePrefersReducedMotion();
  if (!HAS_WEBGL) return null;
  return (
    <Suspense fallback={<div className={styles.stage} />}>
      <AvatarShowcase
        className={styles.stage}
        avatars={[
          {
            id: 'eu',
            skin,
            expression: skin.face.defaultExpression,
            label: name || undefined,
          },
        ]}
        motion={isReducedMotion ? 'still' : 'sway'}
        description="Seu boneco."
      />
    </Suspense>
  );
}
