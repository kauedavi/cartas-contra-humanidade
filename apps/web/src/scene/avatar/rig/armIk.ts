import type { Vec3 } from '../../seating';
import { add, cross, length, normalize, scale, sub, withoutComponent } from './vec3';

/** Comprimento do braço (ombro → cotovelo) e do antebraço (cotovelo → punho). */
export interface ArmLengths {
  readonly upper: number;
  readonly lower: number;
}

/** Folga para o braço nunca ficar 100% esticado nem dobrado (a conta fica instável nos extremos). */
const SLACK = 1e-4;

/**
 * IK de dois ossos: dado o ombro e onde o punho deve ficar, acha o cotovelo.
 * Se o punho estiver longe demais, o braço estica na direção dele até onde alcança.
 * `pole` indica para que lado o cotovelo dobra (ex.: para fora e para baixo).
 */
export function solveElbow(shoulder: Vec3, wrist: Vec3, lengths: ArmLengths, pole: Vec3): Vec3 {
  const { upper, lower } = lengths;
  const toWrist = sub(wrist, shoulder);
  const direction = normalize(toWrist, [0, -1, 0]);
  const distance = Math.min(
    Math.max(length(toWrist), Math.abs(upper - lower) + SLACK),
    upper + lower - SLACK,
  );

  // Lei dos cossenos: quanto do braço vai na direção do punho e quanto "sai" para o lado do cotovelo.
  const along = (upper * upper - lower * lower + distance * distance) / (2 * distance);
  const out = Math.sqrt(Math.max(0, upper * upper - along * along));
  const bend = normalize(withoutComponent(pole, direction), perpendicular(direction));
  return add(shoulder, add(scale(direction, along), scale(bend, out)));
}

/** Onde o punho fica de fato: o pedido, ou o mais perto que o antebraço alcança a partir do cotovelo. */
export function reachableWrist(elbow: Vec3, wrist: Vec3, lower: number): Vec3 {
  return add(elbow, scale(normalize(sub(wrist, elbow)), lower));
}

function perpendicular(direction: Vec3): Vec3 {
  const helper: Vec3 = Math.abs(direction[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  return normalize(cross(cross(direction, helper), direction));
}
