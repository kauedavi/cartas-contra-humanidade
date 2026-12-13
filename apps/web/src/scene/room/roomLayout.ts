import { SEAT_GAP, tableRadiusFor, type Vec3 } from '../seating';

/**
 * Planta do "quarto do viciado em jogos" (RV-05). O centro da mesa é a origem; a sala é um
 * quadrado de `2 · ROOM_HALF` metros. As paredes são chamadas pelos pontos cardeais:
 * norte = −Z, sul = +Z, oeste = −X, leste = +X.
 *
 * A sala inteira gira junto com os lugares (cada jogador se vê no ângulo 0), então nada pode
 * ficar no anel das cadeiras: os móveis vivem perto das paredes, fora de `SEAT_ZONE_RADIUS`.
 */

/** Metade do lado da sala, em metros. */
export const ROOM_HALF = 5;
export const WALL_HEIGHT = 3.2;
/** Paredes, pôsteres e janela ficam um tiquinho para dentro, para não "piscar" com a parede. */
export const WALL_INSET = 0.02;

/** Boneco sentado: metade da largura do corpo, com folga. */
const PAWN_CLEARANCE = 0.55;
/** Raio livre em volta da mesa: a maior mesa, os lugares e os bonecos. */
export const SEAT_ZONE_RADIUS =
  tableRadiusFor(Number.POSITIVE_INFINITY) + SEAT_GAP + PAWN_CLEARANCE;

/** Um móvel no chão: o centro e a "pegada" retangular (metade da largura em X e em Z). */
export interface FloorSpot {
  readonly x: number;
  readonly z: number;
  readonly halfX: number;
  readonly halfZ: number;
}

/** Móveis grandes e objetos no chão. As peças desenham a partir do centro da pegada. */
export const FLOOR_SPOTS = {
  desk: { x: 0, z: -4.6, halfX: 1.1, halfZ: 0.4 },
  chair: { x: 1.0, z: -3.6, halfX: 0.38, halfZ: 0.38 },
  pcTower: { x: -1.45, z: -4.65, halfX: 0.16, halfZ: 0.28 },
  pizzaTower: { x: -4.5, z: -4.1, halfX: 0.35, halfZ: 0.35 },
  beanBag: { x: -3.95, z: 0.9, halfX: 0.6, halfZ: 0.6 },
  bed: { x: 2.1, z: 4.25, halfX: 1.05, halfZ: 0.7 },
  clothes: { x: -0.6, z: 4.25, halfX: 0.45, halfZ: 0.35 },
  floorLamp: { x: 4.45, z: 4.45, halfX: 0.2, halfZ: 0.2 },
  floorCans: { x: -3.3, z: -3.2, halfX: 0.35, halfZ: 0.3 },
  beanBagCans: { x: -3.2, z: 2.1, halfX: 0.25, halfZ: 0.25 },
  windowCan: { x: 3.7, z: -1.9, halfX: 0.1, halfZ: 0.1 },
  bedCan: { x: 0.5, z: 3.9, halfX: 0.1, halfZ: 0.1 },
  controllerA: { x: -2.6, z: -3.6, halfX: 0.15, halfZ: 0.15 },
  controllerB: { x: 3.4, z: -2.7, halfX: 0.15, halfZ: 0.15 },
} as const satisfies Record<string, FloorSpot>;

/** Peças presas numa parede: centro na parede e a direção para dentro da sala (giro em Y). */
export interface WallSpot {
  readonly position: Vec3;
  readonly rotationY: number;
}

const NORTH = 0;
const EAST = -Math.PI / 2;
const SOUTH = Math.PI;
const WEST = Math.PI / 2;
const WALL = ROOM_HALF - WALL_INSET;

/** Pôsteres, janela, porta e prateleira. */
export const WALL_SPOTS = {
  posterNorthLeft: { position: [-2.4, 2.05, -WALL], rotationY: NORTH },
  posterNorthRight: { position: [2.4, 2.0, -WALL], rotationY: NORTH },
  posterWestA: { position: [-WALL, 2.0, -1.7], rotationY: WEST },
  posterWestB: { position: [-WALL, 1.95, 2.7], rotationY: WEST },
  posterEast: { position: [WALL, 1.95, -3.5], rotationY: EAST },
  posterSouth: { position: [2.1, 2.05, WALL], rotationY: SOUTH },
  window: { position: [WALL, 1.75, -0.6], rotationY: EAST },
  shelf: { position: [WALL, 1.45, 2.7], rotationY: EAST },
  door: { position: [-2.5, 0, WALL], rotationY: SOUTH },
} as const satisfies Record<string, WallSpot>;

/** Ponto mais próximo do centro da mesa dentro da pegada (para conferir a folga). */
export function nearestDistanceToCenter(spot: FloorSpot): number {
  const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
  const x = clamp(0, spot.x - spot.halfX, spot.x + spot.halfX);
  const z = clamp(0, spot.z - spot.halfZ, spot.z + spot.halfZ);
  return Math.hypot(x, z);
}
