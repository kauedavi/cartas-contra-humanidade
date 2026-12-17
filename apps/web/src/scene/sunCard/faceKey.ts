/** Formato mínimo de uma face, para montar a chave (sem depender do canvas). */
type FaceLike =
  | { readonly kind: 'number'; readonly color: string; readonly value: number }
  | { readonly kind: string; readonly color: string }
  | { readonly kind: string };

/**
 * Chave da face (ex.: "pink-7", "cyan-skip", "purple-satellite", "wild"): cópias iguais do
 * baralho têm a mesma chave e, por isso, a mesma textura.
 */
export function faceKey(face: FaceLike): string {
  if ('value' in face) return `${face.color}-${face.value}`;
  if ('color' in face) return `${face.color}-${face.kind}`;
  return face.kind;
}
