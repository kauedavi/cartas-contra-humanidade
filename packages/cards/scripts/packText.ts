/** Cartas lidas de um arquivo de pacote, ainda sem normalizar. */
export interface PackText {
  readonly black: readonly string[];
  readonly white: readonly string[];
}

type Section = keyof PackText;

/** Qual seção um cabeçalho abre, ou `null` se a linha não é um cabeçalho. */
function sectionOf(line: string): Section | null {
  if (line === '# pretas') return 'black';
  if (line === '# brancas') return 'white';
  return null;
}

/**
 * Lê o formato dos pacotes traduzidos: uma carta por linha, divididas pelos
 * cabeçalhos `# pretas` e `# brancas`. Linhas vazias são ignoradas.
 */
export function parsePackText(content: string): PackText {
  const cards: Record<Section, string[]> = { black: [], white: [] };
  let section: Section | null = null;

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line === '') continue;
    const header = sectionOf(line);
    if (header) {
      section = header;
      continue;
    }
    if (!section) throw new Error(`Carta fora de uma seção (# pretas / # brancas): "${line}"`);
    cards[section].push(line);
  }
  return cards;
}
