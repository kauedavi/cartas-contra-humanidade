import type { Vec3 } from '../../seating';
import { FACE_SPAN, FACE_LAYOUT, eyePoint } from '../dimensions';
import type { Part, PartMaterial, PartShape, PartsModelSpec } from '../parts';

/** Óculos, monóculo e binóculo: peças centradas nos olhos desenhados no rosto. */

const FRAME_LIFT = 0.022;
const HALF_TURN = Math.PI / 2;
/** Quanto cada olho está "virado" para o lado, acompanhando a curva da cabeça. */
const EYE_TURN = FACE_LAYOUT.eyeSpread * FACE_SPAN;
const SIDES = [-1, 1] as const;

const BLACK: PartMaterial = { color: '#151515', roughness: 0.4 };
const DARK_LENS: PartMaterial = { color: '#0b0b10', metalness: 0.4, roughness: 0.1, opacity: 0.88 };
const CLEAR_LENS: PartMaterial = { color: '#cfe8ff', roughness: 0.1, opacity: 0.3 };
const GOLD: PartMaterial = { color: '#ffc94d', metalness: 0.8, roughness: 0.25 };
const HEART_RED: PartMaterial = { color: '#ff2d6f', roughness: 0.3, opacity: 0.9 };
const PAPER_WHITE: PartMaterial = { color: '#f8f9fa', roughness: 0.8 };
const RED_LENS: PartMaterial = { color: '#ff1a1a', opacity: 0.8 };
const CYAN_LENS: PartMaterial = { color: '#00d0ff', opacity: 0.8 };
const BINOCULAR: PartMaterial = { color: '#2b2d42', roughness: 0.5 };
const BLUE_GLASS: PartMaterial = { color: '#5ab0ff', metalness: 0.3, roughness: 0.1 };

const lensDisk = (radius: number): PartShape => ({
  kind: 'cylinder',
  top: radius,
  bottom: radius,
  height: 0.004,
});

/** Coloca uma peça na frente de um olho, virada para fora como a cabeça. */
function onEye(
  side: -1 | 1,
  shape: PartShape,
  material: PartMaterial,
  lift = FRAME_LIFT,
  extraRotation: Vec3 = [0, 0, 0],
): Part {
  return {
    shape,
    material,
    position: eyePoint(side, lift),
    rotation: [extraRotation[0], side * EYE_TURN + extraRotation[1], extraRotation[2]],
  };
}

/** Ponte (entre os olhos) e hastes (até as orelhas) de um par de óculos. */
function bridgeAndTemples(material: PartMaterial, thickness: number): Part[] {
  const [, y, z] = eyePoint(1, FRAME_LIFT);
  return [
    {
      shape: { kind: 'box', size: [0.05, thickness, thickness] },
      material,
      position: [0, y + 0.01, z + 0.006],
    },
    ...SIDES.map((side): Part => ({
      shape: { kind: 'box', size: [thickness, thickness, 0.17] },
      material,
      position: [side * 0.175, y, 0.06],
      rotation: [0, -side * 0.35, 0],
    })),
  ];
}

function roundGlasses(
  frame: PartMaterial,
  lens: PartMaterial,
  radius: number,
  tube: number,
): PartsModelSpec {
  return {
    parts: [
      ...SIDES.map((side) => onEye(side, { kind: 'torus', radius, tube }, frame)),
      ...SIDES.map((side) => onEye(side, lensDisk(radius), lens, FRAME_LIFT, [HALF_TURN, 0, 0])),
      ...bridgeAndTemples(frame, tube * 1.4),
    ],
  };
}

export const EYEWEAR = {
  sunglasses: roundGlasses(BLACK, DARK_LENS, 0.052, 0.008),
  'nerd-glasses': {
    parts: [
      ...roundGlasses(BLACK, CLEAR_LENS, 0.048, 0.013).parts,
      {
        shape: { kind: 'box', size: [0.03, 0.03, 0.03] },
        material: PAPER_WHITE,
        position: [0, eyePoint(1)[1] + 0.01, eyePoint(1, FRAME_LIFT)[2] + 0.008],
      },
    ],
  },
  'heart-glasses': {
    parts: [
      ...SIDES.map((side) => onEye(side, { kind: 'heart', size: 0.11, depth: 0.012 }, HEART_RED)),
      ...bridgeAndTemples(HEART_RED, 0.01),
    ],
  },
  '3d-glasses': {
    parts: [
      {
        shape: { kind: 'box', size: [0.27, 0.075, 0.01] },
        material: PAPER_WHITE,
        position: [0, eyePoint(1)[1], eyePoint(1, FRAME_LIFT)[2]],
      },
      onEye(-1, { kind: 'box', size: [0.085, 0.05, 0.004] }, RED_LENS, FRAME_LIFT + 0.007),
      onEye(1, { kind: 'box', size: [0.085, 0.05, 0.004] }, CYAN_LENS, FRAME_LIFT + 0.007),
      ...bridgeAndTemples(PAPER_WHITE, 0.01).slice(1),
    ],
  },
  monocle: {
    parts: [
      onEye(1, { kind: 'torus', radius: 0.05, tube: 0.007 }, GOLD),
      onEye(1, lensDisk(0.05), CLEAR_LENS, FRAME_LIFT, [HALF_TURN, 0, 0]),
      {
        shape: { kind: 'capsule', radius: 0.003, length: 0.14 },
        material: GOLD,
        position: [eyePoint(1)[0] + 0.03, eyePoint(1)[1] - 0.11, eyePoint(1, FRAME_LIFT)[2] - 0.01],
        rotation: [0.2, 0, 0.25],
      },
    ],
  },
  binoculars: {
    parts: [
      ...SIDES.map((side) =>
        onEye(
          side,
          { kind: 'cylinder', top: 0.042, bottom: 0.036, height: 0.13 },
          BINOCULAR,
          0.07,
          [HALF_TURN, 0, 0],
        ),
      ),
      ...SIDES.map((side) => onEye(side, lensDisk(0.038), BLUE_GLASS, 0.137, [HALF_TURN, 0, 0])),
      {
        shape: { kind: 'box', size: [0.06, 0.03, 0.05] },
        material: BINOCULAR,
        position: [0, eyePoint(1)[1], eyePoint(1, 0.07)[2]],
      },
    ],
  },
} as const satisfies Record<string, PartsModelSpec>;
