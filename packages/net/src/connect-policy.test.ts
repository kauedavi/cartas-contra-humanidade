import { describe, expect, it } from 'vitest';
import {
  FIRST_CONNECT_GIVE_UP_MS,
  RECONNECT_GIVE_UP_MS,
  giveUpAfterMs,
  giveUpReason,
  givesUpOnMissingRoom,
  type ConnectHistory,
} from './connect-policy';

const FIRST_TRY: ConnectHistory = {
  everConnected: false,
  reachedServer: false,
  roomWasMissing: false,
  isResuming: false,
};

describe('política de conexão do jogador', () => {
  it('na primeira entrada, sala inexistente encerra na hora', () => {
    expect(givesUpOnMissingRoom(FIRST_TRY)).toBe(true);
    expect(giveUpAfterMs(FIRST_TRY)).toBe(FIRST_CONNECT_GIVE_UP_MS);
  });

  it('quem já estava na sala espera alguém assumir o código (migração)', () => {
    const afterDrop = { ...FIRST_TRY, everConnected: true };
    expect(givesUpOnMissingRoom(afterDrop)).toBe(false);
    expect(giveUpAfterMs(afterDrop)).toBe(RECONNECT_GIVE_UP_MS);
  });

  it('voltando depois de recarregar a página (F5), também espera', () => {
    const resuming = { ...FIRST_TRY, isResuming: true };
    expect(givesUpOnMissingRoom(resuming)).toBe(false);
    expect(giveUpAfterMs(resuming)).toBe(RECONNECT_GIVE_UP_MS);
  });

  it('explica por que desistiu', () => {
    expect(giveUpReason({ ...FIRST_TRY, everConnected: true, reachedServer: true })).toBe(
      'connection-lost',
    );
    expect(giveUpReason(FIRST_TRY)).toBe('server-unreachable');
    expect(giveUpReason({ ...FIRST_TRY, reachedServer: true, roomWasMissing: true })).toBe(
      'room-not-found',
    );
    expect(giveUpReason({ ...FIRST_TRY, reachedServer: true })).toBe('host-unreachable');
  });
});
