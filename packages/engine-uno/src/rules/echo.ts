import type { UnoCard, UnoCardKind } from '../cards';

/**
 * Efeitos que o Eco não repete (seção 2.7.2): a Troca de Deck e o Buraco Negro (fortes demais),
 * o Apagão Solar (a cor do Eco fica à vista, então não há segredo a guardar) e as respostas ao
 * acúmulo (o Eco nunca é jogado com acúmulo pendente, então elas não fariam nada). Números e o
 * Coringa não têm efeito para repetir.
 */
const NOT_ECHOED: ReadonlySet<UnoCardKind> = new Set([
  'number',
  'wild',
  'deckSwap',
  'blackHole',
  'solarBlackout',
  'reflect',
  'deflect',
  'nullify',
  'doubler',
]);

/** O efeito que um Eco repete quando vem depois de um efeito `kind` (`null` = nada). */
export function echoableKind(kind: UnoCardKind | null): UnoCardKind | null {
  return kind === null || NOT_ECHOED.has(kind) ? null : kind;
}

/**
 * O efeito de cada carta da jogada, na ordem: o da própria carta ou, no Eco, o da carta anterior
 * da jogada (o primeiro Eco repete o topo, `topEffect`). `null` = sem efeito. A interface usa a
 * mesma função para saber se o Eco vai pedir alvo.
 */
export function playEffectKinds(
  cards: readonly UnoCard[],
  topEffect: UnoCardKind | null,
): readonly (UnoCardKind | null)[] {
  const kinds: (UnoCardKind | null)[] = [];
  let previous = echoableKind(topEffect);
  for (const card of cards) {
    const kind = card.kind === 'echo' ? previous : card.kind;
    kinds.push(kind);
    previous = echoableKind(kind);
  }
  return kinds;
}
