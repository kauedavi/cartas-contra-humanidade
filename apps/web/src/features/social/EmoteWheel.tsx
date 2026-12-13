import { FACE_EMOTES, HAND_EMOTES, type EmoteKind } from '@cah/customization';
import { useEffect, useRef, type CSSProperties, type PointerEvent, type WheelEvent } from 'react';
import { slotAngle, slotAt } from './wheelGeometry';
import type { WheelState } from './useEmoteWheel';
import styles from './EmoteWheel.module.css';

/** Variável CSS com o ângulo da opção (valor dinâmico, por isso fica no `style`). */
type SlotStyle = CSSProperties & { '--angle': string };

/** Raio (px) perto do centro em que o mouse não aponta nenhuma opção. */
const DEAD_ZONE_PX = 48;

const PAGES: readonly { kind: EmoteKind; label: string }[] = [
  { kind: 'hand', label: '✋ Mãos' },
  { kind: 'face', label: '😀 Rosto' },
];

export function emotesOf(page: EmoteKind) {
  return page === 'hand' ? HAND_EMOTES : FACE_EMOTES;
}

interface EmoteWheelProps {
  state: WheelState;
  onPick: (index: number) => void;
  onHighlight: (index: number | null) => void;
  onPageChange: (page: EmoteKind) => void;
  onClose: () => void;
}

/**
 * Roda de emotes no meio da tela (RE-01). Segurando `E`, a opção é escolhida pela direção
 * do mouse; com a roda "presa" (aberta pelo botão), clica-se ou usa-se Tab + Enter.
 * A rodinha do mouse troca entre gestos e caretas.
 */
export function EmoteWheel({ state, onPick, onHighlight, onPageChange, onClose }: EmoteWheelProps) {
  const wheel = useRef<HTMLDivElement>(null);
  const emotes = emotesOf(state.page);
  const highlighted = state.highlighted === null ? null : emotes[state.highlighted];

  // Presa, a roda recebe o foco para o teclado (Tab percorre as opções).
  useEffect(() => {
    if (state.isSticky) wheel.current?.focus();
  }, [state.isSticky]);

  function aim(event: PointerEvent) {
    const box = wheel.current?.getBoundingClientRect();
    if (!box) return;
    const dx = event.clientX - (box.left + box.width / 2);
    const dy = event.clientY - (box.top + box.height / 2);
    onHighlight(slotAt(dx, dy, emotes.length, DEAD_ZONE_PX));
  }

  function flipPage(event: WheelEvent) {
    if (event.deltaY !== 0) onPageChange(state.page === 'hand' ? 'face' : 'hand');
  }

  return (
    <div
      className={styles.backdrop}
      onPointerMove={aim}
      onWheel={flipPage}
      onPointerDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        ref={wheel}
        className={styles.wheel}
        role="dialog"
        aria-label="Roda de emotes"
        tabIndex={-1}
      >
        {emotes.map((emote, index) => {
          const style: SlotStyle = { '--angle': `${slotAngle(index, emotes.length)}deg` };
          return (
            <button
              key={emote.id}
              type="button"
              className={index === state.highlighted ? styles.slotActive : styles.slot}
              style={style}
              aria-label={emote.label}
              onClick={() => onPick(index)}
              onFocus={() => onHighlight(index)}
            >
              <span aria-hidden="true">{emote.icon}</span>
            </button>
          );
        })}
        <div className={styles.center}>
          <p className={styles.caption} aria-live="polite">
            {highlighted?.label ?? (state.isSticky ? 'Escolha um emote' : 'Mire e solte o E')}
          </p>
          <div className={styles.pages} role="group" aria-label="Tipo de emote">
            {PAGES.map(({ kind, label }) => (
              <button
                key={kind}
                type="button"
                className={kind === state.page ? styles.pageActive : styles.page}
                aria-pressed={kind === state.page}
                onClick={() => onPageChange(kind)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
