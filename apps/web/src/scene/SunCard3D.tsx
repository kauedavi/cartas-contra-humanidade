import { sunCardBackTexture, sunCardFaceTexture, type SunCardFace } from './sunCard';
import { TableCard3D, type TableCard3DProps } from './TableCard3D';

export interface SunCard3DProps extends Omit<TableCard3DProps, 'face' | 'back' | 'stackSize'> {
  card: SunCardFace;
}

/**
 * Carta do SUN na mesa, com o visual próprio desenhado em canvas.
 * As texturas ficam guardadas e são divididas entre as cópias: não são liberadas ao desmontar.
 */
export function SunCard3D({ card, ...rest }: SunCard3DProps) {
  return <TableCard3D {...rest} face={sunCardFaceTexture(card)} back={sunCardBackTexture()} />;
}
