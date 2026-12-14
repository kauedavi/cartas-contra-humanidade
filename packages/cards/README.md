# @cah/cards — Baralhos

**Camada 1.** Dados das cartas, prontos para o motor.

```
sources/   CSVs originais, intocados (com README da origem e licença)
scripts/   importação: parser CSV + normalização (encoding, espaços, lacunas, "Escolha N")
data/      JSON gerado — NÃO edite à mão
src/       exporta os baralhos (BR_BASE_DECK, OFFICIAL_PACKS, DECKS) + teste de integridade
```

**Corrigir ou adicionar cartas:** edite a fonte e rode `npm run cards:import` na raiz. Depois, `npm test`.
**Novo baralho:** crie a pasta em `sources/`, um script de importação e registre-o em `DECKS` (`src/index.ts`).

**Pacotes oficiais traduzidos:** um `.txt` por pacote em `sources/pacotes-oficiais/` (formato no README de lá).
Para um pacote novo, crie o arquivo, adicione-o em `PACKS` (`scripts/import-official-packs.ts`) e em `OFFICIAL_PACKS`.

Todos os pacotes aparecem nas configurações da sala, em **Pacotes**, marcados por padrão. O anfitrião escolhe quais entram;
o motor exige que os escolhidos somem pelo menos 1 carta preta e `MIN_WHITE_CARDS` brancas.
