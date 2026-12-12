import type { PhaseView, PlayerId } from '@cah/engine';
import { EYE_HEIGHT, SEAT_GAP, TABLE_HEIGHT, pointOnCircle, type CameraShot } from '@/scene/lite';

/**
 * Momentos cinematográficos (RV-02): a câmera sai do lugar do jogador para mostrar
 * algo importante e depois volta. Todos podem ser pulados.
 * - `opening`: passeio pela sala no começo da partida (seguido do close na carta preta);
 * - `blackCard`: close na carta preta de cada rodada;
 * - `answers`: vista de cima das respostas enquanto o Czar revela e julga;
 * - `winner`: close no boneco de quem ganhou a rodada;
 * - `victory`: volta em torno de quem venceu a partida.
 */
export type CinematicKind = 'opening' | 'blackCard' | 'answers' | 'winner' | 'victory';

export interface Cinematic {
  /** Identifica a cena: a mesma cena não toca duas vezes. */
  readonly key: string;
  readonly kind: CinematicKind;
  /** Duração em ms; `null` = fica até a fase mudar (ou o jogador pular). */
  readonly durationMs: number | null;
  /** Jogador em foco (vencedor), quando houver. */
  readonly focusPlayerId: PlayerId | null;
}

/** Quanto a câmera em primeira pessoa fica atrás do centro do lugar (como se estivesse encostada). */
const FIRST_PERSON_PULLBACK = 0.2;
/** Altura, acima do tampo, do ponto para onde a primeira pessoa olha. */
const FIRST_PERSON_LOOK_ABOVE_TABLE = 0.3;

export const CINEMATIC_DURATION_MS = {
  opening: 7000,
  blackCard: 3000,
  winner: 4500,
} as const;

/**
 * Cenas que combinam com a fase atual, na ordem em que tocam (vazio = sem cena).
 * Na primeira rodada, o passeio pela sala vem antes do close na carta preta.
 */
export function cinematicsFor(phase: PhaseView): readonly Cinematic[] {
  switch (phase.kind) {
    case 'playing': {
      const blackCard = scene('blackCard', phase.roundNumber, CINEMATIC_DURATION_MS.blackCard);
      return phase.roundNumber === 1
        ? [scene('opening', phase.roundNumber, CINEMATIC_DURATION_MS.opening), blackCard]
        : [blackCard];
    }
    case 'judging':
      return [scene('answers', phase.roundNumber, null)];
    case 'roundOver':
      return [
        scene(
          'winner',
          phase.result.roundNumber,
          CINEMATIC_DURATION_MS.winner,
          phase.result.winnerId,
        ),
      ];
    case 'gameOver':
      return [scene('victory', phase.result.roundNumber, null, phase.result.winnerId)];
    case 'lobby':
    case 'waitingForPlayers':
      return [];
  }
}

function scene(
  kind: CinematicKind,
  round: number,
  durationMs: number | null,
  focusPlayerId: PlayerId | null = null,
): Cinematic {
  return { key: `${kind}-${round}`, kind, durationMs, focusPlayerId };
}

/** Nas cenas em que a câmera sai da cadeira, o boneco do próprio jogador aparece. */
export function showsOwnPawn(cinematic: Cinematic | null): boolean {
  return (
    cinematic?.kind === 'opening' || cinematic?.kind === 'winner' || cinematic?.kind === 'victory'
  );
}

/** Enquadramento da câmera para a cena (ou a primeira pessoa, sem cena). */
export function shotFor(
  cinematic: Cinematic | null,
  table: { readonly radius: number; readonly focusAngle: number | null },
): CameraShot {
  const { radius, focusAngle } = table;
  switch (cinematic?.kind) {
    case 'opening':
      return {
        kind: 'orbit',
        id: cinematic.key,
        center: [0, TABLE_HEIGHT, 0],
        radius: radius + 2.6,
        height: 2.6,
        startAngle: 0,
        speed: 0.5,
      };
    case 'blackCard':
      return {
        kind: 'fixed',
        id: cinematic.key,
        position: [0, TABLE_HEIGHT + 1, 0.45],
        target: [0, TABLE_HEIGHT, 0],
        mouseLook: false,
      };
    case 'answers':
      return {
        kind: 'fixed',
        id: cinematic.key,
        position: [0, TABLE_HEIGHT + 1.7, radius * 0.95 + 0.3],
        target: [0, TABLE_HEIGHT, radius * 0.1],
        mouseLook: false,
      };
    case 'winner':
      if (focusAngle === null) break;
      return {
        kind: 'fixed',
        id: cinematic.key,
        position: pointOnCircle(focusAngle, radius - 1.1, 1.55),
        target: pointOnCircle(focusAngle, radius + SEAT_GAP, 1.2),
        mouseLook: false,
      };
    case 'victory':
      if (focusAngle === null) break;
      return {
        kind: 'orbit',
        id: cinematic.key,
        center: pointOnCircle(focusAngle, radius + SEAT_GAP, 1.1),
        radius: 2.1,
        height: 1.8,
        // Começa do lado da mesa, de frente para o boneco.
        startAngle: focusAngle + Math.PI,
        speed: 0.35,
      };
    case undefined:
      break;
  }
  return firstPersonShot(radius);
}

/**
 * Sentado no próprio lugar (ângulo 0), um pouco recuado, olhando para um ponto acima do centro
 * da mesa: assim cabem na tela a carta preta e os outros jogadores.
 */
function firstPersonShot(radius: number): CameraShot {
  return {
    kind: 'fixed',
    id: 'primeira-pessoa',
    position: pointOnCircle(0, radius + SEAT_GAP + FIRST_PERSON_PULLBACK, EYE_HEIGHT),
    target: [0, TABLE_HEIGHT + FIRST_PERSON_LOOK_ABOVE_TABLE, 0],
    mouseLook: true,
  };
}
