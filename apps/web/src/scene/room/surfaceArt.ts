import type { CanvasTexture } from 'three';
import { paintedTexture, seededRandom } from './paintTexture';

/** Chão de tacos de madeira: cada tábua com um tom um pouco diferente. */
export function floorTexture(repeat: number): CanvasTexture {
  return paintedTexture('floor', { width: 512, height: 512, repeat }, (context, width, height) => {
    const random = seededRandom(7);
    const rows = 8;
    const rowHeight = height / rows;
    const tones = ['#6b4a35', '#74513a', '#5f4130', '#7a5840'];
    for (let row = 0; row < rows; row++) {
      // Cada fileira começa numa emenda diferente, como um piso de verdade.
      let x = -random() * width * 0.5;
      while (x < width) {
        const plankWidth = width * (0.35 + random() * 0.4);
        context.fillStyle = tones[Math.floor(random() * tones.length)] ?? '#6b4a35';
        context.fillRect(x, row * rowHeight, plankWidth, rowHeight);
        context.fillStyle = 'rgb(0 0 0 / 0.35)';
        context.fillRect(x, row * rowHeight, 3, rowHeight);
        x += plankWidth;
      }
      context.fillStyle = 'rgb(0 0 0 / 0.45)';
      context.fillRect(0, row * rowHeight, width, 3);
    }
  });
}

/**
 * Tapete redondo (vai num círculo: o canvas inteiro vira o disco) com listras e
 * a "mancha suspeita" num canto.
 */
export function rugTexture(): CanvasTexture {
  return paintedTexture('rug', { width: 512, height: 512 }, (context, width) => {
    const center = width / 2;
    const rings = ['#7b2d5a', '#943a6c', '#7b2d5a', '#ffb000', '#7b2d5a', '#5e2246'];
    rings.forEach((color, index) => {
      context.beginPath();
      context.arc(center, center, center * (1 - index * 0.12), 0, Math.PI * 2);
      context.fillStyle = color;
      context.fill();
    });
    paintStain(context, { x: width * 0.24, y: width * 0.3 }, width * 0.09);
  });
}

/** Mancha com borda mais escura (secou assim). Ninguém sabe o que foi. */
function paintStain(
  context: CanvasRenderingContext2D,
  center: { x: number; y: number },
  size: number,
) {
  const random = seededRandom(13);
  context.save();
  context.translate(center.x, center.y);
  context.beginPath();
  const points = 14;
  for (let index = 0; index <= points; index++) {
    const angle = (index / points) * Math.PI * 2;
    const radius = size * (0.7 + random() * 0.5);
    context.lineTo(Math.cos(angle) * radius * 1.3, Math.sin(angle) * radius);
  }
  context.closePath();
  context.fillStyle = 'rgb(120 140 40 / 0.65)';
  context.fill();
  context.lineWidth = size * 0.12;
  context.strokeStyle = 'rgb(70 80 20 / 0.7)';
  context.stroke();
  context.restore();
}

/** Vista da janela à noite: céu, estrelas, lua e prédios com janelas acesas. */
export function nightViewTexture(): CanvasTexture {
  return paintedTexture('night', { width: 512, height: 420 }, (context, width, height) => {
    const random = seededRandom(42);
    const sky = context.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#070b24');
    sky.addColorStop(1, '#2b2156');
    context.fillStyle = sky;
    context.fillRect(0, 0, width, height);

    context.fillStyle = '#fff8e0';
    for (let star = 0; star < 70; star++) {
      context.globalAlpha = 0.4 + random() * 0.6;
      context.fillRect(random() * width, random() * height * 0.6, 2, 2);
    }
    context.globalAlpha = 1;

    context.beginPath();
    context.arc(width * 0.72, height * 0.22, 38, 0, Math.PI * 2);
    context.fillStyle = '#fdf3c4';
    context.shadowColor = '#fdf3c4';
    context.shadowBlur = 30;
    context.fill();
    context.shadowBlur = 0;

    let x = 0;
    while (x < width) {
      const buildingWidth = 40 + random() * 60;
      const buildingHeight = height * (0.2 + random() * 0.35);
      const top = height - buildingHeight;
      context.fillStyle = '#120f26';
      context.fillRect(x, top, buildingWidth, buildingHeight);
      for (let wy = top + 10; wy < height - 10; wy += 18) {
        for (let wx = x + 8; wx < x + buildingWidth - 10; wx += 16) {
          if (random() < 0.35) {
            context.fillStyle = random() < 0.8 ? '#ffd36b' : '#7fd6ff';
            context.fillRect(wx, wy, 7, 9);
          }
        }
      }
      x += buildingWidth + 4;
    }
  });
}
