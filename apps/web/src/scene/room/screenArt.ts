import type { CanvasTexture } from 'three';
import { paintedTexture } from './paintTexture';

/** O que aparece em cada monitor do setup gamer. */
export type ScreenArt = 'platformer' | 'gameOver';

const SIZE = { width: 320, height: 192 } as const;
const PIXEL = 16;

/** Tela de um monitor (pintada uma vez, depois só brilha). */
export function screenTexture(art: ScreenArt): CanvasTexture {
  return paintedTexture(
    `screen-${art}`,
    SIZE,
    art === 'platformer' ? paintPlatformer : paintGameOver,
  );
}

/** Joguinho de plataforma inventado: um feijãozinho pulando entre blocos e moedas. */
function paintPlatformer(context: CanvasRenderingContext2D, width: number, height: number) {
  context.fillStyle = '#3a6df0';
  context.fillRect(0, 0, width, height);
  context.fillStyle = '#ffffff';
  for (const [x, y] of [
    [30, 30],
    [180, 20],
    [250, 50],
  ] as const) {
    context.fillRect(x, y, PIXEL * 3, PIXEL);
    context.fillRect(x + PIXEL / 2, y - PIXEL / 2, PIXEL * 2, PIXEL / 2);
  }
  context.fillStyle = '#3cb043';
  context.fillRect(0, height - PIXEL * 2, width, PIXEL * 2);
  context.fillStyle = '#a0522d';
  for (let x = 120; x < 220; x += PIXEL)
    context.fillRect(x, height - PIXEL * 6, PIXEL - 2, PIXEL - 2);
  context.fillStyle = '#ffd700';
  for (const x of [130, 162, 194]) context.fillRect(x + 4, height - PIXEL * 8, 8, 12);
  // O herói: um feijão rosa de olhinhos.
  context.fillStyle = '#ff5fa2';
  context.beginPath();
  context.ellipse(70, height - PIXEL * 3.4, 12, 18, 0, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#ffffff';
  context.fillRect(70, height - PIXEL * 4.2, 5, 5);
  paintHud(context, 'FASE 3-2', 'VIDAS x3');
}

/** A tela que todo viciado conhece. */
function paintGameOver(context: CanvasRenderingContext2D, width: number, height: number) {
  context.fillStyle = '#0d0d0d';
  context.fillRect(0, 0, width, height);
  context.fillStyle = 'rgb(140 0 0 / 0.5)';
  context.fillRect(0, height * 0.35, width, height * 0.3);
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = '#d31f1f';
  context.font = '700 40px Georgia, serif';
  context.fillText('VOCÊ MORREU', width / 2, height / 2);
  context.fillStyle = '#bbbbbb';
  context.font = '16px Arial, sans-serif';
  context.fillText('Tentar de novo (pela 47ª vez)?', width / 2, height * 0.8);
}

function paintHud(context: CanvasRenderingContext2D, level: string, lives: string) {
  context.fillStyle = '#ffffff';
  context.font = '700 16px monospace';
  context.textBaseline = 'top';
  context.fillText(level, 10, 8);
  context.fillText(lives, 10, 28);
  context.textAlign = 'right';
  context.fillText('PONTOS 004200', SIZE.width - 10, 8);
  context.textAlign = 'left';
}
