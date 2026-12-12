# @cah/customization — Personalização do boneco

**Camada 1.** Somente **dados**: o desenho 3D fica em `apps/web/src/scene/avatar`.

- `catalog.ts`: expressões, chapéus, acessórios de rosto e paleta de cores (id + nome exibido).
- `skin.ts`: formato da skin (`skinSchema`), skin padrão e `parseSkin`, que valida skins recebidas pela rede.
  A foto é um data URL **PNG/JPEG/WebP** em base64 de até `MAX_FACE_IMAGE_BYTES` (SVG é recusado).
  `skinForSharing` tira a foto desligada antes de enviar; `isSameSkin` evita reenviar a mesma skin.
- `random.ts`: `starterSkin` (primeiro acesso, cor sorteada) e `randomizeSkin` (botão "Surpreenda-me").

**Camadas do rosto (RP-03):** `face.showImage`, `face.showEyes` e `face.showMouth` ligam/desligam cada camada;
chapéu e acessório se desligam com o item `none`.

**Adicionar um item:** inclua `{ id, label }` na lista do catálogo e crie o componente 3D com o mesmo `id` no front.
O tipo (`HatId`, por exemplo) é atualizado automaticamente.
