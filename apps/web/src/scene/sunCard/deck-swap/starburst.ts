import { alpha, glow, noGlow, polyPath, type Point } from '../kit';
import { LILAC, MAGENTA, SPIRIT, STAR_CENTER } from './colors';

/**
 * Sol pontudo atrás do fantasma: 16 pontas em "Λ" de neon, abertas na base (escondida atrás
 * da cabeça). Cada ponta é uma faixa com fio ciano por fora, corpo lavanda e borda magenta
 * por dentro. A de cima e as horizontais são as mais compridas.
 */

/** Distância da ponta ao centro, no sentido horário a partir da de cima (medida no desenho). */
const TIP_RADII = [227, 191, 205, 189, 231, 189, 205, 191, 255, 191, 205, 189, 231, 189, 205, 191];
/** Meia largura da base de cada ponta. */
const BASE_HALF = [24, 19, 21, 19, 17, 19, 21, 19, 24, 19, 21, 19, 17, 19, 21, 19];
/** Raio onde as pontas começam (por baixo da cabeça). */
const BASE_RADIUS = 118;
const MITER_LIMIT = 12;

/** Faixas de cada ponta: recuo a partir da borda de fora, espessura e cor. */
const STRIPES = [
  { inset: 1, width: 2.2, color: '#D4FEFF', glow: SPIRIT.hex },
  { inset: 3.8, width: 3.6, color: '#A9A3FF', glow: null },
  { inset: 6.8, width: 2.8, color: MAGENTA, glow: MAGENTA },
] as const;

/** Base esquerda, ponta e base direita de uma ponta, recuada `inset` para dentro. */
function chevron(index: number, inset: number): Point[] {
  const angle = -Math.PI / 2 + (index / TIP_RADII.length) * Math.PI * 2;
  const tip = TIP_RADII[index] ?? 0;
  const half = BASE_HALF[index] ?? 0;
  const slope = Math.atan2(half, tip - BASE_RADIUS);
  const tipRadius = tip - inset / Math.sin(slope);
  const baseHalf = half - inset / Math.cos(slope);
  const [cx, cy] = STAR_CENTER;
  const along: Point = [Math.cos(angle), Math.sin(angle)];
  const at = (radius: number, side: number): Point => [
    cx + along[0] * radius - along[1] * side,
    cy + along[1] * radius + along[0] * side,
  ];
  return [at(BASE_RADIUS, baseHalf), at(tipRadius, 0), at(BASE_RADIUS, -baseHalf)];
}

/** Pontas do sol, cada uma em três faixas de neon. */
export function paintStarburst(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.lineJoin = 'miter';
  ctx.miterLimit = MITER_LIMIT;
  TIP_RADII.forEach((_, index) => {
    ctx.fillStyle = alpha(LILAC.light, 0.1);
    ctx.fill(polyPath(chevron(index, 8)));
    for (const stripe of STRIPES) {
      if (stripe.glow) glow(ctx, stripe.glow, 10);
      ctx.strokeStyle = stripe.color;
      ctx.lineWidth = stripe.width;
      ctx.stroke(polyPath(chevron(index, stripe.inset), false));
      noGlow(ctx);
    }
  });
  ctx.restore();
}
