import { useState, type KeyboardEvent, type PointerEvent } from 'react';

/** Quanto o boneco gira por pixel arrastado, por toque de seta e por segundo (giro sozinho). */
const RADIANS_PER_PIXEL = 0.012;
const RADIANS_PER_KEY = 0.35;
const AUTO_SPIN_SPEED = 0.6;

/**
 * Giro da vitrine 3D. Fica fora do estado do React: a cena lê `angle` a cada quadro
 * sem re-renderizar nada.
 */
export interface SpinControl {
  readonly angle: number;
  /** Avança o giro automático (chamado a cada quadro); parado enquanto o jogador arrasta. */
  advance(delta: number): void;
}

function createSpinControl() {
  let angle = 0;
  let dragX: number | null = null;
  return {
    get angle() {
      return angle;
    },
    advance(delta: number) {
      if (dragX === null) angle += delta * AUTO_SPIN_SPEED;
    },
    startDrag(x: number) {
      dragX = x;
    },
    dragTo(x: number) {
      if (dragX === null) return;
      angle += (x - dragX) * RADIANS_PER_PIXEL;
      dragX = x;
    },
    endDrag() {
      dragX = null;
    },
    nudge(direction: -1 | 1) {
      angle += direction * RADIANS_PER_KEY;
    },
  };
}

/**
 * Girar a vitrine 3D arrastando com o mouse ou com as setas do teclado.
 * Os eventos ficam no elemento HTML em volta do `<Canvas>`.
 */
export function useDragSpin() {
  const [spin] = useState(createSpinControl);

  const handlers = {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      event.currentTarget.setPointerCapture(event.pointerId);
      spin.startDrag(event.clientX);
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      spin.dragTo(event.clientX);
    },
    onPointerUp: spin.endDrag,
    onPointerCancel: spin.endDrag,
    onKeyDown(event: KeyboardEvent<HTMLElement>) {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      spin.nudge(event.key === 'ArrowLeft' ? -1 : 1);
    },
  };

  return { spin, handlers };
}
