import { FRAME_RADIUS } from '../background';
import { CARD_H, CARD_W, alpha } from '../kit';
import { paintSpace } from '../ornaments';
import type { PackTheme } from './theme';

/** Distância do segundo fio da moldura até a borda da carta. */
const INNER_LINE = 8;

/** Moldura do pacote: a mesma forma da moldura comum, na cor do pacote (preta, fogo ou azul). */
export function paintPackFrame(ctx: CanvasRenderingContext2D, theme: PackTheme): void {
  const gradient = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
  theme.frame.forEach((color, index) => {
    gradient.addColorStop(index / (theme.frame.length - 1), color);
  });
  ctx.save();
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.roundRect(0, 0, CARD_W, CARD_H, FRAME_RADIUS);
  ctx.fill();
  ctx.strokeStyle = alpha(theme.frameLine, 0.45);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(1.5, 1.5, CARD_W - 3, CARD_H - 3, FRAME_RADIUS - 1.5);
  ctx.stroke();
  ctx.strokeStyle = alpha(theme.frameLine, 0.25);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(
    INNER_LINE,
    INNER_LINE,
    CARD_W - INNER_LINE * 2,
    CARD_H - INNER_LINE * 2,
    FRAME_RADIUS - INNER_LINE,
  );
  ctx.stroke();
  ctx.restore();
}

/** Céu estrelado das cartas sem cor, tingido com a cor do pacote. */
export function paintPackSpace(
  ctx: CanvasRenderingContext2D,
  theme: PackTheme,
  seed: number,
): void {
  paintSpace(ctx, seed);
  const [cx, cy] = [CARD_W / 2, CARD_H / 2];
  const gradient = ctx.createRadialGradient(cx, cy, 60, cx, cy, 480);
  gradient.addColorStop(0, alpha(theme.accent.hex, 0.2));
  gradient.addColorStop(0.55, alpha(theme.accent.deep, 0.35));
  gradient.addColorStop(1, alpha(theme.tint, 0.6));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
}
