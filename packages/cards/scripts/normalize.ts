import { BLANK, MAX_PICK, type Pick } from '@cah/engine';

/** Cria uma regex global para um caractere a partir do seu código Unicode. */
const charPattern = (code: number) => new RegExp(String.fromCharCode(code), 'g');

/** Correções de caracteres que vieram quebrados nas fontes originais. */
const CHARACTER_FIXES: readonly (readonly [RegExp, string])[] = [
  [charPattern(0x201a), 'é'], // vírgula baixa usada no lugar de "é" por erro de encoding
  [charPattern(0x00a0), ' '], // espaço não separável
  [charPattern(0xfeff), ''], // BOM
];

const PICK_TWO_MARKER = /\(2\)\s*$/;

export interface NormalizedBlack {
  readonly text: string;
  readonly pick: Pick;
}

/** Limpa o texto de qualquer carta: encoding, espaços e pontuação. */
export function normalizeText(raw: string): string {
  let text = raw;
  for (const [pattern, replacement] of CHARACTER_FIXES) text = text.replace(pattern, replacement);
  return text
    .replace(/_{2,}/g, BLANK) // lacunas de qualquer tamanho viram "___"
    .replace(/\s+/g, ' ') // espaços múltiplos viram um só
    .replace(/\s+([.,:;!?])/g, '$1') // sem espaço antes de pontuação
    .trim();
}

/** Normaliza uma carta preta e descobre quantas respostas ela pede. */
export function normalizeBlack(raw: string): NormalizedBlack {
  const markedAsPickTwo = PICK_TWO_MARKER.test(raw.trim());
  const text = normalizeText(raw.trim().replace(PICK_TWO_MARKER, ''));
  const blanks = text.split(BLANK).length - 1;

  if (blanks > MAX_PICK) throw new Error(`Carta preta com mais de ${MAX_PICK} lacunas: "${raw}"`);
  // O marcador "(2)" só faz sentido em perguntas (0 lacunas) ou em cartas com 2 lacunas.
  if (markedAsPickTwo && blanks !== 0 && blanks !== 2) {
    throw new Error(`Carta preta inconsistente (marcador "(2)" x ${blanks} lacunas): "${raw}"`);
  }

  // Com lacunas, o número de respostas = número de lacunas. Sem lacunas, vale o marcador.
  const pick = (blanks > 0 ? blanks : markedAsPickTwo ? 2 : 1) as Pick;
  return { text, pick };
}
