import { useLabelTexture } from './useTexture';

/** Altura da plaquinha em proporção da tela: o nome tem o mesmo tamanho de perto e de longe. */
const LABEL_SCREEN_HEIGHT = 0.045;

/** Plaquinha com o nome, sempre virada para a câmera. */
export function NameLabel({ text, y }: { text: string; y: number }) {
  const { texture, aspect } = useLabelTexture(text);
  return (
    <sprite position-y={y} scale={[LABEL_SCREEN_HEIGHT * aspect, LABEL_SCREEN_HEIGHT, 1]}>
      <spriteMaterial map={texture} transparent depthWrite={false} sizeAttenuation={false} />
    </sprite>
  );
}
