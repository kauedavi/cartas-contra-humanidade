import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { CanvasTexture, MathUtils, SRGBColorSpace, type Sprite } from 'three';
import { clampLines } from './canvasText';
import { readCssToken } from './cssTokens';

/** Altura de uma linha do balão em proporção da tela (igual de perto e de longe). */
const LINE_SCREEN_HEIGHT = 0.03;
const FONT_SIZE = 40;
const LINE_HEIGHT = 1.25;
const PADDING = 22;
/** Largura máxima do texto no canvas, em pixels (≈ 22 letras). */
const MAX_TEXT_WIDTH = 520;
const MAX_LINES = 3;
/** Altura do "rabinho" do balão, que aponta para o boneco. */
const TAIL = 18;
const POP_SPEED = 14;

/**
 * Balão com a última mensagem do jogador, acima da cabeça do boneco (RE-05). Sempre virado
 * para a câmera. Quem usa troca a `key` a cada mensagem, para o balão "estourar" de novo.
 */
export function ChatBubble({ text, y }: { text: string; y: number }) {
  const sprite = useRef<Sprite>(null);
  const grow = useRef(0);
  const bubble = useMemo(() => createBubbleTexture(text), [text]);
  useEffect(() => () => bubble.texture.dispose(), [bubble]);
  const height = bubble.heightInLines * LINE_SCREEN_HEIGHT;

  useFrame((_, delta) => {
    grow.current = MathUtils.damp(grow.current, 1, POP_SPEED, delta);
    sprite.current?.scale.set(height * bubble.aspect * grow.current, height * grow.current, 1);
  });

  return (
    <sprite ref={sprite} position-y={y} center={[0.5, 0]} scale={0}>
      <spriteMaterial map={bubble.texture} transparent depthWrite={false} sizeAttenuation={false} />
    </sprite>
  );
}

function createBubbleTexture(text: string) {
  const font = `600 ${FONT_SIZE}px ${readCssToken('--font-body', 'sans-serif')}`;
  const measuring = document.createElement('canvas').getContext('2d');
  if (measuring) measuring.font = font;
  const measure = (line: string) =>
    measuring?.measureText(line).width ?? line.length * FONT_SIZE * 0.55;
  const lines = clampLines(text, MAX_TEXT_WIDTH, MAX_LINES, measure);
  const textWidth = Math.max(...lines.map(measure), FONT_SIZE);
  const lineStep = FONT_SIZE * LINE_HEIGHT;

  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(textWidth + 2 * PADDING);
  canvas.height = Math.ceil(lines.length * lineStep + 2 * PADDING + TAIL);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('O navegador não conseguiu desenhar o balão do chat.');

  const boxHeight = canvas.height - TAIL;
  context.fillStyle = readCssToken('--color-card-white', '#fdfdfd');
  context.beginPath();
  context.roundRect(0, 0, canvas.width, boxHeight, PADDING);
  context.moveTo(canvas.width / 2 - TAIL, boxHeight - 1);
  context.lineTo(canvas.width / 2, canvas.height);
  context.lineTo(canvas.width / 2 + TAIL, boxHeight - 1);
  context.fill();

  context.font = font;
  context.fillStyle = readCssToken('--color-card-white-text', '#111111');
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  lines.forEach((line, index) => {
    context.fillText(line, canvas.width / 2, PADDING + lineStep * (index + 0.5));
  });

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return { texture, aspect: canvas.width / canvas.height, heightInLines: canvas.height / lineStep };
}
