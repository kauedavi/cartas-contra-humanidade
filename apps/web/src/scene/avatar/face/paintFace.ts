import type { ExpressionId } from '@cah/customization';
import { drawExtra } from './drawExtras';
import { drawBrows, drawEyes } from './drawEyes';
import { drawMouth } from './drawMouth';
import { EXPRESSION_FACES } from './expressionFaces';
import type { FaceDecal } from './faceDecals';

export interface FacePaint {
  readonly expression: ExpressionId;
  /** Foto já carregada (ou `null` sem foto). */
  readonly image: CanvasImageSource | null;
  readonly showEyes: boolean;
  readonly showMouth: boolean;
  /** Cor do traço (contrasta com a cor do corpo). */
  readonly ink: string;
  readonly decal: FaceDecal | null;
}

/**
 * Desenha o rosto inteiro no canvas, em camadas (RP-03):
 * foto → decalque de baixo → sobrancelhas e olhos → boca → extras → decalque de cima.
 * O fundo fica transparente: onde não há desenho, aparece a cor da cabeça.
 */
export function paintFace(ctx: CanvasRenderingContext2D, size: number, face: FacePaint): void {
  const look = EXPRESSION_FACES[face.expression];
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.scale(size, size);

  if (face.image) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0.5, 0.5, 0.5, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(face.image, 0, 0, 1, 1);
    ctx.restore();
  }
  if (face.decal?.layer === 'under') paintDecal(ctx, face.decal);
  if (face.showEyes) {
    drawBrows(ctx, look.brows, face.ink);
    drawEyes(ctx, look.eyes, face.ink);
  }
  if (face.showMouth && !face.decal?.hidesMouth) {
    drawMouth(ctx, look.mouth, { ink: face.ink, lipColor: face.decal?.lipColor });
  }
  for (const extra of look.extras) drawExtra(ctx, extra, face.ink);
  if (face.decal?.layer === 'over') paintDecal(ctx, face.decal);

  ctx.restore();
}

function paintDecal(ctx: CanvasRenderingContext2D, decal: FaceDecal): void {
  ctx.save();
  decal.paint(ctx);
  ctx.restore();
}
