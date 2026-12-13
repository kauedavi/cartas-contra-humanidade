import {
  BoxGeometry,
  CylinderGeometry,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  type Material,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Vec3 } from '../seating';

/**
 * "Kit de montar" dos móveis: formas de tamanho 1 compartilhadas por toda a sala, esticadas
 * com `scale`. Assim cem objetos usam só quatro geometrias, e os materiais saem de um cache
 * por cor (AGENTS.md: reaproveitar geometrias e materiais).
 */

export type BlockShape = 'box' | 'rounded' | 'cylinder' | 'sphere';

const GEOMETRIES = {
  box: new BoxGeometry(1, 1, 1),
  // Cantos arredondados dão o ar de desenho animado (estilo dos bonecos).
  rounded: new RoundedBoxGeometry(1, 1, 1, 3, 0.12),
  cylinder: new CylinderGeometry(0.5, 0.5, 1, 24),
  sphere: new SphereGeometry(0.5, 24, 16),
} as const;

const DEFAULT_ROUGHNESS = 0.85;
const matteCache = new Map<string, MeshStandardMaterial>();
const glowCache = new Map<string, MeshBasicMaterial>();

/** Material fosco (o padrão dos móveis), um por cor e aspereza. */
export function matte(color: string, roughness = DEFAULT_ROUGHNESS): MeshStandardMaterial {
  const key = `${color}/${roughness}`;
  const cached = matteCache.get(key);
  if (cached) return cached;
  const material = new MeshStandardMaterial({ color, roughness });
  matteCache.set(key, material);
  return material;
}

/** Material que "brilha" sozinho, sem depender de luz (LEDs, tela, lâmpada). */
export function glow(color: string): MeshBasicMaterial {
  const cached = glowCache.get(color);
  if (cached) return cached;
  // Sem o tone mapping a cor sai cheia, como uma luz de verdade.
  const material = new MeshBasicMaterial({ color, toneMapped: false });
  glowCache.set(color, material);
  return material;
}

const ORIGIN: Vec3 = [0, 0, 0];

export interface BlockProps {
  shape?: BlockShape;
  /** Tamanho em metros (no cilindro e na esfera, o diâmetro em X e Z). */
  size: Vec3;
  position?: Vec3;
  /** Giro em radianos nos eixos X, Y e Z. */
  rotation?: Vec3;
  /** Cor do material fosco; ignorada se vier `material`. */
  color?: string;
  material?: Material;
}

/** Uma peça simples do cenário. Lança e recebe sombra (quando a qualidade liga as sombras). */
export function Block({
  shape = 'box',
  size,
  position = ORIGIN,
  rotation = ORIGIN,
  color = '#ffffff',
  material,
}: BlockProps) {
  return (
    <mesh
      geometry={GEOMETRIES[shape]}
      material={material ?? matte(color)}
      position={position}
      rotation={rotation}
      scale={size}
      castShadow
      receiveShadow
    />
  );
}
