import { TABLE_HEIGHT, type Vec3 } from '../seating';

/**
 * Medidas do boneco (em metros) e onde o rosto fica na cabeça.
 *
 * Chapéus e acessórios são desenhados em relação ao CENTRO DA CABEÇA, com a frente em +Z,
 * para uma cabeça de raio `HEAD_RADIUS`. A cabeça inteira (com chapéu e acessório) é então
 * ampliada por `HEAD_SCALE`: dá para mudar o tamanho da cabeça sem refazer nenhum item.
 */

/** Raio da cabeça "de projeto", usado nos chapéus e acessórios. */
export const HEAD_RADIUS = 0.2;
/** Ampliação da cabeça no boneco (cabeção de desenho animado, que se funde no corpo). */
export const HEAD_SCALE = 1.5;
/** Altura do centro da cabeça, a partir do chão. */
export const HEAD_Y = 1.05;

/**
 * Âncora das mãos: um ponto dentro do corpo, de cada lado. As mãos flutuam (sem braços) e
 * os dedos apontam para longe deste ponto. `x` é a distância até o meio (o lado +X é a
 * esquerda do boneco, que olha para +Z).
 */
export const HAND_ANCHOR = { x: 0.22, y: 0.72, z: 0 } as const;
/** Ampliação das mãos (mãos grandes de desenho animado). */
export const HAND_SCALE = 1.45;
/** Onde o boneco segura o leque de cartas: no meio, na frente do peito. */
export const HELD_CARDS_POINT: Vec3 = [0, 0.78, 0.4];
/** Onde ficam as cartas quando ele as põe na mesa (logo além da borda, entre as mãos). */
export const TABLE_CARDS_POINT: Vec3 = [0, TABLE_HEIGHT + 0.006, 0.62];

/**
 * O rosto é uma "calota" na frente da cabeça (um pedaço de esfera) com uma textura desenhada
 * num canvas quadrado: foto, olhos, boca e decalques. `FACE_SPAN` é a abertura da calota,
 * na horizontal e na vertical (0,6π ≈ 108°): cobre a frente da cabeça sem chegar nas laterais.
 */
export const FACE_SPAN = Math.PI * 0.6;
/** Resolução do canvas do rosto (quadrado). */
export const FACE_CANVAS_SIZE = 512;

/** Posições no canvas do rosto, em proporção (0–1): x da esquerda, y de cima. */
export const FACE_LAYOUT = {
  eyeY: 0.42,
  /** Distância de cada olho até o meio do rosto. */
  eyeSpread: 0.17,
  eyeRadius: 0.1,
  mouthY: 0.68,
  mouthWidth: 0.3,
  noseY: 0.57,
} as const;

/**
 * Ponto 3D na superfície do rosto, a partir de uma posição do canvas (u, v em 0–1).
 * `lift` afasta o ponto da cabeça (ex.: óculos ficam um pouco à frente dos olhos).
 * Usa a mesma conta da esfera do Three.js, então os itens 3D caem em cima do desenho.
 */
export function facePoint(u: number, v: number, lift = 0): Vec3 {
  const phi = Math.PI / 2 + (u - 0.5) * FACE_SPAN;
  const theta = Math.PI / 2 + (v - 0.5) * FACE_SPAN;
  const radius = HEAD_RADIUS + lift;
  return [
    -Math.cos(phi) * Math.sin(theta) * radius,
    Math.cos(theta) * radius,
    Math.sin(phi) * Math.sin(theta) * radius,
  ];
}

/** Centro do olho esquerdo (`side = -1`) ou direito (`side = 1`), como quem olha o boneco vê. */
export function eyePoint(side: -1 | 1, lift = 0): Vec3 {
  return facePoint(0.5 + side * FACE_LAYOUT.eyeSpread, FACE_LAYOUT.eyeY, lift);
}

/** Altura (a partir do chão) do topo do chapéu, ou da cabeça sem chapéu. */
export function headTopY(hatTop: number): number {
  return HEAD_Y + hatTop * HEAD_SCALE;
}

export const mouthPoint = (lift = 0): Vec3 => facePoint(0.5, FACE_LAYOUT.mouthY, lift);
export const nosePoint = (lift = 0): Vec3 => facePoint(0.5, FACE_LAYOUT.noseY, lift);
