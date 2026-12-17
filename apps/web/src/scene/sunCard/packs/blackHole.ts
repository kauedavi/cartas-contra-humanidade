import { CENTER, alpha, glow, noGlow, type Point } from '../kit';
import { paintMiniCard } from '../emblems';
import { COLOR_PALETTES, SUN_COLORS } from '../palette';
import { TAU, polar } from './geometry';
import { FIRE } from './theme';

/**
 * Buraco Negro: o horizonte escuro, o disco de matéria em brasa (metade atrás, metade na
 * frente) e as cartas das mãos sendo puxadas em espiral, uma de cada cor.
 */

const HORIZON = 78;
const DISK_TILT = -0.22;
/** Faixas do disco: [raio x, raio y, espessura, cor, opacidade]. */
const DISK_BANDS = [
  [200, 52, 26, FIRE.dark, 0.9],
  [190, 48, 14, FIRE.hex, 1],
  [175, 44, 6, FIRE.light, 1],
  [160, 40, 3, '#ffffff', 0.9],
] as const;
const SWIRLS = 3;
const SPIRAL_STEPS = 40;

function paintDisk(ctx: CanvasRenderingContext2D, half: 'back' | 'front') {
  const start = half === 'back' ? Math.PI : 0;
  ctx.save();
  ctx.translate(CENTER[0], CENTER[1]);
  ctx.rotate(DISK_TILT);
  ctx.lineCap = 'round';
  glow(ctx, FIRE.hex, 20);
  for (const [rx, ry, width, color, opacity] of DISK_BANDS) {
    const path = new Path2D();
    path.ellipse(0, 0, rx, ry, 0, start, start + Math.PI);
    ctx.strokeStyle = alpha(color, opacity);
    ctx.lineWidth = width;
    ctx.stroke(path);
  }
  ctx.restore();
}

/** Ponto da espiral: o raio encolhe enquanto o ângulo gira. */
const spiralAt = (t: number, turn: number): Point =>
  polar(CENTER, 240 - t * 150, turn + t * Math.PI * 1.6);

function paintSwirls(ctx: CanvasRenderingContext2D) {
  ctx.save();
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let swirl = 0; swirl < SWIRLS; swirl += 1) {
    const turn = (swirl * TAU) / SWIRLS;
    ctx.beginPath();
    for (let step = 0; step <= SPIRAL_STEPS; step += 1) {
      const [x, y] = spiralAt(step / SPIRAL_STEPS, turn);
      if (step === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = alpha(FIRE.light, 0.35);
    ctx.stroke();
  }
  ctx.restore();
}

function paintSwallowedCards(ctx: CanvasRenderingContext2D) {
  SUN_COLORS.forEach((color, index) => {
    const t = 0.1 + index * 0.22;
    const at = spiralAt(t, 0.4);
    const width = 56 - index * 9;
    paintMiniCard(
      ctx,
      { at, width, height: width * 1.4, rotation: 0.4 + t * Math.PI * 1.6 + Math.PI / 2 },
      COLOR_PALETTES[color],
    );
  });
}

export function paintBlackHole(ctx: CanvasRenderingContext2D): void {
  const [cx, cy] = CENTER;
  paintSwirls(ctx);
  paintSwallowedCards(ctx);
  const lens = ctx.createRadialGradient(cx, cy, HORIZON - 8, cx, cy, 190);
  lens.addColorStop(0, alpha('#ffffff', 0.9));
  lens.addColorStop(0.15, alpha(FIRE.light, 0.75));
  lens.addColorStop(0.5, alpha(FIRE.hex, 0.3));
  lens.addColorStop(1, alpha(FIRE.hex, 0));
  ctx.fillStyle = lens;
  ctx.beginPath();
  ctx.arc(cx, cy, 190, 0, TAU);
  ctx.fill();
  paintDisk(ctx, 'back');
  ctx.save();
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.arc(cx, cy, HORIZON, 0, TAU);
  ctx.fill();
  glow(ctx, FIRE.light, 18);
  ctx.strokeStyle = '#FFF1D6';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, HORIZON + 4, 0, TAU);
  ctx.stroke();
  noGlow(ctx);
  ctx.restore();
  paintDisk(ctx, 'front');
}
