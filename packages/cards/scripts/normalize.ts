import { BLANK, MAX_PICK, type Pick } from '@cah/engine';

/** Cria uma regex global para um caractere a partir do seu código Unicode. */
const charPattern = (code: number) => new RegExp(String.fromCharCode(code), 'g');

/** Correções de caracteres que vieram quebrados nas fontes originais. */
const CHARACTER_FIXES: readonly (readonly [RegExp, string])[] = [
  [charPattern(0x201a), 'é'], // vírgula baixa usada no lugar de "é" por erro de encoding
  [charPattern(0x00a0), ' '], // espaço não separável
  [charPattern(0xfeff), ''], // BOM
];

/** Marcador "(2)" ou "(3)" no fim da carta: quantas respostas ela pede. */
const PICK_MARKER = /\(([23])\)\s*$/;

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
  const markedPick = Number(PICK_MARKER.exec(raw.trim())?.[1] ?? 0);
  const text = normalizeText(raw.trim().replace(PICK_MARKER, ''));
  const blanks = text.split(BLANK).length - 1;

  if (blanks > MAX_PICK) throw new Error(`Carta preta com mais de ${MAX_PICK} lacunas: "${raw}"`);
  // O marcador só faz sentido em perguntas (0 lacunas) ou se bater com o número de lacunas.
  if (markedPick > 0 && blanks !== 0 && blanks !== markedPick) {
    throw new Error(
      `Carta preta inconsistente (marcador "(${markedPick})" x ${blanks} lacunas): "${raw}"`,
    );
  }

  // Com lacunas, o número de respostas = número de lacunas. Sem lacunas, vale o marcador.
  const pick = (blanks > 0 ? blanks : Math.max(markedPick, 1)) as Pick;
  return { text, pick };
}
