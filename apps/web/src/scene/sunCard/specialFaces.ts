import {
  PANEL_INSET,
  centerGlow,
  paintFrame,
  paintGloss,
  paintLensEdges,
  paintOuterRegions,
  paintPanelBorder,
  paintRays,
  paintVignette,
  panelPath,
  withPanel,
} from './background';
import { paintColorPie, paintMiniCard, paintSunburst } from './emblems';
import {
  CARD_FONT,
  CARD_H,
  CARD_W,
  CENTER,
  INK,
  alpha,
  corners,
  glow,
  polyPath,
  verticalGradient,
  type Point,
} from './kit';
import { paintDecor, paintSpace } from './ornaments';
import { indexLayers, paintBolt, paintShape, type Layer } from './paintShape';
import { COLOR_PALETTES, GOLD, SUN_COLORS, SUN_ORANGE, WHITE } from './palette';
import { BOLT_SHAPE, textShape } from './shapes';

/** Coringa, coringa +4 e o verso das cartas. */

const ITALIC = -0.14;
const WILD_SLICES = 8;
const SLICE_REACH = 900;

function paintWildBackground(ctx: CanvasRenderingContext2D) {
  const [cx, cy] = CENTER;
  for (let index = 0; index < WILD_SLICES; index += 1) {
    const palette = COLOR_PALETTES[SUN_COLORS[index % SUN_COLORS.length] ?? 'cyan'];
    const start = -Math.PI / 2 + (index / WILD_SLICES) * Math.PI * 2;
    const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, 480);
    gradient.addColorStop(0, '#ffffff');
    gradient.addColorStop(0.12, palette.light);
    gradient.addColorStop(0.45, palette.hex);
    gradient.addColorStop(1, palette.dark);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, SLICE_REACH, start, start + (Math.PI * 2) / WILD_SLICES);
    ctx.closePath();
    ctx.fill();
  }
  paintRays(ctx, CENTER, 64, '#ffffff', 0.22);
  ctx.save();
  glow(ctx, '#ffffff', 10);
  ctx.strokeStyle = 'rgb(255 255 255 / 0.7)';
  ctx.lineWidth = 3;
  for (let index = 0; index < WILD_SLICES; index += 1) {
    const angle = -Math.PI / 2 + (index / WILD_SLICES) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(angle) * SLICE_REACH, cy + Math.sin(angle) * SLICE_REACH);
    ctx.stroke();
  }
  ctx.restore();
}

function paintWildBolts(ctx: CanvasRenderingContext2D) {
  const [cx, cy] = CENTER;
  for (let index = 0; index < 8; index += 1) {
    const angle = -Math.PI / 2 + ((index + 0.5) / 8) * Math.PI * 2;
    const isFar = index % 2 === 1;
    const distance = isFar ? 250 : 150;
    const at: Point = [cx + Math.cos(angle) * distance, cy + Math.sin(angle) * distance];
    paintBolt(ctx, at, isFar ? 50 : 70, angle + Math.PI / 2, WHITE);
  }
  centerGlow(ctx, CENTER, 90, '#ffffff', 0.8);
}

/** Coringa: fundo em fatias das quatro cores, raios brancos e a pizza de cores nos cantos. */
export function paintWildCard(ctx: CanvasRenderingContext2D): void {
  paintFrame(ctx);
  withPanel(ctx, () => {
    paintWildBackground(ctx);
    paintOuterRegions(ctx, '#0b0826', '#ffffff', 77, 0.4);
    paintLensEdges(ctx, WHITE);
    paintWildBolts(ctx);
    paintVignette(ctx);
    corners(ctx, () => {
      paintColorPie(ctx, [64, 84], 30);
      paintBolt(ctx, [54, 160], 32, -0.2, WHITE);
    });
    paintGloss(ctx);
  });
  paintPanelBorder(ctx, WHITE);
}

/** Ângulos das quatro cartinhas em leque do +4. */
const DRAW_FOUR_FAN = [-0.5, -0.17, 0.17, 0.5] as const;

