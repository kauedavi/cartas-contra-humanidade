/**
 * Importa as cartas em português do repositório pentalpha/Cards-Against-Humanity-BR
 * e gera `data/br-base.json` no formato `Deck` do motor.
 *
 * Uso: npm run cards:import  (na raiz do projeto)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { BlackCard, Deck, WhiteCard } from '@cah/engine';
import { parseCsv } from './csv';
import { normalizeBlack, normalizeText } from './normalize';

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const sourceDir = join(packageRoot, 'sources', 'pentalpha-br');
const outputFile = join(packageRoot, 'data', 'br-base.json');

/** Lê a coluna em português (2ª coluna), ignorando o cabeçalho e linhas vazias. */
function readPortugueseColumn(fileName: string): string[] {
  const rows = parseCsv(readFileSync(join(sourceDir, fileName), 'utf-8'));
  return rows
    .slice(1)
    .map((row) => row[1]?.trim() ?? '')
    .filter((text) => text !== '');
}

function toId(prefix: string, index: number): string {
  return `${prefix}-${String(index + 1).padStart(3, '0')}`;
}

function buildDeck(): Deck {
  const black: BlackCard[] = readPortugueseColumn('black-cards-pt-br.csv').map((raw, index) => ({
    id: toId('br-b', index),
    ...normalizeBlack(raw),
  }));

  const white: WhiteCard[] = readPortugueseColumn('white-cards-pt-br.csv').map((raw, index) => ({
    id: toId('br-w', index),
    text: normalizeText(raw),
  }));

  return { id: 'br-base', name: 'Base Brasileira', language: 'pt-BR', black, white };
}

const deck = buildDeck();
writeFileSync(outputFile, `${JSON.stringify(deck, null, 2)}\n`, 'utf-8');

const multiPick = deck.black.filter((card) => card.pick > 1).length;
console.log(
  `✔ ${outputFile}\n  ${deck.black.length} pretas (${multiPick} pedem 2+ respostas), ${deck.white.length} brancas`,
);
