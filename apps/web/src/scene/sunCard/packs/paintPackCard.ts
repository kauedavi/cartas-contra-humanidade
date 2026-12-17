import {
  paintGloss,
  paintGlowBackground,
  paintLensEdges,
  paintOuterRegions,
  paintPanelBorder,
  paintVignette,
  withPanel,
} from '../background';
import { paintColorPie } from '../emblems';
import { corners, hashOf } from '../kit';
import { paintDecor } from '../ornaments';
import { COLOR_PALETTES, colorIcon, drawIcon, type Palette } from '../palette';
import { paintHiddenColorPie, paintPackBadge } from './badges';
import { PACK_DESIGNS, type PackCardDesign } from './designs';
import type { PackFace } from './faces';
import { paintPackFrame, paintPackSpace } from './frame';
import { paintOrbitRing, paintSupernovaRays } from './identity';
import { PACK_THEMES } from './theme';

/** Cantos fora da lente das cartas sem cor: mais suaves, para o céu aparecer. */
const WILD_REGION_STRENGTH = 0.8;

/** É uma carta de pacote (seção 2.7)? */
export function isPackFace(face: { readonly kind: string }): face is PackFace {
  return Object.hasOwn(PACK_DESIGNS, face.kind);
}

/** Índice do canto: o símbolo, a cor (ícone para daltônicos ou o selo de cores) e o pacote. */
function paintCorner(
  ctx: CanvasRenderingContext2D,
  face: PackFace,
  design: PackCardDesign,
  palette: Palette,
) {
  design.index(ctx, palette);
  if ('color' in face) {
    drawIcon(ctx, colorIcon(face.color), [60, 168], 34, palette.light, 0.09);
  } else if (design.isColorHidden) {
    paintHiddenColorPie(ctx, [60, 162], 20);
  } else {
    paintColorPie(ctx, [60, 162], 20);
  }
  paintPackBadge(ctx, design.pack, [56, 224], 36);
}

/**
 * Frente de uma carta de pacote, no mesmo estilo das cartas base (painel com brilho, lente
 * diagonal de neon, raios e brilhos nos cantos), com a marca do pacote: moldura preta e anel de
 * eclipse (Eclipse), moldura de fogo e explosão (Supernova), moldura azul e anel orbital (Órbita).
 * As coloridas têm o fundo da cor delas; as sem cor, o céu estrelado do pacote.
 */
export function paintPackCard(ctx: CanvasRenderingContext2D, face: PackFace): void {
  const design = PACK_DESIGNS[face.kind];
  const theme = PACK_THEMES[design.pack];
  const palette = 'color' in face ? COLOR_PALETTES[face.color] : theme.accent;
  const seed = hashOf(face.kind);
  paintPackFrame(ctx, theme);
  withPanel(ctx, () => {
    if ('color' in face) paintGlowBackground(ctx, palette);
    else paintPackSpace(ctx, theme, seed);
    paintOuterRegions(
      ctx,
      theme.tint,
      theme.streak,
      seed,
      'color' in face ? 1 : WILD_REGION_STRENGTH,
    );
    if (design.pack === 'supernova') paintSupernovaRays(ctx);
    paintLensEdges(ctx, palette);
    paintVignette(ctx);
    corners(ctx, () => paintDecor(ctx, palette));
    if (design.pack === 'orbit') paintOrbitRing(ctx, 'back');
    design.center(ctx, palette);
    if (design.pack === 'orbit') paintOrbitRing(ctx, 'front');
    corners(ctx, () => paintCorner(ctx, face, design, palette));
    paintGloss(ctx);
  });
  paintPanelBorder(ctx, palette);
}
