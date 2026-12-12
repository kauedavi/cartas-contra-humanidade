import type { PartMaterial, PartsModelSpec } from '../parts';

/** Coisas que não deviam estar na cabeça: cone, capacete, alumínio, touca, panela e pizza. */

const ORANGE: PartMaterial = { color: '#ff6d00', roughness: 0.6 };
const WHITE: PartMaterial = { color: '#ffffff' };
const HARD_HAT: PartMaterial = { color: '#ffcc00', roughness: 0.4 };
const FOIL: PartMaterial = { color: '#d9dde2', metalness: 0.9, roughness: 0.25, flatShading: true };
const SHOWER: PartMaterial = { color: '#a8dadc', roughness: 0.5, opacity: 0.92 };
const SHOWER_TRIM: PartMaterial = { color: '#ffb3c6' };
const POT: PartMaterial = { color: '#4a4e57', metalness: 0.7, roughness: 0.35 };
const HANDLE: PartMaterial = { color: '#1d1d24', roughness: 0.6 };
const CARDBOARD: PartMaterial = { color: '#c8a165', roughness: 1 };
const PIZZA_LOGO: PartMaterial = { color: '#c1121f' };
const HALF_TURN = Math.PI / 2;

export const SILLY_HATS = {
  'traffic-cone': {
    top: 0.62,
    parts: [
      {
        shape: { kind: 'box', size: [0.32, 0.03, 0.32] },
        material: ORANGE,
        position: [0, 0.17, 0],
      },
      {
        shape: { kind: 'cone', radius: 0.15, height: 0.44 },
        material: ORANGE,
        position: [0, 0.4, 0],
      },
      {
        shape: { kind: 'cylinder', top: 0.082, bottom: 0.097, height: 0.06, open: true },
        material: WHITE,
        position: [0, 0.37, 0],
      },
    ],
  },
  'hard-hat': {
    top: 0.25,
    parts: [
      {
        shape: { kind: 'sphere', radius: 0.215, cap: 0.5 },
        material: HARD_HAT,
        position: [0, 0.01, 0],
      },
      {
        shape: { kind: 'cylinder', top: 0.25, bottom: 0.25, height: 0.012 },
        material: HARD_HAT,
        position: [0, 0.02, 0.02],
      },
      {
        shape: { kind: 'torus', radius: 0.215, tube: 0.014, arc: Math.PI },
        material: HARD_HAT,
        position: [0, 0.01, 0],
        rotation: [0, HALF_TURN, 0],
      },
    ],
  },
  tinfoil: {
    top: 0.46,
    parts: [
      {
        shape: { kind: 'cone', radius: 0.2, height: 0.32, segments: 7 },
        material: FOIL,
        position: [0, 0.3, 0],
        rotation: [0.05, 0.4, -0.06],
      },
    ],
  },
  'shower-cap': {
    top: 0.19,
    parts: [
      { shape: { kind: 'sphere', radius: 0.235, cap: 0.55 }, material: SHOWER, scale: [1, 0.8, 1] },
      {
        shape: { kind: 'torus', radius: 0.208, tube: 0.02 },
        material: SHOWER_TRIM,
        position: [0, -0.03, 0],
        rotation: [HALF_TURN, 0, 0],
      },
    ],
  },
  pan: {
    top: 0.29,
    parts: [
      {
        shape: { kind: 'cylinder', top: 0.17, bottom: 0.2, height: 0.16 },
        material: POT,
        position: [0, 0.2, 0],
      },
      {
        shape: { kind: 'box', size: [0.28, 0.025, 0.045] },
        material: HANDLE,
        position: [0.32, 0.14, 0],
        rotation: [0, 0, 0.15],
      },
    ],
  },
  'pizza-box': {
    top: 0.26,
    parts: [
      {
        shape: { kind: 'box', size: [0.44, 0.06, 0.44] },
        material: CARDBOARD,
        position: [0, 0.22, 0],
        rotation: [0, 0.25, 0.06],
      },
      {
        shape: { kind: 'cylinder', top: 0.08, bottom: 0.08, height: 0.006 },
        material: PIZZA_LOGO,
        position: [0, 0.255, 0],
        rotation: [0, 0, 0.06],
      },
    ],
  },
} as const satisfies Record<string, PartsModelSpec>;
