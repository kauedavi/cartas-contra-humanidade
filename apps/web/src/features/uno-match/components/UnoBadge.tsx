import type { UnoPublicPlayer } from '@cah/engine-uno';
import { StatusBadge } from '@/shared/match';

interface UnoBadgeProps {
  player: UnoPublicPlayer;
  currentId: string | null;
}

/** Situação do jogador no placar do SUN: quantas cartas tem e o que está acontecendo com ele. */
export function UnoBadge({ player, currentId }: UnoBadgeProps) {
  return (
    <>
      {player.status === 'active' && (
        <StatusBadge icon={`🂠${player.handSize}`} label={`${player.handSize} cartas`} />
      )}
      <PlayerStatus player={player} isCurrent={player.id === currentId} />
    </>
  );
}

/** Um ícone por vez, do mais importante para o menos. */
function PlayerStatus({ player, isCurrent }: { player: UnoPublicPlayer; isCurrent: boolean }) {
  if (!player.connected) return <StatusBadge icon="📴" label="Desconectado" />;
  if (player.status === 'waiting') return <StatusBadge icon="⏳" label="Entra na próxima mão" />;
  if (isCurrent) return <StatusBadge icon="▶" label="Vez dele" />;
  if (player.calledLastCard) return <StatusBadge icon="☀" label='Avisou "SUN!"' />;
  return null;
}
