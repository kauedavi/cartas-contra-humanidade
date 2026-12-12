import { BODY_COLORS, EXPRESSIONS, FACE_ACCESSORIES, HATS } from './catalog';
import { DEFAULT_SKIN, type Skin } from './skin';

/** Número aleatório em [0, 1) (ex.: `Math.random`), recebido de fora para dar para testar. */
export type RandomNumber = () => number;

function pick<const Items extends readonly [unknown, ...unknown[]]>(
  items: Items,
  random: RandomNumber,
): Items[number] {
  return items[Math.floor(random() * items.length)] ?? items[0];
}

/** Skin de quem joga pela primeira vez: a padrão, numa cor sorteada (para ninguém ficar igual). */
export function starterSkin(random: RandomNumber): Skin {
  return { ...DEFAULT_SKIN, bodyColor: pick(BODY_COLORS, random) };
}

/** Botão "Surpreenda-me" do editor: sorteia cor, chapéu, acessório e expressão (mantém a foto). */
export function randomizeSkin(skin: Skin, random: RandomNumber): Skin {
  return {
    ...skin,
    bodyColor: pick(BODY_COLORS, random),
    hat: pick(HATS, random).id,
    faceAccessory: pick(FACE_ACCESSORIES, random).id,
    face: { ...skin.face, defaultExpression: pick(EXPRESSIONS, random).id },
  };
}
