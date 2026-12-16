import { CARD_W, alpha, glow, noGlow, polyPath, type Point } from '../kit';
import { SPIRIT } from './colors';
import { paintSpark } from './sparks';
import { taperedSides } from './taper';

/**
 * Garras do fantasma: mãos translúcidas lavanda com contorno ciano, dedos ossudos e unhas
 * compridas, cercadas de faíscas. A mão esquerda é desenhada; a direita é o espelho, um pouco
 * mais alta.
 */

interface Finger {
  /** Do nó do dedo até a ponta da unha. */
  readonly bones: readonly Point[];
  readonly width: number;
}

/** Costas da mão (arco dos nós dos dedos em cima). */
const PALM: readonly Point[] = [
  [80, 384],
  [84, 362],
  [98, 347],
  [120, 337],
  [144, 334],
  [160, 340],
  [158, 356],
  [146, 368],
  [128, 380],
  [106, 389],
  [88, 397],
];
/** Dedos (do nó até a ponta da unha), da direita para a esquerda, medidos no desenho. */
const FINGERS: readonly Finger[] = [
  {
    bones: [
      [150, 343],
      [166, 346],
      [176, 352],
      [182, 362],
      [184, 376],
    ],
    width: 11,
  },
  {
    bones: [
      [144, 359],
      [161, 374],
      [176, 390],
      [192, 401],
      [208, 410],
    ],
    width: 12,
  },
  {
    bones: [
      [127, 376],
      [138, 391],
      [148, 404],
      [155, 413],
      [159, 422],
    ],
    width: 11,
  },
  {
    bones: [
      [106, 381],
      [112, 401],
      [119, 419],
      [126, 434],
      [132, 448],
    ],
    width: 11,
  },
  {
    bones: [
      [85, 391],
      [88, 410],
      [94, 428],
      [100, 446],
      [105, 462],
    ],
    width: 10,
  },
];
/** Braço em fumaça, subindo da mão até sumir. */
const ARM: readonly Point[] = [
  [84, 362],
  [72, 326],
  [76, 292],
  [88, 290],
  [96, 324],
  [120, 337],
];
/** Faíscas em volta da mão (pontos de apoio). */
const HAND_SPARKS: readonly (readonly Point[])[] = [
  [
    [92, 348],
    [70, 318],
    [60, 296],
    [48, 282],
  ],
  [
    [84, 370],
    [58, 376],
    [34, 368],
  ],
  [
    [90, 396],
    [74, 412],
    [62, 432],
    [58, 452],
  ],
  [
    [154, 340],
    [162, 318],
    [180, 304],
  ],
  [
    [120, 336],
    [110, 312],
    [118, 290],
  ],
  [
    [140, 394],
    [146, 424],
    [140, 448],
  ],
];
const OUTLINE = '#A8FBFF';
/** Largura relativa em cada osso: grossa no nó, fina até a ponta da unha. */
const TAPER = [1, 0.92, 0.75, 0.45, 0] as const;
/** Lado direito sobe um pouco, como no desenho. */
const RIGHT_HAND_LIFT = -6;

function paintFinger(ctx: CanvasRenderingContext2D, finger: Finger) {
  const widths = finger.bones.map((_, index) => finger.width * (TAPER[index] ?? 0));
  const [left, right] = taperedSides(finger.bones, widths);
  const outline = polyPath([...left, ...[...right].reverse()]);
  const nailStart = left.length - 2;
  const nail = polyPath([...left.slice(nailStart), ...right.slice(nailStart).reverse()]);
  ctx.fillStyle = alpha('#8C78E2', 0.72);
  ctx.fill(outline);
  ctx.fillStyle = alpha('#EAF7FF', 0.9);
  ctx.fill(nail);
  glow(ctx, SPIRIT.hex, 12);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.6;
  ctx.stroke(outline);
  noGlow(ctx);
  ctx.strokeStyle = alpha('#E5DDFF', 0.55);
  ctx.lineWidth = 1;
  ctx.stroke(polyPath(finger.bones.slice(0, -1), false));
}

function paintPalm(ctx: CanvasRenderingContext2D) {
  const arm = ctx.createLinearGradient(80, 290, 90, 360);
  arm.addColorStop(0, alpha('#8E7FE6', 0));
  arm.addColorStop(1, alpha('#8E7FE6', 0.5));
  ctx.fillStyle = arm;
  ctx.fill(polyPath(ARM));
  const palm = polyPath(PALM);
  ctx.fillStyle = alpha('#7F6BDA', 0.75);
  ctx.fill(palm);
  glow(ctx, SPIRIT.hex, 14);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.6;
  ctx.stroke(palm);
  noGlow(ctx);
  ctx.strokeStyle = alpha('#E5DDFF', 0.45);
  ctx.lineWidth = 1.2;
  for (const finger of FINGERS) {
    const base = finger.bones[0];
    if (!base) continue;
    ctx.beginPath();
    ctx.moveTo(104, 362);
    ctx.lineTo(base[0], base[1]);
    ctx.stroke();
  }
}

function paintHand(ctx: CanvasRenderingContext2D) {
  HAND_SPARKS.forEach((spark, index) =>
    paintSpark(ctx, spark, 90 + index, { color: '#CFAEFF', width: 1.8, branches: 2 }),
  );
  ctx.save();
  ctx.lineJoin = 'round';
  paintPalm(ctx);
  for (const finger of FINGERS) paintFinger(ctx, finger);
  ctx.restore();
}

/** As duas garras (esquerda e a direita espelhada). */
export function paintClaws(ctx: CanvasRenderingContext2D): void {
  paintHand(ctx);
  ctx.save();
  ctx.translate(CARD_W, RIGHT_HAND_LIFT);
  ctx.scale(-1, 1);
  paintHand(ctx);
  ctx.restore();
}
