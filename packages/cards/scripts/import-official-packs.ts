/**
 * Importa os pacotes oficiais traduzidos (`sources/pacotes-oficiais/*.txt`)
 * e gera um `data/<id>.json` por pacote, no formato `Deck` do motor.
 *
 * Uso: npm run cards:import  (na raiz do projeto)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { BlackCard, Deck, WhiteCard } from '@cah/engine';
import { normalizeBlack, normalizeText } from './normalize';
import { parsePackText } from './packText';

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const sourceDir = join(packageRoot, 'sources', 'pacotes-oficiais');
const dataDir = join(packageRoot, 'data');

/** Pacotes a importar: o `id` é também o nome do arquivo de origem. */
const PACKS: readonly { readonly id: string; readonly name: string }[] = [
  { id: 'caixa-vermelha', name: 'Caixa Vermelha' },
  { id: 'caixa-azul', name: 'Caixa Azul' },
  { id: 'caixa-absurda', name: 'Caixa Absurda' },
  { id: 'caixa-super', name: 'Caixa Super' },
  { id: 'brilha-no-escuro', name: 'Brilha no Escuro' },
  { id: 'bilionarios-malvados', name: 'Bilionários Malvados' },
  { id: 'pacote-ciencia-2', name: 'Ciência 2' },
  { id: 'edicao-100-anos', name: 'Edição de 100 Anos' },
  { id: 'pacote-bichano', name: 'Pacote Bichano' },
  { id: 'pacote-terror', name: 'Pacote do Terror' },
];

function toId(prefix: string, index: number): string {
  return `${prefix}-${String(index + 1).padStart(3, '0')}`;
}

function buildDeck(id: string, name: string): Deck {
  const source = parsePackText(readFileSync(join(sourceDir, `${id}.txt`), 'utf-8'));
  const black: BlackCard[] = source.black.map((raw, index) => ({
    id: toId(`${id}-b`, index),
    ...normalizeBlack(raw),
  }));
  const white: WhiteCard[] = source.white.map((raw, index) => ({
    id: toId(`${id}-w`, index),
    text: normalizeText(raw),
  }));
  return { id, name, language: 'pt-BR', black, white };
}

for (const pack of PACKS) {
  const deck = buildDeck(pack.id, pack.name);
  const outputFile = join(dataDir, `${pack.id}.json`);
  writeFileSync(outputFile, `${JSON.stringify(deck, null, 2)}\n`, 'utf-8');
  console.log(`✔ ${pack.name}: ${deck.black.length} pretas, ${deck.white.length} brancas`);
}
