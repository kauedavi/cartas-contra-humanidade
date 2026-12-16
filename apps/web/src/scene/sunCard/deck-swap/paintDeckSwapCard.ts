import { paintFrame, paintGloss } from '../background';
import { corners } from '../kit';
import { paintBackdrop } from './backdrop';
import { paintBanner, paintFooter } from './banner';
import { paintCornerStreaks, paintSideBolts } from './bolts';
import { paintClaws } from './claws';
import { paintGhostFace } from './face';
import { paintCardFan } from './fan';
import { frameClipPath, paintFrameLines } from './frame';
import { paintGhostHead } from './ghost';
import { paintLens } from './lens';
import { paintStarburst } from './starburst';
import { paintSwapIndex } from './swapIcon';

/**
 * Troca de Deck (carta especial, sem cor, como o +4): o fantasma elétrico de sorriso largo
 * segurando um leque de cartas, com as garras abertas, na frente de um sol pontudo de neon.
 * A ordem das camadas importa: fundo, lente e raios atrás; fantasma, garras e leque no meio;
 * moldura, título e índices por cima.
 */
export function paintDeckSwapCard(ctx: CanvasRenderingContext2D): void {
  paintFrame(ctx);
  ctx.save();
  ctx.clip(frameClipPath());
  paintBackdrop(ctx);
  paintLens(ctx);
  paintCornerStreaks(ctx);
  paintStarburst(ctx);
  paintGhostHead(ctx);
  paintGhostFace(ctx);
  paintClaws(ctx);
  paintCardFan(ctx);
  paintGloss(ctx);
  ctx.restore();
  paintFrameLines(ctx);
  paintSideBolts(ctx);
  paintBanner(ctx);
  corners(ctx, () => paintSwapIndex(ctx));
  paintFooter(ctx);
}
