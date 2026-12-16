/** Formato mínimo de uma face, para montar a chave (sem depender do canvas). */
type FaceLike =
  | { readonly kind: 'number'; readonly color: string; readonly value: number }
  | { readonly kind: 'skip' | 'reverse' | 'drawTwo'; readonly color: string }
  | { readonly kind: 'wild' | 'wildDrawFour' | 'deckSwap' };

/**
 * Chave da face (ex.: "pink-7", "cyan-skip", "wild"): cópias iguais do baralho têm a mesma
 * chave e, por isso, a mesma textura.
 */
export function faceKey(face: FaceLike): string {
  switch (face.kind) {
    case 'number':
      return `${face.color}-${face.value}`;
    case 'skip':
    case 'reverse':
    case 'drawTwo':
      return `${face.color}-${face.kind}`;
    case 'wild':
    case 'wildDrawFour':
    case 'deckSwap':
      return face.kind;
  }
}
