import {
  HAND_SWAP_MAX_CARDS,
  REBOOT_COST,
  handSwapRefusal,
  nextHandSwapRound,
  type CardId,
  type PhaseView,
  type PlayerId,
  type PlayerView,
  type PublicPlayer,
} from '@cah/engine';

/**
 * Funções de apresentação: leem a visão enviada pelo anfitrião e respondem
 * perguntas da interface ("sou o Czar?", "quem está na frente?").
 * Não decidem nenhuma regra: quem valida as jogadas é o anfitrião.
 */

/**
 * Papel do jogador local na rodada atual.
 * - `czar`: lê a carta preta e escolhe a vencedora;
 * - `player`: joga cartas brancas;
 * - `spectator`: entrou no meio da partida (ou caiu) e só assiste a esta rodada.
 */
export type RoundRole = 'czar' | 'player' | 'spectator';

export type PlayingPhase = Extract<PhaseView, { kind: 'playing' }>;
export type JudgingPhase = Extract<PhaseView, { kind: 'judging' }>;
export type ResultPhase = Extract<PhaseView, { kind: 'roundOver' | 'gameOver' }>;

export function roundRole(view: PlayerView): RoundRole {
  const { phase, playerId } = view;
  if (czarIdOf(phase) === playerId) return 'czar';
  if (phase.kind === 'playing')
    return phase.participants.includes(playerId) ? 'player' : 'spectator';
  return findMe(view)?.status === 'waiting' ? 'spectator' : 'player';
}

/** Czar da rodada exibida (também no resultado), ou `null` fora de uma rodada. */
export function czarIdOf(phase: PhaseView): PlayerId | null {
  switch (phase.kind) {
    case 'playing':
    case 'judging':
      return phase.czarId;
    case 'roundOver':
    case 'gameOver':
      return phase.result.czarId;
    case 'lobby':
    case 'waitingForPlayers':
      return null;
  }
}

/** Número da rodada exibida, ou `null` fora de uma rodada. */
export function roundNumberOf(phase: PhaseView): number | null {
  switch (phase.kind) {
    case 'playing':
    case 'judging':
      return phase.roundNumber;
    case 'roundOver':
    case 'gameOver':
      return phase.result.roundNumber;
    case 'lobby':
    case 'waitingForPlayers':
      return null;
  }
}

/** Prazo (relógio do anfitrião) da fase atual, se houver. */
export function deadlineOf(phase: PhaseView): number | null {
  return phase.kind === 'playing' || phase.kind === 'judging' ? phase.deadline : null;
}

/** O jogador local já jogou nesta rodada? */
export function hasSubmitted(view: PlayerView): boolean {
  return view.phase.kind === 'playing' && view.phase.submittedIds.includes(view.playerId);
}

export function findMe(view: PlayerView): PublicPlayer | undefined {
  return view.players.find((player) => player.id === view.playerId);
}

/** Nome de um jogador; quem saiu da sala aparece como "Alguém que saiu". */
export function nameOf(players: readonly PublicPlayer[], id: PlayerId): string {
  return players.find((player) => player.id === id)?.name ?? 'Alguém que saiu';
}

/** Placar em ordem de pontos; no empate, mantém a ordem dos lugares da mesa. */
export function rankPlayers(players: readonly PublicPlayer[]): readonly PublicPlayer[] {
  return [...players].sort((a, b) => b.score - a.score);
}

/** Situação da votação ("Deus Está Morto") do ponto de vista do jogador local. */
export function votingStatus(phase: JudgingPhase): string {
  if (!phase.canVote) return 'Todos estão votando na melhor resposta…';
  if (phase.yourVote !== null) return 'Voto enviado! Esperando os outros votarem…';
  return 'Vote na resposta mais engraçada (na sua não vale).';
}

export function votesLabel(votes: number): string {
  return votes === 1 ? '1 voto' : `${votes} votos`;
}

/**
 * "Reiniciar o Universo" (RC-02) está disponível agora? Precisa da regra ligada, de pontos
 * e de estar fora da sua jogada. Só serve para mostrar o botão: quem decide é o anfitrião.
 */
export function canReboot(view: PlayerView): boolean {
  const me = findMe(view);
  if (!view.settings.houseRules.rebootTheUniverse || !me || me.status !== 'active') return false;
  if (me.score < REBOOT_COST) return false;
  const { phase } = view;
  if (phase.kind === 'playing') {
    return !phase.participants.includes(view.playerId) || hasSubmitted(view);
  }
  return phase.kind === 'judging' || phase.kind === 'roundOver';
}

/** Situação do "Trocar cartas" para o jogador local. */
export interface HandSwapStatus {
  readonly canSwap: boolean;
  /** Rodada em que a próxima troca libera, se estiver esperando o intervalo. */
  readonly nextRound: number | null;
}

/**
 * "Trocar cartas" para o jogador local, ou `null` quando o botão nem deve aparecer
 * (regra desligada, fora de uma rodada ou só assistindo). Usa a mesma checagem do motor.
 */
export function handSwapStatus(view: PlayerView): HandSwapStatus | null {
  const me = findMe(view);
  const roundNumber = roundNumberOf(view.phase);
  if (!me || roundNumber === null) return null;

  const refusal = handSwapRefusal({
    settings: view.settings,
    phase: view.phase.kind,
    roundNumber,
    player: me,
  });
  if (refusal !== null && refusal !== 'swap-on-cooldown') return null;
  return {
    canSwap: refusal === null,
    nextRound:
      refusal === 'swap-on-cooldown'
        ? nextHandSwapRound(me.lastHandSwapRound, view.settings.houseRules.handSwap)
        : null,
  };
}

/** Texto do botão "Trocar cartas": quantas dá para trocar ou quando a próxima troca libera. */
export function handSwapLabel(status: HandSwapStatus): string {
  if (status.nextRound !== null) return `Trocar cartas (na rodada ${status.nextRound})`;
  return `Trocar até ${HAND_SWAP_MAX_CARDS} cartas`;
}

/** Texto do botão de jogar: avisa quantas cartas ainda faltam escolher. */
export function playButtonLabel(missing: number): string {
  if (missing <= 0) return 'Jogar';
  return missing === 1 ? 'Falta 1 carta' : `Faltam ${missing} cartas`;
}

/**
 * Marca ou desmarca uma carta, respeitando o limite da carta preta.
 * A ordem da lista é a ordem de leitura nas cartas "Escolha 2/3".
 * Com `pick` 1, tocar em outra carta troca a escolha.
 */
export function toggleCard(
  selected: readonly CardId[],
  cardId: CardId,
  pick: number,
): readonly CardId[] {
  if (selected.includes(cardId)) return selected.filter((id) => id !== cardId);
  if (selected.length < pick) return [...selected, cardId];
  return pick === 1 ? [cardId] : selected;
}
