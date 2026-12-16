import { FACE_LAYOUT } from '../dimensions';
import type { BrowStyle, EyeStyle } from './expressionFaces';
import { FACE_COLORS, LINE_WIDTH } from './palette';

/**
 * Olhos e sobrancelhas, desenhados num canvas já escalado para coordenadas de 0 a 1.
 * `side` é -1 para o olho da esquerda e 1 para o da direita (como quem olha o boneco vê).
 */

type Side = -1 | 1;
const SIDES: readonly Side[] = [-1, 1];
const R = FACE_LAYOUT.eyeRadius;

function eyeCenter(side: Side): { x: number; y: number } {
  return { x: 0.5 + side * FACE_LAYOUT.eyeSpread, y: FACE_LAYOUT.eyeY };
}

export function drawEyes(ctx: CanvasRenderingContext2D, style: EyeStyle, ink: string): void {
  for (const side of SIDES) {
    ctx.save();
    drawEye(ctx, style, side, ink);
    ctx.restore();
  }
}

function drawEye(ctx: CanvasRenderingContext2D, style: EyeStyle, side: Side, ink: string): void {
  const { x, y } = eyeCenter(side);
  ctx.lineWidth = LINE_WIDTH;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;

  switch (style) {
    case 'round':
      return openEye(ctx, x, y, { width: 0.85, height: 1.1, pupil: 0.5, lookX: 0 }, ink);
    case 'wide':
      return openEye(ctx, x, y, { width: 1.1, height: 1.3, pupil: 0.28, lookX: 0 }, ink);
    case 'terrified':
      // Arregalado ao máximo, com a pupila pequenininha (pavor).
      return openEye(ctx, x, y, { width: 1.15, height: 1.45, pupil: 0.16, lookX: 0 }, ink);
    case 'half':
      return lidded(ctx, x, y, 0, ink);
    case 'side':
      return lidded(ctx, x, y, 0.35, ink);
    case 'happy':
      return arc(ctx, x, y + R * 0.3, -1.1);
    case 'closed':
      return arc(ctx, x, y, 0.6);
    case 'squint':
      ctx.beginPath();
      ctx.moveTo(x - side * R * 0.8, y - R * 0.7);
      ctx.lineTo(x + side * R * 0.6, y);
      ctx.lineTo(x - side * R * 0.8, y + R * 0.7);
      ctx.stroke();
      return;
    case 'heart':
      ctx.fillStyle = FACE_COLORS.heart;
      heartPath(ctx, x, y, R * 1.25);
      ctx.fill();
      return;
    case 'cross':
      ctx.beginPath();
      ctx.moveTo(x - R * 0.7, y - R * 0.7);
      ctx.lineTo(x + R * 0.7, y + R * 0.7);
      ctx.moveTo(x + R * 0.7, y - R * 0.7);
      ctx.lineTo(x - R * 0.7, y + R * 0.7);
      ctx.stroke();
      return;
    case 'spiral':
      return spiral(ctx, x, y, side);
    case 'star':
      ctx.fillStyle = FACE_COLORS.star;
      starPath(ctx, x, y, R * 1.25, R * 0.55);
      ctx.fill();
      ctx.stroke();
      return;
  }
}

interface OpenEyeShape {
  readonly width: number;
  readonly height: number;
  readonly pupil: number;
  /** Para onde a pupila olha (-1 a 1, em proporção do olho). */
  readonly lookX: number;
}

function openEye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  shape: OpenEyeShape,
  ink: string,
): void {
  ctx.beginPath();
  ctx.ellipse(x, y, R * shape.width, R * shape.height, 0, 0, Math.PI * 2);
  ctx.fillStyle = FACE_COLORS.eyeWhite;
  ctx.fill();
  ctx.stroke();

  const pupilX = x + shape.lookX * R * shape.width;
  ctx.beginPath();
  ctx.arc(pupilX, y + R * 0.1, R * shape.pupil, 0, Math.PI * 2);
  ctx.fillStyle = ink === FACE_COLORS.lightInk ? FACE_COLORS.darkInk : ink;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(pupilX + R * 0.15, y - R * 0.12, R * shape.pupil * 0.3, 0, Math.PI * 2);
  ctx.fillStyle = FACE_COLORS.eyeWhite;
  ctx.fill();
}

