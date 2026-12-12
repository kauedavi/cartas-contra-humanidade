import { lazy, Suspense } from 'react';
import type { ExpressionId, Skin } from '@cah/customization';
import { isWebGLAvailable } from '@/scene/lite';
import { usePrefersReducedMotion } from '@/shared/ui';
import styles from './SkinPreview.module.css';

// O 3D (Three.js) é pesado: só é baixado quando o editor abre.
const AvatarShowcase = lazy(() =>
  import('@/scene').then((module) => ({ default: module.AvatarShowcase })),
);

const HAS_WEBGL = isWebGLAvailable();

/** Pré-visualização 3D giratória do boneco (RP-08). */
export function SkinPreview({ skin, expression }: { skin: Skin; expression: ExpressionId }) {
  const isReducedMotion = usePrefersReducedMotion();
  if (!HAS_WEBGL) {
    return (
      <p className={styles.fallback}>Este navegador não mostra 3D, mas a skin vale no jogo.</p>
    );
  }
  return (
    <Suspense fallback={<p className={styles.fallback}>Carregando o boneco…</p>}>
      <AvatarShowcase
        className={styles.preview}
        avatars={[{ id: 'eu', skin, expression }]}
        description="Pré-visualização do seu boneco."
        motion={isReducedMotion ? 'still' : 'spin'}
      />
    </Suspense>
  );
}
