import { isFaceImageVisible, type ExpressionId, type Skin } from '@cah/customization';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { Group } from 'three';
import { accessoryLook } from './accessories';
import { FACE_GEOMETRY, HEAD_GEOMETRY } from './bodyGeometry';
import { HEAD_SCALE, HEAD_Y } from './dimensions';
import { inkFor } from './face/palette';
import { HAT_MODELS } from './hats';
import { PartsModel } from './PartsModel';
import type { AvatarRig } from './rig/avatarRig';
import { SkinMaterial } from './SkinMaterial';
import { useFaceTexture } from './useFaceTexture';
import { useLoadedImage } from './useLoadedImage';

interface HeadProps {
  skin: Skin;
  expression: ExpressionId;
  opacity: number;
  rig: AvatarRig;
}

/**
 * Cabeça com rosto, chapéu e acessório. Gira inteira (com o chapéu junto) para onde o rig
 * mandar olhar. Como a cabeça é uma esfera, girar não abre nenhuma fresta com o corpo.
 */
export function Head({ skin, expression, opacity, rig }: HeadProps) {
  const head = useRef<Group>(null);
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

  useFrame(() => {
    const { headPitch, headYaw, headRoll } = rig.pose;
    head.current?.rotation.set(headPitch, headYaw, headRoll, 'YXZ');
  });

  return (
    <group ref={head} position-y={HEAD_Y} scale={HEAD_SCALE}>
      <mesh geometry={HEAD_GEOMETRY}>
        <SkinMaterial color={skin.bodyColor} opacity={opacity} />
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
  );
}