/** Olho com a pálpebra caída (entediado, convencido, desconfiado). */
function lidded(ctx: CanvasRenderingContext2D, x: number, y: number, lookX: number, ink: string) {
  const lidY = y - R * 0.15;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - R * 2, lidY, R * 4, R * 3);
  ctx.clip();
  openEye(ctx, x, y, { width: 0.85, height: 1.1, pupil: 0.45, lookX }, ink);
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(x - R * 0.95, lidY);
  ctx.lineTo(x + R * 0.95, lidY);
  ctx.stroke();
}

/** Arco de olho fechado: `bend` negativo = "^" (sorrindo), positivo = "u" (dormindo). */
function arc(ctx: CanvasRenderingContext2D, x: number, y: number, bend: number): void {
  ctx.beginPath();
  ctx.moveTo(x - R, y);
  ctx.quadraticCurveTo(x, y + R * bend, x + R, y);
  ctx.stroke();
}

function spiral(ctx: CanvasRenderingContext2D, x: number, y: number, side: Side): void {
  const TURNS = 2.5;
  const STEPS = 60;
  ctx.beginPath();
  for (let step = 0; step <= STEPS; step++) {
    const t = step / STEPS;
    const angle = side * t * TURNS * Math.PI * 2;
    const radius = t * R * 1.05;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (step === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
}

/** Caminho de um coração centrado em (x, y). */
export function heartPath(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  const s = size;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 0.2, y + s * 0.55, x - s * 1.1, y + s * 0.2, x - s, y - s * 0.3);
  ctx.bezierCurveTo(x - s * 0.9, y - s * 0.95, x - s * 0.15, y - s * 0.95, x, y - s * 0.45);
  ctx.bezierCurveTo(x + s * 0.15, y - s * 0.95, x + s * 0.9, y - s * 0.95, x + s, y - s * 0.3);
  ctx.bezierCurveTo(x + s * 1.1, y + s * 0.2, x + s * 0.2, y + s * 0.55, x, y + s * 0.9);
  ctx.closePath();
}

/** Caminho de uma estrela de `points` pontas centrada em (x, y). */
export function starPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outer: number,
  inner: number,
  points = 5,
) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = -Math.PI / 2 + (i * Math.PI) / points;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/** Sobrancelhas: a ponta de dentro é a que fica perto do meio do rosto. */
export function drawBrows(ctx: CanvasRenderingContext2D, style: BrowStyle, ink: string): void {
  if (style === 'none') return;
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.lineWidth = LINE_WIDTH * 1.2;
  ctx.lineCap = 'round';
  for (const side of SIDES) {
    const { x, y } = eyeCenter(side);
    const outerX = x + side * R * 1.1;
    const innerX = x - side * R * 0.9;
    const [outerY, innerY] = browHeights(style, side, y);
    ctx.beginPath();
    ctx.moveTo(outerX, outerY);
    ctx.quadraticCurveTo(x, Math.min(outerY, innerY) - R * 0.25, innerX, innerY);
    ctx.stroke();
  }
  ctx.restore();
}

function browHeights(style: Exclude<BrowStyle, 'none'>, side: Side, eyeY: number) {
  switch (style) {
    case 'angry':
      return [eyeY - R * 1.75, eyeY - R * 1.15] as const;
    case 'sad':
      return [eyeY - R * 1.25, eyeY - R * 1.8] as const;
    case 'raised':
      return [eyeY - R * 1.9, eyeY - R * 1.9] as const;
    case 'skeptical':
      return side === 1
        ? ([eyeY - R * 2, eyeY - R * 1.9] as const)
        : ([eyeY - R * 1.3, eyeY - R * 1.3] as const);
  }
}
