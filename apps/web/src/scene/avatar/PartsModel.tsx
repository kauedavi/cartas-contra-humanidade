import type { Vec3 } from '../seating';
import { geometryFor, materialFor, type PartsModelSpec } from './parts';

const ORIGIN: Vec3 = [0, 0, 0];
const NO_SCALE: Vec3 = [1, 1, 1];

/**
 * Desenha um chapéu ou acessório a partir da lista de peças (veja `parts.ts`).
 * Quem usa deve dar uma `key` por item: assim, ao trocar de chapéu, as peças são recriadas
 * em vez de reaproveitadas (uma peça reaproveitada poderia manter a rotação da anterior).
 */
export function PartsModel({ model }: { model: PartsModelSpec }) {
  return (
    <group>
      {model.parts.map((part, index) => (
        // A lista de peças é fixa (vem do catálogo): o índice é uma chave estável aqui.
        <mesh
          key={index}
          geometry={geometryFor(part.shape)}
          material={materialFor(part.material)}
          position={part.position ?? ORIGIN}
          rotation={part.rotation ?? ORIGIN}
          scale={part.scale ?? NO_SCALE}
        />
      ))}
    </group>
  );
}
