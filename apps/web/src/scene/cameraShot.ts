import { EYE_HEIGHT, SEAT_GAP, TABLE_HEIGHT, pointOnCircle, type Vec3 } from './seating';

/**
 * Para onde a câmera deve ir. A câmera viaja suavemente até o enquadramento pedido.
 * - `fixed`: parada num ponto, olhando para um alvo. Com `mouseLook`, o mouse vira a cabeça (RV-01).
 * - `orbit`: dá voltas em torno de um ponto (abertura da partida, vitória).
 *
 * `id` identifica o enquadramento: a volta de um `orbit` recomeça quando o `id` muda.
 */
export type CameraShot =
  | {
      readonly kind: 'fixed';
      readonly id: string;
      readonly position: Vec3;
      readonly target: Vec3;
      readonly mouseLook: boolean;
    }
  | {
      readonly kind: 'orbit';
      readonly id: string;
      readonly center: Vec3;
      readonly radius: number;
      readonly height: number;
      readonly startAngle: number;
      /** Radianos por segundo. */
      readonly speed: number;
    };

/** Limite do olhar com o mouse, em radianos (para os lados e para cima/baixo). */
export const MOUSE_LOOK_LIMIT = { yaw: 0.65, pitch: 0.35 } as const;

/**
 * Posição e alvo da câmera para um enquadramento, num instante `elapsed` (segundos desde o início dele).
 * `pointer` é o mouse na tela, de -1 a 1 em cada eixo (0 = centro).
 */
export function resolveShot(
  shot: CameraShot,
  elapsed: number,
  pointer: { readonly x: number; readonly y: number },
): { position: Vec3; target: Vec3 } {
  if (shot.kind === 'orbit') {
    const angle = shot.startAngle + shot.speed * elapsed;
    const [cx, , cz] = shot.center;
    return {
      position: [
        cx + Math.sin(angle) * shot.radius,
        shot.height,
        cz + Math.cos(angle) * shot.radius,
      ],
      target: shot.center,
    };
  }
  if (!shot.mouseLook) return { position: shot.position, target: shot.target };
  return { position: shot.position, target: lookAround(shot.position, shot.target, pointer) };
}

/** Gira a direção do olhar (do olho ao alvo) conforme o mouse, sem passar do limite. */
function lookAround(
  eye: Vec3,
  target: Vec3,
  pointer: { readonly x: number; readonly y: number },
): Vec3 {
  const dx = target[0] - eye[0];
  const dy = target[1] - eye[1];
  const dz = target[2] - eye[2];
  const flatDistance = Math.hypot(dx, dz);
  const baseYaw = Math.atan2(dx, dz);
  const basePitch = Math.atan2(dy, flatDistance);

  const clamp = (value: number) => Math.min(Math.max(value, -1), 1);
  const yaw = baseYaw - clamp(pointer.x) * MOUSE_LOOK_LIMIT.yaw;
  const pitch = basePitch + clamp(pointer.y) * MOUSE_LOOK_LIMIT.pitch;

  const distance = Math.hypot(flatDistance, dy);
  const horizontal = Math.cos(pitch) * distance;
  return [
    eye[0] + Math.sin(yaw) * horizontal,
    eye[1] + Math.sin(pitch) * distance,
    eye[2] + Math.cos(yaw) * horizontal,
  ];
}

/** Abertura vertical da câmera em primeira pessoa (graus). */
export const FIRST_PERSON_FOV = 55;
/**
 * Inclinação da câmera em primeira pessoa com o mouse no centro (rad, negativo = para baixo).
 * Varia um pouco com o tamanho da mesa; para mirar um gesto, esta média basta.
 */
const FIRST_PERSON_BASE_PITCH = -0.2;

/**
 * Para onde o jogador mira, a partir do próprio lugar, com o mouse em `pointer` (-1 a 1):
 * a direção da câmera (que já segue o mouse) mais o desvio do cursor dentro da tela.
 * Assim o boneco aponta para o que está debaixo do cursor. `aspect` = largura / altura.
 * `yaw` positivo = para a esquerda do boneco; `pitch` positivo = para cima.
 */
export function aimFromPointer(
  pointer: { readonly x: number; readonly y: number },
  aspect: number,
): { yaw: number; pitch: number } {
  const halfHeight = Math.tan(((FIRST_PERSON_FOV / 2) * Math.PI) / 180);
  const halfWidth = halfHeight * aspect;
  const x = Math.min(Math.max(pointer.x, -1), 1);
  const y = Math.min(Math.max(pointer.y, -1), 1);
  return {
    yaw: -(x * MOUSE_LOOK_LIMIT.yaw + Math.atan(x * halfWidth)),
    pitch: FIRST_PERSON_BASE_PITCH + y * MOUSE_LOOK_LIMIT.pitch + Math.atan(y * halfHeight),
  };
}

/** Quanto a câmera em primeira pessoa fica atrás do centro do lugar (como se estivesse encostada). */
const FIRST_PERSON_PULLBACK = 0.2;
/** Altura, acima do tampo, do ponto para onde a primeira pessoa olha. */
const FIRST_PERSON_LOOK_ABOVE_TABLE = 0.3;

/**
 * Sentado no próprio lugar (ângulo 0), um pouco recuado, olhando para um ponto acima do centro
 * da mesa: assim cabem na tela o centro da mesa e os outros jogadores. O mouse vira a cabeça.
 */
export function firstPersonShot(radius: number): CameraShot {
  return {
    kind: 'fixed',
    id: 'primeira-pessoa',
    position: pointOnCircle(0, radius + SEAT_GAP + FIRST_PERSON_PULLBACK, EYE_HEIGHT),
    target: [0, TABLE_HEIGHT + FIRST_PERSON_LOOK_ABOVE_TABLE, 0],
    mouseLook: true,
  };
}
