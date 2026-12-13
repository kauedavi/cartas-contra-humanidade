import type { ChatMessage } from '@cah/protocol';
import { describe, expect, it } from 'vitest';
import { countUnread, newestMessageId } from './chatUnread';

const message = (id: number, playerId: string): ChatMessage => ({
  id,
  playerId,
  name: playerId,
  text: 'oi',
  sentAt: 0,
});
const chat = [message(1, 'ana'), message(2, 'eu'), message(3, 'bia'), message(4, 'ana')];

describe('mensagens não lidas', () => {
  it('conta só as mensagens dos outros depois da última lida', () => {
    expect(countUnread(chat, 1, 'eu')).toBe(2);
    expect(countUnread(chat, 4, 'eu')).toBe(0);
  });

  it('a mais nova é a última da lista', () => {
    expect(newestMessageId(chat)).toBe(4);
    expect(newestMessageId([])).toBe(0);
  });
});
