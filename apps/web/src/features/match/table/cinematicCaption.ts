import type { PlayerId, PlayerView } from '@cah/engine';
import { czarIdOf, nameOf, roundNumberOf } from '../matchView';
import type { Cinematic } from './cinematics';

/** Legenda de uma cena de cinema: um título grande e uma linha de apoio. */
export interface CinematicCaption {
  readonly title: string;
  readonly subtitle: string | null;
}

/** O que dizer na tela durante cada cena, do ponto de vista de quem está olhando. */
export function captionFor(cinematic: Cinematic, view: PlayerView): CinematicCaption {
  const czarId = czarIdOf(view.phase);
  const isCzar = czarId === view.playerId;
  const round = roundNumberOf(view.phase);

  switch (cinematic.kind) {
    case 'opening':
      return { title: 'Que comecem os jogos!', subtitle: czarLine(view, czarId, round) };
    case 'blackCard':
      return { title: 'Carta da rodada', subtitle: czarLine(view, czarId, round) };
    case 'answers':
      if (view.phase.kind === 'judging' && view.phase.czarId === null) {
        return { title: 'Hora da votação', subtitle: votingHint(view.phase.canVote) };
      }
      return isCzar
        ? { title: 'Qual é a mais engraçada?', subtitle: czarJudgingHint(view) }
        : {
            title: 'Hora do julgamento',
            subtitle: czarId
              ? `${nameOf(view.players, czarId)} está escolhendo a melhor resposta.`
              : null,
          };
    case 'winner':
      return {
        title: winnerTitle(view, cinematic.focusPlayerId, 'ganhou a rodada!'),
        subtitle: '+1 ponto',
      };
    case 'victory':
      return {
        title: winnerTitle(view, cinematic.focusPlayerId, 'venceu a partida!'),
        subtitle: 'Fim de jogo',
      };
  }
}

function czarLine(view: PlayerView, czarId: PlayerId | null, round: number | null): string | null {
  if (!czarId) return null;
  const czar = czarId === view.playerId ? 'você é o Czar' : `Czar: ${nameOf(view.players, czarId)}`;
  return round === null ? czar : `Rodada ${round} · ${czar}`;
}

function czarJudgingHint(view: PlayerView): string {
  const { phase } = view;
  const hasHidden = phase.kind === 'judging' && phase.revealedCount < phase.answers.length;
  return hasHidden
    ? 'Clique nas cartas viradas para revelar as respostas.'
    : 'Clique na sua favorita e confirme no painel.';
}

function votingHint(canVote: boolean): string {
  return canVote
    ? 'Clique na sua favorita (menos a sua) e confirme no painel.'
    : 'Todos estão votando na melhor resposta.';
}

function winnerTitle(view: PlayerView, winnerId: PlayerId | null, text: string): string {
  if (winnerId === view.playerId) return `Você ${text}`;
  return winnerId ? `${nameOf(view.players, winnerId)} ${text}` : text;
}
