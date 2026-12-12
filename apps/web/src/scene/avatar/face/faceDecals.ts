import { FACE_LAYOUT } from '../dimensions';
import { LINE_WIDTH } from './palette';

/**
 * Acessórios "pintados" no rosto, em vez de modelados em 3D: tapa-olho, máscaras,
 * band-aid, dente de ouro e batom. Desenhados num canvas escalado para 0–1.
 */
export interface FaceDecal {
  /** `under` = antes dos olhos e da boca (máscara ninja); `over` = por cima de tudo. */
  readonly layer: 'under' | 'over';
  /** A boca fica escondida (máscaras). */
  readonly hidesMouth?: boolean;
  /** Cor do contorno da boca (batom). */
  readonly lipColor?: string;
  paint(ctx: CanvasRenderingContext2D): void;
}

const EYE_Y = FACE_LAYOUT.eyeY;
const MOUTH_Y = FACE_LAYOUT.mouthY;
const RIGHT_EYE_X = 0.5 + FACE_LAYOUT.eyeSpread;

export const FACE_DECALS = {
  'eye-patch': {
    layer: 'over',
    paint(ctx) {
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = LINE_WIDTH * 1.4;
      ctx.beginPath();
      ctx.moveTo(0, EYE_Y - 0.2);
      ctx.lineTo(1, EYE_Y + 0.1);
      ctx.stroke();
      ctx.fillStyle = '#111111';
      ctx.beginPath();
      ctx.ellipse(RIGHT_EYE_X, EYE_Y, 0.11, 0.095, 0.25, 0, Math.PI * 2);
      ctx.fill();
    },
  },
  'ninja-mask': {
    layer: 'under',
    hidesMouth: true,
    paint(ctx) {
      ctx.fillStyle = '#22223b';
      ctx.fillRect(0, 0, 1, 1);
      // Abre a faixa dos olhos (o resto do rosto fica coberto).
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.roundRect(0.05, EYE_Y - 0.11, 0.9, 0.21, 0.08);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#f1c27d';
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.roundRect(0.05, EYE_Y - 0.11, 0.9, 0.21, 0.08);
      ctx.fill();
    },
  },
  'surgical-mask': {
    layer: 'over',
    hidesMouth: true,
    paint(ctx) {
      ctx.strokeStyle = '#f8f9fa';
      ctx.lineWidth = LINE_WIDTH * 0.7;
      ctx.beginPath();
      ctx.moveTo(0.29, MOUTH_Y - 0.08);
      ctx.lineTo(0.02, EYE_Y);
      ctx.moveTo(0.71, MOUTH_Y - 0.08);
      ctx.lineTo(0.98, EYE_Y);
      ctx.stroke();

      ctx.fillStyle = '#a8dadc';
      ctx.beginPath();
      ctx.roundRect(0.27, MOUTH_Y - 0.13, 0.46, 0.25, 0.06);
      ctx.fill();
      ctx.strokeStyle = '#7fb8bb';
      ctx.beginPath();
      for (const offset of [-0.05, 0, 0.05]) {
        ctx.moveTo(0.3, MOUTH_Y + offset);
        ctx.lineTo(0.7, MOUTH_Y + offset);
      }
      ctx.stroke();
    },
  },
  'band-aid': {
    layer: 'over',
    paint(ctx) {
      ctx.save();
      ctx.translate(0.27, 0.6);
      ctx.rotate(-0.5);
      ctx.fillStyle = '#e9c39b';
      ctx.beginPath();
      ctx.roundRect(-0.1, -0.032, 0.2, 0.064, 0.03);
      ctx.fill();
      ctx.fillStyle = '#d4a373';
      ctx.fillRect(-0.035, -0.032, 0.07, 0.064);
      ctx.restore();
    },
  },
  'gold-tooth': {
    layer: 'over',
    paint(ctx) {
      ctx.fillStyle = '#ffc94d';
      ctx.strokeStyle = '#b8860b';
      ctx.lineWidth = LINE_WIDTH * 0.5;
      ctx.beginPath();
      ctx.roundRect(0.53, MOUTH_Y - 0.005, 0.03, 0.035, 0.008);
      ctx.fill();
      ctx.stroke();
    },
  },
  lipstick: {
    layer: 'over',
    lipColor: '#d00045',
    paint() {
      // O batom muda só a cor da boca (veja `lipColor`).
    },
  },
} as const satisfies Record<string, FaceDecal>;
