import { CanvasTexture, MathUtils, SRGBColorSpace, Sprite, SpriteMaterial } from 'three';
import {
  GLITCH_CANVAS,
  paintGlitchFrame,
  paintGlitchLayers,
  type GlitchLayers,
} from './glitchPaint';

/** Tempo médio entre dois quadros do glitch (o número "pisca" uns 12 vezes por segundo). */
const FRAME_SECONDS = 0.085;
/** O número surge crescendo e dá um pulo cada vez que muda. */
const POP_SCALE = 1.5;
const POP_SPEED = 7;
/** Quanto o número todo escorrega para o lado num surto (em larguras do número). */
const JITTER = 0.05;
const BOB_HEIGHT = 0.012;
const BOB_SPEED = 2.4;
/** Escala mínima do sprite (zero deixaria a matriz dele sem inversa). */
const MIN_SCALE = 0.001;
/** Valor fixo de "sorte" para o quadro parado (movimento reduzido): sem surto. */
const STILL_RANDOM = () => 0.99;

/** Como o número deve aparecer agora. */
export interface GlitchLook {
  /** O que aparece (ex.: "+12"). */
  readonly text: string;
  /** Cor neon do texto. */
  readonly color: string;
  /** De 0 a 1: quanto o número falha (separação de cores, fatias escorregando, tremor). */
  readonly glitch: number;
  /** Altura do número, em metros (a largura é o dobro). */
  readonly height: number;
  /** Com movimento reduzido, o número fica parado, sem piscar. */
  readonly isAnimated: boolean;
}

/**
 * Placa com o número "com defeito": um sprite (sempre virado para a câmera) com a textura
 * redesenhada em canvas uns 12 vezes por segundo. `update` avança um quadro; `dispose` libera
 * a memória de vídeo.
 */
export function createGlitchSign() {
  const canvas = document.createElement('canvas');
  canvas.width = GLITCH_CANVAS.w;
  canvas.height = GLITCH_CANVAS.h;
  const ctx = context2d(canvas);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  const material = new SpriteMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  const sprite = new Sprite(material);
  sprite.renderOrder = 4;
  sprite.scale.setScalar(MIN_SCALE);

  let layers: GlitchLayers | null = null;
  let layersKey = '';
  let shownText: string | null = null;
  let nextFrameAt = 0;
  let jitter = 0;
  let pop = 0;

  function update(delta: number, time: number, look: GlitchLook): void {
    const key = `${look.text}|${look.color}`;
    const isNewLook = key !== layersKey || !layers;
    if (isNewLook || !layers) {
      layers = paintGlitchLayers(look.text, look.color);
      layersKey = key;
    }
    if (isNewLook || (look.isAnimated && time >= nextFrameAt)) {
      const random = look.isAnimated ? Math.random : STILL_RANDOM;
      jitter = paintGlitchFrame(ctx, layers, look.glitch, random) * look.glitch;
      texture.needsUpdate = true;
      nextFrameAt = time + FRAME_SECONDS * (0.5 + Math.random());
    }
    if (shownText !== look.text) {
      // O primeiro número surge crescendo; os seguintes dão um pulo.
      if (shownText !== null && look.isAnimated) pop = POP_SCALE;
      shownText = look.text;
    }
    pop = look.isAnimated ? MathUtils.damp(pop, 1, POP_SPEED, delta) : 1;
    const height = Math.max(MIN_SCALE, look.height * pop);
    sprite.scale.set(height * 2, height, 1);
    const bob = look.isAnimated ? Math.sin(time * BOB_SPEED) * BOB_HEIGHT : 0;
    sprite.position.set(jitter * JITTER * look.height * 2, bob, 0);
  }

  function dispose(): void {
    texture.dispose();
    material.dispose();
  }

  return { sprite, update, dispose };
}

function context2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('O navegador não conseguiu desenhar o número do acúmulo.');
  return ctx;
}
