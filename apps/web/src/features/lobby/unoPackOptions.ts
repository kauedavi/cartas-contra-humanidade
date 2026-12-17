import {
  UNO_PACKS,
  UNO_PACK_ACTION_KINDS,
  UNO_PACK_WILD_KINDS,
  packSize,
  type UnoPackId,
  type UnoPacks,
} from '@cah/engine-uno';
import { KIND_NAME } from '@/shared/text/sunCards';

/** Textos de cada pacote de cartas do SUN (seção 2.7 do plano). */
export const UNO_PACK_TEXT: Readonly<
  Record<UnoPackId, { name: string; icon: string; identity: string; tagline: string }>
> = {
  eclipse: {
    name: 'Eclipse',
    icon: '🌑',
    identity: 'Estratégia: defesa, roubo e ataque com alvo.',
    tagline: 'Ninguém está seguro, nem quem joga o +4.',
  },
  supernova: {
    name: 'Supernova',
    icon: '💥',
    identity: 'Exagero: compras enormes e efeitos em todos.',
    tagline: 'Explodiu. Todo mundo compra.',
  },
  orbit: {
    name: 'Órbita',
    icon: '🪐',
    identity: 'Efeitos que ficam na mesa por várias vezes.',
    tagline: 'Algumas cartas não vão embora.',
  },
};

export interface UnoPackOption {
  readonly id: UnoPackId;
  readonly isIncluded: boolean;
  /** Quantas cartas o pacote soma ao baralho. */
  readonly cardCount: number;
  /** Os nomes das cartas do pacote (dica ao passar o mouse). */
  readonly cardNames: string;
}

/** Os três pacotes, na ordem do plano, com o que cada um soma. */
export function unoPackOptions(packs: UnoPacks): readonly UnoPackOption[] {
  return UNO_PACKS.map((id) => ({
    id,
    isIncluded: packs[id],
    cardCount: packSize(id),
    cardNames: [...UNO_PACK_ACTION_KINDS[id], ...UNO_PACK_WILD_KINDS[id]]
      .map((kind) => KIND_NAME[kind])
      .join(', '),
  }));
}
