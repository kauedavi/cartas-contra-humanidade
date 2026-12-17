import { paintColorPie, paintMiniCard } from '../emblems';
import { CENTER } from '../kit';
import type { Palette } from '../palette';
import { LOCK, LOCK_FACE, MASK_SYMBOL } from './eclipseSymbols';
import { paintEclipse } from './identity';
import { paintSymbol } from './symbol';

/** Desenhos do centro das cartas do Eclipse que vão além de um símbolo. */

/** Assalto: as duas cartas roubadas atrás da máscara de olhos acesos. */
export function paintHeist(ctx: CanvasRenderingContext2D, palette: Palette): void {
  const [cx, cy] = CENTER;
  paintEclipse(ctx);
  paintMiniCard(ctx, { at: [cx - 38, cy - 50], width: 78, height: 110, rotation: -0.3 }, palette);
  paintMiniCard(ctx, { at: [cx + 38, cy - 54], width: 78, height: 110, rotation: 0.26 }, palette);
  paintSymbol(ctx, MASK_SYMBOL, [cx - 6, cy + 40], 230, palette);
}

const LOCK_SIZE = 230;

/** Trava de Cor: o cadeado com o selo das quatro cores no corpo. */
export function paintColorLock(ctx: CanvasRenderingContext2D, palette: Palette): void {
  const [cx, cy] = CENTER;
  paintEclipse(ctx);
  paintSymbol(ctx, LOCK, [cx, cy - 10], LOCK_SIZE, palette);
  paintColorPie(ctx, [cx + LOCK_FACE[0] * LOCK_SIZE, cy - 10 + LOCK_FACE[1] * LOCK_SIZE], 36);
}
