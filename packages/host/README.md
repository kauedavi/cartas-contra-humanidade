# @cah/host — O "servidor" do anfitrião

**Camada 2.** Roda no navegador de quem criou a sala e é a autoridade da partida.

Fluxo: `net` recebe → `protocol` valida → `engine` aplica → `host` envia a **visão filtrada** de cada jogador.

Etapa 2: lobby, entrada no meio da partida, reconexão, tempo-limite, limite de spam.
Etapa 8: migração de anfitrião ("Assumir controle").
