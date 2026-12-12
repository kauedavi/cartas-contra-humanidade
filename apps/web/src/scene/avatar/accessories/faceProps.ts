import { facePoint, mouthPoint, nosePoint } from '../dimensions';
import type { PartMaterial, PartsModelSpec } from '../parts';

/** Bigodes, barba e coisas presas no rosto: nariz de palhaço, cachimbo, charuto, chupeta, piercing. */

const HAIR: PartMaterial = { color: '#3b2416', roughness: 0.9 };
const CLOWN_RED: PartMaterial = { color: '#ff1d25', roughness: 0.25 };
const WOOD: PartMaterial = { color: '#6f4518', roughness: 0.7 };
const CIGAR: PartMaterial = { color: '#7f5539', roughness: 0.9 };
const EMBER: PartMaterial = { color: '#ff7b00', emissive: '#ff4800' };
const SOOT: PartMaterial = { color: '#2b2b2b' };
const BABY_BLUE: PartMaterial = { color: '#8ecae6', roughness: 0.4 };
const BABY_YELLOW: PartMaterial = { color: '#ffd166', roughness: 0.4 };
const SILVER: PartMaterial = { color: '#d9dde2', metalness: 0.9, roughness: 0.2 };
const HALF_TURN = Math.PI / 2;
const MUSTACHE_V = 0.6;

const mustacheHalf = (side: -1 | 1, droop: number) => ({
  shape: { kind: 'capsule', radius: 0.02, length: 0.055 } as const,
  material: HAIR,
  position: facePoint(0.5 + side * 0.045, MUSTACHE_V, 0.012),
  rotation: [0, side * 0.2, side * (HALF_TURN - droop)] as const,
  scale: [1, 1, 0.6] as const,
});

export const FACE_PROPS = {
  'mustache-classic': {
    parts: [mustacheHalf(-1, 0.35), mustacheHalf(1, 0.35)],
  },
  'mustache-handlebar': {
    parts: [
      mustacheHalf(-1, 0.1),
      mustacheHalf(1, 0.1),
      ...([-1, 1] as const).map((side) => ({
        shape: { kind: 'torus', radius: 0.022, tube: 0.008, arc: Math.PI * 1.3 } as const,
        material: HAIR,
        position: facePoint(0.5 + side * 0.13, MUSTACHE_V - 0.03, 0.008),
        rotation: [0, side * 0.5, side === 1 ? -0.4 : Math.PI + 0.4] as const,
      })),
    ],
  },
  'mustache-pencil': {
    parts: [
      {
        shape: { kind: 'box', size: [0.11, 0.008, 0.012] },
        material: HAIR,
        position: facePoint(0.5, MUSTACHE_V + 0.01, 0.004),
      },
    ],
  },
  beard: {
    parts: [
      {
        shape: { kind: 'sphere', radius: 0.16 },
        material: HAIR,
        position: [0, -0.125, 0.06],
        scale: [1.05, 0.8, 0.8],
      },
      ...([-1, 1] as const).map((side) => ({
        shape: { kind: 'sphere', radius: 0.07 } as const,
        material: HAIR,
        position: [side * 0.13, -0.06, 0.1] as const,
        scale: [0.7, 1.2, 0.8] as const,
      })),
    ],
  },
  'clown-nose': {
    parts: [
      { shape: { kind: 'sphere', radius: 0.045 }, material: CLOWN_RED, position: nosePoint(0.02) },
    ],
  },
  pipe: {
    parts: [
      {
        shape: { kind: 'capsule', radius: 0.008, length: 0.08 },
        material: WOOD,
        position: facePoint(0.62, 0.7, 0.04),
        rotation: [HALF_TURN - 0.3, 0, -0.6],
      },
      {
        shape: { kind: 'cylinder', top: 0.028, bottom: 0.022, height: 0.055 },
        material: WOOD,
        position: facePoint(0.7, 0.7, 0.085),
      },
      {
        shape: { kind: 'cylinder', top: 0.02, bottom: 0.02, height: 0.004 },
        material: SOOT,
        position: facePoint(0.7, 0.62, 0.085),
      },
    ],
  },
  cigar: {
    parts: [
      {
        shape: { kind: 'capsule', radius: 0.013, length: 0.1 },
        material: CIGAR,
        position: facePoint(0.62, 0.68, 0.05),
        rotation: [HALF_TURN - 0.15, 0, -0.7],
      },
      {
        shape: { kind: 'sphere', radius: 0.014 },
        material: EMBER,
        position: facePoint(0.74, 0.7, 0.11),
      },
    ],
  },
  pacifier: {
    parts: [
      {
        shape: { kind: 'cylinder', top: 0.055, bottom: 0.055, height: 0.012 },
        material: BABY_BLUE,
        position: mouthPoint(0.012),
        rotation: [HALF_TURN - 0.3, 0, 0],
        scale: [1, 1, 0.75],
      },
      {
        shape: { kind: 'torus', radius: 0.032, tube: 0.008 },
        material: BABY_YELLOW,
        position: mouthPoint(0.035),
        rotation: [-0.3, 0, 0],
      },
    ],
  },
  piercing: {
    parts: [
      {
        shape: { kind: 'torus', radius: 0.02, tube: 0.005 },
        material: SILVER,
        position: facePoint(0.5, 0.585, 0.008),
        rotation: [-0.3, 0, 0],
      },
    ],
  },
} as const satisfies Record<string, PartsModelSpec>;
