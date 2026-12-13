import type { Vec3 } from '../../seating';

/** Contas de vetor 3D usadas no esqueleto do boneco (sem Three.js, para testar fácil). */

export function add(a: Vec3, b: Vec3): Vec3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

export function sub(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

export function scale(a: Vec3, factor: number): Vec3 {
  return [a[0] * factor, a[1] * factor, a[2] * factor];
}

export function dot(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function cross(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

export function length(a: Vec3): number {
  return Math.hypot(a[0], a[1], a[2]);
}

export function distanceBetween(a: Vec3, b: Vec3): number {
  return length(sub(a, b));
}

/** Vetor de tamanho 1 na mesma direção; `fallback` se o vetor for (quase) zero. */
export function normalize(a: Vec3, fallback: Vec3 = [0, 1, 0]): Vec3 {
  const size = length(a);
  return size > 1e-6 ? scale(a, 1 / size) : fallback;
}

/** Mistura `a` e `b` (t = 0 → a, t = 1 → b). */
export function lerpVec(a: Vec3, b: Vec3, t: number): Vec3 {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/** Parte de `a` perpendicular à direção `unit` (que precisa ter tamanho 1). */
export function withoutComponent(a: Vec3, unit: Vec3): Vec3 {
  return sub(a, scale(unit, dot(a, unit)));
}

/** Gira em torno do eixo vertical (positivo = a frente, +Z, vai para a esquerda, +X). */
export function rotateY(a: Vec3, angle: number): Vec3 {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return [a[0] * cos + a[2] * sin, a[1], -a[0] * sin + a[2] * cos];
}

/** Inclina para cima (positivo = a frente, +Z, vai para o alto, +Y). */
export function pitchUp(a: Vec3, angle: number): Vec3 {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return [a[0], a[1] * cos + a[2] * sin, -a[1] * sin + a[2] * cos];
}
