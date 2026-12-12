import type { Part, PartMaterial, PartsModelSpec } from '../parts';

/** Chapéus de fantasia: coroa, bruxo, pirata, viking, unicórnio, auréola e chifres. */

const GOLD: PartMaterial = { color: '#ffc94d', metalness: 0.7, roughness: 0.3 };
const RUBY: PartMaterial = { color: '#e0115f', metalness: 0.3, roughness: 0.2 };
const WIZARD_BLUE: PartMaterial = { color: '#3c2a8f', roughness: 0.7 };
const STAR: PartMaterial = { color: '#ffd60a', emissive: '#7a5d00' };
const PIRATE_BLACK: PartMaterial = { color: '#16161d', roughness: 0.7 };
const BONE: PartMaterial = { color: '#f4f1de' };
const STEEL: PartMaterial = { color: '#9aa4ad', metalness: 0.8, roughness: 0.35 };
const BRONZE: PartMaterial = { color: '#9c6b30', metalness: 0.6, roughness: 0.4 };
const IVORY: PartMaterial = { color: '#f1e3c6', roughness: 0.5 };
const PEARL: PartMaterial = { color: '#fff0f7', emissive: '#4a2a3a', roughness: 0.3 };
const PINK: PartMaterial = { color: '#ff8fc7' };
const HALO: PartMaterial = { color: '#fff3b0', emissive: '#ffd60a' };
const DEVIL_RED: PartMaterial = { color: '#d00000', emissive: '#300000', roughness: 0.4 };
const HALF_TURN = Math.PI / 2;
const CROWN_SPIKES = 6;

const crownSpikes: Part[] = Array.from({ length: CROWN_SPIKES }, (_, index) => {
  const angle = (index / CROWN_SPIKES) * Math.PI * 2;
  return {
    shape: { kind: 'cone', radius: 0.03, height: 0.09, segments: 8 },
    material: GOLD,
    position: [Math.sin(angle) * 0.14, 0.25, Math.cos(angle) * 0.14],
  };
});

/** Um chifre de cada lado da cabeça (`side` -1 = esquerda, 1 = direita). */
const horn = (
  side: -1 | 1,
  material: PartMaterial,
  place: { x: number; y: number; z: number; tilt: number; radius: number; height: number },
): Part => ({
  shape: { kind: 'cone', radius: place.radius, height: place.height, segments: 12 },
  material,
  position: [side * place.x, place.y, place.z],
  rotation: [0, 0, -side * place.tilt],
});

export const COSTUME_HATS = {
  crown: {
    top: 0.3,
    parts: [
      {
        shape: { kind: 'cylinder', top: 0.15, bottom: 0.15, height: 0.08, open: true },
        material: GOLD,
        position: [0, 0.17, 0],
      },
      ...crownSpikes,
      { shape: { kind: 'sphere', radius: 0.022 }, material: RUBY, position: [0, 0.17, 0.152] },
    ],
  },
  wizard: {
    top: 0.6,
    parts: [
      {
        shape: { kind: 'cylinder', top: 0.3, bottom: 0.3, height: 0.015 },
        material: WIZARD_BLUE,
        position: [0, 0.14, 0],
      },
      {
        shape: { kind: 'cone', radius: 0.17, height: 0.46 },
        material: WIZARD_BLUE,
        position: [0, 0.37, -0.02],
        rotation: [-0.12, 0, 0],
      },
      { shape: { kind: 'sphere', radius: 0.025 }, material: STAR, position: [0.05, 0.3, 0.12] },
      { shape: { kind: 'sphere', radius: 0.018 }, material: STAR, position: [-0.04, 0.42, 0.06] },
    ],
  },
  pirate: {
    top: 0.34,
    parts: [
      {
        shape: { kind: 'sphere', radius: 0.31, cap: 0.5 },
        material: PIRATE_BLACK,
        position: [0, 0.15, 0],
        scale: [1.05, 0.6, 0.38],
      },
      {
        shape: { kind: 'cylinder', top: 0.19, bottom: 0.2, height: 0.08 },
        material: PIRATE_BLACK,
        position: [0, 0.17, 0],
      },
      { shape: { kind: 'sphere', radius: 0.038 }, material: BONE, position: [0, 0.25, 0.115] },
      {
        shape: { kind: 'box', size: [0.08, 0.012, 0.01] },
        material: BONE,
        position: [0, 0.2, 0.118],
        rotation: [0, 0, 0.6],
      },
      {
        shape: { kind: 'box', size: [0.08, 0.012, 0.01] },
        material: BONE,
        position: [0, 0.2, 0.118],
        rotation: [0, 0, -0.6],
      },
    ],
  },
  viking: {
    top: 0.3,
    parts: [
      { shape: { kind: 'sphere', radius: 0.215, cap: 0.5 }, material: STEEL },
      {
        shape: { kind: 'torus', radius: 0.212, tube: 0.022 },
        material: BRONZE,
        position: [0, 0.02, 0],
        rotation: [HALF_TURN, 0, 0],
      },
      horn(-1, IVORY, { x: 0.22, y: 0.13, z: 0, tilt: 1.0, radius: 0.045, height: 0.18 }),
      horn(1, IVORY, { x: 0.22, y: 0.13, z: 0, tilt: 1.0, radius: 0.045, height: 0.18 }),
    ],
  },
  unicorn: {
    top: 0.42,
    parts: [
      { shape: { kind: 'torus', radius: 0.205, tube: 0.016, arc: Math.PI }, material: PINK },
      {
        shape: { kind: 'cone', radius: 0.04, height: 0.22, segments: 12 },
        material: PEARL,
        position: [0, 0.3, 0.06],
        rotation: [0.3, 0, 0],
      },
      horn(-1, PINK, { x: 0.11, y: 0.2, z: 0, tilt: 0.4, radius: 0.035, height: 0.08 }),
      horn(1, PINK, { x: 0.11, y: 0.2, z: 0, tilt: 0.4, radius: 0.035, height: 0.08 }),
    ],
  },
  halo: {
    top: 0.35,
    parts: [
      {
        shape: { kind: 'torus', radius: 0.13, tube: 0.018 },
        material: HALO,
        position: [0, 0.32, 0],
        rotation: [HALF_TURN, 0, 0],
      },
    ],
  },
  'devil-horns': {
    top: 0.28,
    parts: [
      horn(-1, DEVIL_RED, { x: 0.09, y: 0.21, z: 0.03, tilt: 0.35, radius: 0.035, height: 0.11 }),
      horn(1, DEVIL_RED, { x: 0.09, y: 0.21, z: 0.03, tilt: 0.35, radius: 0.035, height: 0.11 }),
    ],
  },
} as const satisfies Record<string, PartsModelSpec>;
