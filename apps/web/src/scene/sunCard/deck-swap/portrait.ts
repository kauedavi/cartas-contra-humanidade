import { glow } from '../kit';
import type { CanvasSize } from '../paint';
import { FACE_CENTER, HEAD_CENTER, HEAD_RADIUS, SPIRIT } from './colors';
import { MOUTH_TOP, paintGhostEyes, paintGhostMouth } from './face';
import { paintGhostHead } from './ghost';

/**
 * Retrato do fantasma da Troca de Deck, fora da carta: a mesma cabeça e o mesmo rosto, com uma
 * cauda de fumaça embaixo. É pintado em duas camadas (corpo e sorriso) para a aparição na tela
 * abrir o sorriso à parte.
 */

export const GHOST_PORTRAIT_SIZE: CanvasSize = { w: 360, h: 420 };

/** Onde fica o centro da cabeça no retrato. */
const HEAD_IN_PORTRAIT = [180, 175] as const;
const SHIFT = [HEAD_IN_PORTRAIT[0] - HEAD_CENTER[0], HEAD_IN_PORTRAIT[1] - HEAD_CENTER[1]] as const;

/** Altura da linha de cima da boca no retrato (0 a 1): o sorriso abre a partir dela. */
export const GHOST_GRIN_TOP = (FACE_CENTER[1] + MOUTH_TOP + SHIFT[1]) / GHOST_PORTRAIT_SIZE.h;

/** Cauda de fumaça que sai de baixo da cabeça e some, ondulando. */
function paintTail(ctx: CanvasRenderingContext2D) {
  const [cx, cy] = HEAD_CENTER;
  const r = HEAD_RADIUS;
  const tail = new Path2D();
  tail.moveTo(cx - r * 0.82, cy + r * 0.5);
  tail.bezierCurveTo(
    cx - r * 0.7,
    cy + r * 1.3,
    cx - r * 0.1,
    cy + r * 1.1,
    cx - r * 0.25,
    cy + r * 1.55,
  );
  tail.bezierCurveTo(
    cx + r * 0.05,
    cy + r * 1.3,
    cx + r * 0.3,
    cy + r * 1.75,
    cx + r * 0.45,
    cy + r * 1.95,
  );
  tail.bezierCurveTo(
    cx + r * 0.5,
    cy + r * 1.5,
    cx + r * 0.95,
    cy + r * 1.2,
    cx + r * 0.82,
    cy + r * 0.5,
  );
  tail.closePath();
  const fade = ctx.createLinearGradient(0, cy + r * 0.5, 0, cy + r * 1.95);
  fade.addColorStop(0, 'rgb(151 253 243 / 0.7)');
  fade.addColorStop(0.55, 'rgb(169 163 255 / 0.35)');
  fade.addColorStop(1, 'rgb(197 62 230 / 0)');
  ctx.save();
  glow(ctx, SPIRIT.hex, 26);
  ctx.fillStyle = fade;
  ctx.fill(tail);
  ctx.restore();
}

function inPortrait(ctx: CanvasRenderingContext2D, paint: () => void) {
  ctx.save();
  ctx.translate(SHIFT[0], SHIFT[1]);
  paint();
  ctx.restore();
}

/** Camada de baixo: cauda, cabeça e olhos. */
export function paintGhostBody(ctx: CanvasRenderingContext2D): void {
  inPortrait(ctx, () => {
    paintTail(ctx);
    paintGhostHead(ctx);
    paintGhostEyes(ctx);
  });
}

/** Camada de cima: só o sorriso (o resto do canvas fica transparente). */
export function paintGhostGrin(ctx: CanvasRenderingContext2D): void {
  inPortrait(ctx, () => paintGhostMouth(ctx));
}
