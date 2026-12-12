/**
 * Logo do jogo desenhado em `<canvas>`: o mesmo desenho de `public/favicon.svg`
 * (duas cartas inclinadas, a da frente com uma "lacuna"). Desenhar aqui, em vez de carregar o SVG,
 * deixa a textura pronta na hora, sem esperar a imagem baixar.
 */

/** Tamanho do quadro do favicon (`viewBox="0 0 64 64"`): as medidas abaixo estão nessa escala. */
const VIEWBOX = 64;
const PIVOT = VIEWBOX / 2;

export interface LogoColors {
  /** Cor do papel (fundo da carta de trás e da lacuna). */
  readonly paper: string;
  /** Cor da tinta (contorno de trás e carta da frente). */
  readonly ink: string;
}

/**
 * Desenha o logo centrado em `(centerX, centerY)`, com `size` pixels de lado.
 * Na carta branca as cores ficam iguais às do favicon; na preta, invertidas.
 */
export function drawGameLogo(
  context: CanvasRenderingContext2D,
  center: { readonly x: number; readonly y: number },
  size: number,
  colors: LogoColors,
) {
  context.save();
  context.translate(center.x - size / 2, center.y - size / 2);
  context.scale(size / VIEWBOX, size / VIEWBOX);

  rotatedAroundPivot(context, 12, () => {
    roundedRect(context, 14, 6, 36, 50, 5);
    context.fillStyle = colors.paper;
    context.fill();
    context.lineWidth = 3;
    context.strokeStyle = colors.ink;
    context.stroke();
  });
  rotatedAroundPivot(context, -8, () => {
    roundedRect(context, 10, 8, 36, 50, 5);
    context.fillStyle = colors.ink;
    context.fill();
    roundedRect(context, 17, 22, 18, 4, 2);
    context.fillStyle = colors.paper;
    context.fill();
  });

  context.restore();
}

/** Igual ao `transform="rotate(graus 32 32)"` do SVG. */
function rotatedAroundPivot(context: CanvasRenderingContext2D, degrees: number, draw: () => void) {
  context.save();
  context.translate(PIVOT, PIVOT);
  context.rotate((degrees * Math.PI) / 180);
  context.translate(-PIVOT, -PIVOT);
  draw();
  context.restore();
}

function roundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
}
