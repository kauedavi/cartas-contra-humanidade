import type { PlayerView, PublicPlayer } from '@cah/engine';
import { StatusBadge } from '@/shared/match';
import { czarIdOf } from '../matchView';

interface RoundBadgeProps {
  view: PlayerView;
  player: PublicPlayer;
}

/** Situação do jogador na rodada do CAH (um ícone por vez, do mais importante para o menos). */
export function RoundBadge({ view, player }: RoundBadgeProps) {
  const { phase } = view;
  if (!player.connected) return <StatusBadge icon="📴" label="Desconectado" />;
  if (player.status === 'waiting') {
    return <StatusBadge icon="⏳" label="Entra na próxima rodada" />;
  }
  if (player.id === czarIdOf(phase)) return <StatusBadge icon="👑" label="Czar desta rodada" />;
  if (phase.kind === 'playing' && phase.submittedIds.includes(player.id)) {
    return <StatusBadge icon="✅" label="Já jogou" />;
  }
  if (phase.kind === 'judging' && phase.votedIds.includes(player.id)) {
    return <StatusBadge icon="🗳️" label="Já votou" />;
  }
  return null;
}
