import {
  MAX_NAME_LENGTH,
  MIN_BLACK_CARDS,
  MIN_WHITE_CARDS,
  MAX_PLAYERS,
  MIN_PLAYERS,
  type CzarRotation,
  type GameError,
  type RuleStyle,
} from '@cah/engine';
import { UNO_MIN_PLAYERS, type UnoError } from '@cah/engine-uno';
import type { JoinRejection, SessionCloseReason } from '@cah/protocol';

/** Textos exibidos ao jogador. Um `Record` obriga a ter texto para todo código. */

export const REJECTION_TEXT: Record<JoinRejection, string> = {
  'version-mismatch':
    'Sua versão do jogo é diferente da do anfitrião. Atualizem a página (Ctrl + F5) e tentem de novo.',
  'bad-token': 'Não foi possível confirmar sua identidade. Tente entrar com outro nome.',
  'room-full': `A sala está cheia (máximo de ${MAX_PLAYERS} jogadores).`,
  'name-taken': 'Já tem alguém com esse nome na sala. Escolha outro.',
  'invalid-name': `Nome inválido. Use de 1 a ${MAX_NAME_LENGTH} caracteres.`,
  'invalid-identity': 'Não foi possível entrar na sala. Tente de novo.',
  kicked: 'Você foi removido da sala pelo anfitrião.',
  replaced: 'Você abriu o jogo em outra aba. Esta aba foi desconectada.',
};

export const CLOSE_TEXT: Record<SessionCloseReason, string> = {
  'room-not-found': 'Sala não encontrada. Confira o código ou peça um novo link.',
  'server-unreachable':
    'Não foi possível falar com o servidor de salas. Confira a internet (redes de escola ou empresa às vezes bloqueiam) e tente de novo.',
  'host-unreachable':
    'A sala existe, mas não deu para conectar ao anfitrião. Se vocês estão em redes diferentes, a rede pode estar bloqueando a conexão direta: tentem todos na mesma rede Wi-Fi.',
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

export const RULE_STYLE_TEXT: Record<RuleStyle, { label: string; hint: string }> = {
  standard: { label: 'Padrão', hint: 'O Czar da rodada escolhe a resposta vencedora.' },
  godIsDead: {
    label: 'Deus Está Morto',
    hint: 'Sem Czar: todos jogam e votam na melhor resposta (menos na própria). Empate é sorteado.',
  },
};

export const GAME_ERROR_TEXT: Record<GameError, string> = {
  'wrong-phase': 'Agora não é o momento para isso.',
  'player-not-found': 'Jogador não encontrado.',
  'player-exists': 'Esse jogador já está na sala.',
  'room-full': 'A sala está cheia.',
  'invalid-name': 'Nome inválido.',
  'name-taken': 'Nome já usado.',
  'not-enough-players': `São necessários pelo menos ${MIN_PLAYERS} jogadores conectados.`,
  'invalid-settings': 'Configuração inválida.',
  'not-enough-cards': `Os pacotes escolhidos têm cartas de menos. São necessárias pelo menos ${MIN_BLACK_CARDS} preta e ${MIN_WHITE_CARDS} brancas.`,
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
  'not-a-voter': 'Você não vota nesta rodada.',
  'already-voted': 'Você já votou nesta rodada.',
  'own-answer': 'Não dá para votar na própria resposta.',
  'rule-disabled': 'Essa regra não está ligada nesta partida.',
  'not-enough-points': 'Você precisa de pelo menos 1 ponto para isso.',
  'must-play-first': 'Jogue suas cartas da rodada antes.',
  'swap-on-cooldown': 'Ainda não dá para trocar cartas de novo: espere mais rodadas.',
  'card-unavailable': 'Essa carta já está na mão de alguém ou na mesa.',
};

/** Jogadas recusadas no SUN. */
export const UNO_ERROR_TEXT: Record<UnoError, string> = {
  'wrong-phase': 'Agora não é o momento para isso.',
  'player-not-found': 'Jogador não encontrado.',
  'player-exists': 'Esse jogador já está na sala.',
  'room-full': 'A sala está cheia.',
  'invalid-name': 'Nome inválido.',
  'name-taken': 'Nome já usado.',
  'not-enough-players': `São necessários pelo menos ${UNO_MIN_PLAYERS} jogadores conectados.`,
  'invalid-settings': 'Configuração inválida.',
  'not-your-turn': 'Espere a sua vez.',
  'card-not-in-hand': 'Essa carta não está na sua mão.',
  'card-not-playable': 'Essa carta não combina com a da mesa.',
  'color-required': 'Escolha a cor do coringa.',
  'color-not-allowed': 'Só os coringas mudam a cor.',
  'already-drew': 'Você já comprou nesta vez.',
  'must-draw-first': 'Compre uma carta antes de passar a vez.',
  'only-drawn-card': 'Agora só dá para jogar a carta que você comprou.',
  'penalty-pending':
    'Responda ao acúmulo com uma carta de compra (ou de resposta), ou compre as cartas.',
  'cannot-call-yet': 'Só dá para gritar "SUN!" quando estiver ficando com 1 carta.',
  'nothing-to-catch': 'Não há ninguém para pegar agora.',
  'target-required': 'Escolha o alvo da carta.',
  'target-not-allowed': 'Essa jogada não tem alvo.',
  'invalid-target': 'Esse jogador não pode ser o alvo.',
  'nothing-to-challenge': 'Não há +4 ou +10 para desafiar agora.',
  'chain-not-allowed': 'Essas cartas não podem ir juntas na mesma jogada.',
  'no-deadline': 'Esta vez não tem prazo.',
  'deadline-not-reached': 'O prazo ainda não acabou.',
  'card-unavailable': 'Todas as cópias dessa carta estão nas mãos ou no topo do descarte.',
  'invalid-gift': 'Escolha as cartas do Presente de Grego (sem dar a última da mão).',
  'color-locked': 'A cor está travada: só vale a cor da Trava de Cor.',
  'gravity-active': 'A Gravidade está ativa: ninguém joga cartas sem cor nesta volta.',
};
