import { CENTER, type Point } from '../kit';
import { indexLayers, paintShape } from '../paintShape';
import type { Palette } from '../palette';
import { textShape } from '../shapes';
import { paintBlackHole } from './blackHole';
import { paintColorLock, paintHeist } from './eclipseArt';
import {
  CROSSHAIR,
  DEFLECT,
  ECHO,
  GIFT,
  GIFT_ICON,
  LOCK_ICON,
  MASK_SYMBOL,
  NULLIFY,
  REFLECT,
  TELESCOPE,
} from './eclipseSymbols';
import type { PackKind } from './faces';
import { paintEclipse, paintSupernovaBurst } from './identity';
import { paintFullMoon, paintGravity, paintSolarBlackout } from './orbitArt';
import {
  COMET_ICON,
  CONSTELLATION,
  GRAVITY_ICON,
  MOON_ICON,
  ORBITAL_SHIELD,
  RISING_SUN_ICON,
  SATELLITE,
} from './orbitSymbols';
import { paintComet, paintRisingSun } from './skyArt';
import { paintSolarFlare } from './solarFlare';
import { paintGiantText, paintMeteorShower, paintOpenHand, paintSolarTax } from './supernovaArt';
import {
  BLACK_HOLE_ICON,
  COIN,
  DUEL,
  EYE,
  METEOR_ICON,
  SNOWFLAKE,
  SOLAR_FLARE_ICON,
} from './supernovaSymbols';
import { paintSymbol, type PackSymbol } from './symbol';
import type { PackId } from './theme';

type Painter = (ctx: CanvasRenderingContext2D, palette: Palette) => void;

/** Desenho de uma carta de pacote: o centro e o símbolo do índice dos cantos. */
export interface PackCardDesign {
  readonly pack: PackId;
  readonly center: Painter;
  readonly index: Painter;
  /** A cor fica escondida (Apagão Solar): o selo de cores do canto aparece apagado. */
  readonly isColorHidden?: boolean;
}

const ITALIC = -0.14;
const INDEX_AT: Point = [64, 84];
const INDEX_SIZE = 84;

const symbolIndex =
  (symbol: PackSymbol, size = INDEX_SIZE): Painter =>
  (ctx, palette) =>
    paintSymbol(ctx, symbol, INDEX_AT, size, palette, 'index');

const textIndex =
  (text: string, size = 62, x = 80): Painter =>
  (ctx, palette) =>
    paintShape(ctx, textShape(text), { at: [x, 84], size, skew: ITALIC }, indexLayers(palette));

/** Eclipse: o símbolo no centro do anel dourado. */
function eclipseCard(symbol: PackSymbol, size = 220, index: PackSymbol = symbol): PackCardDesign {
  return {
    pack: 'eclipse',
    center: (ctx, palette) => {
      paintEclipse(ctx);
      paintSymbol(ctx, symbol, CENTER, size, palette);
    },
    index: symbolIndex(index),
  };
}

/** Supernova: o símbolo na frente da estrela explodindo. */
function novaCard(symbol: PackSymbol, size: number): PackCardDesign {
  return {
    pack: 'supernova',
    center: (ctx, palette) => {
      paintSupernovaBurst(ctx, palette);
      paintSymbol(ctx, symbol, CENTER, size, palette);
    },
    index: symbolIndex(symbol),
  };
}

/** Órbita: o símbolo no meio do anel orbital (o anel é pintado por quem monta a carta). */
function orbitCard(symbol: PackSymbol, size: number): PackCardDesign {
  return {
    pack: 'orbit',
    center: (ctx, palette) => paintSymbol(ctx, symbol, CENTER, size, palette),
    index: symbolIndex(symbol),
  };
}

function customCard(pack: PackId, center: Painter, index: Painter): PackCardDesign {
  return { pack, center, index };
}

const giant =
  (text: string, size: number): Painter =>
  (ctx, palette) =>
    paintGiantText(ctx, text, size, palette);

/** O desenho de cada carta dos pacotes (seção 2.7). */
export const PACK_DESIGNS: Readonly<Record<PackKind, PackCardDesign>> = {
  // Eclipse
  reflect: eclipseCard(REFLECT),
  deflect: eclipseCard(DEFLECT),
  nullify: eclipseCard(NULLIFY),
  heist: customCard('eclipse', paintHeist, symbolIndex(MASK_SYMBOL)),
  gift: eclipseCard(GIFT, 220, GIFT_ICON),
  telescope: eclipseCard(TELESCOPE),
  crosshair: eclipseCard(CROSSHAIR, 240),
  echo: eclipseCard(ECHO, 250),
  colorLock: customCard('eclipse', paintColorLock, symbolIndex(LOCK_ICON)),
  // Supernova
  drawSix: customCard('supernova', giant('+6', 290), textIndex('+6')),
  drawTen: customCard('supernova', giant('+10', 205), textIndex('+10', 50, 88)),
  doubler: customCard('supernova', giant('×2', 255), textIndex('×2')),
  freeze: novaCard(SNOWFLAKE, 290),
  duel: novaCard(DUEL, 280),
  meteorShower: customCard('supernova', paintMeteorShower, symbolIndex(METEOR_ICON)),
  blackHole: customCard('supernova', paintBlackHole, symbolIndex(BLACK_HOLE_ICON)),
  solarFlare: customCard('supernova', paintSolarFlare, symbolIndex(SOLAR_FLARE_ICON)),
  openHand: customCard('supernova', paintOpenHand, symbolIndex(EYE)),
  solarTax: customCard('supernova', paintSolarTax, symbolIndex(COIN)),
  // Órbita
  satellite: orbitCard(SATELLITE, 300),
  orbitalShield: orbitCard(ORBITAL_SHIELD, 290),
  gravity: customCard('orbit', paintGravity, symbolIndex(GRAVITY_ICON)),
  risingSun: customCard('orbit', paintRisingSun, symbolIndex(RISING_SUN_ICON)),
  comet: customCard('orbit', paintComet, symbolIndex(COMET_ICON)),
  fullMoon: customCard('orbit', paintFullMoon, symbolIndex(MOON_ICON)),
  constellation: orbitCard(CONSTELLATION, 310),
  solarBlackout: {
    ...customCard('orbit', paintSolarBlackout, textIndex('?', 76, 64)),
    isColorHidden: true,
  },
};
