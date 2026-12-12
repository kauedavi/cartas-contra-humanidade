import { useEffect, useState } from 'react';

/** Imagens já decodificadas, por endereço: a mesma foto não é decodificada de novo a cada boneco. */
const cache = new Map<string, HTMLImageElement>();
const MAX_CACHED_IMAGES = 24;

function remember(src: string, image: HTMLImageElement): void {
  cache.set(src, image);
  if (cache.size <= MAX_CACHED_IMAGES) return;
  const oldest = cache.keys().next().value;
  if (oldest !== undefined) cache.delete(oldest);
}

/** Carrega uma imagem (data URL da foto do rosto). Devolve `null` enquanto carrega ou se falhar. */
export function useLoadedImage(src: string | null): HTMLImageElement | null {
  const [loaded, setLoaded] = useState<{ src: string; image: HTMLImageElement } | null>(null);

  useEffect(() => {
    if (!src || cache.has(src)) return;
    let isActive = true;
    const image = new Image();
    image.onload = () => {
      remember(src, image);
      if (isActive) setLoaded({ src, image });
    };
    image.src = src;
    return () => {
      isActive = false;
    };
  }, [src]);

  if (!src) return null;
  return cache.get(src) ?? (loaded?.src === src ? loaded.image : null);
}
