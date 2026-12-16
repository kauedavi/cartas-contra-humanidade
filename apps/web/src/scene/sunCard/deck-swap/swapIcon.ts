import { CARD_FONT, INK, alpha, polyPath, sampleCubic, type Point } from '../kit';
import { taperedOutline } from './taper';
import { capGradient, paintText, type TextLayer } from './text';

/**
 * Índice do canto: duas setas em círculo (troca), um monte de cartas, um fantasminha e a
 * palavra "SWAP". Desenhado no canto de cima; o de baixo é ele girado 180°.
 */

type Cubic = readonly [Point, Point, Point, Point];

interface Arrow {
  readonly shaft: Cubic;
  /** Ponta, canto de trás de um lado e do outro. */
  readonly head: readonly [Point, Point, Point];
  readonly from: string;
  readonly to: string;
}

const ARROWS: readonly Arrow[] = [
  {
    shaft: [
      [43, 88],
      [41, 68],
      [56, 57],
      [78, 57],
    ],
    head: [
      [92, 57.5],
      [78, 47],
      [78, 68],
    ],
    from: '#C9B4FF',
    to: '#8EF4FF',
  },
  {
    shaft: [
      [111, 76],
      [114, 96],
      [101, 109],
      [83, 110],
    ],
    head: [
      [69, 110],
      [83, 99],
      [83, 121],
    ],
    from: '#DCCBFF',
    to: '#C45CF5',
  },
];

/** Face de cima do monte (losango em perspectiva) e quantas cartas aparecem embaixo dela. */
const DECK_TOP: readonly Point[] = [
  [37, 97],
  [57, 82],
  [79, 93],
  [59, 108],
];
/** A haste da seta engrossa da cauda até a ponta. */
const SHAFT_WIDTH = { tail: 3, head: 9 } as const;
const ARROW_STEPS = 20;
const DECK_LAYERS = 3;
const DECK_STEP = 3.6;
const DECK_DOT_SPACING = 3.2;

const SWAP_LAYERS: readonly TextLayer[] = [
  { stroke: 4.5, paint: INK, glow: '#9D4DFF', blur: 10 },
  { stroke: 4.5, paint: alpha(INK, 0.7), dx: 1, dy: 2 },
  {
    paint: (ctx, cap) =>
      capGradient(ctx, cap, [
        [0, '#ffffff'],
        [0.45, '#EEE8FF'],
        [1, '#B48CF0'],
      ]),
  },
];

function paintArrow(ctx: CanvasRenderingContext2D, { shaft, head, from, to }: Arrow) {
  const spine = sampleCubic(shaft, ARROW_STEPS);
  const widths = spine.map(
    (_, index) => SHAFT_WIDTH.tail + (SHAFT_WIDTH.head - SHAFT_WIDTH.tail) * (index / ARROW_STEPS),
  );
  const body = polyPath(taperedOutline(spine, widths));
  const tip = polyPath(head);
  const gradient = ctx.createLinearGradient(shaft[0][0], shaft[0][1], head[0][0], head[0][1]);
  gradient.addColorStop(0, from);
  gradient.addColorStop(1, to);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.stroke(body);
  ctx.stroke(tip);
  ctx.fillStyle = gradient;
  ctx.fill(body);
  ctx.fill(tip);
  ctx.strokeStyle = 'rgb(255 255 255 / 0.5)';
  ctx.lineWidth = 1.2;
  ctx.stroke(polyPath(spine, false));
  ctx.restore();
}

function paintDeck(ctx: CanvasRenderingContext2D) {
  ctx.save();
  ctx.lineJoin = 'round';
  for (let layer = DECK_LAYERS; layer >= 1; layer -= 1) {
    const shifted = DECK_TOP.map(([x, y]): Point => [x, y + layer * DECK_STEP]);
    ctx.fillStyle = INK;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.stroke(polyPath(shifted));
    ctx.fillStyle = '#9A63E6';
    ctx.fill(polyPath(shifted));
    ctx.strokeStyle = '#D7C2FF';
    ctx.lineWidth = 1;
    ctx.stroke(polyPath(shifted));
  }
  const top = polyPath(DECK_TOP);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke(top);
  const face = ctx.createLinearGradient(37, 82, 79, 108);
  face.addColorStop(0, '#C47CF6');
  face.addColorStop(1, '#6A2FC0');
  ctx.fillStyle = face;
  ctx.fill(top);
  ctx.save();
  ctx.clip(top);
  ctx.fillStyle = 'rgb(255 255 255 / 0.22)';
  for (let x = 37; x < 80; x += DECK_DOT_SPACING) {
    for (let y = 82; y < 109; y += DECK_DOT_SPACING) ctx.fillRect(x, y, 0.9, 0.9);
  }
  ctx.restore();
  ctx.strokeStyle = '#EEE2FF';
  ctx.lineWidth = 1.6;
  ctx.stroke(top);
  ctx.restore();
}

function ghostPath(): Path2D {
  const path = new Path2D();
  path.moveTo(89, 57);
  path.arc(100, 56, 11, Math.PI, 0);
  path.quadraticCurveTo(111, 69, 103, 72);
  path.quadraticCurveTo(96, 74, 92, 71);
  path.quadraticCurveTo(87, 76, 80, 72);
  path.quadraticCurveTo(86, 70, 87, 65);
  path.quadraticCurveTo(88, 61, 89, 57);
  path.closePath();
  return path;
}

function paintLittleGhost(ctx: CanvasRenderingContext2D) {
  ctx.save();
  ctx.fillStyle = alpha('#3B1872', 0.95);
  ctx.fill(
    polyPath([
      [84, 79],
      [104, 76],
      [108, 87],
      [88, 91],
    ]),
  );
  const ghost = ghostPath();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.stroke(ghost);
  const body = ctx.createLinearGradient(0, 45, 0, 74);
  body.addColorStop(0, '#ffffff');
  body.addColorStop(1, '#C9B4FF');
  ctx.fillStyle = body;
  ctx.fill(ghost);
  ctx.fillStyle = INK;
  for (const x of [96.5, 103.5]) {
    ctx.beginPath();
    ctx.ellipse(x, 53, 1.5, 2.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(100, 57, 3.6, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

/** Índice de um canto (o de cima à esquerda). */
export function paintSwapIndex(ctx: CanvasRenderingContext2D): void {
  const [top, bottom] = ARROWS;
  if (top) paintArrow(ctx, top);
  paintLittleGhost(ctx);
  paintDeck(ctx);
  if (bottom) paintArrow(ctx, bottom);
  paintText(
    ctx,
    'SWAP',
    { at: [73, 137], family: CARD_FONT, weight: 900, capHeight: 18, width: 60, skew: -0.18 },
    SWAP_LAYERS,
  );
}
