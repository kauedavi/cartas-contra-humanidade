import type { EmoteId, Skin } from '@cah/customization';
import type { GameSettings, PlayerId } from '@cah/engine';
import type { UnoSettings } from '@cah/engine-uno';
import type { JoinRejection } from './messages';
import type { GameKind, GameView, IntentError, PlayerIntent } from './schemas/games';
import type { Presence } from './schemas/presence';
import type { ChatMessage, EmoteAim } from './schemas/social';

/**
 * Contrato entre a "sessão" (rede + anfitrião) e a interface.
 *
 * A interface usa sempre `GameSession`, sem saber se a partida roda no próprio
 * navegador (anfitrião) ou em outro (jogador conectado). Funciona direto com o
 * `useSyncExternalStore` do React: `subscribe` + `getSnapshot`.
 */

export type SessionStatus =
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  /** O anfitrião recusou a entrada (veja `rejection`). */
  | 'rejected'
  /** Sessão encerrada (veja `closeReason`). */
  | 'closed';

export type SessionCloseReason =
  | 'room-not-found'
  /** Sem acesso ao servidor que apresenta os navegadores (internet, firewall). */
  | 'server-unreachable'
  /** A sala existe, mas a rede não deixou abrir a conexão direta com o anfitrião. */
  | 'host-unreachable'
  | 'connection-lost'
  | 'left'
  | 'unsupported';

/** Foto imutável da sessão. Um objeto novo é criado a cada mudança. */
export interface SessionSnapshot {
  readonly status: SessionStatus;
  readonly playerId: PlayerId;
  readonly roomCode: string;
  readonly isHost: boolean;
  /** Jogador que é o anfitrião da sala (`null` enquanto o anfitrião não respondeu). */
  readonly hostId: PlayerId | null;
  readonly view: GameView | null;
  /** Aparência de cada jogador que já enviou a sua (quem não enviou usa uma padrão). */
  readonly skins: Readonly<Record<PlayerId, Skin>>;
  /**
   * Diferença entre o relógio do anfitrião e o local (ms).
   * Prazo no relógio local = `deadline - clockOffsetMs`.
   */
  readonly clockOffsetMs: number;
  /** Última jogada recusada (limpa na próxima tentativa). */
  readonly lastError: IntentError | null;
  readonly rejection: JoinRejection | null;
  readonly closeReason: SessionCloseReason | null;
}

/**
 * Resultado de enviar uma mensagem do chat ou um emote:
 * `empty` = texto vazio; `too-fast` = passou do limite de frequência (RE-06);
 * `offline` = sem conexão com o anfitrião agora.
 */
export type SocialSendResult = 'sent' | 'empty' | 'too-fast' | 'offline';

/** Um jogador fez um emote (o próprio jogador também recebe o seu, vindo do anfitrião). */
export interface EmoteEvent {
  readonly playerId: PlayerId;
  readonly emote: EmoteId;
  /** Para onde o emote foi mirado. */
  readonly aim: EmoteAim;
}

export interface GameSession {
  getSnapshot(): SessionSnapshot;
  subscribe(listener: () => void): () => void;
  /** Envia uma jogada (jogar cartas, revelar, escolher). */
  send(intent: PlayerIntent): void;
  /** Troca a aparência do próprio boneco (os outros jogadores recebem a nova). */
  setSkin(skin: Skin): void;
  /** Atualiza a própria presença (olhar e cartas); os outros recebem. */
  setPresence(presence: Presence): void;
  /**
   * Presença dos jogadores (a do próprio jogador pode não estar). Muda muitas vezes por segundo,
   * por isso não avisa o `subscribe` (não re-renderiza a interface): a cena 3D lê a cada quadro.
   */
  readPresence(): Readonly<Record<PlayerId, Presence>>;
  /** Envia uma mensagem no chat (RE-05). */
  sendChat(text: string): SocialSendResult;
  /** Faz um emote (RE-01), mirado em `aim` (o boneco vira o corpo e o gesto para lá). */
  sendEmote(emote: EmoteId, aim: EmoteAim): SocialSendResult;
  /**
   * Últimas mensagens do chat, das mais antigas para as mais novas (lista nova a cada mudança).
   * Fica fora do `getSnapshot` para uma mensagem não re-renderizar a partida inteira:
   * use com `subscribeChat`.
   */
  getChat(): readonly ChatMessage[];
  subscribeChat(listener: () => void): () => void;
  /** Avisa a cada emote de qualquer jogador. Devolve a função que cancela o aviso. */
  onEmote(listener: (event: EmoteEvent) => void): () => void;
  /** Sai da sala. No anfitrião, fecha a sala para todos. */
  leave(): void;
}

/**
 * Comandos que só o anfitrião pode dar. `updateSettings` diz o jogo das regras: o anfitrião
 * recusa (`wrong-game`) regras de um jogo que a sala não está rodando.
 */
export type HostCommand =
  | { readonly type: 'startGame' }
  | { readonly type: 'updateSettings'; readonly game: 'cah'; readonly settings: GameSettings }
  | { readonly type: 'updateSettings'; readonly game: 'uno'; readonly settings: UnoSettings }
  | { readonly type: 'resetToLobby' }
  /** Troca o jogo da sala (só no lobby; os jogadores continuam). */
  | { readonly type: 'selectGame'; readonly game: GameKind }
  | { readonly type: 'kick'; readonly playerId: PlayerId }
  | DevCommand;

/**
 * Ferramentas de teste da sala de admin. O anfitrião só as aceita numa sala criada com
 * `devTools` ligado; numa sala normal, são ignoradas.
 * - `grantCard`: o jogador "compra" esta carta (CAH: carta branca; SUN: uma cópia com a mesma face);
 * - `stackBlackCard`: no CAH, esta carta preta é a pergunta da próxima rodada.
 */
export type DevCommand =
  | { readonly type: 'grantCard'; readonly playerId: PlayerId; readonly cardId: string }
  | { readonly type: 'stackBlackCard'; readonly cardId: string };

const DEV_COMMAND_TYPES: readonly HostCommand['type'][] = ['grantCard', 'stackBlackCard'];

/** O comando é uma ferramenta de teste (só vale na sala de admin)? */
export function isDevCommand(command: HostCommand): command is DevCommand {
  return DEV_COMMAND_TYPES.includes(command.type);
}

export interface HostSession extends GameSession {
  command(command: HostCommand): void;
}

export function isHostSession(session: GameSession): session is HostSession {
  return 'command' in session;
}
