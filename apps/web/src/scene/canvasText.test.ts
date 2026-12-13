import { describe, expect, it } from 'vitest';
import { clampLines, fitText, wrapText } from './canvasText';

/** Medidor falso: cada caractere ocupa 1 unidade vezes o tamanho da fonte / 10. */
const measureAt = (fontSize: number) => (text: string) => (text.length * fontSize) / 10;
const oneUnitPerChar = measureAt(10);

describe('wrapText', () => {
  it('quebra nas palavras quando a linha passa da largura', () => {
    expect(wrapText('um dois tres quatro', 8, oneUnitPerChar)).toEqual([
      'um dois',
      'tres',
      'quatro',
    ]);
  });

  it('respeita as quebras de linha do próprio texto', () => {
    expect(wrapText('1) sim\n2) não', 50, oneUnitPerChar)).toEqual(['1) sim', '2) não']);
  });

  it('deixa sozinha uma palavra maior que a linha', () => {
    expect(wrapText('a anticonstitucionalissimamente b', 5, oneUnitPerChar)).toEqual([
      'a',
      'anticonstitucionalissimamente',
      'b',
    ]);
  });

  it('ignora espaços repetidos', () => {
    expect(wrapText('  oi   tudo  bem ', 50, oneUnitPerChar)).toEqual(['oi tudo bem']);
  });
});

describe('fitText', () => {
  const sizes = { maxFontSize: 40, minFontSize: 10, lineHeight: 1 };

  it('usa a maior fonte quando o texto é curto', () => {
    expect(fitText('oi', { width: 100, height: 100 }, sizes, measureAt).fontSize).toBe(40);
  });

  it('diminui a fonte até o texto caber na altura', () => {
    const text = 'uma frase bem comprida que precisa de várias linhas para caber';
    const fitted = fitText(text, { width: 100, height: 100 }, sizes, measureAt);
    expect(fitted.fontSize).toBeLessThan(40);
    expect(fitted.lines.length * fitted.fontSize).toBeLessThanOrEqual(100);
  });

  it('fica no tamanho mínimo quando nada cabe', () => {
    const fitted = fitText('a '.repeat(500), { width: 10, height: 10 }, sizes, measureAt);
    expect(fitted.fontSize).toBe(10);
  });
});

describe('clampLines', () => {
  it('não mexe no texto que cabe', () => {
    expect(clampLines('oi gente', 100, 2, oneUnitPerChar)).toEqual(['oi gente']);
  });

  it('corta as linhas que sobram e termina com reticências', () => {
    const lines = clampLines('um dois três quatro cinco seis sete', 10, 2, oneUnitPerChar);
    expect(lines).toHaveLength(2);
    expect(lines[1]?.endsWith('…')).toBe(true);
    for (const line of lines) expect(oneUnitPerChar(line)).toBeLessThanOrEqual(10);
  });
});
