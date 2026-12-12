import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { MathUtils, Vector3 } from 'three';
import { resolveShot, type CameraShot } from './cameraShot';

/** Quão rápido a câmera alcança o enquadramento (maior = mais rápido). */
const TRAVEL_SPEED = 2.5;
/** O olhar com o mouse responde mais rápido que as viagens de câmera. */
const LOOK_SPEED = 6;

/**
 * Controla a câmera da cena: viaja suavemente até o enquadramento `shot`.
 * Não desenha nada. Anima só com refs (nunca `setState` dentro do `useFrame`).
 */
export function CameraRig({ shot }: { shot: CameraShot }) {
  const camera = useThree((state) => state.camera);
  const pointer = useWindowPointer();
  const lookTarget = useRef(new Vector3());
  const desiredPosition = useRef(new Vector3());
  const desiredTarget = useRef(new Vector3());
  const shotStart = useRef<{ id: string; time: number } | null>(null);
  const hasPlacedCamera = useRef(false);

  useFrame(({ clock }, delta) => {
    if (shotStart.current?.id !== shot.id) {
      shotStart.current = { id: shot.id, time: clock.elapsedTime };
    }
    const elapsed = clock.elapsedTime - shotStart.current.time;
    const { position, target } = resolveShot(shot, elapsed, pointer.current);
    desiredPosition.current.set(...position);
    desiredTarget.current.set(...target);

    // No primeiro quadro a câmera "nasce" no lugar certo, sem voar do ponto padrão.
    if (!hasPlacedCamera.current) {
      camera.position.copy(desiredPosition.current);
      lookTarget.current.copy(desiredTarget.current);
      hasPlacedCamera.current = true;
    }

    const travel = 1 - Math.exp(-TRAVEL_SPEED * delta);
    const look = shot.kind === 'fixed' && shot.mouseLook ? LOOK_SPEED : TRAVEL_SPEED;
    camera.position.lerp(desiredPosition.current, travel);
    lookTarget.current.lerp(
      desiredTarget.current,
      MathUtils.clamp(1 - Math.exp(-look * delta), 0, 1),
    );
    camera.lookAt(lookTarget.current);
  });

  return null;
}

/** Posição do mouse na janela, de -1 a 1 (y positivo = para cima). Guardada em ref, sem re-renderizar. */
function useWindowPointer() {
  const pointer = useRef({ x: 0, y: 0 });
  useEffect(() => {
    function handleMove(event: PointerEvent) {
      pointer.current = {
        x: (event.clientX / window.innerWidth) * 2 - 1,
        y: -((event.clientY / window.innerHeight) * 2 - 1),
      };
    }
    window.addEventListener('pointermove', handleMove);
    return () => window.removeEventListener('pointermove', handleMove);
  }, []);
  return pointer;
}
