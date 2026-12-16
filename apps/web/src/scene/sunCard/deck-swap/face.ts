import { glow, noGlow, type Point } from '../kit';
import { FACE_CENTER, SPIRIT } from './colors';

/**
 * Rosto do fantasma (medidas em relação ao centro da cabeça): olhos bravos com a ponta de
 * fora levantada, sorriso largo com dentes pontudos e marquinhas nas bochechas.
 * Só o lado esquerdo é desenhado; o direito é o espelho.
 */

const FACE_CYAN = '#3FD3DC';
const FACE_MINT = '#BDF8EF';

/** Olho esquerdo: ponta de fora em cima, borda de cima reta descendo e um ganchinho no meio. */
function eyePath(): Path2D {
  const path = new Path2D();
  path.moveTo(-56, -59);
  path.quadraticCurveTo(-36, -48, -17, -37);
  path.lineTo(-8, -40);
  path.lineTo(-12, -31);
  path.bezierCurveTo(-22, -22, -50, -24, -56, -59);
  path.closePath();
  return path;
}

/** Contorno de cima da boca, da direita para a esquerda, com os dentes em zigue-zague. */
const UPPER_LIP: readonly Point[] = [
  [62, -27],
  [35, 4],
  [29, -7],
  [24, 11],
  [17, -4],
  [14, 12],
  [10, 9],
  [0, 10],
  [-10, 9],
  [-14, 12],
  [-17, -4],
  [-24, 11],
  [-29, -7],
  [-35, 4],
];

/** Altura da linha de cima da boca (em relação ao centro do rosto): o sorriso abre a partir dela. */
export const MOUTH_TOP = -27;

function mouthPath(): Path2D {
  const path = new Path2D();
  path.moveTo(-63, MOUTH_TOP);
  path.bezierCurveTo(-60, 0, -32, 31, 0, 32);
  path.bezierCurveTo(32, 31, 60, 0, 62, -27);
  for (const [x, y] of UPPER_LIP) path.lineTo(x, y);
  path.closePath();
  return path;
}

/** Repete a pintura em escala menor em volta de `center` (miolo claro dos olhos e da boca). */
function scaledAround(
  ctx: CanvasRenderingContext2D,
  center: Point,
  scale: readonly [number, number],
  paint: () => void,
) {
  ctx.save();
  ctx.translate(center[0], center[1]);
  ctx.scale(scale[0], scale[1]);
  ctx.translate(-center[0], -center[1]);
  paint();
  ctx.restore();
}

function paintEye(ctx: CanvasRenderingContext2D) {
  const eye = eyePath();
  ctx.save();
  glow(ctx, SPIRIT.hex, 18);
  ctx.fillStyle = FACE_CYAN;
  ctx.fill(eye);
  noGlow(ctx);
  scaledAround(ctx, [-33, -38], [0.7, 0.62], () => {
    ctx.fillStyle = FACE_MINT;
    ctx.fill(eye);
  });
  ctx.clip(eye);
  const core = ctx.createRadialGradient(-30, -32, 0, -30, -32, 16);
  core.addColorStop(0, 'rgb(255 255 255 / 0.95)');
  core.addColorStop(1, 'rgb(255 255 255 / 0)');
  ctx.fillStyle = core;
  ctx.fillRect(-60, -64, 54, 50);
  ctx.restore();
}

function paintMouth(ctx: CanvasRenderingContext2D) {
  const mouth = mouthPath();
  ctx.save();
  ctx.lineJoin = 'round';
  glow(ctx, SPIRIT.hex, 20);
  const inner = ctx.createRadialGradient(0, 18, 0, 0, 18, 64);
  inner.addColorStop(0, '#F6FFFD');
  inner.addColorStop(0.5, '#CDFBF4');
  inner.addColorStop(1, '#93EFE7');
  ctx.fillStyle = inner;
  ctx.fill(mouth);
  ctx.strokeStyle = FACE_CYAN;
  ctx.lineWidth = 3.5;
  ctx.stroke(mouth);
  ctx.restore();
}

/** Marquinha em meia-lua: canto da boca (bochecha) e acima do olho. */
function paintCrescent(ctx: CanvasRenderingContext2D, from: Point, bend: Point, to: Point) {
  const path = new Path2D();
  path.moveTo(from[0], from[1]);
  path.quadraticCurveTo(bend[0], bend[1], to[0], to[1]);
  path.quadraticCurveTo(bend[0] - 2, bend[1] - 3, from[0], from[1]);
  ctx.save();
  glow(ctx, SPIRIT.hex, 8);
  ctx.fillStyle = '#5FE3EC';
  ctx.fill(path);
  ctx.restore();
}

function paintHalfFace(ctx: CanvasRenderingContext2D) {
  paintEye(ctx);
  paintCrescent(ctx, [-69, -34], [-66, -24], [-55, -24]);
  paintCrescent(ctx, [-52, -66], [-47, -74], [-36, -75]);
}

/** Rosto inteiro: os dois lados espelhados e a boca. */
export function paintGhostFace(ctx: CanvasRenderingContext2D): void {
  paintGhostEyes(ctx);
  paintGhostMouth(ctx);
}

/** Rosto sem a boca (olhos e marquinhas), para a aparição animar o sorriso à parte. */
export function paintGhostEyes(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.translate(FACE_CENTER[0], FACE_CENTER[1]);
  const haze = ctx.createRadialGradient(0, -10, 0, 0, -10, 90);
  haze.addColorStop(0, 'rgb(63 227 238 / 0.06)');
  haze.addColorStop(1, 'rgb(63 227 238 / 0)');
  ctx.fillStyle = haze;
  ctx.fillRect(-90, -100, 180, 180);
  paintHalfFace(ctx);
  ctx.save();
  ctx.scale(-1, 1);
  paintHalfFace(ctx);
  ctx.restore();
  ctx.restore();
}

/** Só a boca com os dentes pontudos. */
export function paintGhostMouth(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.translate(FACE_CENTER[0], FACE_CENTER[1]);
  paintMouth(ctx);
  ctx.restore();
}
