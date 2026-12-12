/** Marcador canônico de lacuna dentro do texto de uma carta preta. */
export const BLANK = '___';

export type CardId = string;

/** Quantas cartas brancas uma carta preta pede ("Escolha 2", "Escolha 3"...). */
export type Pick = 1 | 2 | 3;
export const MAX_PICK = 3;

/** Carta preta: pergunta ou frase com lacuna(s). */
export interface BlackCard {
  readonly id: CardId;
  readonly text: string;
  /** Quantas cartas brancas são jogadas como resposta. */
  readonly pick: Pick;
}

/** Carta branca: resposta. */
export interface WhiteCard {
  readonly id: CardId;
  readonly text: string;
}

/** Um baralho (pacote) de cartas. Permite ativar pacotes extras no futuro. */
export interface Deck {
  readonly id: string;
  readonly name: string;
  readonly language: string;
  readonly black: readonly BlackCard[];
  readonly white: readonly WhiteCard[];
}

/** Um trecho da frase montada; `fromAnswer` indica texto vindo de carta branca. */
export interface FilledSegment {
  readonly text: string;
  readonly fromAnswer: boolean;
}

/**
 * Monta a frase final de uma carta preta com as respostas, em ordem.
 * Cartas sem lacuna (perguntas) recebem a(s) resposta(s) no final.
 * Retorna segmentos para a interface destacar o texto das respostas.
 */
export function fillBlackCard(
  black: BlackCard,
  answers: readonly WhiteCard[],
): readonly FilledSegment[] {
  const parts = black.text.split(BLANK);
  const blankCount = parts.length - 1;
  const answerTexts = answers.map((answer) => stripFinalPeriod(answer.text));

  if (blankCount === 0) {
    // Pergunta: "Pergunta? Resposta" ou, com 2 respostas, "Pergunta? A e B".
    const answerSegments = answerTexts.flatMap((text, index) => [
      ...(index > 0 ? [{ text: ' e ', fromAnswer: false }] : []),
      { text, fromAnswer: true },
    ]);
    return [{ text: `${black.text} `, fromAnswer: false }, ...answerSegments];
  }

  return parts.flatMap((part, index) => {
    const segments: FilledSegment[] = [];
    if (part !== '') segments.push({ text: part, fromAnswer: false });
    const answer = answerTexts[index];
    if (index < blankCount)
      segments.push({ text: answer ?? BLANK, fromAnswer: answer !== undefined });
    return segments;
  });
}

function stripFinalPeriod(text: string): string {
  return text.endsWith('.') ? text.slice(0, -1) : text;
}
