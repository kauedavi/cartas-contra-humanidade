/**
 * Parte "leve" da cena: cálculos e tipos, sem Three.js nem React.
 * A lógica da partida e os testes importam daqui; assim o Three.js (pesado) só é baixado
 * quando a mesa 3D aparece de fato.
 */
export { HELD_CARDS_POINT } from './avatar/dimensions';
export { MOUSE_LOOK_LIMIT, resolveShot, type CameraShot } from './cameraShot';
export type { CardColor } from './cardTexture';
export {
  EYE_HEIGHT,
  SEAT_GAP,
  TABLE_HEIGHT,
  facingCenter,
  pointOnCircle,
  seatAngle,
  tableRadiusFor,
  type Vec3,
} from './seating';
export { isWebGLAvailable } from './webgl';
