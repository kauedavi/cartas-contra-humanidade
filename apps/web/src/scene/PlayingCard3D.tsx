import { cardBackTexture, type CardColor } from './cardTexture';
import { TableCard3D, type TableCard3DProps } from './TableCard3D';
import { useCardFaceTexture } from './useTexture';

export interface PlayingCard3DProps extends Omit<TableCard3DProps, 'face' | 'back'> {
  color: CardColor;
  /** Texto da frente; vazio para cartas que ninguém pode ver ainda. */
  text: string;
  footer?: string;
}

/** Carta do CAH na mesa: a frente com o texto (preta ou branca) e o verso do baralho. */
export function PlayingCard3D({ color, text, footer, ...card }: PlayingCard3DProps) {
  const face = useCardFaceTexture(color, text, footer);
  return <TableCard3D {...card} face={face} back={cardBackTexture(color)} />;
}
