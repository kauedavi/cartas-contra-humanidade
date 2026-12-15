import { CanvasTexture, SRGBColorSpace } from 'three';
import { fitText } from './canvasText';
import { readCssToken } from './cssTokens';
import { drawGameLogo } from './gameLogo';
import { sunCardBackTexture } from './sunCard';

/** Cor da carta: preta (pergunta) ou branca (resposta). */
export type CardColor = 'black' | 'white';

/** Verso de carta que a cena sabe desenhar: as do CAH (por cor) ou a do SUN. */
export type CardBack = CardColor | 'sun';

/** Resolução da textura: proporção 5:7, igual à carta da interface 2D. */
const WIDTH = 500;
const HEIGHT = 700;
const PADDING = 44;
const FOOTER_SIZE = 22;
const LINE_HEIGHT = 1.25;
const GAME_TITLE = 'Cartas Contra a Humanidade';
/** Verso: tamanho do logo, onde fica o centro dele e o título embaixo. */
const BACK_LOGO_SIZE = 280;
const BACK_LOGO_CENTER_Y = 290;
const BACK_TITLE_SIZE = 38;
const BACK_TITLE_LINES = ['Cartas Contra', 'a Humanidade'] as const;
/** Moldura fininha a esta distância da borda. */
const BACK_FRAME_INSET = 22;

interface CardPalette {
  readonly background: string;
  readonly text: string;
}

function paletteOf(color: CardColor): CardPalette {
  return color === 'black'
    ? {
        background: readCssToken('--color-card-black', '#111111'),
        text: readCssToken('--color-card-black-text', '#ffffff'),
      }
    : {
        background: readCssToken('--color-card-white', '#fdfdfd'),
        text: readCssToken('--color-card-white-text', '#111111'),
      };
}

function cardFont(fontSize: number): string {
  return `700 ${fontSize}px ${readCssToken('--font-card', 'Arial, sans-serif')}`;
}

function createCanvas(): { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('O navegador não conseguiu desenhar a textura da carta.');
  return { canvas, context };
}

function toTexture(canvas: HTMLCanvasElement): CanvasTexture {
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function drawFooter(context: CanvasRenderingContext2D, text: string, color: string) {
  context.font = cardFont(FOOTER_SIZE);
  context.fillStyle = color;
  context.globalAlpha = 0.7;
  context.textBaseline = 'alphabetic';
  context.fillText(text, PADDING, HEIGHT - PADDING);
  context.globalAlpha = 1;
}

/**
 * Frente da carta: o texto ocupa a parte de cima e a fonte diminui até caber.
 * `footer` aparece pequeno no rodapé (ex.: "Escolha 2" ou o nome de quem jogou).
 */
export function createCardFaceTexture(color: CardColor, text: string, footer = GAME_TITLE) {
  const { canvas, context } = createCanvas();
  const palette = paletteOf(color);
  context.fillStyle = palette.background;
  context.fillRect(0, 0, WIDTH, HEIGHT);

  const box = { width: WIDTH - 2 * PADDING, height: HEIGHT - 3 * PADDING - FOOTER_SIZE };
  const { fontSize, lines } = fitText(
    text,
    box,
    { maxFontSize: 52, minFontSize: 20, lineHeight: LINE_HEIGHT },
    (size) => {
      context.font = cardFont(size);
      return (sample) => context.measureText(sample).width;
    },
  );

  context.font = cardFont(fontSize);
  context.fillStyle = palette.text;
  context.textBaseline = 'top';
  lines.forEach((line, index) => {
    context.fillText(line, PADDING, PADDING + index * fontSize * LINE_HEIGHT);
  });

  drawFooter(context, footer, palette.text);
  return toTexture(canvas);
}

/** Versos já desenhados: são iguais para todas as cartas da mesma cor, então ficam compartilhados. */
const backTextures = new Map<CardColor, CanvasTexture>();

/** Verso da carta (compartilhado): o logo do jogo e o nome, como no baralho de verdade. */
export function cardBackTexture(back: CardBack): CanvasTexture {
  if (back === 'sun') return sunCardBackTexture();
  const color = back;
  const cached = backTextures.get(color);
  if (cached) return cached;
  const texture = createCardBackTexture(color);
  backTextures.set(color, texture);
  return texture;
}

function createCardBackTexture(color: CardColor) {
  const { canvas, context } = createCanvas();
  const palette = paletteOf(color);
  context.fillStyle = palette.background;
  context.fillRect(0, 0, WIDTH, HEIGHT);

  context.strokeStyle = palette.text;
  context.globalAlpha = 0.25;
  context.lineWidth = 4;
  context.beginPath();
  context.roundRect(
    BACK_FRAME_INSET,
    BACK_FRAME_INSET,
    WIDTH - 2 * BACK_FRAME_INSET,
    HEIGHT - 2 * BACK_FRAME_INSET,
    BACK_FRAME_INSET,
  );
  context.stroke();
  context.globalAlpha = 1;

  drawGameLogo(context, { x: WIDTH / 2, y: BACK_LOGO_CENTER_Y }, BACK_LOGO_SIZE, {
    paper: palette.background,
    ink: palette.text,
  });

  context.font = cardFont(BACK_TITLE_SIZE);
  context.fillStyle = palette.text;
  context.textAlign = 'center';
  context.textBaseline = 'top';
  const titleTop = BACK_LOGO_CENTER_Y + BACK_LOGO_SIZE / 2 + PADDING;
  BACK_TITLE_LINES.forEach((line, index) => {
    context.fillText(line, WIDTH / 2, titleTop + index * BACK_TITLE_SIZE * LINE_HEIGHT);
  });
  return toTexture(canvas);
}

/**
 * Plaquinha de nome (acima dos bonecos): texto centralizado num fundo arredondado.
 * Devolve também a proporção largura/altura, para o sprite não ficar esticado.
 */
export function createLabelTexture(text: string) {
  const fontSize = 44;
  const padding = 18;
  const measuring = document.createElement('canvas').getContext('2d');
  const font = `700 ${fontSize}px ${readCssToken('--font-body', 'sans-serif')}`;
  if (measuring) measuring.font = font;
  const textWidth = measuring?.measureText(text).width ?? text.length * fontSize * 0.6;

  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(textWidth + 2 * padding);
  canvas.height = fontSize + 2 * padding;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('O navegador não conseguiu desenhar o nome do jogador.');

  context.fillStyle = readCssToken('--color-surface', '#2a2038');
  context.globalAlpha = 0.85;
  context.beginPath();
  context.roundRect(0, 0, canvas.width, canvas.height, canvas.height / 2);
  context.fill();
  context.globalAlpha = 1;

  context.font = font;
  context.fillStyle = readCssToken('--color-text', '#f5f0ff');
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(text, canvas.width / 2, canvas.height / 2 + 2);

  return { texture: toTexture(canvas), aspect: canvas.width / canvas.height };
}
