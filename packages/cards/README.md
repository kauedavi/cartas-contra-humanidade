# @cah/cards — Baralhos

**Camada 1.** Dados das cartas, prontos para o motor.

```
sources/   CSVs originais, intocados (com README da origem e licença)
scripts/   importação: parser CSV + normalização (encoding, espaços, lacunas, "Escolha N")
data/      JSON gerado — NÃO edite à mão
src/       exporta os baralhos (BR_BASE_DECK, DECKS) + teste de integridade
```

**Corrigir ou adicionar cartas:** edite a fonte e rode `npm run cards:import` na raiz. Depois, `npm test`.
**Novo baralho:** crie a pasta em `sources/`, um script de importação e registre-o em `DECKS` (`src/index.ts`).
