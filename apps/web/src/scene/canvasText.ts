/**
 * Quebra de texto para desenhar em `<canvas>` (as cartas 3D usam o canvas como textura).
 * A medição entra como parâmetro: assim a lógica é testável sem navegador.
 */

/** Mede a largura de um trecho de texto no tamanho de fonte atual. */
export type MeasureText = (text: string) => number;

/**
 * Quebra o texto em linhas que caibam em `maxWidth`.
 * Respeita quebras de linha do próprio texto (`\n`). Uma palavra maior que a linha
 * fica sozinha na linha (é melhor passar um pouco da borda do que sumir com ela).
 */
export function wrapText(text: string, maxWidth: number, measure: MeasureText): string[] {
  return text.split('\n').flatMap((paragraph) => wrapParagraph(paragraph, maxWidth, measure));
}

function wrapParagraph(paragraph: string, maxWidth: number, measure: MeasureText): string[] {
  const words = paragraph.split(/\s+/).filter((word) => word.length > 0);
  if (words.length === 0) return [''];

  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (current && measure(candidate) > maxWidth) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  lines.push(current);
  return lines;
}

export interface FittedText {
  readonly fontSize: number;
  readonly lines: readonly string[];
}

/**
 * Escolhe o maior tamanho de fonte (de `maxFontSize` até `minFontSize`) com o qual o texto
 * cabe na caixa. Se nem o menor couber, devolve o menor mesmo.
 * `measureAt(size)` devolve um medidor para aquele tamanho.
 */
export function fitText(
  text: string,
  box: { readonly width: number; readonly height: number },
  sizes: {
    readonly maxFontSize: number;
    readonly minFontSize: number;
    readonly lineHeight: number;
  },
  measureAt: (fontSize: number) => MeasureText,
): FittedText {
  const { maxFontSize, minFontSize, lineHeight } = sizes;
  for (let fontSize = maxFontSize; fontSize > minFontSize; fontSize -= 2) {
    const lines = wrapText(text, box.width, measureAt(fontSize));
    if (lines.length * fontSize * lineHeight <= box.height) return { fontSize, lines };
  }
  return { fontSize: minFontSize, lines: wrapText(text, box.width, measureAt(minFontSize)) };
}

/**
 * Quebra o texto em no máximo `maxLines` linhas. Se sobrar texto, a última linha termina
 * em "…" (encurtada até caber).
 */
export function clampLines(
  text: string,
  maxWidth: number,
  maxLines: number,
  measure: MeasureText,
): string[] {
  const lines = wrapText(text, maxWidth, measure);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  let last = `${kept[maxLines - 1] ?? ''}…`;
  while (last.length > 1 && measure(last) > maxWidth) last = `${last.slice(0, -2)}…`;
  kept[maxLines - 1] = last;
  return kept;
}
