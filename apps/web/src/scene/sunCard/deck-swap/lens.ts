import {
  CENTER,
  alpha,
  corners,
  glow,
  noGlow,
  polyPath,
  sampleCubic,
  withKink,
  type Point,
} from '../kit';
import { LILAC } from './colors';

/**
 * Curvas de neon que cortam a carta (a "lente" do SUN) e cercam os cantos com o índice.
 * A da esquerda sai de baixo do título e desce até encostar na moldura, na altura da garra;
 * a da direita é ela girada 180° e, por isso, o trecho com o zigue-zague de raio (escondido
 * atrás do título) aparece lá embaixo, chegando no rodapé.
 */

/** Trecho reto que fica atrás do título (girado, é o que chega no rodapé). */
const TAIL: readonly Point[] = Array.from({ length: 8 }, (_, index): Point => {
  const t = index / 7;
  return [292 - t * 122, 44 + t * 44];
});
const LENS_CURVE = withKink(
  [
    ...TAIL.slice(0, -1),
    ...sampleCubic(
      [
        [170, 88],
        [110, 150],
        [35, 265],
        [36, 380],
      ],
      40,
    ),
  ],
  2,
  5,
  13,
  CENTER,
);
/** Fio fino que acompanha a curva por dentro e se junta a ela. */
const ECHO = sampleCubic(
  [
    [192, 93],
    [165, 118],
    [130, 150],
    [100, 182],
  ],
  16,
);
/** Canto fora da curva: um pouco mais escuro que o centro. */
const CORNER_REGION: readonly Point[] = [...LENS_CURVE, [0, 380], [0, 0], [292, 0]];
const CURVE_PINK = '#C95FDC';

function paintLensCurve(ctx: CanvasRenderingContext2D) {
  const curve = polyPath(LENS_CURVE, false);
  ctx.save();
  ctx.fillStyle = alpha('#1E0D45', 0.3);
  ctx.fill(polyPath(CORNER_REGION));
  ctx.lineCap = 'round';
  ctx.lineJoin = 'miter';
  ctx.strokeStyle = alpha('#120A2B', 0.45);
  ctx.lineWidth = 12;
  ctx.stroke(curve);
  glow(ctx, LILAC.hex, 16);
  ctx.strokeStyle = CURVE_PINK;
  ctx.lineWidth = 7;
  ctx.stroke(curve);
  ctx.strokeStyle = alpha(CURVE_PINK, 0.9);
  ctx.lineWidth = 2.4;
  ctx.stroke(polyPath(ECHO, false));
  noGlow(ctx);
  ctx.strokeStyle = alpha('#F2C4FF', 0.8);
  ctx.lineWidth = 1.8;
  ctx.stroke(curve);
  ctx.restore();
}

/** As duas curvas da lente (canto de cima à esquerda e de baixo à direita). */
export function paintLens(ctx: CanvasRenderingContext2D): void {
  corners(ctx, () => paintLensCurve(ctx));
}
