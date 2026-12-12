/**
 * Peças 3D genéricas do cenário (mesa, sala, peões, cartas e câmera).
 * Não conhecem as regras do jogo: recebem tudo pronto por props.
 * Para cálculos sem carregar o Three.js, use `@/scene/lite`.
 */
export * from './lite';
export { Avatar, type AvatarProps, type HandsPose } from './avatar';
export { AvatarShowcase, type ShowcaseAvatar, type ShowcaseMotion } from './AvatarShowcase';
export { CameraRig } from './CameraRig';
export { Pawn, type PawnProps } from './Pawn';
export { PlayingCard3D, type PlayingCard3DProps } from './PlayingCard3D';
export { Room } from './Room';
export { Table } from './Table';
