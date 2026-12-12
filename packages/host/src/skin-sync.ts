import { isSameSkin, skinForSharing, type Skin } from '@cah/customization';
import type { PlayerId } from '@cah/engine';
import type { PeerId } from '@cah/net';
import type { HostMessage } from '@cah/protocol';

interface SkinSyncDeps {
  send(peer: PeerId, message: HostMessage): void;
  /** Jogadores com conexão ativa. */
  attached(): readonly (readonly [PlayerId, PeerId])[];
  /** Chamado quando a lista de skins muda (para atualizar a sessão do anfitrião). */
  onChange(): void;
}

/**
 * Guarda a aparência de cada jogador e a distribui (RP-07).
 * As skins não fazem parte das regras: ficam fora do motor e vão em mensagens próprias,
 * enviadas só quando mudam (a foto não viaja a cada jogada).
 */
export function createSkinSync(deps: SkinSyncDeps) {
  let skins: Readonly<Record<PlayerId, Skin>> = {};

  return {
    /** Skins atuais, por jogador (objeto novo a cada mudança). */
    all: () => skins,

    /** Atualiza a skin do jogador e avisa todos os conectados. Skin repetida é ignorada. */
    update(playerId: PlayerId, skin: Skin): void {
      const shared = skinForSharing(skin);
      const current = skins[playerId];
      if (current && isSameSkin(current, shared)) return;
      skins = { ...skins, [playerId]: shared };
      for (const [, peer] of deps.attached()) {
        deps.send(peer, { type: 'skin', playerId, skin: shared });
      }
      deps.onChange();
    },

    /** Envia todas as skins conhecidas para quem acabou de (re)entrar. */
    sendAllTo(peer: PeerId): void {
      for (const [playerId, skin] of Object.entries(skins)) {
        deps.send(peer, { type: 'skin', playerId, skin });
      }
    },

    /** O jogador saiu da sala: a skin dele não é mais necessária. */
    forget(playerId: PlayerId): void {
      if (!(playerId in skins)) return;
      skins = Object.fromEntries(Object.entries(skins).filter(([id]) => id !== playerId));
      deps.onChange();
    },
  };
}
