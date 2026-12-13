import { useRef } from 'react';
import type { PointLight } from 'three';
import type { Vec3 } from '../seating';
import { GamingChair } from './GamingChair';
import { Block, glow } from './kit';
import { FLOOR_SPOTS } from './roomLayout';
import { screenTexture, type ScreenArt } from './screenArt';
import { useRgbMaterial } from './useRgbMaterial';

const DESK_HEIGHT = 0.75;
const DESK_TOP = 0.05;
const DESK_COLOR = '#30354a';
const METAL_COLOR = '#14161c';
const { desk, pcTower } = FLOOR_SPOTS;

interface GamerSetupProps {
  /** Fitas de LED trocando de cor (falso para quem pede menos movimento). */
  isAnimated: boolean;
  /** Luz colorida de verdade saindo dos LEDs (custa mais que só o brilho). */
  hasAccentLights: boolean;
}

/** Parede norte: mesa gamer com dois monitores, teclado RGB, cadeira e gabinete com fans. */
export function GamerSetup({ isAnimated, hasAccentLights }: GamerSetupProps) {
  const ledLight = useRef<PointLight>(null);
  const deskLed = useRgbMaterial(0, isAnimated, ledLight);
  const wallLed = useRgbMaterial(0.33, isAnimated);
  const keyboardLed = useRgbMaterial(0.66, isAnimated);
  const top = DESK_HEIGHT;

  return (
    <group>
      <group position={[desk.x, 0, desk.z]}>
        <Block
          shape="rounded"
          size={[desk.halfX * 2, DESK_TOP, desk.halfZ * 2]}
          position={[0, top - DESK_TOP / 2, 0]}
          color={DESK_COLOR}
        />
        {[-1, 1].map((side) => (
          <Block
            key={side}
            size={[0.06, top - DESK_TOP, desk.halfZ * 1.6]}
            position={[side * (desk.halfX - 0.1), (top - DESK_TOP) / 2, 0]}
            color={METAL_COLOR}
          />
        ))}
        {/* Fita de LED embaixo da borda da mesa e outra na parede, atrás dos monitores. */}
        <Block
          size={[desk.halfX * 1.9, 0.025, 0.02]}
          position={[0, top - 0.06, desk.halfZ]}
          material={deskLed}
        />
        <Block
          size={[desk.halfX * 1.8, 0.03, 0.02]}
          position={[0, top + 0.5, -desk.halfZ + 0.01]}
          material={wallLed}
        />
        {hasAccentLights && (
          <pointLight
            ref={ledLight}
            position={[0, top - 0.2, desk.halfZ + 0.3]}
            intensity={6}
            distance={4.5}
          />
        )}
        <Monitor art="platformer" position={[-0.42, top, -0.12]} rotationY={0.18} />
        <Monitor art="gameOver" position={[0.42, top, -0.12]} rotationY={-0.18} />
        <Block size={[0.55, 0.03, 0.17]} position={[-0.05, top + 0.015, 0.18]} color="#1a1a1a" />
        <Block
          size={[0.5, 0.008, 0.13]}
          position={[-0.05, top + 0.034, 0.18]}
          material={keyboardLed}
        />
        <Block
          shape="sphere"
          size={[0.06, 0.04, 0.1]}
          position={[0.36, top + 0.02, 0.2]}
          color="#1a1a1a"
        />
      </group>
      <GamingChair />
      <PcTower isAnimated={isAnimated} />
    </group>
  );
}

const MONITOR = { width: 0.72, height: 0.42, bezel: 0.025, lift: 0.3 } as const;

function Monitor({
  art,
  position,
  rotationY,
}: {
  art: ScreenArt;
  position: Vec3;
  rotationY: number;
}) {
  const centerY = MONITOR.lift + MONITOR.height / 2;
  return (
    <group position={position} rotation-y={rotationY}>
      <Block size={[0.22, 0.015, 0.16]} position={[0, 0.008, 0]} color={METAL_COLOR} />
      <Block
        size={[0.04, MONITOR.lift, 0.03]}
        position={[0, MONITOR.lift / 2, -0.03]}
        color={METAL_COLOR}
      />
      <Block
        shape="rounded"
        size={[MONITOR.width + MONITOR.bezel * 2, MONITOR.height + MONITOR.bezel * 2, 0.04]}
        position={[0, centerY, 0]}
        color="#101010"
      />
      <mesh position={[0, centerY, 0.021]}>
        <planeGeometry args={[MONITOR.width, MONITOR.height]} />
        <meshBasicMaterial map={screenTexture(art)} toneMapped={false} />
      </mesh>
    </group>
  );
}

const TOWER = { width: 0.28, height: 0.55, depth: 0.52 } as const;
const FAN_OFFSETS = [0, 0.33, 0.66] as const;

/** Gabinete de vidro com três fans RGB virados para a sala. */
function PcTower({ isAnimated }: { isAnimated: boolean }) {
  return (
    <group position={[pcTower.x, 0, pcTower.z]}>
      <Block
        size={[TOWER.width, TOWER.height, TOWER.depth]}
        position={[0, TOWER.height / 2, 0]}
        color="#111317"
      />
      <Block
        size={[0.03, 0.03, 0.01]}
        position={[0.08, TOWER.height - 0.04, TOWER.depth / 2]}
        material={glow('#4dd2ff')}
      />
      {FAN_OFFSETS.map((offset, index) => (
        <Fan key={offset} offset={offset} isAnimated={isAnimated} y={0.1 + index * 0.15} />
      ))}
    </group>
  );
}

function Fan({ offset, isAnimated, y }: { offset: number; isAnimated: boolean; y: number }) {
  const material = useRgbMaterial(offset, isAnimated);
  return (
    <mesh position={[0, y, TOWER.depth / 2 + 0.005]} material={material}>
      <torusGeometry args={[0.055, 0.01, 8, 24]} />
    </mesh>
  );
}