/** Coringa +4: céu estrelado, borda dourada e quatro cartinhas, uma de cada cor. */
export function paintWildDrawFourCard(ctx: CanvasRenderingContext2D): void {
  paintFrame(ctx);
  withPanel(ctx, () => {
    paintSpace(ctx, 21);
    paintOuterRegions(ctx, '#04020f', GOLD.light, 23, 0.7);
    paintLensEdges(ctx, GOLD);
    paintVignette(ctx);
    corners(ctx, () => paintDecor(ctx, GOLD));
    centerGlow(ctx, CENTER, 240, GOLD.light, 0.55);
    paintRays(ctx, CENTER, 32, GOLD.light, 0.25, 300);
    SUN_COLORS.forEach((color, index) => {
      const angle = DRAW_FOUR_FAN[index] ?? 0;
      const at: Point = [
        CARD_W / 2 + Math.sin(angle) * 125,
        CARD_H / 2 + 110 - Math.cos(angle) * 125,
      ];
      paintMiniCard(ctx, { at, width: 124, height: 174, rotation: angle }, COLOR_PALETTES[color]);
    });
    corners(ctx, () => {
      paintShape(ctx, textShape('+4'), { at: [80, 84], size: 62, skew: ITALIC }, indexLayers(GOLD));
      paintBolt(ctx, [54, 160], 32, -0.2, GOLD);
    });
    paintGloss(ctx);
  });
  paintPanelBorder(ctx, GOLD);
}

/* ---------- Verso ---------- */

const SUN_TEXT_LAYERS: readonly Layer[] = [
  { grow: 0.2, paint: INK, glow: '#FF8A00', blur: 34 },
  { grow: 0.2, paint: INK, dx: 0.035, dy: 0.06 },
  { grow: 0.2, paint: INK, dx: 0.018, dy: 0.03 },
  { grow: 0.08, paint: '#B33A00' },
  {
    paint: (c) =>
      verticalGradient(c, [
        [0, '#FFF7C9'],
        [0.42, '#FFD84A'],
        [0.58, '#FFA51F'],
        [1, '#FF6200'],
      ]),
  },
  { grow: -0.115, paint: 'rgb(255 255 255 / 0.6)', dx: -0.01, dy: -0.014 },
];

function paintBackLabel(ctx: CanvasRenderingContext2D) {
  const text = 'JOGO DE CARTAS';
  ctx.save();
  ctx.font = `900 24px ${CARD_FONT}`;
  ctx.letterSpacing = '5px';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 6;
  ctx.strokeStyle = INK;
  ctx.strokeText(text, CARD_W / 2, CARD_H - 78);
  glow(ctx, GOLD.hex, 10);
  ctx.fillStyle = GOLD.light;
  ctx.fillText(text, CARD_W / 2, CARD_H - 78);
  ctx.restore();
}

/** Linha dourada interna com losangos nos cantos. */
function paintBackOrnaments(ctx: CanvasRenderingContext2D) {
  const inset = PANEL_INSET + 16;
  const diamonds: readonly Point[] = [
    [inset, inset],
    [CARD_W - inset, inset],
    [inset, CARD_H - inset],
    [CARD_W - inset, CARD_H - inset],
  ];
  ctx.save();
  ctx.strokeStyle = alpha(GOLD.light, 0.7);
  ctx.lineWidth = 2;
  ctx.stroke(panelPath(16));
  glow(ctx, GOLD.hex, 10);
  ctx.fillStyle = GOLD.light;
  for (const [x, y] of diamonds) {
    ctx.fill(
      polyPath([
        [x, y - 10],
        [x + 10, y],
        [x, y + 10],
        [x - 10, y],
      ]),
    );
  }
  ctx.restore();
}

/** Verso: céu estrelado, o sol com um raio e o nome SUN. */
export function paintBackCard(ctx: CanvasRenderingContext2D): void {
  paintFrame(ctx);
  withPanel(ctx, () => {
    paintSpace(ctx, 42);
    const at: Point = [CARD_W / 2, CARD_H / 2 - 26];
    paintRays(ctx, at, 40, GOLD.light, 0.32);
    paintSunburst(ctx, at, 198, SUN_ORANGE, 20);
    paintShape(ctx, BOLT_SHAPE, { at: [at[0] + 6, at[1] + 6], size: 390, rotation: 0.2 }, [
      { grow: 0.045, paint: INK, glow: GOLD.light, blur: 34 },
      {
        paint: (c) =>
          verticalGradient(c, [
            [0, '#ffffff'],
            [0.5, GOLD.light],
            [1, GOLD.hex],
          ]),
      },
    ]);
    paintShape(
      ctx,
      textShape('SUN', 0.1),
      { at: [at[0], at[1] + 6], size: 150, skew: -0.12 },
      SUN_TEXT_LAYERS,
    );
    paintVignette(ctx);
    paintBackLabel(ctx);
    paintGloss(ctx);
  });
  paintPanelBorder(ctx, GOLD);
  paintBackOrnaments(ctx);
}
