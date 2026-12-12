import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { INITIAL_CROP, panCrop, rotateCrop, zoomCrop, type CropState } from './cropMath';

/** Passo das setas do teclado, em frações do recorte. */
const KEY_PAN_STEP = 0.03;
const KEY_ZOOM_STEP = 0.1;
/** Quanto a roda do mouse aproxima por "clique". */
const WHEEL_ZOOM_FACTOR = 0.0015;

/**
 * Estado e controles do recorte: arrastar move a foto, a roda do mouse dá zoom
 * e as setas/+/- fazem o mesmo pelo teclado.
 */
export function usePhotoCrop() {
  const [crop, setCrop] = useState<CropState>(INITIAL_CROP);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);

  // A roda precisa de um ouvinte "não passivo" para não rolar a página junto.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      setCrop((current) =>
        zoomCrop(current, current.zoom * (1 - event.deltaY * WHEEL_ZOOM_FACTOR)),
      );
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onWheel);
  }, []);

  const canvasHandlers = {
    onPointerDown(event: PointerEvent<HTMLCanvasElement>) {
      event.currentTarget.setPointerCapture(event.pointerId);
      drag.current = { x: event.clientX, y: event.clientY };
    },
    onPointerMove(event: PointerEvent<HTMLCanvasElement>) {
      if (!drag.current) return;
      const side = event.currentTarget.clientWidth || 1;
      const dx = (event.clientX - drag.current.x) / side;
      const dy = (event.clientY - drag.current.y) / side;
      drag.current = { x: event.clientX, y: event.clientY };
      setCrop((current) => panCrop(current, dx, dy));
    },
    onPointerUp() {
      drag.current = null;
    },
    onKeyDown(event: KeyboardEvent<HTMLCanvasElement>) {
      const next = keyboardCrop(crop, event.key);
      if (!next) return;
      event.preventDefault();
      setCrop(next);
    },
  };

  return {
    crop,
    canvasRef,
    canvasHandlers,
    setZoom: (zoom: number) => setCrop((current) => zoomCrop(current, zoom)),
    setRotation: (rotation: number) => setCrop((current) => rotateCrop(current, rotation)),
    reset: () => setCrop(INITIAL_CROP),
  };
}

function keyboardCrop(crop: CropState, key: string): CropState | null {
  switch (key) {
    case 'ArrowLeft':
      return panCrop(crop, -KEY_PAN_STEP, 0);
    case 'ArrowRight':
      return panCrop(crop, KEY_PAN_STEP, 0);
    case 'ArrowUp':
      return panCrop(crop, 0, -KEY_PAN_STEP);
    case 'ArrowDown':
      return panCrop(crop, 0, KEY_PAN_STEP);
    case '+':
    case '=':
      return zoomCrop(crop, crop.zoom + KEY_ZOOM_STEP);
    case '-':
      return zoomCrop(crop, crop.zoom - KEY_ZOOM_STEP);
    default:
      return null;
  }
}
