/** Nome de um jogador pelo id (vale para os dois jogos). Quem saiu da sala vira "Alguém que saiu". */
export function nameOf(players: readonly { id: string; name: string }[], id: string): string {
  return players.find((player) => player.id === id)?.name ?? 'Alguém que saiu';
}
