import {
  BoxGeometry,
  CapsuleGeometry,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  MeshStandardMaterial,
  Shape as PathShape,
  SphereGeometry,
  TorusGeometry,
  type BufferGeometry,
} from 'three';
import type { Vec3 } from '../seating';

/**
 * Chapéus e acessórios são montados com formas simples (esfera, cilindro, cone...).
 * Cada item é só uma lista de peças: DADOS, sem código 3D. Assim dá para criar um item novo
 * copiando outro e ajustando números, e todos os bonecos reaproveitam as mesmas geometrias.
 */

export type PartShape =
  | {
      readonly kind: 'sphere';
      readonly radius: number;
      /** Fração da esfera a partir do topo (0,5 = meia esfera, como um capacete). */
      readonly cap?: number;
    }
  | {
      readonly kind: 'cylinder';
      readonly top: number;
      readonly bottom: number;
      readonly height: number;
      readonly segments?: number;
      /** Sem tampa em cima e embaixo (ex.: faixa de uma coroa). */
      readonly open?: boolean;
    }
  | {
      readonly kind: 'cone';
      readonly radius: number;
      readonly height: number;
      readonly segments?: number;
    }
  | { readonly kind: 'box'; readonly size: Vec3 }
  | {
      readonly kind: 'torus';
      readonly radius: number;
      readonly tube: number;
      readonly arc?: number;
    }
  | { readonly kind: 'capsule'; readonly radius: number; readonly length: number }
  | { readonly kind: 'heart'; readonly size: number; readonly depth: number };

export interface PartMaterial {
  readonly color: string;
  readonly metalness?: number;
  readonly roughness?: number;
  /** Brilho próprio (ex.: ponta acesa do charuto, auréola). */
  readonly emissive?: string;
  /** Transparência (ex.: lentes). */
  readonly opacity?: number;
  /** Faces "amassadas" (papel alumínio). */
  readonly flatShading?: boolean;
}

export interface Part {
  readonly shape: PartShape;
  readonly material: PartMaterial;
  readonly position?: Vec3;
  readonly rotation?: Vec3;
  readonly scale?: Vec3;
}

/** Um chapéu ou acessório: as peças e, para chapéus, a altura do topo acima do centro da cabeça. */
export interface PartsModelSpec {
  readonly parts: readonly Part[];
  readonly top?: number;
}

const geometries = new Map<string, BufferGeometry>();
const materials = new Map<string, MeshStandardMaterial>();

/** Geometria da forma, criada uma vez e compartilhada por todos os bonecos. */
export function geometryFor(shape: PartShape): BufferGeometry {
  const key = JSON.stringify(shape);
  const cached = geometries.get(key);
  if (cached) return cached;
  const created = buildGeometry(shape);
  geometries.set(key, created);
  return created;
}

function buildGeometry(shape: PartShape): BufferGeometry {
  switch (shape.kind) {
    case 'sphere':
      return new SphereGeometry(
        shape.radius,
        24,
        16,
        0,
        Math.PI * 2,
        0,
        Math.PI * (shape.cap ?? 1),
      );
    case 'cylinder':
      return new CylinderGeometry(
        shape.top,
        shape.bottom,
        shape.height,
        shape.segments ?? 24,
        1,
        shape.open ?? false,
      );
    case 'cone':
      return new ConeGeometry(shape.radius, shape.height, shape.segments ?? 24);
    case 'box':
      return new BoxGeometry(...shape.size);
    case 'torus':
      return new TorusGeometry(shape.radius, shape.tube, 12, 32, shape.arc ?? Math.PI * 2);
    case 'capsule':
      return new CapsuleGeometry(shape.radius, shape.length, 4, 12);
    case 'heart':
      return heartGeometry(shape.size, shape.depth);
  }
}

/** Coração achatado (lentes do óculos de coração), centrado na origem. */
function heartGeometry(size: number, depth: number): BufferGeometry {
  const s = size / 2;
  const path = new PathShape();
  path.moveTo(0, -s);
  path.bezierCurveTo(-s * 0.2, -s * 0.55, -s * 1.1, -s * 0.2, -s, s * 0.3);
  path.bezierCurveTo(-s * 0.9, s * 0.9, -s * 0.15, s * 0.95, 0, s * 0.45);
  path.bezierCurveTo(s * 0.15, s * 0.95, s * 0.9, s * 0.9, s, s * 0.3);
  path.bezierCurveTo(s * 1.1, -s * 0.2, s * 0.2, -s * 0.55, 0, -s);
  const geometry = new ExtrudeGeometry(path, { depth, bevelEnabled: false });
  geometry.translate(0, 0, -depth / 2);
  return geometry;
}

/** Material compartilhado (mesma cor e acabamento = mesmo material). */
export function materialFor(spec: PartMaterial): MeshStandardMaterial {
  const key = JSON.stringify(spec);
  const cached = materials.get(key);
  if (cached) return cached;
  const opacity = spec.opacity ?? 1;
  const created = new MeshStandardMaterial({
    color: spec.color,
    metalness: spec.metalness ?? 0,
    roughness: spec.roughness ?? 0.6,
    emissive: spec.emissive ?? '#000000',
    emissiveIntensity: spec.emissive ? 1 : 0,
    transparent: opacity < 1,
    opacity,
    flatShading: spec.flatShading ?? false,
  });
  materials.set(key, created);
  return created;
}
