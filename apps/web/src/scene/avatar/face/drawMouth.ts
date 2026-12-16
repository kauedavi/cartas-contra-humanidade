import { FACE_LAYOUT } from '../dimensions';
import type { MouthStyle } from './expressionFaces';
import { FACE_COLORS, LINE_WIDTH } from './palette';

/** Boca, desenhada num canvas já escalado para coordenadas de 0 a 1. */

const X = 0.5;
const Y = FACE_LAYOUT.mouthY;
const W = FACE_LAYOUT.mouthWidth / 2;

export interface MouthPaint {
  readonly ink: string;
  /** Batom: contorno colorido e mais grosso. */
  readonly lipColor?: string;
}

export function drawMouth(ctx: CanvasRenderingContext2D, style: MouthStyle, paint: MouthPaint) {
  ctx.save();
  ctx.strokeStyle = paint.lipColor ?? paint.ink;
  ctx.lineWidth = paint.lipColor ? LINE_WIDTH * 1.8 : LINE_WIDTH;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  drawShape(ctx, style);
  ctx.restore();
}

function drawShape(ctx: CanvasRenderingContext2D, style: MouthStyle): void {
  switch (style) {
    case 'neutral':
      return curve(ctx, W * 0.6, 0, 0.015);
    case 'flat':
      return curve(ctx, W * 0.5, 0, 0);
    case 'smile':
      return curve(ctx, W, -0.02, 0.08);
    case 'frown':
      return curve(ctx, W * 0.8, 0.035, -0.06);
    case 'grin':
      return openSmile(ctx, W, 0.12);
    case 'laugh':
      return openSmile(ctx, W * 1.1, 0.17);
    case 'smirk':
      ctx.beginPath();
      ctx.moveTo(X - W * 0.6, Y + 0.01);
      ctx.quadraticCurveTo(X + W * 0.2, Y + 0.035, X + W * 0.85, Y - 0.04);
      ctx.stroke();
      return;
    case 'open':
      return hole(ctx, 0.045, 0.06);
    case 'small-open':
      return hole(ctx, 0.022, 0.026);
    case 'wavy':
      return wave(ctx);
    case 'teeth':
      return grimace(ctx);
    case 'tongue':
      curve(ctx, W * 0.7, 0, 0);
      ctx.beginPath();
      ctx.ellipse(X + 0.02, Y, 0.035, 0.05, 0, 0, Math.PI);
      ctx.fillStyle = FACE_COLORS.tongue;
      ctx.fill();
      ctx.stroke();
      return;
    case 'scream':
      return scream(ctx);
    case 'cat':
      ctx.beginPath();
      ctx.moveTo(X - W * 0.6, Y - 0.01);
      ctx.quadraticCurveTo(X - W * 0.3, Y + 0.05, X, Y);
      ctx.quadraticCurveTo(X + W * 0.3, Y + 0.05, X + W * 0.6, Y - 0.01);
      ctx.stroke();
      return;
  }
}

/** Linha curva de um canto ao outro; `bend` positivo sorri, negativo fica triste. */
function curve(ctx: CanvasRenderingContext2D, halfWidth: number, lift: number, bend: number) {
  ctx.beginPath();
  ctx.moveTo(X - halfWidth, Y + lift);
  ctx.quadraticCurveTo(X, Y + lift + bend, X + halfWidth, Y + lift);
  ctx.stroke();
}

/** Boca aberta em "D", com dentes em cima e língua embaixo. */
function openSmile(ctx: CanvasRenderingContext2D, halfWidth: number, depth: number) {
  const top = Y - 0.02;
  ctx.beginPath();
  ctx.moveTo(X - halfWidth, top);
  ctx.lineTo(X + halfWidth, top);
  ctx.quadraticCurveTo(X, top + depth * 2, X - halfWidth, top);
  ctx.closePath();
  ctx.fillStyle = FACE_COLORS.mouth;
  ctx.fill();

  ctx.save();
  ctx.clip();
  ctx.fillStyle = FACE_COLORS.teeth;
  ctx.fillRect(X - halfWidth, top, halfWidth * 2, depth * 0.28);
  ctx.beginPath();
  ctx.ellipse(X, top + depth, halfWidth * 0.55, depth * 0.45, 0, 0, Math.PI * 2);
  ctx.fillStyle = FACE_COLORS.tongue;
  ctx.fill();
  ctx.restore();
  ctx.stroke();
}

function hole(ctx: CanvasRenderingContext2D, radiusX: number, radiusY: number) {
  ctx.beginPath();
  ctx.ellipse(X, Y + 0.01, radiusX, radiusY, 0, 0, Math.PI * 2);
  ctx.fillStyle = FACE_COLORS.mouth;
  ctx.fill();
  ctx.stroke();
}

function wave(ctx: CanvasRenderingContext2D) {
  const WAVES = 3;
  const STEPS = 30;
  ctx.beginPath();
  for (let step = 0; step <= STEPS; step++) {
    const t = step / STEPS;
    const x = X - W * 0.8 + t * W * 1.6;
    const y = Y + Math.sin(t * WAVES * Math.PI * 2) * 0.012;
    if (step === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

/**
 * Grito de desespero: boca aberta bem alta, mais larga embaixo, com a língua no fundo. Cresce
 * mais para cima do que para baixo: muito embaixo, ela some onde a cabeça encontra o corpo.
 */
function scream(ctx: CanvasRenderingContext2D) {
  const top = Y - 0.1;
  const bottom = Y + 0.065;
  const half = 0.058;
  // O contorno fica guardado: depois do recorte, o caminho atual passa a ser o da língua.
  const mouth = new Path2D();
  mouth.moveTo(X, top);
  mouth.bezierCurveTo(X + half * 1.1, top, X + half * 1.5, bottom, X, bottom);
  mouth.bezierCurveTo(X - half * 1.5, bottom, X - half * 1.1, top, X, top);
  mouth.closePath();
  ctx.fillStyle = FACE_COLORS.mouth;
  ctx.fill(mouth);

  ctx.save();
  ctx.clip(mouth);
  ctx.beginPath();
  ctx.ellipse(X, bottom, half * 0.9, 0.04, 0, 0, Math.PI * 2);
  ctx.fillStyle = FACE_COLORS.tongue;
  ctx.fill();
  ctx.restore();
  ctx.stroke(mouth);
}

/** Dentes cerrados (furioso). */
function grimace(ctx: CanvasRenderingContext2D) {
  const width = W * 1.7;
  const height = 0.07;
  const left = X - width / 2;
  const top = Y - height / 2;
  ctx.beginPath();
  ctx.roundRect(left, top, width, height, 0.02);
  ctx.fillStyle = FACE_COLORS.teeth;
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(left, Y);
  ctx.lineTo(left + width, Y);
  const TEETH = 5;
  for (let i = 1; i < TEETH; i++) {
    const x = left + (width * i) / TEETH;
    ctx.moveTo(x, top);
    ctx.lineTo(x, top + height);
  }
  ctx.lineWidth = LINE_WIDTH * 0.6;
  ctx.stroke();
}
