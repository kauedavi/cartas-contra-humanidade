import type { CzarRotation, GameError } from '@cah/engine';
import type { JoinRejection, SessionCloseReason } from '@cah/protocol';

/** Textos exibidos ao jogador. Um `Record` obriga a ter texto para todo código. */

export const REJECTION_TEXT: Record<JoinRejection, string> = {
  'version-mismatch':
    'Sua versão do jogo é diferente da do anfitrião. Atualizem a página (Ctrl + F5) e tentem de novo.',
  'bad-token': 'Não foi possível confirmar sua identidade. Tente entrar com outro nome.',
  'room-full': 'A sala está cheia (máximo de 10 jogadores).',
  'name-taken': 'Já tem alguém com esse nome na sala. Escolha outro.',
  'invalid-name': 'Nome inválido. Use de 1 a 20 caracteres.',
  'invalid-identity': 'Não foi possível entrar na sala. Tente de novo.',
  kicked: 'Você foi removido da sala pelo anfitrião.',
  replaced: 'Você abriu o jogo em outra aba. Esta aba foi desconectada.',
};

export const CLOSE_TEXT: Record<SessionCloseReason, string> = {
  'room-not-found': 'Sala não encontrada. Confira o código ou peça um novo link.',
  'connection-lost': 'A conexão com a sala foi perdida.',
  left: 'Você saiu da sala.',
  unsupported:
    'Seu navegador não suporta o jogo (WebRTC). Use Chrome, Edge ou Firefox atualizados.',
};

export const CZAR_ROTATION_TEXT: Record<CzarRotation, string> = {
  clockwise: 'Sentido horário',
  counterclockwise: 'Sentido anti-horário',
  roundWinner: 'Vencedor da rodada',
  random: 'Aleatória',
};

export const GAME_ERROR_TEXT: Record<GameError, string> = {
  'wrong-phase': 'Agora não é o momento para isso.',
  'player-not-found': 'Jogador não encontrado.',
  'player-exists': 'Esse jogador já está na sala.',
  'room-full': 'A sala está cheia.',
  'invalid-name': 'Nome inválido.',
  'name-taken': 'Nome já usado.',
  'not-enough-players': 'São necessários pelo menos 3 jogadores conectados.',
  'invalid-settings': 'Configuração inválida.',
  'not-a-participant': 'Você não participa desta rodada.',
  'czar-cannot-play': 'O Czar não joga cartas nesta rodada.',
  'already-submitted': 'Você já jogou nesta rodada.',
  'wrong-card-count': 'Quantidade de cartas errada para esta carta preta.',
  'duplicate-card': 'Você escolheu a mesma carta duas vezes.',
  'card-not-in-hand': 'Essa carta não está na sua mão.',
  'not-czar': 'Só o Czar pode fazer isso.',
  'nothing-to-reveal': 'Todas as respostas já foram reveladas.',
  'answers-not-revealed': 'Revele todas as respostas antes de escolher.',
  'invalid-answer': 'Resposta inválida.',
  'no-deadline': 'Esta fase não tem prazo.',
  'deadline-not-reached': 'O prazo ainda não acabou.',
};
