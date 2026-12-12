import { isFaceImageVisible, type ExpressionId, type Skin } from '@cah/customization';
import { accessoryLook } from './accessories';
import { HEAD_SCALE, HEAD_Y } from './dimensions';
import { inkFor } from './face/palette';
import { FloatingHands, type HandsPose } from './FloatingHands';
import { HAT_MODELS } from './hats';
import { PartsModel } from './PartsModel';
import { FACE_GEOMETRY, HEAD_GEOMETRY, PawnBody } from './PawnBody';
import { useFaceTexture } from './useFaceTexture';
import { useLoadedImage } from './useLoadedImage';

export interface AvatarProps {
  skin: Skin;
  /** Expressão atual (muda com os eventos do jogo; o padrão vem da skin). */
  expression: ExpressionId;
  pose?: HandsPose;
  /** Meio transparente (ex.: jogador desconectado). */
  isDimmed?: boolean;
}

const DIMMED_OPACITY = 0.35;

/**
 * O boneco completo (etapa 5): peão na cor da skin, rosto em camadas (foto, olhos, boca,
 * decalques), chapéu, acessório e as mãos flutuantes. A frente aponta para +Z.
 */
export function Avatar({ skin, expression, pose = 'idle', isDimmed = false }: AvatarProps) {
  const opacity = isDimmed ? DIMMED_OPACITY : 1;
  const accessory = accessoryLook(skin.faceAccessory);
  const image = useLoadedImage(isFaceImageVisible(skin) ? skin.face.image : null);
  const faceTexture = useFaceTexture({
    expression,
    image,
    showEyes: skin.face.showEyes,
    showMouth: skin.face.showMouth,
    ink: inkFor(skin.bodyColor),
    decal: accessory?.decal ?? null,
  });

  return (
    <group>
      <PawnBody color={skin.bodyColor} opacity={opacity} />
      <group position-y={HEAD_Y} scale={HEAD_SCALE}>
        <mesh geometry={HEAD_GEOMETRY}>
          <meshStandardMaterial
            color={skin.bodyColor}
            roughness={0.45}
            transparent={opacity < 1}
            opacity={opacity}
          />
        </mesh>
        <mesh geometry={FACE_GEOMETRY}>
          <meshStandardMaterial
            map={faceTexture}
            transparent
            opacity={opacity}
            roughness={0.6}
            depthWrite={false}
          />
        </mesh>
        {skin.hat !== 'none' && <PartsModel key={skin.hat} model={HAT_MODELS[skin.hat]} />}
        {accessory?.model && <PartsModel key={skin.faceAccessory} model={accessory.model} />}
      </group>
      <FloatingHands color={skin.handColor} opacity={opacity} pose={pose} />
    </group>
  );
}
