# @cah/customization — Personalização do boneco

**Camada 1.** Somente **dados**: o desenho 3D fica em `apps/web/src/features/avatar` (etapa 5).

- `catalog.ts`: expressões, chapéus, acessórios de rosto e paleta de cores (id + nome exibido).
- `skin.ts`: formato da skin (`skinSchema`), skin padrão e `parseSkin`, que valida skins recebidas pela rede.

**Adicionar um item:** inclua `{ id, label }` na lista do catálogo e crie o componente 3D com o mesmo `id` no front.
O tipo (`HatId`, por exemplo) é atualizado automaticamente.
