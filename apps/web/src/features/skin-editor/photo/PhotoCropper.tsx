import { useEffect, useState } from 'react';
import { Button } from '@/shared/ui';
import { MAX_ZOOM, MIN_ZOOM } from './cropMath';
import { drawCrop, exportFacePhoto } from './photoFile';
import { usePhotoCrop } from './usePhotoCrop';
import styles from './PhotoCropper.module.css';

/** Resolução da prévia do recorte (o tamanho na tela vem do CSS). */
const PREVIEW_SIZE = 320;

interface PhotoCropperProps {
  image: HTMLImageElement;
  onApply: (dataUrl: string) => void;
  onCancel: () => void;
}

/** Ferramenta de recorte circular da foto do rosto: mover, zoom e girar (RP-02). */
export function PhotoCropper({ image, onApply, onCancel }: PhotoCropperProps) {
  const { crop, canvasRef, canvasHandlers, setZoom, setRotation, reset } = usePhotoCrop();
  const [error, setError] = useState<string | null>(null);

  // Redesenha a prévia sempre que o recorte muda (desenhar no canvas é um efeito, não estado).
  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, PREVIEW_SIZE, PREVIEW_SIZE);
    drawCrop(ctx, image, crop, PREVIEW_SIZE);
  }, [canvasRef, image, crop]);

  function apply() {
    const dataUrl = exportFacePhoto(image, crop);
    if (!dataUrl) return setError('Não foi possível comprimir esta foto. Tente outra imagem.');
    onApply(dataUrl);
  }

  return (
    <div className={styles.cropper}>
      <div className={styles.frame}>
        <canvas
          ref={canvasRef}
          className={styles.canvas}
          width={PREVIEW_SIZE}
          height={PREVIEW_SIZE}
          tabIndex={0}
          aria-label="Recorte da foto. Arraste ou use as setas para mover; roda do mouse ou +/- para zoom."
          {...canvasHandlers}
        />
        <div className={styles.mask} aria-hidden="true" />
      </div>

      <label className={styles.slider}>
        <span>Zoom</span>
        <input
          type="range"
          min={MIN_ZOOM}
          max={MAX_ZOOM}
          step={0.01}
          value={crop.zoom}
          onChange={(event) => setZoom(Number(event.target.value))}
        />
      </label>
      <label className={styles.slider}>
        <span>Girar</span>
        <input
          type="range"
          min={-180}
          max={180}
          step={1}
          value={crop.rotation}
          onChange={(event) => setRotation(Number(event.target.value))}
        />
      </label>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      <div className={styles.actions}>
        <Button variant="secondary" onClick={reset}>
          Recomeçar
        </Button>
        <Button variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
        <Button onClick={apply}>Usar foto</Button>
      </div>
    </div>
  );
}
