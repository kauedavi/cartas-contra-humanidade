/**
 * Peças 3D genéricas do cenário (mesa, quarto, peões, cartas e câmera).
 * Não conhecem as regras do jogo: recebem tudo pronto por props.
 * Para cálculos sem carregar o Three.js, use `@/scene/lite`.
 */
export * from './lite';
export {
  Avatar,
  type AvatarEmote,
  type AvatarLive,
  type AvatarPlace,
  type AvatarProps,
} from './avatar';
export { AvatarShowcase, type ShowcaseAvatar, type ShowcaseMotion } from './AvatarShowcase';
export { CameraRig } from './CameraRig';
export { Pawn, type PawnBubble, type PawnProps } from './Pawn';
export { PlayingCard3D, type PlayingCard3DProps } from './PlayingCard3D';
export { Room, type RoomProps } from './room';
export { Table } from './Table';
export { CardDeck3D } from './CardDeck3D';
export { FlyingCard3D, type FlyingCard3DProps } from './FlyingCard3D';
