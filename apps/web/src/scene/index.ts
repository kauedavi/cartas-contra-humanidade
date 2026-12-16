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
export { ColorBadge3D } from './ColorBadge3D';
export { DirectionRing3D } from './DirectionRing3D';
export { GlitchCount3D, ShakeGroup, StackFlame3D, TurnAura3D } from './effects';
export { ImpactBurst3D } from './ImpactBurst3D';
export { SunCard3D, type SunCard3DProps } from './SunCard3D';
export { sunColorHex } from './sunCard';
export { TableCard3D, type TableCard3DProps } from './TableCard3D';
export { TurnMarker3D } from './TurnMarker3D';
