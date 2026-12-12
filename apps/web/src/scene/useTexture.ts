import { useEffect, useMemo } from 'react';
import type { Texture } from 'three';
import { createCardFaceTexture, createLabelTexture, type CardColor } from './cardTexture';

/** Libera a memória de vídeo da textura quando ela é trocada ou o componente sai da tela. */
function useDisposeOnChange(texture: Texture) {
  useEffect(() => () => texture.dispose(), [texture]);
}

/** Textura da frente de uma carta (refeita só quando o texto muda). */
export function useCardFaceTexture(color: CardColor, text: string, footer?: string): Texture {
  const texture = useMemo(() => createCardFaceTexture(color, text, footer), [color, text, footer]);
  useDisposeOnChange(texture);
  return texture;
}

/** Textura da plaquinha de nome, com a proporção para o sprite não esticar. */
export function useLabelTexture(text: string): { texture: Texture; aspect: number } {
  const label = useMemo(() => createLabelTexture(text), [text]);
  useDisposeOnChange(label.texture);
  return label;
}
